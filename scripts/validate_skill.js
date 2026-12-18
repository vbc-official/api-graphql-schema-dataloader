#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
