# GraphQL Schema Design and N+1 Prevention with DataLoader (Thiết kế GraphQL Schema và Chống N+1 với DataLoader)

> **Category / Danh mục:** Backend & API Architecture | **Repository:** `vbc-official/api-graphql-schema-dataloader` | **License:** MIT

- **EN:** Designs client-centric GraphQL schemas with Relay-style connections, input/payload conventions, query depth limits, and request-scoped DataLoader batching to eliminate N+1 queries.
- **VI:** **Thiết kế GraphQL Schema và Chống N+1 với DataLoader** - Thiết kế GraphQL schema hướng client với Relay connections, quy ước input/payload, giới hạn độ sâu truy vấn và gom nhóm DataLoader theo request để loại bỏ lỗi truy vấn N+1.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **GraphQL Schema Design and N+1 Prevention with DataLoader** (**Thiết kế GraphQL Schema và Chống N+1 với DataLoader**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Building a Backend-for-Frontend (BFF) or unified data graph serving diverse web and mobile clients with varying field needs.
- Resolving severe database latency caused by nested GraphQL resolvers triggering N+1 SQL or RPC calls.
- Establishing strict security guardrails (depth, complexity, persisted queries) on a public or partner GraphQL endpoint.

**Sample Prompts (EN / VI):**
- *"Use `api-graphql-schema-dataloader` to execute GraphQL Schema Design and N+1 Prevention with DataLoader for my current project."*
- *"Áp dụng skill `api-graphql-schema-dataloader` (Thiết kế GraphQL Schema và Chống N+1 với DataLoader) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for GraphQL Schema Design and N+1 Prevention with DataLoader."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Schema-first, domain-driven design: model the graph around client use cases and capabilities rather than mirroring raw SQL tables.
- Per-request DataLoader instantiation: batch and cache downstream lookups strictly within a single request context to prevent cross-user data leaks.
- Relay cursor connections and mutation payloads: return structured edge/pageInfo types for lists and explicit error unions in mutation results.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Domain Graph** | Core types, relationships (1:1, 1:N, M:N), and authorization rules per field. |
| **Data Sources** | Underlying PostgreSQL tables, REST services, or gRPC backends and their batching capabilities. |
| **Client Access Patterns** | Expected query depth, list sizes, and whether persisted queries are enforced. |
| **Runtime Stack** | Target GraphQL server (Apollo Server, Yoga, Pothos, Strawberry, or gqlgen). |

**Sample JSON Payload (`input.json`):**
```json
{
  "Domain Graph": "<Core types, relationships (1:1, 1:N, M:N), and a>",
  "Data Sources": "<Underlying PostgreSQL tables, REST services, or >",
  "Client Access Patterns": "<Expected query depth, list sizes, and whether pe>",
  "Runtime Stack": "<Target GraphQL server (Apollo Server, Yoga, Poth>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Design Types, Connections, and Mutations
  - Define non-nullable fields carefully (prefer nullable fields on error-prone remote lookups so partial results still render).
  - Wrap list fields in Connection/Edge/PageInfo types and structure mutations with single Input objects and typed Payload unions.

### Step 2: Implement Request-Scoped DataLoaders
  - Instantiate fresh DataLoader instances inside the per-request context factory, never as module-level singletons.
  - Ensure batchLoadFn returns results in the exact order and length of the input keys array, placing Error instances for missing/failed items.

### Step 3: Enforce Field-Level Authorization
  - Attach auth directives or resolver middleware that checks tenant and role permissions before executing expensive child loaders.
  - Avoid leaking existence of forbidden nodes by returning consistent null or ForbiddenError payloads.

### Step 4: Configure Query Cost and Depth Protection
  - Add query depth limiting (for example, max depth 8) and complexity/cost scoring to reject abusive nested queries before execution.
  - Disable introspection in production for unauthenticated callers and enable Automatic Persisted Queries (APQ) or allowlisted hashes.

### Step 5: Profile and Verify Batching Behavior
  - Log SQL/RPC query counts per GraphQL operation in integration tests to prove N+1 elimination.
  - Test error isolation when one item in a batch fails to confirm sibling fields still resolve cleanly.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- DataLoader contract: batchFn(keys) MUST return Promise<Array<Value | Error>> with result.length === keys.length and matching index alignment.
- Never share a DataLoader instance across HTTP requests; cache lifetime equals single request lifetime.
- Maximum query cost budget must cap total estimated resolver weight (for example, list_limit * child_cost <= 1000).

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Sharing a global DataLoader across requests, causing stale reads and cross-tenant data leakage.
- [!] Using SQL WHERE id IN (...) without reordering the returned rows to match the input keys array order.
- [!] Leaving GraphQL introspection and unbounded nested lists open in production, enabling denial-of-service queries.

### Verification Checklist
- [ ] Clean schema.graphql with Relay connections and structured mutation error payloads.
- [ ] Per-request context factory creating typed DataLoaders with order-preserving batch functions.
- [ ] Depth limiting, complexity analysis, and production introspection rules enabled.
- [ ] Integration test asserting constant O(depth) query count regardless of list size.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/api-graphql-schema-dataloader.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\api-graphql-schema-dataloader` (Windows) or `~/.gemini/config/plugins/api-graphql-schema-dataloader` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/api-graphql-schema-dataloader/` into `.agents/skills/api-graphql-schema-dataloader` or `.claude/skills/api-graphql-schema-dataloader`.

### Repository Layout / Cấu trúc tệp
```text
api-graphql-schema-dataloader/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/api-graphql-schema-dataloader/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
