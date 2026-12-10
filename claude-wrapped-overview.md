# Claude Wrapped: overview

Nour Eldin Zoghly's version of Nate Herk's MIT-licensed `claude-wrapped` skill. Started December 10, 2026; this version settled the same day.
Repo: https://github.com/nourbuilds/claude-wrapped (public since December 10, 2026). Live demo: https://personal-vault-irk.pages.dev/artifacts/claude-wrapped-demo/ Nate's original stays as the `upstream` remote, for pulling fixes; never pushed to.

## What this version adds

- Slides 1.5x longer; a generative soundtrack that shifts sections and energy with the story.
- Claude writes part of the story (`<out>/claude-wrapped-<year>.words.json`, then `--render`): personality name and tagline, genres from the person's own sessions, short quips under the big numbers, awards from their own prompts, and a roast, toast and prediction as short lines.
- Personality: a four-slider fingerprint (direct or discuss, move on or circle back, focused or wide, solo or team lead), four families, a four-letter code; Claude names the tension.
- Three guessing games, Claude Blend (compare with a friend by code), a share button on every slide (1080x1920 image), a one-tap quick video in any browser, and the full tab recording in Chrome or Edge.
- `--public-copy`: a second page with personal details removed (prompts, project and chat names, skill names, awards, genres).

## Run

```bash
node scripts/wrapped.mjs --no-open [--name Alex] [--out ~/claude-wrapped]   # scan
# Claude writes <out>/claude-wrapped-<year>.words.json (rules in SKILL.md, step 4)
node scripts/wrapped.mjs --render --public-copy [--out ...]                 # rebuild the pages with the words
```

## Demo data

The sample user "Alex" lives in `DEMO` inside `assets/template.html` (stats plus sample Claude lines). README images in `docs/` are made from it with `?demo=1`, never from a real person's page.
