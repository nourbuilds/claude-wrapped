---
name: claude-wrapped
description: Use when someone says "claude wrapped", "/claude-wrapped", "my Claude Wrapped", "my year with Claude", "my year in Claude Code", or asks for a Spotify Wrapped style recap of how they used Claude. Reads the local Claude Code history on this computer (sessions, prompts, models, skills, tools, projects, hours), plus a claude.ai chat export if they give one, then builds a Wrapped-style story page with music, guessing games, awards, a roast and a toast written by Claude, a Claude personality, a friend Blend, a video export and a shareable 1080x1920 summary card. Nothing is uploaded.
argument-hint: [path to claude.ai export zip] [--year 2026] [--name Alex] [--public-copy]
---

# Claude Wrapped

One command turns a person's Claude history into a Spotify Wrapped style story: full-screen slides with a soundtrack, three guessing games, an awards night, a roast, a toast and a prediction that you (Claude) write for them, then a share card, a Blend code to compare with friends, and a button that saves the whole story as a video. Everything runs on their computer. No API key, no install, no upload.

It reads two sources:

- **Claude Code session logs** on this computer. Always read, and the main source.
- **A claude.ai chat export**, only when the user provides one. It adds their Claude app chats to the same story, plus an "In the Claude app" slide.

## Run it

1. Check Node is there (18 or newer):

   ```bash
   node --version
   ```

   If it's missing, tell them to install Node LTS from nodejs.org and stop.

2. Work out whether there's a chat export to include:
   - If they gave a path to a claude.ai export (a `.zip`, the unzipped folder, or `conversations.json`), pass it with `--chat`.
   - If they say they downloaded their export but didn't give a path, look for the newest `data-*.zip` in their Downloads folder, tell them which file you found, and confirm before using it. It holds their private chats.
   - Otherwise run without `--chat`. Don't ask about an export unless step 3 finds no Claude Code history.

3. Scan and build. Pass any other arguments they gave (`--year`, `--name`). Add `--no-open`, because the page opens after step 5. The script prints progress to stderr and the page path to stdout.

   ```bash
   node "<this skill folder>/scripts/wrapped.mjs" --no-open [--chat "<export path>"]
   ```

   - Big histories take a minute or two (about 1 minute for 25 GB). Run it in the background if your harness allows, and tell them it's scanning.
   - `--out <dir>` changes where files go (default `~/claude-wrapped/`). `--year 2025` builds an earlier year.
   - If it exits saying there's no history, they've barely used Claude Code on this computer. If they mostly use the Claude app, walk them through the export: on claude.ai or Claude Desktop, Settings > Privacy > Export data. Anthropic emails a download link that expires after 24 hours and isn't available from the phone apps. On Team and Enterprise plans an owner may have to allow it. Then run again with `--chat`.
   - If it says it couldn't read the export, it still builds from the Claude Code logs when there are any. Tell them what failed.

4. **Write their lines.** Read `claude-wrapped-<year>.json` in the output folder: the totals, `receipts`, `personality` (the fingerprint, below), `clock`, `biggestDay`, `phrases` (short prompts they repeat, with counts), `candidates` (standout prompts by category: `longest`, `night`, `heated`, `polite`, `hype`, `curious`, `pushback`) and `openers` (the first prompt of their busiest sessions, with project and date). Then write `claude-wrapped-<year>.words.json` next to it:

   ```json
   {
     "personality": {
       "tease": "the contradiction in their fingerprint, under 60 characters",
       "name": "The <two words>",
       "tagline": "two short sentences, under 60 characters",
       "receipts": ["3 lines of evidence from their numbers, under 50 characters each"]
     },
     "genres": [ { "name": "2 to 4 words", "share": 0.44, "note": "one short line, top genre only" } ],
     "quips": { "days": "...", "hours": "...", "words": "...", "model": "...", "clock": "...", "bigday": "...", "receipts": "...", "value": "...", "toppct": "..." },
     "roast": ["4 short lines"],
     "toast": ["4 short lines"],
     "prediction": ["3 short lines"],
     "awards": [ { "title": "3 to 4 words", "date": "YYYY-MM-DD", "quote": "their prompt, under 60 characters", "line": "your citation, under 40 characters" } ]
   }
   ```

   How to write each part:
   - **Personality.** `personality.dims` holds four sliders from 0 to 1: `discuss` (direct asks vs real questions), `revisit` (moves on vs circles back), `wide` (one focus vs many areas), `lead` (does it solo vs runs agents). `family` is one of four (Dispatcher, Director, Explorer, Sparring Partner) and `code` is the four letters. Your job is the name: find the tension between their two strongest sliders and name that, not the family. "The Control Tower: you delegate the work, you keep the radar" beats "The Shipper". The tease states the contradiction as a hook before the reveal. Receipts are three facts from their numbers that prove the name.
   - **Genres.** Read `openers` and group them into 4 to 6 genres in their own words (what the work actually was, like "AI photo production" or "Managing up"), not tool categories. Shares are your estimate by prompt volume and add to about 1. Only the top genre gets a `note`.
   - **Quips.** One short line (under 60 characters) under a slide, reacting to that slide's number. Dry beats cute. Skip any slide where you have nothing good.
   - **Roast, toast, prediction.** Arrays of short lines, each under 45 characters, shown one per line. No paragraphs. The roast is a roast: harsh, snarky, built on their real numbers (manners, catchphrases, 4 AM sessions, "try again" counts). It teases habits, never looks, identity, health, money or job security. The toast is specific and earned, not generic praise. The prediction is three playful guesses, each a punchline.
   - **Awards** (3 or 4) quote their own prompts and stay on their private copy only. Pick prompts that are funny or telling. Skip anything with secrets, other people's names, health, money, work-confidential detail, or anything that would embarrass them if a friend saw their screen. Skip prompts that read like a script or a pasted document. Trim quotes to the best part and keep their spelling. If the history is too thin, leave `awards` out. Never invent a quote.
   - Everything except awards and genres also appears in the public copy and on the share card, so it must not quote prompts or name projects, companies, clients, people or products. Numbers and habits only. Genres are dropped from the public copy.
   - Use their real numbers. Specific beats clever. No em-dashes.

