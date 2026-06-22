import { ROLES, type Decision, type Role } from '@xmonitor/shared';
import type { BpmnNode, ProcessGraph } from './parse';
import { flowMatches } from './conditions';

export interface UserTaskStop {
  kind: 'userTask';
  elementId: string;
  name: string;
  role: Role;
}

export interface EndStop {
  kind: 'end';
  elementId: string;
  name: string;
  outcome: 'completed' | 'rejected';
}

export type Stop = UserTaskStop | EndStop;

export interface TraversalEvent {
  type: 'service-executed' | 'gateway-evaluated';
  elementId: string;
  name?: string;
  detail?: string;
}

export interface AdvanceResult {
  /** Where the token(s) came to rest: user tasks to assign, or end events. */
  stops: Stop[];
  /** Automatic things that happened on the way (service tasks, gateways). */
  events: TraversalEvent[];
}

function roleOf(node: BpmnNode): Role {
  const first = (node.candidateGroups ?? '').split(',')[0]?.trim().toLowerCase();
  if (first && (ROLES as string[]).includes(first)) return first as Role;
  // Fall back to operator so an under-specified diagram still routes somewhere.
  return 'operator';
}

function endOutcome(node: BpmnNode): 'completed' | 'rejected' {
  return /reject|declin|deny|refuse|fail/i.test(node.name ?? '') ? 'rejected' : 'completed';
}

/**
 * Resolve the next target node ids from `nodeId`, applying the decision to any
 * conditional split (exclusive gateway, or a task with conditional outgoing).
 */
function nextTargets(graph: ProcessGraph, nodeId: string, decision?: Decision): string[] {
  const node = graph.nodes.get(nodeId);
  if (!node) return [];
  const flows = node.outgoing.map((fid) => graph.flows.get(fid)!).filter(Boolean);
  if (flows.length === 0) return [];

  const hasConditions = flows.some((f) => f.conditionExpression || f.name);
  if (flows.length === 1 && !flows[0].conditionExpression) {
    return [flows[0].targetRef];
  }
  if (!hasConditions) {
    // Unconditional fan-out (e.g. parallel) — take them all.
    return flows.map((f) => f.targetRef);
  }

  const matched = flows.filter((f) => flowMatches(f, { decision }));
  if (matched.length > 0) return matched.map((f) => f.targetRef);

  const def = flows.find((f) => f.isDefault);
  return def ? [def.targetRef] : [];
}

/**
 * Walk the BPMN graph from `fromId` (a start event or a just-completed task),
 * auto-executing gateways and service tasks, and stopping at the next user
 * task(s) or end event(s). Pure: it mutates no state, it just reports where the
 * process should go next so the engine can materialise tasks/history.
 */
export function advance(
  graph: ProcessGraph,
  fromId: string,
  decision?: Decision,
): AdvanceResult {
  const stops: Stop[] = [];
  const events: TraversalEvent[] = [];
  const visited = new Set<string>();

  const visit = (nodeId: string): void => {
    if (visited.has(nodeId)) return;
    visited.add(nodeId);
    const node = graph.nodes.get(nodeId);
    if (!node) return;

    switch (node.type) {
      case 'userTask':
        stops.push({
          kind: 'userTask',
          elementId: node.id,
          name: node.name ?? node.id,
          role: roleOf(node),
        });
        return;
      case 'endEvent':
        stops.push({
          kind: 'end',
          elementId: node.id,
          name: node.name ?? node.id,
          outcome: endOutcome(node),
        });
        return;
      case 'serviceTask':
        events.push({
          type: 'service-executed',
          elementId: node.id,
          name: node.name,
        });
        for (const t of nextTargets(graph, node.id, decision)) visit(t);
        return;
      case 'exclusiveGateway':
        events.push({
          type: 'gateway-evaluated',
          elementId: node.id,
          name: node.name,
          detail: decision ? `decision = ${decision}` : undefined,
        });
        for (const t of nextTargets(graph, node.id, decision)) visit(t);
        return;
      default:
        // startEvent, plain task, parallel gateway, unknown → pass through.
        for (const t of nextTargets(graph, node.id, decision)) visit(t);
        return;
    }
  };

  for (const target of nextTargets(graph, fromId, decision)) visit(target);
  return { stops, events };
}
