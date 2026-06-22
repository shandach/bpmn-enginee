import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../src/data/store';
import { seed } from '../src/data/seed';
import { definitions, history, instances, tasks, users } from '../src/data/repositories';
import { completeTask, runProcess } from '../src/engine/engine';
import { parseBpmn } from '../src/engine/parse';
import { flowMatches } from '../src/engine/conditions';
import { advance } from '../src/engine/traverse';
import { generateBpmn } from '../src/engine/generate';
import { CREDIT_APPROVAL_BPMN } from '../src/bpmn/credit-approval';

const admin = () => users.get('u_admin')!;
const creditDef = () => definitions.get('def_credit_approval')!;
const pending = (iid: string) => tasks.byInstance(iid).find((t) => t.status === 'pending')!;

beforeEach(() => {
  resetStore();
  seed();
});

describe('BPMN parsing', () => {
  it('reads roles (candidateGroups) and conditions from the diagram', async () => {
    const g = await parseBpmn(CREDIT_APPROVAL_BPMN);
    const cm = g.nodes.get('Task_CreditManager')!;
    expect(cm.type).toBe('userTask');
    expect(cm.candidateGroups).toBe('manager');
    expect(g.startEventIds).toContain('StartEvent_1');
    expect(g.flows.get('Flow_gw1_approve')!.conditionExpression).toContain('approved');
  });
});

describe('flow conditions', () => {
  it('matches by expression and by name fallback', () => {
    const approveFlow = {
      id: 'f',
      sourceRef: 'a',
      targetRef: 'b',
      isDefault: false,
      conditionExpression: "${decision == 'approved'}",
    };
    expect(flowMatches(approveFlow, { decision: 'approved' })).toBe(true);
    expect(flowMatches(approveFlow, { decision: 'rejected' })).toBe(false);
    expect(
      flowMatches(
        { id: 'f', sourceRef: 'a', targetRef: 'b', isDefault: false, name: 'Rejected' },
        { decision: 'rejected' },
      ),
    ).toBe(true);
  });
});

describe('traversal', () => {
  it('stops at the first user task from the start event', async () => {
    const g = await parseBpmn(CREDIT_APPROVAL_BPMN);
    const res = advance(g, g.startEventIds[0]);
    expect(res.stops).toHaveLength(1);
    expect(res.stops[0]).toMatchObject({
      kind: 'userTask',
      elementId: 'Task_CreditManager',
      role: 'manager',
    });
  });

  it('auto-executes service tasks and stops at the next user task', async () => {
    const SERVICE_BPMN = `<?xml version="1.0" encoding="UTF-8"?>
    <bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:camunda="http://camunda.org/schema/1.0/bpmn" id="d" targetNamespace="x">
      <bpmn:process id="P" isExecutable="true">
        <bpmn:startEvent id="S"><bpmn:outgoing>f1</bpmn:outgoing></bpmn:startEvent>
        <bpmn:serviceTask id="Svc" name="Auto Scoring"><bpmn:incoming>f1</bpmn:incoming><bpmn:outgoing>f2</bpmn:outgoing></bpmn:serviceTask>
        <bpmn:userTask id="U" name="Review" camunda:candidateGroups="manager"><bpmn:incoming>f2</bpmn:incoming></bpmn:userTask>
        <bpmn:sequenceFlow id="f1" sourceRef="S" targetRef="Svc" />
        <bpmn:sequenceFlow id="f2" sourceRef="Svc" targetRef="U" />
      </bpmn:process>
    </bpmn:definitions>`;
    const g = await parseBpmn(SERVICE_BPMN);
    const res = advance(g, g.startEventIds[0]);
    expect(res.events.some((e) => e.type === 'service-executed' && e.elementId === 'Svc')).toBe(true);
    expect(res.stops[0]).toMatchObject({ kind: 'userTask', elementId: 'U' });
  });
});

