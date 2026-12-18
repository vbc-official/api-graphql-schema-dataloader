import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "027",
  "slug": "api-graphql-schema-dataloader",
  "title": "GraphQL Schema Design and N+1 Prevention with DataLoader",
  "description": "Designs client-centric GraphQL schemas with Relay-style connections, input/payload conventions, query depth limits, and request-scoped DataLoader batching to eliminate N+1 queries.",
  "category": "Backend & API Architecture",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Domain Graph",
      "detail": "Core types, relationships (1:1, 1:N, M:N), and authorization rules per field."
    },
    {
      "field": "Data Sources",
      "detail": "Underlying PostgreSQL tables, REST services, or gRPC backends and their batching capabilities."
    },
    {
      "field": "Client Access Patterns",
      "detail": "Expected query depth, list sizes, and whether persisted queries are enforced."
    },
    {
      "field": "Runtime Stack",
      "detail": "Target GraphQL server (Apollo Server, Yoga, Pothos, Strawberry, or gqlgen)."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Design Types, Connections, and Mutations",
      "actions": [
        "Define non-nullable fields carefully (prefer nullable fields on error-prone remote lookups so partial results still render).",
        "Wrap list fields in Connection/Edge/PageInfo types and structure mutations with single Input objects and typed Payload unions."
      ]
    },
    {
      "stepTitle": "Implement Request-Scoped DataLoaders",
      "actions": [
        "Instantiate fresh DataLoader instances inside the per-request context factory, never as module-level singletons.",
        "Ensure batchLoadFn returns results in the exact order and length of the input keys array, placing Error instances for missing/failed items."
      ]
    },
    {
      "stepTitle": "Enforce Field-Level Authorization",
      "actions": [
        "Attach auth directives or resolver middleware that checks tenant and role permissions before executing expensive child loaders.",
        "Avoid leaking existence of forbidden nodes by returning consistent null or ForbiddenError payloads."
      ]
    },
    {
      "stepTitle": "Configure Query Cost and Depth Protection",
      "actions": [
        "Add query depth limiting (for example, max depth 8) and complexity/cost scoring to reject abusive nested queries before execution.",
        "Disable introspection in production for unauthenticated callers and enable Automatic Persisted Queries (APQ) or allowlisted hashes."
      ]
    },
    {
      "stepTitle": "Profile and Verify Batching Behavior",
      "actions": [
        "Log SQL/RPC query counts per GraphQL operation in integration tests to prove N+1 elimination.",
        "Test error isolation when one item in a batch fails to confirm sibling fields still resolve cleanly."
      ]
    }
  ],
  "rules": [
    "DataLoader contract: batchFn(keys) MUST return Promise<Array<Value | Error>> with result.length === keys.length and matching index alignment.",
    "Never share a DataLoader instance across HTTP requests; cache lifetime equals single request lifetime.",
    "Maximum query cost budget must cap total estimated resolver weight (for example, list_limit * child_cost <= 1000)."
  ],
  "pitfalls": [
    "Sharing a global DataLoader across requests, causing stale reads and cross-tenant data leakage.",
    "Using SQL WHERE id IN (...) without reordering the returned rows to match the input keys array order.",
    "Leaving GraphQL introspection and unbounded nested lists open in production, enabling denial-of-service queries."
  ],
  "checklist": [
    "Clean schema.graphql with Relay connections and structured mutation error payloads.",
    "Per-request context factory creating typed DataLoaders with order-preserving batch functions.",
    "Depth limiting, complexity analysis, and production introspection rules enabled.",
    "Integration test asserting constant O(depth) query count regardless of list size."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
