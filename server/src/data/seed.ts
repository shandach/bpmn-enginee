import type { ProcessDefinition, User } from '@xmonitor/shared';
import { definitions, users } from './repositories';
import { now } from '../util/id';
import { CREDIT_APPROVAL_BPMN } from '../bpmn/credit-approval';
import {
  BRANCH_OPENING_BPMN,
  EQUIPMENT_PURCHASE_BPMN,
  FURNITURE_APPROVAL_BPMN,
} from '../bpmn/samples';

/**
 * Seed users — one per role, plus a second manager so the Credit Approval flow
 * can route "Credit Manager" and "Department Head" to two different people.
 * Order matters: the engine assigns the first eligible user of a role, so the
 * Credit Manager (listed first) takes step 1 and the Department Head step 3.
 */
export const SEED_USERS: User[] = [
  { id: 'u_admin', name: 'System Administrator', role: 'admin', title: 'Administrator', email: 'admin@xalqbank.uz' },
  { id: 'u_credit', name: 'Aziz Karimov', role: 'manager', title: 'Credit Manager', email: 'a.karimov@xalqbank.uz' },
  { id: 'u_dept', name: 'Dilshod Rashidov', role: 'manager', title: 'Department Head', email: 'd.rashidov@xalqbank.uz' },
  { id: 'u_risk', name: 'Nigora Yusupova', role: 'risk-manager', title: 'Risk Manager', email: 'n.yusupova@xalqbank.uz' },
  { id: 'u_lawyer', name: 'Bobur Aliyev', role: 'lawyer', title: 'Lawyer', email: 'b.aliyev@xalqbank.uz' },
  { id: 'u_operator', name: 'Kamola Ismoilova', role: 'operator', title: 'Operator', email: 'k.ismoilova@xalqbank.uz' },
  { id: 'u_viewer', name: 'Jasur Toshmatov', role: 'viewer', title: 'Viewer', email: 'j.toshmatov@xalqbank.uz' },
];

function makeDefinition(
  defId: string,
  name: string,
  description: string,
  bpmnXml: string,
): ProcessDefinition {
  const ts = now();
  return {
    id: defId,
    name,
    description,
    bpmnXml,
    version: 1,
    createdBy: 'System Administrator',
    createdAt: ts,
    updatedAt: ts,
    status: 'active',
  };
}

export const SEED_DEFINITIONS: ProcessDefinition[] = [
  makeDefinition(
    'def_credit_approval',
    'Credit Approval Process',
    'Multi-stage credit approval: credit manager review, risk assessment, department head approval and legal review, with reject branches.',
    CREDIT_APPROVAL_BPMN,
  ),
  makeDefinition(
    'def_branch_opening',
    'Branch Opening Process',
    'Operational preparation and management approval for opening a new branch.',
    BRANCH_OPENING_BPMN,
  ),
  makeDefinition(
    'def_equipment_purchase',
    'Equipment Purchase Process',
    'Purchase request followed by a budget-approval exclusive gateway.',
    EQUIPMENT_PURCHASE_BPMN,
  ),
  makeDefinition(
    'def_furniture_approval',
    'Furniture Approval Process',
    'Single-step furniture purchase approval by a manager.',
    FURNITURE_APPROVAL_BPMN,
  ),
];

/** Populate the store with seed users and process definitions. */
export function seed(): void {
  for (const u of SEED_USERS) users.upsert(u);
  for (const d of SEED_DEFINITIONS) definitions.save(d);
}