5. Rebuild the page with the words (no rescan) and open it:

   ```bash
   node "<this skill folder>/scripts/wrapped.mjs" --render [--public-copy] [same --out/--year as step 3]
   ```

6. Ask once, in one line, whether they want a **public copy**: the same story with personal details removed (prompt text, project and chat names, skill and command names, and the awards). If yes, run step 5 again with `--public-copy`. It writes `claude-wrapped-<year>-public-copy.html` next to the private one. Tell them to share or record that one, not the private copy.

7. Give them a short teaser without spoiling the reveals: their hours, and that a personality, awards and a roast are waiting. Then give the page path and tell them to turn the sound on and tap through. Mention the two buttons at the end:
   - **Blend with a friend:** copy their Blend code, paste a friend's, and get a side-by-side comparison with a compatibility score. The code holds their name, personality and a few totals, never prompts or project names.
   - **Save as video:** "Quick video" is one tap in any browser, phone included: about a minute of the slides with a slow zoom and the music, saved as an MP4. "Full animated recording" (Chrome or Edge on a computer) records every animation; they pick "this tab" when asked.
   - **Share any slide:** the share button at the top of each slide turns it into a 1080x1920 image to post or save. On the private copy, remind them to check the image first.

8. If `coverage.pruned` is true in the JSON, tell them in one line: Claude Code deletes sessions older than 30 days by default, so the Claude Code part of their Wrapped starts on `coverage.codeFirstDay`. Adding `"cleanupPeriodDays": 400` to `~/.claude/settings.json` keeps a full year for next time. Don't change their settings for them unless they ask. If `coverage.partial` is true but `pruned` is false, their history simply starts then; don't blame the cleanup. If they also use the Claude app, a chat export fills in the rest of the year.

## What's in the story

Cover, a one-line intro, first prompt of the year (typed out), days active as twelve little calendars with the longest streak, a guess-the-hours game, hours with Claude, prompts and words (as a shelf of novels), top model reveal, top projects, the Claude app (only with an export), most-played skills, Claude's toolbox, genres (Claude's read of their sessions), languages, a guess-your-peak-time game, the Claude clock, the biggest day, a guess-your-please-count game, the receipts, the Claude Awards, the API-price value of the year, a top-percent estimate, the Claude personality (a four-slider fingerprint, a four-letter code, and a name Claude writes for them), the roast, the toast, the prediction, and the share card with Blend and video buttons. Every slide (except the games) has its own share button.

Slides without data are skipped, and the words slides only appear after step 4. A chat-only Wrapped has no model, skills, tools, languages, value, or top-percent slides, because the export doesn't carry that data.

Controls: tap the right side to go forward, the left side to go back, press and hold to pause. Arrow keys, space, `p` (pause), and `m` (mute) work on desktop. `?mute=1` on the URL starts muted. `?demo=1` shows sample data. `?blend=<code>` opens a Blend comparison directly.

## Privacy

- The scan reads `~/.claude/projects/**.jsonl`, `~/.claude/history.jsonl`, and `~/.claude/stats-cache.json` (or `CLAUDE_CONFIG_DIR` if set), plus the export file they point it at. Nothing leaves the machine.
- The JSON file holds award candidates (snippets of their prompts). It stays local and is never embedded in a page; only the quotes you choose for awards are.
- The private page shows the first prompt of the year, project folder names, skill names, the title of their longest chat and the awards. The public copy removes all of those. The share card never shows prompt text or project names.

## Files

- `scripts/wrapped.mjs`: walks the history, runs the scan on worker threads, merges the chat export, computes the stats and personality, writes the JSON and the pages. `--render` rebuilds pages from the saved JSON and the words file; `--public-copy` also writes the copy with personal details removed.
- `scripts/scan-worker.mjs`: parses Claude Code transcripts (models, tools, skills, slash commands, MCP, languages, use cases, receipts, active time, award candidates).
- `scripts/chat-export.mjs`: reads the claude.ai export (zip, folder, or `conversations.json`) into the same shape.
- `scripts/common.mjs`: the scoring rules both readers share (genres, receipts, word counts).
- `assets/template.html`: the story player, music engine, share card, per-slide images, Blend and both video modes. It inlines html-to-image (MIT) to turn a slide into a picture. The data is inlined into it, so each page is one self-contained file.

## Estimates

- Hours are wall-clock time with Claude actively working or being prompted, with gaps over 10 minutes cut. Parallel sessions and chats are counted once, and the "Claude logged X hours" line shows the summed total.
- Value uses Anthropic list prices per model on Claude Code token counts. Chats add nothing to it, since the export has no token counts. It isn't what a subscriber paid, and the slide says so.
- The top percent comes from a log-normal fit to Anthropic's published Claude Code figure (about $13 per active day on average, under $30 for 90% of users). It's an estimate, and the slide footnote says that too.
- The Blend compatibility score is for fun: how close two people's habits are, plus a bonus for matching code letters.
- The claude.ai export format isn't published. The reader accepts both message shapes seen so far (a `text` field and `content` blocks). If a real export reads as zero chats, check its `conversations.json` against `chat-export.mjs`.