describe('AI generate seam', () => {
  it('produces valid, parseable BPMN with roles and a gateway', async () => {
    const xml = generateBpmn(
      'Create a credit approval process.\nDocument verification.\nRisk scoring.\nIf score > 700 approve, otherwise reject.',
    );
    const g = await parseBpmn(xml);
    const userTasks = [...g.nodes.values()].filter((n) => n.type === 'userTask');
    expect(userTasks.length).toBeGreaterThanOrEqual(2);
    expect(userTasks.every((t) => !!t.candidateGroups)).toBe(true);
    // "risk scoring" should be routed to the risk-manager role
    expect(userTasks.some((t) => t.candidateGroups === 'risk-manager')).toBe(true);
    // the decision wording yields an exclusive gateway
    expect([...g.nodes.values()].some((n) => n.type === 'exclusiveGateway')).toBe(true);
    // it can be walked from the start to a first user task
    const res = advance(g, g.startEventIds[0]);
    expect(res.stops[0]?.kind).toBe('userTask');
  });
});

describe('engine routing', () => {
  it('assigns the first task to a credit manager on run', async () => {
    const inst = await runProcess(creditDef(), admin());
    expect(inst.status).toBe('running');
    const t = pending(inst.id);
    expect(t.elementId).toBe('Task_CreditManager');
    expect(t.role).toBe('manager');
    expect(t.assigneeId).toBe('u_credit');
    expect(inst.currentElementIds).toEqual(['Task_CreditManager']);
  });

  it('walks the full approval chain to Completed', async () => {
    const inst = await runProcess(creditDef(), admin());

    let t = pending(inst.id);
    expect(t.assigneeId).toBe('u_credit');
    await completeTask(t, 'approved', users.get(t.assigneeId)!);

    t = pending(inst.id);
    expect(t.elementId).toBe('Task_Risk');
    expect(t.role).toBe('risk-manager');
    await completeTask(t, 'approved', users.get(t.assigneeId)!);

    // Department Head is also `manager` — must be a DIFFERENT manager (dedup).
    t = pending(inst.id);
    expect(t.elementId).toBe('Task_DeptHead');
    expect(t.assigneeId).toBe('u_dept');
    expect(t.assigneeId).not.toBe('u_credit');
    await completeTask(t, 'approved', users.get(t.assigneeId)!);

    t = pending(inst.id);
    expect(t.elementId).toBe('Task_Legal');
    expect(t.role).toBe('lawyer');
    await completeTask(t, 'approved', users.get(t.assigneeId)!);

    const final = instances.get(inst.id)!;
    expect(final.status).toBe('completed');
    expect(final.currentElementIds).toEqual([]);
    expect(history.byInstance(inst.id).some((h) => h.type === 'process-completed')).toBe(true);
  });

  it('follows the BPMN reject branch and ends rejected', async () => {
    const inst = await runProcess(creditDef(), admin());
    let t = pending(inst.id);
    await completeTask(t, 'approved', users.get(t.assigneeId)!);
    t = pending(inst.id);
    expect(t.elementId).toBe('Task_Risk');
    await completeTask(t, 'rejected', users.get(t.assigneeId)!);

    const final = instances.get(inst.id)!;
    expect(final.status).toBe('rejected');
    expect(tasks.byInstance(inst.id).filter((x) => x.status === 'pending')).toHaveLength(0);
    expect(history.byInstance(inst.id).some((h) => h.type === 'process-rejected')).toBe(true);
  });

  it('keeps exactly one open task and never re-asks a participant', async () => {
    const inst = await runProcess(creditDef(), admin());
    const acted = new Set<string>();
    for (let i = 0; i < 4; i++) {
      const open = tasks.byInstance(inst.id).filter((t) => t.status === 'pending');
      expect(open).toHaveLength(1);
      const t = open[0];
      expect(acted.has(t.assigneeId)).toBe(false);
      acted.add(t.assigneeId);
      await completeTask(t, 'approved', users.get(t.assigneeId)!);
    }
    expect(instances.get(inst.id)!.status).toBe('completed');
    // 4 distinct people acted (2 managers, 1 risk, 1 lawyer).
    expect(acted.size).toBe(4);
  });
});
