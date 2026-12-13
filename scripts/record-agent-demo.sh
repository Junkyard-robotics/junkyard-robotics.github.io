#!/usr/bin/env bash
# Records the agent demo's answer from the real mechanism library into public/data/agent-demo.json.
# Usage: scripts/record-agent-demo.sh /path/to/Junkyard-library
# The CLI and the MCP tool search_mechanisms both call junkyard.api.Library.search_mechanisms,
# so this answer is what an agent gets over MCP.
set -euo pipefail
LIB="${1:?path to a Junkyard-library checkout}"
QUERY="Convert continuous rotation into intermittent motion."
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/data/agent-demo.json"
RAW="$(cd "$LIB" && uv run junkyard search "$QUERY" --limit 10 --json)"
REV="$(cd "$LIB" && git rev-parse --short HEAD)"
node -e '
const raw = JSON.parse(process.argv[1]), q = process.argv[2];
const out = {
  recorded_from: "Junkyard-library " + raw.library_version + " at " + process.argv[3] + ", " + raw.catalog_hash,
  call: { tool: "search_mechanisms", arguments: { query: q, limit: 10 } },
  cli: "junkyard search \"" + q + "\" --limit 10 --json",
  disclaimer: raw.disclaimer,
  resolution: raw.resolution,
  results: raw.results,
  // the exact payload the CLI printed, for the "Raw result" tab
  raw,
};
process.stdout.write(JSON.stringify(out, null, 1));
' "$RAW" "$QUERY" "$REV" > "$OUT"
echo "wrote $OUT"
