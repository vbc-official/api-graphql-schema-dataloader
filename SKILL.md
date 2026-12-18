---
name: api-graphql-schema-dataloader
description: >-
  Use when: Building a Backend-for-Frontend (BFF) or unified data graph serving diverse web and mobile clients with varying field needs. Designs client-centric GraphQL schemas with Relay-style connections, input/payload conventions, query depth limits, and request-scoped DataLoader batching to eliminate N+1 queries. Produces: Clean schema.graphql with Relay connections and structured mutation error payloads. | Kích hoạt khi cần: Thiết kế GraphQL Schema và Chống N+1 với DataLoader - Thiết kế GraphQL schema hướng client với Relay connections, quy ước input/payload, giới hạn độ sâu truy vấn và gom nhóm DataLoader theo request để loại bỏ lỗi truy vấn N+1..
---

# GraphQL Schema Design and N+1 Prevention with DataLoader (Thiết kế GraphQL Schema và Chống N+1 với DataLoader)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Backend & API Architecture | **Repository:** `vbc-official/api-graphql-schema-dataloader`
> **VI Summary:** Thiết kế GraphQL schema hướng client với Relay connections, quy ước input/payload, giới hạn độ sâu truy vấn và gom nhóm DataLoader theo request để loại bỏ lỗi truy vấn N+1.

## 1. When to Use / Khi nào kích hoạt
- Building a Backend-for-Frontend (BFF) or unified data graph serving diverse web and mobile clients with varying field needs.
- Resolving severe database latency caused by nested GraphQL resolvers triggering N+1 SQL or RPC calls.
- Establishing strict security guardrails (depth, complexity, persisted queries) on a public or partner GraphQL endpoint.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Schema-first, domain-driven design: model the graph around client use cases and capabilities rather than mirroring raw SQL tables.
- Per-request DataLoader instantiation: batch and cache downstream lookups strictly within a single request context to prevent cross-user data leaks.
- Relay cursor connections and mutation payloads: return structured edge/pageInfo types for lists and explicit error unions in mutation results.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Domain Graph** | Core types, relationships (1:1, 1:N, M:N), and authorization rules per field. |
| **Data Sources** | Underlying PostgreSQL tables, REST services, or gRPC backends and their batching capabilities. |
| **Client Access Patterns** | Expected query depth, list sizes, and whether persisted queries are enforced. |
| **Runtime Stack** | Target GraphQL server (Apollo Server, Yoga, Pothos, Strawberry, or gqlgen). |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- DataLoader contract: batchFn(keys) MUST return Promise<Array<Value | Error>> with result.length === keys.length and matching index alignment.
- Never share a DataLoader instance across HTTP requests; cache lifetime equals single request lifetime.
- Maximum query cost budget must cap total estimated resolver weight (for example, list_limit * child_cost <= 1000).

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Sharing a global DataLoader across requests, causing stale reads and cross-tenant data leakage.
- [!] Using SQL WHERE id IN (...) without reordering the returned rows to match the input keys array order.
- [!] Leaving GraphQL introspection and unbounded nested lists open in production, enabling denial-of-service queries.

### Verification Checklist
- [ ] Clean schema.graphql with Relay connections and structured mutation error payloads.
- [ ] Per-request context factory creating typed DataLoaders with order-preserving batch functions.
- [ ] Depth limiting, complexity analysis, and production introspection rules enabled.
- [ ] Integration test asserting constant O(depth) query count regardless of list size.
