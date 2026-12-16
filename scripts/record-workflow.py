"""Record the worked example (#agents) from a Junkyard-library checkout, through its MCP server.

Usage, from this repository:

    uv run --project /path/to/Junkyard-library python scripts/record-workflow.py /path/to/Junkyard-library

Every call goes through the library's MCP server over stdio (`junkyard mcp`), as an agent's would.
For every step the file keeps the tool name, the arguments and the full answer, plus the library
version, git commit, catalog_hash, the date and the MCP client version. Nothing is typed by hand:
the page reads public/data/workflow-turntable.json and check-dist compares the page with it.

The recording must come from a complete build of the whole catalog: a partial build changes the
search ranking. The library computes `catalog_hash` over the whole catalog only, and the file keeps it;
scripts/check-dist.mjs warns when it differs from the library snapshot the site was built with.
"""

from __future__ import annotations

import asyncio
import datetime as dt
import json
import subprocess
import sys
from importlib.metadata import version
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

OUT = Path(__file__).resolve().parent.parent / "public" / "data" / "workflow-turntable.json"
REQUEST = (
    "Index a turntable through six stations. The motor turns continuously. The table must start "
    "and stop gently, stay locked between moves, and stand still for at least 60% of each motor turn."
)
QUERY = "index a turntable through six stations and hold it still between moves, motor turns continuously"
GENEVA = "cam_intermittent.geneva_drive"
SLOTS = range(3, 9)  # the Stations control on the page
IMPOSSIBLE = 9       # outside the declared range: the structured error


async def record(lib: Path) -> dict:
    server = StdioServerParameters(command="uv", args=["run", "--directory", str(lib), "junkyard", "mcp"])
    steps = []
    async with stdio_client(server) as (read, write), ClientSession(read, write) as s:
        await s.initialize()

        async def call(tool: str, **args) -> dict:
            res = await s.call_tool(tool, args)
            answer = getattr(res, 'structured_content', None) or getattr(res, 'structuredContent', None)
            if answer is None:  # older servers: the JSON is in the text content
                answer = json.loads(res.content[0].text)
            answer = answer.get("result", answer) if set(answer) == {"result"} else answer
            steps.append({"tool": tool, "arguments": args, "answer": answer})
            print(f"  {tool} {json.dumps(args)[:90]}", file=sys.stderr)
            return answer

        found = await call("search_mechanisms", query=QUERY, limit=5)
        for r in found["results"][:2]:
            await call("get_mechanism", id=r["id"])
        if GENEVA not in [r["id"] for r in found["results"][:2]]:
            await call("get_mechanism", id=GENEVA)
        for n in SLOTS:
            await call("simulate_mechanism", id=GENEVA, params={"slots_count": n}, trajectory=True)
        await call("simulate_mechanism", id=GENEVA, params={"slots_count": IMPOSSIBLE})
    return {"steps": steps}


def main() -> None:
    lib = Path(sys.argv[1]).resolve()
    commit = subprocess.run(["git", "-C", str(lib), "rev-parse", "--short", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    data = asyncio.run(record(lib))
    first = data["steps"][0]["answer"]
    out = {
        "about": "Recorded by scripts/record-workflow.py through the library's MCP server. Do not edit by hand.",
        "request": REQUEST,
        "recorded_on": dt.date.today().isoformat(),
        "library": {"version": first.get("library_version"), "commit": commit, "catalog_hash": first.get("catalog_hash")},
        "client": {"name": "mcp (Python)", "version": version("mcp"), "transport": "stdio"},
        **data,
    }
    OUT.write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
    print(f"wrote {OUT} ({OUT.stat().st_size // 1024} KB)", file=sys.stderr)


if __name__ == "__main__":
    main()
