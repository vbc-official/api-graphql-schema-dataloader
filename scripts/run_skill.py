#!/usr/bin/env python3
"""Python runner and input validator for api-graphql-schema-dataloader."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
