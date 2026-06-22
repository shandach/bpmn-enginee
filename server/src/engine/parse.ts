import { createModdle } from './moddle';

export type BpmnType =
  | 'startEvent'
  | 'endEvent'
  | 'userTask'
  | 'serviceTask'
  | 'exclusiveGateway'
  | 'parallelGateway'
  | 'task'
  | 'unknown';

export interface BpmnNode {
  id: string;
  type: BpmnType;
  name?: string;
  /** Raw `camunda:candidateGroups` value (the role) for user tasks. */
  candidateGroups?: string;
  /** Outgoing sequence-flow ids. */
  outgoing: string[];
  /** Incoming sequence-flow ids. */
  incoming: string[];
}

export interface BpmnFlow {
  id: string;
  name?: string;
  sourceRef: string;
  targetRef: string;
  conditionExpression?: string;
  /** True if this is the default flow of its source gateway. */
  isDefault: boolean;
}

export interface ProcessGraph {
  processId: string;
  nodes: Map<string, BpmnNode>;
  flows: Map<string, BpmnFlow>;
  startEventIds: string[];
}

const TYPE_MAP: Record<string, BpmnType> = {
  'bpmn:StartEvent': 'startEvent',
  'bpmn:EndEvent': 'endEvent',
  'bpmn:UserTask': 'userTask',
  'bpmn:ServiceTask': 'serviceTask',
  'bpmn:ExclusiveGateway': 'exclusiveGateway',
  'bpmn:ParallelGateway': 'parallelGateway',
  'bpmn:Task': 'task',
};

function mapType(moddleType: string): BpmnType {
  return TYPE_MAP[moddleType] ?? 'unknown';
}

/**
 * Parse BPMN 2.0 XML into a lightweight, fully-indexed graph the engine can walk.
 * References (sourceRef/targetRef/default) are flattened to plain ids and the
 * incoming/outgoing adjacency is computed from the sequence flows themselves,
 * so it does not matter whether the XML included explicit <incoming>/<outgoing>.
 */
export async function parseBpmn(xml: string): Promise<ProcessGraph> {
  const moddle = createModdle();
  const { rootElement } = await moddle.fromXML(xml);
  const definitions = rootElement as any;

  const process = (definitions.rootElements ?? []).find(
    (el: any) => el.$type === 'bpmn:Process',
  );
  if (!process) {
    throw new Error('BPMN has no <bpmn:Process> element');
  }

  const nodes = new Map<string, BpmnNode>();
  const flows = new Map<string, BpmnFlow>();
  const flowElements: any[] = process.flowElements ?? [];

  // First pass: nodes.
  for (const el of flowElements) {
    if (el.$type === 'bpmn:SequenceFlow') continue;
    nodes.set(el.id, {
      id: el.id,
      type: mapType(el.$type),
      name: el.name,
      candidateGroups: el.candidateGroups,
      outgoing: [],
      incoming: [],
    });
  }

  // Second pass: flows + adjacency.
  for (const el of flowElements) {
    if (el.$type !== 'bpmn:SequenceFlow') continue;
    const sourceRef: string | undefined = el.sourceRef?.id;
    const targetRef: string | undefined = el.targetRef?.id;
    if (!sourceRef || !targetRef) continue;

    flows.set(el.id, {
      id: el.id,
      name: el.name,
      sourceRef,
      targetRef,
      conditionExpression: el.conditionExpression?.body,
      isDefault: false,
    });
    nodes.get(sourceRef)?.outgoing.push(el.id);
    nodes.get(targetRef)?.incoming.push(el.id);
  }

  // Mark default flows declared on gateways.
  for (const el of flowElements) {
    if (el.default?.id) {
      const flow = flows.get(el.default.id);
      if (flow) flow.isDefault = true;
    }
  }

  const startEventIds = [...nodes.values()]
    .filter((n) => n.type === 'startEvent')
    .map((n) => n.id);

  return { processId: process.id, nodes, flows, startEventIds };
}
