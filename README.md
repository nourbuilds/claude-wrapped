# Claude Wrapped

Your year with Claude, told like Spotify Wrapped. Type `/claude-wrapped` in Claude Code, and it turns the history already on your computer into a story: your hours, top model, most-played skills, your biggest day, the receipts, and your Claude personality, with its own music and a share card at the end.

An unofficial fan project, not affiliated with Anthropic or Spotify.

![Claude Wrapped slides: cover, hours, top model, receipts, personality, and the share card](docs/hero.jpg)

## What you'll get

Up to 29 full-screen slides you tap through like a story, with a soundtrack that builds as the reveals get bigger. These screenshots use sample data from a made-up user, so yours will show your own numbers.

| | | | |
|:---:|:---:|:---:|:---:|
| <img src="docs/cover.jpg" width="180" alt="Cover slide"> | <img src="docs/first-prompt.jpg" width="180" alt="Your first prompt of the year"> | <img src="docs/days.jpg" width="180" alt="Days active as twelve calendars"> | <img src="docs/hours.jpg" width="180" alt="Hours with Claude"> |
| Cover | First prompt | Days active | Hours (after a quiz) |
| <img src="docs/top-model.jpg" width="180" alt="Top model reveal"> | <img src="docs/skills.jpg" width="180" alt="Most-played skills"> | <img src="docs/receipts.jpg" width="180" alt="The receipts"> | <img src="docs/personality.jpg" width="180" alt="Claude personality"> |
| Top model | Top skills | The receipts | Your personality |

Along the way it also covers your top projects, Claude's toolbox, your genres, languages, your Claude clock, your biggest day, what your year would have cost at API prices, and roughly where you rank.

Claude writes part of it for you: your personality name, your genres, short reactions under the big numbers, an awards night built from your own prompts, a roast, a toast and a prediction for next year. Three guessing games keep you tapping.

At the end:

- **Blend:** swap a short code with a friend and get a side-by-side comparison with a compatibility score. The code carries your name, personality and a few totals, never prompts or project names.
- **Share any slide:** every slide has a share button that turns it into a 1080x1920 image for Stories.
- **Save as video:** one tap makes a one-minute video of your slides with the music, in any browser, phone included. On a computer with Chrome or Edge you can also record the full animated story.
- **Public copy:** an optional second page with your personal details removed (prompts, project and chat names, skill names, awards), for sharing or screen recording.

At the end you get a 1080x1920 share card in four colors. It leaves out your prompts and project names, so it's safe to post.

| | | | |
|:---:|:---:|:---:|:---:|
| <img src="docs/card-1.jpg" width="180" alt="Share card, orange"> | <img src="docs/card-2.jpg" width="180" alt="Share card, purple"> | <img src="docs/card-3.jpg" width="180" alt="Share card, dark"> | <img src="docs/card-4.jpg" width="180" alt="Share card, pink"> |

## Who it's for

It works best for **Claude Code users**. Claude Code keeps a detailed log of every session on your computer (models, tools, skills, hours, tokens), and that log is what makes most of the slides.

If you only use the Claude app (claude.ai, Desktop, phone), it still works, with a shorter story. See "Only use the Claude app?" below.

## Install

You need [Claude Code](https://claude.com/claude-code) (the terminal app, or the Code tab in Claude Desktop) and Node 18 or newer (`node --version`; get it at [nodejs.org](https://nodejs.org)).

**Easiest:** open Claude Code and paste this:

```
Install the skill from https://github.com/nourbuilds/claude-wrapped into my ~/.claude/skills/claude-wrapped folder
```

**Or do it yourself:**

Mac or Linux:

```bash
git clone https://github.com/nourbuilds/claude-wrapped ~/.claude/skills/claude-wrapped
```

Windows (PowerShell):

```powershell
git clone https://github.com/nourbuilds/claude-wrapped "$env:USERPROFILE\.claude\skills\claude-wrapped"
```

### Recommended setting (do this first)

Claude Code deletes sessions older than 30 days by default, which would cut your Wrapped to one month. To keep a whole year, add this to `~/.claude/settings.json`:

```json
{ "cleanupPeriodDays": 400 }
```

It only protects history from now on; anything already deleted is gone. If your Wrapped starts later than you expected, the last slide tells you why.

## Run

Start a new Claude Code chat and type:

```
/claude-wrapped
```

Claude scans your history, builds the page, and opens it in your browser. Turn the sound on and tap through. At the end, pick a color and save your card.

You can also run it without Claude:

```bash
node ~/.claude/skills/claude-wrapped/scripts/wrapped.mjs
```

Options: `--year 2025`, `--name Alex`, `--chat <export zip>`, `--out <folder>`, `--no-open`, `--public-copy`. Run without Claude, you get everything except the parts Claude writes.

The page is saved to `~/claude-wrapped/claude-wrapped-<year>.html`. It's one file, so you can open it again any time.

## Only use the Claude app?

Your Claude Code history is on your computer, but your Claude app chats live on claude.ai. To add them:

1. On claude.ai or Claude Desktop, go to Settings > Privacy and click "Export data". It can't be done from the phone apps.
2. Anthropic emails you a download link. Download the zip right away, because the link expires after 24 hours.
3. Run `/claude-wrapped` and tell Claude where the zip is, for example "use my export at ~/Downloads/data-2026-12-01.zip".

You don't need to unzip it. On Team and Enterprise plans an owner may need to allow exports first.

No terminal? Open Claude Desktop, switch to the **Code** tab, install the skill there, and run `/claude-wrapped` with the zip. A chat-only Wrapped has no model, skills, tools, languages, value or rank slides, because the export doesn't carry that data.

The export format isn't published, so if your export reads as zero chats, the script prints what it found. Please open an issue with that output (not your chats).

## Privacy

Everything runs on your computer and nothing is uploaded. Your private page shows your first prompt of the year, project folder names, your longest chat's title and the awards (quotes of your own prompts). The public copy and the share card leave all of those out.

## Credits and license

Built on [claude-wrapped](https://github.com/nateherkai/claude-wrapped) by Nate Herk, which made the scanner, the story player and the original design. This version adds the Claude-written lines, awards, the new personality, Blend, video export, the public copy and a new soundtrack.

MIT. See `LICENSE`. Slide images use [html-to-image](https://github.com/bubkoo/html-to-image) (MIT), inlined in the page.
