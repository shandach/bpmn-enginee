import type { Role } from '@xmonitor/shared';

/**
 * Deterministic BPMN generator — a heuristic placeholder for the future AI
 * Assistant. It turns a plain-text description into a runnable BPMN diagram
 * (with DI, roles via candidateGroups, and an optional approve/reject gateway)
 * that the user can then refine in the bpmn-js editor. The real AI Assistant
 * will later replace the body of `generateBpmn` and return BPMN XML the same way.
 */

const NS =
  'xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" xmlns:di="http://www.omg.org/spec/DD/20100524/DI" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:camunda="http://camunda.org/schema/1.0/bpmn"';

interface GenStep {
  name: string;
  role: Role;
}

const esc = (s: string): string =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function guessRole(text: string): Role {
  const t = text.toLowerCase();
  if (/\brisk\b|scoring|score/.test(t)) return 'risk-manager';
  if (/legal|lawyer|\blaw\b|contract|compliance/.test(t)) return 'lawyer';
  if (/approv|manager|head|director|sign[- ]?off|authoriz/.test(t)) return 'manager';
  if (/verif|check|document|prepare|collect|register|data|operator|intake/.test(t)) {
    return 'operator';
  }
  return 'operator';
}

function cleanName(s: string): string {
  const t = s.replace(/^[\s\-•*\d.)]+/, '').trim();
  if (!t) return '';
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 40);
}

function parseSteps(prompt: string): GenStep[] {
  const lines = prompt
    .split(/\r?\n|\.(?:\s|$)/)
    .map((s) => s.trim())
    .filter(Boolean);

  const steps: GenStep[] = [];
  for (const line of lines) {
    if (/^(if|otherwise|else|when)\b/i.test(line)) continue; // decision-only line
    const name = cleanName(line);
    if (name.length < 3) continue;
    steps.push({ name, role: guessRole(line) });
    if (steps.length >= 8) break;
  }
  if (steps.length === 0) steps.push({ name: 'Review Request', role: 'manager' });
  return steps;
}

function hasDecision(prompt: string): boolean {
  return /\bif\b|approve|reject|otherwise|decline|>\s*\d|score|threshold/i.test(prompt);
}

const shapeDi = (id: string, x: number, y: number, w: number, h: number, marker = false): string =>
  `<bpmndi:BPMNShape id="${id}_di" bpmnElement="${id}"${
    marker ? ' isMarkerVisible="true"' : ''
  }><dc:Bounds x="${x}" y="${y}" width="${w}" height="${h}" /></bpmndi:BPMNShape>`;

const edgeDi = (id: string, x1: number, y1: number, x2: number, y2: number): string =>
  `<bpmndi:BPMNEdge id="${id}_di" bpmnElement="${id}"><di:waypoint x="${x1}" y="${y1}" /><di:waypoint x="${x2}" y="${y2}" /></bpmndi:BPMNEdge>`;

