import type { Decision } from '@xmonitor/shared';
import type { BpmnFlow } from './parse';

export interface FlowContext {
  decision?: Decision;
}

/**
 * Decide whether a sequence flow should be taken given the completed task's
 * decision. Routing logic lives in the BPMN, never in code: we honour the
 * flow's `conditionExpression` first, then fall back to a name convention
 * ("Approve" / "Reject") so hand-drawn diagrams without expressions still work.
 */
export function flowMatches(flow: BpmnFlow, ctx: FlowContext): boolean {
  const expr = flow.conditionExpression?.trim();
  if (expr) return evalExpression(expr, ctx);

  const name = (flow.name ?? '').trim().toLowerCase();
  if (name) {
    if (ctx.decision === 'approved' && /^(approve|approved|yes|ok|accept)/.test(name)) {
      return true;
    }
    if (
      ctx.decision === 'rejected' &&
      /^(reject|rejected|no|deny|decline|refuse)/.test(name)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Minimal, safe expression evaluator (no `eval`). Supports the forms the editor
 * produces, e.g. `${decision == 'approved'}`, `${decision != "rejected"}`, or a
 * bare `approved` / `rejected` keyword.
 */
function evalExpression(raw: string, ctx: FlowContext): boolean {
  let expr = raw.trim();
  const wrapped = expr.match(/^\$\{([\s\S]*)\}$/);
  if (wrapped) expr = wrapped[1].trim();

  const cmp = expr.match(/decision\s*(===|==|!==|!=)\s*['"]?([a-z]+)['"]?/i);
  if (cmp) {
    const op = cmp[1];
    const value = cmp[2].toLowerCase();
    const equal = ctx.decision === value;
    return op.startsWith('!') ? !equal : equal;
  }

  const keyword = expr.toLowerCase();
  if (keyword === 'approved' || keyword === 'true') return ctx.decision === 'approved';
  if (keyword === 'rejected' || keyword === 'false') return ctx.decision === 'rejected';
  return false;
}
