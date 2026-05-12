# projects

Source for [projects.timmoth.com](https://projects.timmoth.com) — a static index of my weekend coding projects.

## Files

| File | Role |
| --- | --- |
| `projects.json` | Source of truth for the project list |
| `build.js` | Reads `projects.json`, writes `index.html` |
| `styles.css` | Inlined into `index.html` at build time |
| `app.js` | Runtime filter / sort / tag-toggle (loaded on the deployed page) |
| `index.html` | Generated. Pre-renders every project as HTML plus JSON-LD structured data so the page is fully crawlable without JS |
| `CNAME`, `.nojekyll` | GitHub Pages config |

## Adding a project

1. Add an entry to `projects.json`. Required fields:

   ```json
   {
     "name": "Project Name",
     "description": "Short tagline.",
     "description_short": "Punchier one-liner shown on the card.",
     "description_long": "Optional longer write-up (used in JSON-LD).",
     "created_at": 1778253600,
     "modified_at": 1778253600,
     "url": "https://example.com",
     "tags": ["tag1", "tag2"]
   }
   ```

   `created_at` / `modified_at` are unix seconds. `created_at` drives both sort order and year grouping.

2. Rebuild:

   ```sh
   node build.js
   ```

3. Commit `projects.json` and `index.html` together.

## Deploy

GitHub Pages serves the directory directly. Only `index.html`, `app.js` and `projects.json` are strictly needed at runtime — `build.js` and `styles.css` are source-only.
