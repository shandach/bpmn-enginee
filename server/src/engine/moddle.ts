import BpmnModdle from 'bpmn-moddle';
import { createRequire } from 'node:module';

// camunda-bpmn-moddle ships its descriptor as JSON. Loading it through
// createRequire avoids ESM JSON import-assertion friction across tsx/vitest.
const require = createRequire(import.meta.url);
const camundaDescriptor = require('camunda-bpmn-moddle/resources/camunda.json');

/**
 * A bpmn-moddle instance that understands the Camunda namespace, so the engine
 * can read `camunda:candidateGroups` (the role) and condition expressions that
 * the bpmn-js editor writes in the browser.
 */
export function createModdle() {
  return new BpmnModdle({ camunda: camundaDescriptor });
}
