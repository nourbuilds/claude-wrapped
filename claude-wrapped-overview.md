# Claude Wrapped (Nour's version): overview

Working copy of Nate Herkai's MIT-licensed `claude-wrapped` skill, extended by Nour Eldin Zoghly. Started December 10, 2026.
Branch `plus`; the original repo is the `upstream` remote (fetch only, never pushed to).

## What this version adds (December 10, 2026)

- Slides stay 1.5x longer; new generative music (four rotating chord sections, energy glides between slides, phrase fills).
- Claude writes the lines: a one-line verdict, a roast, a toast, a prediction (`<out>/claude-wrapped-<year>.words.json`, then `--render`).
- Awards night: Claude picks 3 to 4 awards from the person's own prompts (scanner collects candidates; private copy only).
- Personality v2: 16 types (4 new ones that work for chat users), every four-letter code named, top 3 matches.
- Two more guessing games (peak time of day, please count) through one shared quiz builder.
- Claude Blend: a small code with nothing private in it; paste a friend's to get a comparison and a compatibility score. `?blend=<code>` opens one.
- Save as video: in-browser tab recording (Chrome/Edge), cropped to the story, with the music, auto-plays and downloads.
- `--public-copy`: a second page with personal details removed (prompts, project and chat names, skill names, awards).
- AIS logo and "Presented by AIS" removed; credit line to Nate Herkai kept on the last slide and in the README.
- Coverage note only blames Claude Code's 30-day cleanup when the files on disk show it happened.

## Run

```bash
node scripts/wrapped.mjs --no-open [--name Alex] [--out ~/claude-wrapped]   # scan
# Claude writes <out>/claude-wrapped-<year>.words.json (rules in SKILL.md, step 4)
node scripts/wrapped.mjs --render --public-copy [--out ...]                 # rebuild pages with the words
```

## Plan: private GitHub repo (not done yet; waits for Nour to settle on the version he likes)

1. Pick the repo name (for example `claude-wrapped-plus`) and create it private under Nour's GitHub account.
2. Before the first push: add Nour's copyright line to `LICENSE` under Nate's (MIT requires Nate's notice to stay), refresh the README screenshots from the demo data (`?demo=1`), never from Nour's own page, and add a "What's different from the original" section.
3. Make sure no personal output is in the repo: `~/claude-wrapped/` is outside this folder; also add `*.words.json` and `claude-wrapped-*.json` / `.html` to `.gitignore` in case anyone runs it with `--out .`.
4. Rename the branch `plus` to `main`, set the new repo as `origin`, keep `upstream` for pulling Nate's fixes later.
5. Install path for friends: `git clone <repo> ~/.claude/skills/claude-wrapped`. Add a sample-data demo link (a public page built from `?demo=1`) to the README.
6. Later, when making it public: confirm the "Claude Wrapped" name is fine to use as an unofficial fan project, as the original does.
