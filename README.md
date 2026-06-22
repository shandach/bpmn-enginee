# XMonitor · Workflow Center

A BPMN-driven, role-routed **process engine** module for XMonitor (Xalq Bank branch
monitoring). Design processes visually with [bpmn-js](https://bpmn.io), run them, and let the
engine route tasks between employees **by reading the BPMN diagram as the single source of
truth** — no hard-coded transitions.

This is an MVP scaffold designed to drop into the existing XMonitor product as a React feature
module mounted at `/workflow`. It never touches the bank's backend — all integration happens
through an API layer (here, a mock Express server that the real bank API will later replace).

---

## Architecture

```
XMonitor host app
   └─ Workflow Center (React module · /workflow)
         └─ HTTP (typed API client, X-User-Id header)
               └─ API Layer ── Express REST server (server/)
                     └─ Workflow Engine (BPMN-as-source-of-truth, bpmn-moddle)
                           └─ Repositories (in-memory + JSON snapshot)  ← swap point for bank API
```

The **Workflow Engine runs on the server**. It owns process history, so duplicate-assignment
protection and routing are enforced where the UI cannot bypass them. The browser's bpmn-js
*authors* diagrams; the server's bpmn-moddle *executes* the same XML.

## Tech stack

| Layer | Stack |
|---|---|
| Web | React 18, Vite 5, TypeScript, React Router 6, TanStack Query 5, Tailwind 3, bpmn-js 17 + properties-panel |
| Server | Node + Express 4, bpmn-moddle 9 (+ camunda extension), tsx, Vitest |
| Shared | `@xmonitor/shared` workspace — domain types used by both sides |

## Getting started

```bash
npm install          # installs all workspaces (shared / server / web)
npm run dev          # starts API on :4000 and web on :5173 (Vite proxies /api)
```

Open **http://localhost:5173/workflow**.

> **npm cache note:** if `npm install` fails with an `EACCES`/`EEXIST` error under
> `~/.npm/_cacache`, your global npm cache has a permission problem. Work around it without sudo
> via a fresh cache dir: `npm install --cache /tmp/npm-cache`.

Other scripts:

```bash
npm run test         # server engine unit tests (Vitest)
npm run typecheck    # tsc --noEmit for server + web
npm run build        # production web build
```

State is snapshotted to `server/.data/store.json`. Delete that file to reset to the seeded
dataset.

## Project structure

```
shared/index.ts            Domain contract (Role, ProcessInstance, Task, HistoryEntry, …)
server/src/
  engine/                  parse.ts · conditions.ts · traverse.ts · engine.ts (the core)
  data/                    store.ts · repositories.ts · seed.ts
  routes/                  processes · instances · tasks · users
  bpmn/                    seed diagrams (credit-approval.ts, samples.ts)
  mock/                    mock task payloads
web/src/
  features/                editor · processes · instances · tasks · dashboard
  components/ · context/ · api/   shell, role switcher, typed client + hooks
```

## How roles & routing are encoded in BPMN

- **Role** of a UserTask = its `camunda:candidateGroups` value (`manager`, `risk-manager`,
  `lawyer`, `operator`, `viewer`, `admin`). Editable in the editor's **Candidate Groups** field.
- **Branching** = ExclusiveGateway outgoing flows carry a condition such as
  `${decision == 'approved'}` / `${decision == 'rejected'}` (or are simply named “Approved” /
  “Rejected”). The engine evaluates these against the completed task's decision.

So Approve → continue and Reject → End are decided by the **diagram**, not by code.

## Duplicate-Assignment Protection

Enforced in the engine before any task is created:

1. At most **one open task per element** per instance.
2. A stage that was already completed/rejected is **never re-sent**.
3. Auto-routing **never assigns someone who has already acted** on this instance — so two
   `manager` steps (Credit Manager, Department Head) go to two *different* managers.
4. The only sanctioned re-assignment is an explicit **Request Revision**, which is audited.

These rules are covered by `server/test/engine.test.ts`.

## Demo: the success scenario

The header has a **role switcher** (simulating SSO) so one machine can play every actor.

1. **Processes → Credit Approval Process → Run Process** → creates `Credit Approval #12458`.
2. Switch to **Aziz Karimov (Credit Manager)** → **My Tasks → Open** → review the mock
   application → **Approve** (confirm modal).
3. The engine reads the BPMN, evaluates the gateway, and assigns **Risk Assessment** to the
   **Risk Manager**. Switch to **Nigora Yusupova** and approve.
4. **Department Head** is also a `manager` — it is routed to **Dilshod Rashidov**, *not* Aziz
   (duplicate protection). Approve.
5. Switch to the **Lawyer** and approve. Status → **Completed**.
6. The **instance page** shows the live diagram with the current step highlighted and a full
   **Audit Trail**. Rejecting at any stage follows the BPMN reject branch to **Rejected**.

Seeded users (one per role, two managers):

| User | Role | Title |
|---|---|---|
| System Administrator | admin | Administrator |
| Aziz Karimov | manager | Credit Manager |
| Dilshod Rashidov | manager | Department Head |
| Nigora Yusupova | risk-manager | Risk Manager |
| Bobur Aliyev | lawyer | Lawyer |
| Kamola Ismoilova | operator | Operator |
| Jasur Toshmatov | viewer | Viewer |

## API (the future bank "API Layer")

`GET/POST /api/processes` · `GET/PUT/DELETE /api/processes/:id` · `POST …/clone|archive|run`
`GET /api/instances` · `GET /api/instances/:id` · `GET /api/instances/:id/audit` · `POST …/cancel`
`GET /api/tasks` · `GET /api/tasks/:id` · `POST /api/tasks/:id/approve|reject|request-revision`
`GET /api/users` · `GET /api/users/me` · `GET /api/roles`

Auth is simulated with an `X-User-Id` header (set by the role switcher). Swap the repository
layer in `server/src/data` for the real bank API without touching the UI or engine.

## AI Assistant seam

The flow is: text prompt → `POST /api/processes/generate` → BPMN XML → loaded into the bpmn-js
editor for review. This seam is **wired today**: the editor's **Generate** button turns a plain
description (e.g. _“Create a credit approval process. Document verification. Risk scoring. If
score > 700 approve, otherwise reject.”_) into a runnable diagram — user tasks with guessed roles
plus an approve/reject gateway. Today the generator is a deterministic heuristic
(`server/src/engine/generate.ts`); the future AI Assistant simply replaces its body and returns
BPMN XML the same way. Everything downstream (editor, engine) already consumes BPMN XML.

## Notes & limitations

- Mock data only; the existing bank backend is intentionally untouched.
- Demo auth = role switcher; production swaps in XMonitor's session/SSO.
- The theme uses design tokens (Tailwind config) and can be re-skinned to XMonitor's exact look.
