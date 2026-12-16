# junkyard-robotics.github.io

The organization website for Junkyard: https://junkyard-robotics.github.io/

One long, animated page (plus `404.html`), built with Vite and Three.js and deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.

## Develop

```sh
npm install
npm run dev        # http://localhost:4500
npm run build      # fetch the library snapshot, build to dist/, run the acceptance check
npm run preview
```

## Where the content comes from

| File | Source | How to refresh |
|---|---|---|
| `public/data/library.json`, `public/assets/lib/*.svg` | The mechanism library's published static files (`catalog.json`, `api/v1/mechanisms/{id}.json`, animated plates) | Automatic at every build (`scripts/fetch-data.mjs`); the committed snapshot is kept if the fetch fails |
| `public/data/dog-a.json` | The filmed dog in the biomimicry showcase: kinematic graph, fitted motion, gait and video keypoints | `npm run bake-dog` |
| `public/assets/dog/dog-a-side.mp4` | The showcase's clip of the filmed dog | copy from `biomimicry/dog-a/media/side_right.mp4` |
| `public/data/workflow-turntable.json` | The worked example: every call and answer, recorded through the library's MCP server | `uv run --project /path/to/Junkyard-library python scripts/record-workflow.py /path/to/Junkyard-library` |
| `public/data/evidence.json` | Record quality counts and the search baselines (random, BM25 keyword search, Junkyard search) on the held-out questions | `uv run --project /path/to/Junkyard-library python scripts/bake-evidence.py /path/to/Junkyard-library` |
| `public/llms.txt`, worked example section | The worked example as plain text, written from `workflow-turntable.json` | `node scripts/llms-worked-example.mjs` |
| `public/bricks.json` | The brick wall, for people and agents alike | edit by hand |
| `public/llms.txt` | Plain-text description for agents | edit by hand |

Featured mechanisms (carousel and brick card): Jansen walking leg, planetary gear set, Geneva drive and SCARA arm (`FEATURED` in `scripts/fetch-data.mjs`).

## Honesty rules the code enforces

- Every figure carries a status chip: Live, In progress, On the workbench or Artist's impression.
- Placeholder geometry (hero robot, the dog's step 4, the robot) is always drawn with the dashed outline, the hatch and the "Artist's impression, not built yet" badge, which is shown for exactly as long as the placeholder is visible.
- `scripts/check-dist.mjs` fails the build if banned words ship (roadmap, funding and pricing terms) or if "No physical validation exists yet" is missing.

Code: Apache-2.0. Data, text and images: CC BY 4.0.
