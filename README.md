# Claude Wrapped

Your year with Claude, told like Spotify Wrapped. Type `/claude-wrapped` and Claude turns your own history into a story you tap through: your hours, your top model, your genres, your biggest day, the receipts, an awards night, a roast, and a personality that Claude names just for you. It comes with its own soundtrack, a share card, a video, and a way to compare yourself with friends.

Everything runs on your computer. Nothing is uploaded.

**[Try the live demo](https://personal-vault-irk.pages.dev/artifacts/claude-wrapped-demo/)** (sample data, sound on) · **[See a Blend](https://personal-vault-irk.pages.dev/artifacts/claude-wrapped-demo/?blend=eyJ2IjoyLCJuIjoiU2FyYSIsInkiOjIwMjYsInBrIjoiZXhwbG9yZXIiLCJwbiI6IlRoZSBOaWdodCBMaWJyYXJpYW4iLCJjIjoiVE1XUyIsImNvbCI6WyIjMDBDMkE4IiwiI0I0RkYzOSJdLCJoIjo0MTIsImQiOjE4OCwicyI6MjMsInByIjo1MTIwLCJwaCI6MjIsIm0iOiJTb25uZXQgNS41IiwiZyI6IlJlc2VhcmNoIHJhYmJpdCBob2xlcyIsInBsIjoxMjAsInR5Ijo0MTAsInciOjMzLCJ0ciI6eyJkaXNjdXNzIjowLjc4LCJyZXZpc2l0IjowLjM1LCJ3aWRlIjowLjcyLCJsZWFkIjowLjIsIm5pZ2h0IjowLjYxfX0)** (the demo user compared with a friend)

![Claude Wrapped: personality, roast, genres, awards and the share card](docs/hero.jpg)

## What you get

About 30 full-screen slides with music that builds as the reveals get bigger. These use sample data from a made-up user, "Alex". Yours shows your own.

| | | | |
|:---:|:---:|:---:|:---:|
| <img src="docs/persona.jpg" width="180" alt="Claude personality"> | <img src="docs/roast.jpg" width="180" alt="The roast"> | <img src="docs/usecases.jpg" width="180" alt="Your genres"> | <img src="docs/awards.jpg" width="180" alt="The Claude Awards"> |
| Your personality, named by Claude | The roast | Your genres | The Claude Awards |
| <img src="docs/hours.jpg" width="180" alt="Hours with Claude"> | <img src="docs/quiz.jpg" width="180" alt="A guessing game"> | <img src="docs/receipts.jpg" width="180" alt="The receipts"> | <img src="docs/chat.jpg" width="180" alt="Claude app chats"> |
| Hours, with a line from Claude | Three guessing games | The receipts | Your Claude app chats |
| <img src="docs/first.jpg" width="180" alt="First prompt of the year"> | <img src="docs/days.jpg" width="180" alt="Days active"> | <img src="docs/bigday.jpg" width="180" alt="Biggest day"> | <img src="docs/prediction.jpg" width="180" alt="Next year, predicted"> |
| Your first prompt | Days active | Your biggest day | Next year, predicted |

Along the way: top model, top projects, most-used skills, Claude's toolbox, languages, your Claude clock, what your year would have cost at API prices, and roughly where you rank.

### Claude writes part of it

The numbers come from a script. The words come from Claude, who reads your stats and your own prompts and writes:

- **Your personality.** Four sliders measure how you work with Claude: direct or discussing, moving on or circling back, focused or wide, solo or running agents. Claude names the result. Not 16 boxes, a name that's yours ("The Showrunner: you don't write the scenes, you cut them").
- **Your genres**, in your words, from what your sessions were actually about.
- **Short lines** under the big numbers.
- **An awards night** built from your own prompts ("Catchphrase of the Year: *make it pop*. Said 38 times. Popped zero.").
- **A roast, a toast and a prediction** for next year.

### Share it

| | | | |
|:---:|:---:|:---:|:---:|
| <img src="docs/card.jpg" width="180" alt="Share card"> | <img src="docs/share.jpg" width="180" alt="Share any slide"> | <img src="docs/video.jpg" width="180" alt="Save as video"> | <img src="docs/blend.jpg" width="180" alt="Claude Blend"> |
| Share card, four colors | Share any slide | Save as video | Blend with a friend |

- **Share card:** a 1080x1920 summary for Stories. It leaves out your prompts and project names.
- **Share any slide:** every slide has a share button that turns it into a 1080x1920 image.
- **Save as video:** one tap makes a one-minute video of your slides with the music, in any browser, phone included. On a computer with Chrome or Edge you can also record the full animated story.
- **Blend:** copy your Blend code, paste a friend's, and get a side-by-side with a compatibility score. The code holds your name, personality and a few totals, never prompts or project names.
- **Public copy:** ask for one and you get a second page with your personal details removed (prompts, project and chat names, skill names, awards, genres). Good for posting the link somewhere public.

## Who it's for

It works best if you use **Claude Code**. Claude Code keeps a detailed log of every session on your computer (models, tools, skills, hours, tokens), and that log makes most of the slides.

If you only use the **Claude app** (claude.ai, Claude Desktop, the phone apps), it still works from your chat export. You get a shorter story: your chats, hours, days, the personality, the receipts, the roast and the rest of Claude's lines, but no model, skills, tools, languages, cost or rank slides, because the export doesn't include that data. The setup is below.

## Install

You need two things:

- **Claude Code**: the terminal app, or the **Code** tab inside the Claude Desktop app. You need a Claude plan that includes Claude Code.
- **Node 18 or newer**: check with `node --version`. If you don't have it, install the LTS version from [nodejs.org](https://nodejs.org). Claude will tell you if it's missing.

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

### Do this once: keep a full year of history

Claude Code deletes sessions older than 30 days by default, which would cut your Wrapped to one month. Add this to `~/.claude/settings.json` (or ask Claude to do it):

```json
{ "cleanupPeriodDays": 400 }
```

It only protects history from now on. Anything already deleted is gone, and the last slide tells you if your story starts later than the year does.

## Run it

Start a new Claude Code chat and type:

```
/claude-wrapped
```

Claude scans your history (a minute or two for big ones), writes its lines, builds the page and opens it in your browser. Turn the sound on and tap through. Tap the right side to go forward, the left side to go back, and hold to pause.

Want a version to post publicly? Say "make me a public copy too".

The page is saved to `~/claude-wrapped/claude-wrapped-<year>.html`. It's one file, so you can open it again any time, or send it to someone.

## Claude app only: setup

If you don't use Claude Code, this takes about 15 minutes, most of it waiting for an email.

1. **Ask for your data.** On claude.ai or in Claude Desktop, go to **Settings > Privacy > Export data**. This can't be done from the phone apps. On Team and Enterprise plans an owner may need to allow it first.
2. **Download the zip.** Anthropic emails you a link. It expires after 24 hours, so download it soon. Don't unzip it.
3. **Open Claude Code without a terminal.** Install [Claude Desktop](https://claude.ai/download), sign in, and switch to the **Code** tab. Pick any folder when it asks (your home folder is fine).
4. **Install Node** from [nodejs.org](https://nodejs.org) if you don't have it (the LTS version, default options).
5. **Install the skill** by pasting this into the Code tab:

   ```
   Install the skill from https://github.com/nourbuilds/claude-wrapped into my ~/.claude/skills/claude-wrapped folder
   ```

6. **Run it** with your export:

   ```
   /claude-wrapped use my export at ~/Downloads/data-2026-12-01.zip
   ```

   Use your zip's real name. If you just say "use my export", Claude looks for the newest one in your Downloads folder and asks before using it.

Use both Claude Code and the app? Do steps 1 and 2, then run step 6 in Claude Code. Your chats are added to the same story, with their own "In the Claude app" slide.

## Run it without Claude

The script works on its own; you just don't get the parts Claude writes:

```bash
node ~/.claude/skills/claude-wrapped/scripts/wrapped.mjs
```

| Option | What it does |
|---|---|
| `--chat <export zip>` | Adds your Claude app chats |
| `--year 2025` | Builds an earlier year |
| `--name Alex` | The name on the story and card |
| `--out <folder>` | Where the files go (default `~/claude-wrapped/`) |
| `--public-copy` | Also writes the copy with personal details removed |
| `--render` | Rebuilds the pages from the saved scan and Claude's lines, without rescanning |
| `--no-open` | Doesn't open the browser |

On the page: `?mute=1` starts muted, `?demo=1` shows the sample data, `?blend=<code>` opens a Blend.

## Privacy

- Everything runs on your computer. The scan reads `~/.claude/projects/`, `~/.claude/history.jsonl` and `~/.claude/stats-cache.json`, plus the export you point it at. Nothing is sent anywhere, apart from Claude reading the stats file to write its lines, inside your own Claude Code session.
- Your private page shows your first prompt of the year, project folder names, skill names, your longest chat's title, your genres and the awards (quotes of your own prompts). Check it before you send it to someone.
- The public copy, the share card and Blend codes leave all of those out.
- Prompts that look like keys or passwords are skipped when the awards are picked.

## Troubleshooting

- **"No history found":** you've barely used Claude Code on this computer. Add your Claude app export (see above).
- **The story starts in the middle of the year:** Claude Code's 30-day cleanup deleted the older sessions before you changed the setting. Next year will be complete.
- **My export reads as zero chats:** the export format isn't published and can change. Open an issue with what the script printed, not your chats.
- **The video button says it needs Chrome:** that's the full recording. The quick video works in any browser.

## Credits and license

Made by [Nour Eldin Zoghly](https://github.com/nourbuilds).

Built on [claude-wrapped](https://github.com/nateherkai/claude-wrapped) by Nate Herk, which made the original scanner, story player and design. This version adds the Claude-written lines, the awards, the new personality, the guessing games, Blend, slide sharing, video, the public copy and a new soundtrack.

An unofficial fan project, not affiliated with Anthropic or Spotify.

MIT. See [LICENSE](LICENSE). Slide images use [html-to-image](https://github.com/bubkoo/html-to-image) (MIT), inlined in the page.
