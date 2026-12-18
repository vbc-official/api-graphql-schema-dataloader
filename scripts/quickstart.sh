#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="027"
SKILL_SLUG="api-graphql-schema-dataloader"
REPO_URL="https://github.com/vbc-official/api-graphql-schema-dataloader.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Domain Graph" "Core types, relationships (1:1, 1:N, M:N), and authorization rules per field."
  printf '  - %s: %s\n' "Data Sources" "Underlying PostgreSQL tables, REST services, or gRPC backends and their batching capabilities."
  printf '  - %s: %s\n' "Client Access Patterns" "Expected query depth, list sizes, and whether persisted queries are enforced."
  printf '  - %s: %s\n' "Runtime Stack" "Target GraphQL server (Apollo Server, Yoga, Pothos, Strawberry, or gqlgen)."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Clean schema.graphql with Relay connections and structured mutation error payloads."
  printf '%s\n' "2. [ ] Per-request context factory creating typed DataLoaders with order-preserving batch functions."
  printf '%s\n' "3. [ ] Depth limiting, complexity analysis, and production introspection rules enabled."
  printf '%s\n' "4. [ ] Integration test asserting constant O(depth) query count regardless of list size."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