export function generateBpmn(prompt: string): string {
  const steps = parseSteps(prompt);
  const decision = hasDecision(prompt);

  const nodes: string[] = [];
  const flows: string[] = [];
  const shapes: string[] = [];
  const edges: string[] = [];

  const Y = 200;
  const ev = 36;
  const taskW = 110;
  const taskH = 80;
  const gw = 50;
  const taskTop = Y - taskH / 2; // 160
  const evTop = Y - ev / 2; // 182
  const gwTop = Y - gw / 2; // 175
  const STRIDE = 190;

  // Start event
  nodes.push(`<bpmn:startEvent id="StartEvent_1" name="Start"><bpmn:outgoing>sf_0</bpmn:outgoing></bpmn:startEvent>`);
  shapes.push(shapeDi('StartEvent_1', 160, evTop, ev, ev));
  let prevSrc = 'StartEvent_1';
  let prevRight = 160 + ev;
  let inFlow = 'sf_0';
  let x = 250;

  steps.forEach((step, idx) => {
    const id = `Task_${idx + 1}`;
    const outFlow = `sf_${idx + 1}`;
    nodes.push(
      `<bpmn:userTask id="${id}" name="${esc(step.name)}" camunda:candidateGroups="${step.role}"><bpmn:incoming>${inFlow}</bpmn:incoming><bpmn:outgoing>${outFlow}</bpmn:outgoing></bpmn:userTask>`,
    );
    flows.push(`<bpmn:sequenceFlow id="${inFlow}" sourceRef="${prevSrc}" targetRef="${id}" />`);
    shapes.push(shapeDi(id, x, taskTop, taskW, taskH));
    edges.push(edgeDi(inFlow, prevRight, Y, x, Y));
    prevSrc = id;
    prevRight = x + taskW;
    inFlow = outFlow;
    x += STRIDE;
  });

  if (decision) {
    const gwX = x;
    nodes.push(
      `<bpmn:exclusiveGateway id="Gateway_1" name="Approved?"><bpmn:incoming>${inFlow}</bpmn:incoming><bpmn:outgoing>sf_approve</bpmn:outgoing><bpmn:outgoing>sf_reject</bpmn:outgoing></bpmn:exclusiveGateway>`,
    );
    flows.push(`<bpmn:sequenceFlow id="${inFlow}" sourceRef="${prevSrc}" targetRef="Gateway_1" />`);
    shapes.push(shapeDi('Gateway_1', gwX, gwTop, gw, gw, true));
    edges.push(edgeDi(inFlow, prevRight, Y, gwX, Y));

    const endX = gwX + gw + 70;
    nodes.push(`<bpmn:endEvent id="End_Completed" name="Completed"><bpmn:incoming>sf_approve</bpmn:incoming></bpmn:endEvent>`);
    flows.push(
      `<bpmn:sequenceFlow id="sf_approve" name="Approved" sourceRef="Gateway_1" targetRef="End_Completed"><bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'approved'}</bpmn:conditionExpression></bpmn:sequenceFlow>`,
    );
    shapes.push(shapeDi('End_Completed', endX, evTop, ev, ev));
    edges.push(edgeDi('sf_approve', gwX + gw, Y, endX, Y));

    const rejTop = 320;
    const rejCenterX = gwX + gw / 2;
    nodes.push(`<bpmn:endEvent id="End_Rejected" name="Rejected"><bpmn:incoming>sf_reject</bpmn:incoming></bpmn:endEvent>`);
    flows.push(
      `<bpmn:sequenceFlow id="sf_reject" name="Rejected" sourceRef="Gateway_1" targetRef="End_Rejected"><bpmn:conditionExpression xsi:type="bpmn:tFormalExpression">\${decision == 'rejected'}</bpmn:conditionExpression></bpmn:sequenceFlow>`,
    );
    shapes.push(shapeDi('End_Rejected', rejCenterX - ev / 2, rejTop, ev, ev));
    edges.push(edgeDi('sf_reject', rejCenterX, Y + gw / 2, rejCenterX, rejTop));
  } else {
    nodes.push(`<bpmn:endEvent id="End_1" name="Completed"><bpmn:incoming>${inFlow}</bpmn:incoming></bpmn:endEvent>`);
    flows.push(`<bpmn:sequenceFlow id="${inFlow}" sourceRef="${prevSrc}" targetRef="End_1" />`);
    shapes.push(shapeDi('End_1', x, evTop, ev, ev));
    edges.push(edgeDi(inFlow, prevRight, Y, x, Y));
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions ${NS} id="Definitions_generated" targetNamespace="http://bpmn.io/schema/bpmn">
  <bpmn:process id="Process_generated" name="Generated Process" isExecutable="true">
    ${nodes.join('\n    ')}
    ${flows.join('\n    ')}
  </bpmn:process>
  <bpmndi:BPMNDiagram id="D_1">
    <bpmndi:BPMNPlane id="P_1" bpmnElement="Process_generated">
      ${shapes.join('\n      ')}
      ${edges.join('\n      ')}
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>`;
}
