#!/usr/bin/env node
// Claude Wrapped: reads your local Claude Code history and builds a
// Wrapped-style story page. Everything stays on this computer.
//
//   node wrapped.mjs [--year 2026] [--name Alex] [--chat <claude.ai export .zip or folder>] [--out <dir>] [--no-open]
//
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { execSync, spawn } from 'node:child_process';
import { scanChatExport } from './chat-export.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SKILL = path.resolve(HERE, '..');

// ---------- args ----------
const argv = process.argv.slice(2);
const arg = (name, def) => { const i = argv.indexOf('--' + name); return i === -1 ? def : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const YEAR = Number(arg('year', new Date().getFullYear()));
const OPEN = !argv.includes('--no-open');
const CHAT = (v => (v && v !== true ? String(v) : null))(arg('chat', null));
const OUT_DIR = path.resolve(String(arg('out', path.join(os.homedir(), 'claude-wrapped'))));
const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
const log = (...a) => process.stderr.write(a.join(' ') + '\n');
const RENDER_ONLY = argv.includes('--render');     // rebuild the page from the saved JSON (after Claude writes its words)
const PUBLIC_COPY = argv.includes('--public-copy'); // also write a copy with personal details removed

if (RENDER_ONLY) {
  const jp = path.join(OUT_DIR, `claude-wrapped-${YEAR}.json`);
  if (!fs.existsSync(jp)) { log(`No ${jp} yet. Run without --render first.`); process.exit(2); }
  const written = renderAll(JSON.parse(fs.readFileSync(jp, 'utf8')));
  for (const p of written) console.log(p);
  openPage(written[0]);
  process.exit(0);
}

// ---------- find transcripts ----------
const projectsDir = path.join(CLAUDE_DIR, 'projects');
if (!fs.existsSync(projectsDir) && !CHAT) {
  log(`No Claude Code history found at ${projectsDir}. Run some Claude Code sessions first, or pass --chat <your claude.ai export zip>.`);
  process.exit(2);
}
let oldestMtime = Date.now();
function walk(dir, out) {
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.jsonl')) {
      try { const st = fs.statSync(p); oldestMtime = Math.min(oldestMtime, st.mtimeMs); if (new Date(st.mtimeMs).getFullYear() >= YEAR) out.push({ p, size: st.size }); } catch {}
    }
  }
  return out;
}
const groups = [];
for (const d of (fs.existsSync(projectsDir) ? fs.readdirSync(projectsDir, { withFileTypes: true }) : [])) {
  if (!d.isDirectory()) continue;
  const files = walk(path.join(projectsDir, d.name), []);
  if (files.length) groups.push({ files, size: files.reduce((a, f) => a + f.size, 0) });
}
const totalFiles = groups.reduce((a, g) => a + g.files.length, 0);
const totalBytes = groups.reduce((a, g) => a + g.size, 0);
if (totalFiles) log(`Claude Wrapped ${YEAR}: reading ${totalFiles} session files (${(totalBytes / 1e9).toFixed(2)} GB) from ${projectsDir}`);
const noHistory = () => {
  log(`\nNo Claude Code sessions from ${YEAR} were found on this computer, so there's nothing to wrap yet.`);
  log(`Use Claude Code for a few days and run this again. Older years: add --year ${YEAR - 1}. Claude app user? Export your data from claude.ai (Settings > Privacy > Export data) and add --chat <the zip>.`);
  process.exit(2);
};
if (!totalFiles && !CHAT) noHistory();

// ---------- scan in parallel (one project folder never splits across workers) ----------
const nWorkers = Math.max(1, Math.min(8, (os.cpus()?.length || 2) - 1, groups.length));
const buckets = Array.from({ length: nWorkers }, () => ({ files: [], size: 0 }));
groups.sort((a, b) => b.size - a.size);
for (const g of groups) { const b = buckets.reduce((m, x) => (x.size < m.size ? x : m)); b.files.push(...g.files.map(f => f.p)); b.size += g.size; }

const t0 = Date.now();
let doneFiles = 0, lastPct = 0;
const wall = new Uint8Array(367 * 1440);
const parts = await Promise.all(buckets.filter(b => b.files.length).map(b => new Promise((resolve, reject) => {
  const w = new Worker(path.join(HERE, 'scan-worker.mjs'), { workerData: { files: b.files, year: YEAR } });
  w.on('message', m => {
    if (m.progress) {
      doneFiles++;
      const pct = Math.floor((doneFiles / totalFiles) * 10) * 10;
      if (pct > lastPct) { lastPct = pct; log(`  ${pct}%`); }
    } else if (m.done) { for (let i = 0; i < wall.length; i++) wall[i] |= m.minuteMap[i]; resolve(m.done); }
  });
  w.on('error', reject);
})));
if (totalFiles) log(`  scanned in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

// ---------- merge ----------
function mergeAgg(acc, p) {
  for (const [k, v] of Object.entries(p)) {
    if (typeof v === 'number') acc[k] = (acc[k] || 0) + v;
    else if (Array.isArray(v) && k === 'sessions') acc[k] = (acc[k] || []).concat(v);
    else if (Array.isArray(v)) acc[k] = (acc[k] || new Array(v.length).fill(0)).map((x, i) => x + v[i]);
    else if (k === 'candidates') {
      acc[k] ||= {};
      for (const [cat, list] of Object.entries(v || {})) acc[k][cat] = (acc[k][cat] || []).concat(list).sort((a, b) => b.score - a.score).slice(0, 5);
    }
    else if (k === 'phrases') { acc[k] ||= {}; for (const [ph, n] of Object.entries(v || {})) acc[k][ph] = (acc[k][ph] || 0) + n; }
    else if (k === 'firstPrompt') { if (v && (!acc[k] || v.ts < acc[k].ts)) acc[k] = v; }
    else if (k === 'longestPrompt') { if (v && (!acc[k] || v.words > acc[k].words)) acc[k] = v; }
    else if (v && typeof v === 'object') {
      acc[k] ||= {};
      for (const [kk, vv] of Object.entries(v)) {
        if (typeof vv === 'number') acc[k][kk] = (acc[k][kk] || 0) + vv;
        else { const t = (acc[k][kk] ||= {}); for (const [a, b] of Object.entries(vv)) t[a] = (t[a] || 0) + b; }
      }
    }
  }
  return acc;
}
const A = parts.reduce(mergeAgg, {});
A.hours ||= new Array(24).fill(0); A.weekdays ||= new Array(7).fill(0);
A.prompts ||= 0; A.sessions ||= []; A.days ||= {}; A.models ||= {};

// ---------- older activity Claude Code keeps outside transcripts ----------
// history.jsonl (typed prompts) and stats-cache.json (/stats daily totals) often reach further back.
const pad = n => (n < 10 ? '0' + n : '' + n);
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const transcriptDays = new Set(Object.keys(A.days).filter(k => A.days[k].prompts || A.days[k].msgs));
let extraDays = 0, extraPrompts = 0;
try {
  const lines = fs.readFileSync(path.join(CLAUDE_DIR, 'history.jsonl'), 'utf8').split('\n');
  for (const l of lines) {
    if (!l) continue;
    let o; try { o = JSON.parse(l); } catch { continue; }
    const d = new Date(o.timestamp);
    if (d.getFullYear() !== YEAR) continue;
    const k = dayKey(d);
    if (transcriptDays.has(k)) continue;
    const t = String(o.display || '').trim();
    if (!t) continue;
    const dd = (A.days[k] ||= { prompts: 0, msgs: 0, minutes: 0, tokens: 0, sessions: 0, history: true });
    dd.prompts++; A.prompts++; extraPrompts++;
    A.hours[d.getHours()]++; A.weekdays[d.getDay()]++;
    if (!A.firstPrompt || d.getTime() < A.firstPrompt.ts) A.firstPrompt = { ts: d.getTime(), text: t.replace(/\s+/g, ' ').slice(0, 160), project: o.project ? path.basename(o.project) : null };
  }
} catch {}
try {
  const sc = JSON.parse(fs.readFileSync(path.join(CLAUDE_DIR, 'stats-cache.json'), 'utf8'));
  for (const a of sc.dailyActivity || []) {
    if (!a.date?.startsWith(String(YEAR)) || transcriptDays.has(a.date)) continue;
    const dd = (A.days[a.date] ||= { prompts: 0, msgs: 0, minutes: 0, tokens: 0, sessions: 0, history: true });
    if (!dd.sessions && a.sessionCount) { dd.sessions = a.sessionCount; A.extraSessions = (A.extraSessions || 0) + a.sessionCount; }
    if (!dd.msgs && a.messageCount) dd.msgs = Math.round(a.messageCount / 2);
  }
} catch {}
for (const k of Object.keys(A.days)) if (!transcriptDays.has(k)) extraDays++;
// Claude Code coverage, before chats fill in the rest of the year.
const codeDayKeys = Object.keys(A.days).filter(k => A.days[k].prompts || A.days[k].msgs).sort();

// ---------- claude.ai chat export (optional) ----------
let chat = null;
if (CHAT) {
  try {
    const t1 = Date.now();
    const r = scanChatExport(CHAT, YEAR);
    if (!r.chat.conversations) {
      // The file was read but nothing in it was usable: say why instead of building an empty chat slide.
      const sn = r.seen, yrs = Object.keys(sn.years).sort().reverse();
      if (!sn.conversations) log(`\nThe chat export has no conversations in it.`);
      else if (!sn.inYear && yrs.length) log(`\nThe chat export has ${sn.conversations.toLocaleString()} chats, but none from ${YEAR}. It has chats from ${yrs.join(', ')}. Try --year ${yrs[0]}.`);
      else {
        log(`\nThe chat export has ${sn.conversations.toLocaleString()} chats and ${sn.messages.toLocaleString()} messages, but none could be read as your prompts. The export format may have changed.`);
        log(`  chat fields: ${(sn.convKeys || []).join(', ') || 'none'}`);
        log(`  message fields: ${(sn.msgKeys || []).join(', ') || 'none'}`);
      }
      throw new Error('nothing to add from it');
    }
    mergeAgg(A, r.agg);
    for (let i = 0; i < wall.length; i++) wall[i] |= r.minuteMap[i];
    chat = r.chat;
    log(`  chat export: ${chat.conversations.toLocaleString()} chats from ${YEAR} read in ${((Date.now() - t1) / 1000).toFixed(1)}s`);
  } catch (e) {
    log(`\nCouldn't read the chat export: ${e.message}`);
    if (!totalFiles) process.exit(2);
    log('Continuing with your Claude Code history only.');
  }
}
if (!A.prompts) noHistory();

// ---------- models & value ----------
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function prettyModel(id) {
  const s = id.replace(/^claude-/, '').replace(/-\d{8}$/, '').replace(/\[.*\]$/, '');
  let m = s.match(/^(opus|sonnet|haiku|fable|mythos)-(\d+)(?:-(\d{1,2}))?(?:-|$)/);
  if (m) return { family: m[1], ver: Number(m[2] + '.' + (m[3] || 0)), name: `${cap(m[1])} ${m[2]}${m[3] ? '.' + m[3] : ''}` };
  m = s.match(/^(\d+)(?:-(\d))?-(opus|sonnet|haiku)/);
  if (m) return { family: m[3], ver: Number(m[1] + '.' + (m[2] || 0)), name: `${cap(m[3])} ${m[1]}${m[2] ? '.' + m[2] : ''}` };
  return { family: 'other', ver: 0, name: id };
}
// USD per million tokens: [input, output, cache read]. Cache writes are billed at 1.25x input.
function price(family, v) {
  switch (family) {
    case 'fable': case 'mythos': return v >= 5.2 ? [8, 40, 0.2] : v >= 5.1 ? [10, 50, 0.25] : [10, 50, 1];
    case 'opus': return v >= 5.5 ? [4, 20, 0.2] : v >= 4.5 ? [5, 25, 0.5] : [15, 75, 1.5];
    case 'sonnet': return v >= 5.5 ? [2, 10, 0.1] : v >= 5 ? [2, 10, 0.2] : [3, 15, 0.3];
    case 'haiku': return v >= 5.5 ? [0.1, 0.5, 0.01] : v >= 4.5 ? [1, 5, 0.1] : v >= 3.5 ? [0.8, 4, 0.08] : [0.25, 1.25, 0.03];
    default: return [3, 15, 0.3];
  }
}
const modelRows = {};
let usd = 0, tokIn = 0, tokOut = 0, tokCR = 0, tokCW = 0;
for (const [id, m] of Object.entries(A.models)) {
  const pm = prettyModel(id);
  const [pi, po, pr] = price(pm.family, pm.ver);
  const cost = (m.input * pi + m.output * po + m.cacheRead * pr + m.cacheWrite * pi * 1.25) / 1e6;
  usd += cost; tokIn += m.input; tokOut += m.output; tokCR += m.cacheRead; tokCW += m.cacheWrite;
  const r = (modelRows[pm.name] ||= { name: pm.name, family: pm.family, msgs: 0, tokens: 0, output: 0, usd: 0 });
  r.msgs += m.msgs; r.tokens += m.input + m.output + m.cacheRead + m.cacheWrite; r.output += m.output; r.usd += cost;
}
const totalMsgs = Object.values(modelRows).reduce((a, r) => a + r.msgs, 0) || 1;
const models = Object.values(modelRows).sort((a, b) => b.msgs - a.msgs)
  .map(r => ({ ...r, share: r.msgs / totalMsgs, usd: Math.round(r.usd) }));

// ---------- days, streaks, time ----------
const activeDayKeys = Object.keys(A.days).filter(k => A.days[k].prompts || A.days[k].msgs).sort();
let longest = 0, run = 0, prev = null, longestEnd = null;
for (const k of activeDayKeys) {
  const d = new Date(k + 'T12:00:00');
  run = prev && Math.round((d - prev) / 864e5) === 1 ? run + 1 : 1;
  if (run > longest) { longest = run; longestEnd = k; }
  prev = d;
}
const activeMinutes = A.sessions.reduce((a, s) => a + s.activeMin, 0); // Claude-time, parallel sessions add up
let wallMinutes = 0; const wallByDay = {};
const Y0 = new Date(YEAR, 0, 1).getTime();
for (let i = 0; i < wall.length; i++) if (wall[i]) { wallMinutes++; const k = dayKey(new Date(Y0 + i * 60000)); wallByDay[k] = (wallByDay[k] || 0) + 1; }
const tokenDays = activeDayKeys.filter(k => A.days[k].tokens > 0).length || 1;
const biggest = activeDayKeys.reduce((b, k) => (!b || A.days[k].prompts > A.days[b].prompts ? k : b), null);
const sessionsMain = A.sessions.filter(s => s.prompts > 0);
const longestSession = sessionsMain.reduce((b, s) => (!b || s.activeMin > b.activeMin ? s : b), null);
const sortedLens = sessionsMain.map(s => s.activeMin).sort((a, b) => a - b);
const medianSession = sortedLens.length ? sortedLens[Math.floor(sortedLens.length / 2)] : 0;

// ---------- projects, use cases, tools ----------
const projMap = {};
for (const s of sessionsMain) {
  const name = s.project || 'unknown';
  const p = (projMap[name] ||= { name, minutes: 0, sessions: 0, prompts: 0 });
  p.minutes += s.activeMin; p.sessions++; p.prompts += s.prompts;
}
const projects = Object.values(projMap).sort((a, b) => b.minutes - a.minutes || b.prompts - a.prompts);
const caseMap = {};
for (const s of sessionsMain) { const c = (caseMap[s.cat] ||= { name: s.cat, sessions: 0, prompts: 0 }); c.sessions++; c.prompts += s.prompts; }
const caseTotal = sessionsMain.reduce((a, s) => a + s.prompts, 0) || 1;
const useCases = Object.values(caseMap).sort((a, b) => b.prompts - a.prompts).map(c => ({ ...c, share: c.prompts / caseTotal }));
const top = (o, n = 10) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([name, count]) => ({ name, count }));
const toolTotal = Object.values(A.tools || {}).reduce((a, b) => a + b, 0);
const langTotal = Object.values(A.langs || {}).reduce((a, b) => a + b, 0) || 1;
const langs = top(A.langs, 8).map(l => ({ ...l, share: l.count / langTotal }));

// ---------- percentile (estimate) ----------
// Benchmark: Anthropic's Claude Code cost docs say the average is about $13 per developer per
// active day, under $30 for 90% of users. Modeled as a log-normal with median $8.33, sigma 1.0.
function phi(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
const perDay = usd / tokenDays;
const topRaw = perDay > 0 ? (1 - phi((Math.log(perDay) - Math.log(8.33)) / 1.0)) * 100 : 100;
const BUCKETS = [0.01, 0.1, 0.5, 1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50];
const topPct = BUCKETS.find(b => topRaw <= b) ?? null;

// ---------- personality ----------
// A fingerprint of how you work WITH Claude, not how much you use it (volume saturates for heavy users).
// Two main axes pick the family; two more add colour. Thresholds are this tool's conventions, not population norms.
// Claude can then name the result (words.personality) from these numbers and the evidence.
const clamp = x => Math.max(0, Math.min(1, x));
const Pn = Math.max(1, A.prompts);
const exploreShare = (A.explore || 0) / Pn;                                          // real questions / thinking out loud
const revisitShare = ((A.revisit || 0) + (A.pushback || 0) + (A.interrupts || 0)) / Pn; // re-runs, checks, pushback, Esc
const humanSessions = sessionsMain.filter(s => s.entry !== 'claude.ai' && s.opener); // sessions a person opened (not scripted workers)
const leadShare = humanSessions.length ? humanSessions.filter(s => s.sub > 0).length / humanSessions.length : 0; // sessions that ran a team
const promptTotal = sessionsMain.reduce((a, s) => a + s.prompts, 0) || 1;
const top2Share = projects.slice(0, 2).reduce((a, p) => a + p.prompts, 0) / promptTotal;
const hoursTotal = A.hours.reduce((a, b) => a + b, 0) || 1;
const share = (from, to) => { let n = 0; for (let h = from; h !== to; h = (h + 1) % 24) n += A.hours[h]; return n / hoursTotal; };
const sessionsN = Math.max(1, sessionsMain.length);
const activeDaysN = Math.max(1, activeDayKeys.length);
const dims = [
  { key: 'discuss', left: 'Direct', right: 'Discuss', value: clamp((exploreShare - 0.1) / 0.4), raw: exploreShare },
  { key: 'revisit', left: 'Move on', right: 'Circle back', value: clamp((revisitShare - 0.01) / 0.08), raw: revisitShare },
  { key: 'wide', left: 'Focused', right: 'Wide', value: clamp((1 - top2Share - 0.1) / 0.6), raw: 1 - top2Share },
  { key: 'lead', left: 'Solo', right: 'Team lead', value: clamp(leadShare / 0.4), raw: leadShare },
];
const right = k => dims.find(d => d.key === k).value >= 0.5;
const FAMILIES = {
  'direct-move': { key: 'dispatcher', family: 'Dispatcher', name: 'The Dispatcher', tagline: 'Clear orders. Next.', colors: ['#FF3D71', '#FFC93C'],
    desc: 'You tell Claude what you want and move on to the next thing. Fast, clear, rarely second-guessing.' },
  'direct-back': { key: 'director', family: 'Director', name: 'The Director', tagline: 'You hand it over. Then you check the take.', colors: ['#FF6B35', '#FFD23F'],
    desc: 'You give clear direction, then come back to check, push and ask for another take until it is right.' },
  'discuss-move': { key: 'explorer', family: 'Explorer', name: 'The Explorer', tagline: 'You think out loud. Claude thinks back.', colors: ['#00C2A8', '#B4FF39'],
    desc: 'You use Claude to think: questions, what-ifs and comparisons, then you take the idea and run.' },
  'discuss-back': { key: 'sparring', family: 'Sparring Partner', name: 'The Sparring Partner', tagline: 'Every answer has to survive you.', colors: ['#5B2EFF', '#00E5FF'],
    desc: 'You question, push back and question again. Claude earns every answer it gives you.' },
};
const fam = FAMILIES[`${right('discuss') ? 'discuss' : 'direct'}-${right('revisit') ? 'back' : 'move'}`];
const code = [right('discuss') ? 'T' : 'D', right('revisit') ? 'C' : 'M', right('wide') ? 'W' : 'F', right('lead') ? 'L' : 'S'].join('');
const codeLegend = { D: 'Direct', T: 'Talker', M: 'Moves on', C: 'Circles back', F: 'Focused', W: 'Wide', S: 'Solo', L: 'Team lead' };
const nightShare = share(21, 4), earlyShare = share(5, 10);
const persona = fam;
// Evidence Claude can use when it names the personality (kept in the local JSON; harmless numbers only).
const personaEvidence = {
  prompts: A.prompts || 0, exploreShare: Math.round(exploreShare * 1000) / 1000, revisitShare: Math.round(revisitShare * 1000) / 1000,
  leadShare: Math.round(leadShare * 1000) / 1000, top2ProjectShare: Math.round(top2Share * 1000) / 1000, nightShare: Math.round(nightShare * 1000) / 1000,
  earlyShare: Math.round(earlyShare * 1000) / 1000, subagents: A.subagentsSpawned || 0, sessionsPerDay: Math.round(sessionsN / activeDaysN * 10) / 10,
  questions: A.questions || 0, tryAgain: (A.phrases || {})['try again'] || 0, please: A.please || 0, thanks: A.thanks || 0,
};

// ---------- name ----------
let name = arg('name', null);
if (!name || name === true) {
  try { name = execSync('git config --global user.name', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim().split(/\s+/)[0]; } catch {}
  if (!name) { try { name = os.userInfo().username; } catch { name = 'You'; } }
  name = cap(String(name));
}

// ---------- assemble ----------
const heat = {};
for (const k of activeDayKeys) heat[k] = A.days[k].prompts || Math.max(1, Math.round((A.days[k].msgs || 0) / 4));
const peakHour = A.hours.indexOf(Math.max(...A.hours));
const fmtHour = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
const clockLabel = peakHour >= 21 || peakHour < 4 ? 'Night Owl' : peakHour < 10 ? 'Early Bird' : peakHour < 13 ? 'Morning Builder' : peakHour < 18 ? 'Afternoon Grinder' : 'Evening Shipper';
const firstDay = activeDayKeys[0] || null;
const yearStart = `${YEAR}-01-01`;
const codeFirstDay = codeDayKeys[0] || null;
const coverageGap = codeFirstDay ? Math.round((new Date(codeFirstDay) - new Date(yearStart)) / 864e5) : 0;

const data = {
  version: 1, year: YEAR, name, generatedAt: new Date().toISOString(),
  // pruned: the oldest session file on disk is only about a month old, which is what Claude Code's 30-day cleanup leaves behind.
  // If older files are still there, a late start just means that's when this person started, so we don't blame the cleanup.
  coverage: { firstDay, lastDay: activeDayKeys.at(-1) || null, codeFirstDay, partial: coverageGap > 20, pruned: coverageGap > 20 && totalFiles > 0 && (Date.now() - oldestMtime) / 864e5 < 40, fromHistoryDays: extraDays, files: totalFiles, chat: !!chat },
  totals: {
    sessions: sessionsMain.length + (A.extraSessions || 0), prompts: A.prompts || 0, replies: A.assistantTurns || 0,
    activeHours: Math.round(wallMinutes / 60), minutes: Math.round(wallMinutes), claudeHours: Math.round(activeMinutes / 60), activeDays: activeDayKeys.length, longestStreak: longest, streakEnd: longestEnd,
    tokens: tokIn + tokOut + tokCR + tokCW, input: tokIn, output: tokOut, cacheRead: tokCR, cacheWrite: tokCW,
    claudeWords: A.claudeWords || 0, promptWords: A.promptWords || 0, linesWritten: A.linesWritten || 0,
    filesTouched: A.filesTouched || 0, subagents: A.subagentsSpawned || 0, commits: A.gitCommits || 0, pushes: A.gitPushes || 0,
    webSearches: A.webSearches || 0, webFetches: A.webFetches || 0, toolCalls: toolTotal, projects: projects.length,
    versions: Object.keys(A.versions || {}).length, medianSessionMin: medianSession,
    chats: chat?.conversations || 0, codeSessions: sessionsMain.filter(s => s.entry !== 'claude.ai').length,
  },
  chat,
  value: { usd: Math.round(usd), perActiveDay: Math.round(perDay * 100) / 100, topPct, benchmark: 'Anthropic: about $13 per developer per active day, under $30 for 90% of users' },
  models: models.slice(0, 6),
  projects: projects.slice(0, 5).map(p => ({ name: p.name, hours: Math.round(p.minutes / 6) / 10, sessions: p.sessions, prompts: p.prompts })),
  skills: top(A.skills, 5), slash: top(A.slash, 5), tools: top(A.tools, 8),
  mcp: top(Object.fromEntries(Object.entries(A.mcp || {}).filter(([k]) => !/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(k))), 5), agentTypes: top(A.agentTypes, 5),
  langs, useCases: useCases.slice(0, 8),
  clock: { hours: A.hours, peakHour, peakLabel: fmtHour(peakHour), label: clockLabel }, weekdays: A.weekdays,
  heat,
  biggestDay: biggest ? { date: biggest, prompts: A.days[biggest].prompts, hours: Math.round((wallByDay[biggest] || 0) / 6) / 10, claudeHours: Math.round(A.days[biggest].minutes / 6) / 10, sessions: A.days[biggest].sessions } : null,
  longestSession: longestSession ? { project: longestSession.project, minutes: longestSession.activeMin, date: dayKey(new Date(longestSession.start)), prompts: longestSession.prompts } : null,
  receipts: {
    absolutelyRight: A.absolutelyRight || 0, greatQuestion: A.greatQuestion || 0, please: A.please || 0, thanks: A.thanks || 0,
    sorry: A.sorry || 0, swears: A.swears || 0, pushback: A.pushback || 0, interrupts: A.interrupts || 0, allCaps: A.allCaps || 0,
    questions: A.questions || 0, wow: A.wow || 0,
  },
  firstPrompt: A.firstPrompt ? { date: dayKey(new Date(A.firstPrompt.ts)), text: A.firstPrompt.text, project: A.firstPrompt.project } : null,
  entrypoints: A.entrypoints || {},
  // Local only: raw material for Claude's awards. Stripped before anything is embedded in a page.
  // Openers of the sessions that carried the most prompts, plus a spread of the rest: Claude reads these to name the genres.
  openers: (() => { const w = sessionsMain.filter(s => s.opener); const byP = [...w].sort((a, b) => b.prompts - a.prompts);
    const pick = byP.slice(0, 220).concat(byP.slice(220).filter((_, i, arr) => i % Math.max(1, Math.ceil(arr.length / 180)) === 0));
    return pick.map(s => ({ t: s.opener, p: s.prompts, d: dayKey(new Date(s.start)), proj: s.project })); })(),
  openerTotals: { sessions: sessionsMain.length, withOpener: sessionsMain.filter(s => s.opener).length, prompts: sessionsMain.reduce((a, s) => a + s.prompts, 0) },
  candidates: A.candidates || {},
  phrases: Object.fromEntries(Object.entries(A.phrases || {}).sort((a, b) => b[1] - a[1]).slice(0, 25)),
  personality: { key: fam.key, family: fam.family, name: fam.name, tagline: fam.tagline, desc: fam.desc, colors: fam.colors,
    code, legend: code.split('').map(c => ({ letter: c, word: codeLegend[c] })),
    dims: dims.map(d => ({ key: d.key, left: d.left, right: d.right, value: Math.round(d.value * 100) / 100 })),
    vector: Object.fromEntries(dims.map(d => [d.key, Math.round(d.value * 100) / 100]).concat([['night', Math.round(nightShare * 100) / 100]])),
    evidence: personaEvidence },
};

// ---------- render ----------
fs.mkdirSync(OUT_DIR, { recursive: true });
const jsonPath = path.join(OUT_DIR, `claude-wrapped-${YEAR}.json`);
fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));
const written = renderAll(data);

const t = data.totals;
log('');
log(`Done. ${t.prompts.toLocaleString()} prompts, ${t.activeHours.toLocaleString()} hours, ${t.activeDays} active days, top model ${models[0]?.name || 'n/a'}, personality ${persona.name}.`);
if (chat) log(`Claude app: ${chat.conversations.toLocaleString()} chats, ${chat.messages.toLocaleString()} messages, ${chat.artifacts} artifacts.`);
if (data.coverage.pruned) log(`Note: your Claude Code history starts ${codeFirstDay}. Claude Code deletes transcripts after 30 days unless cleanupPeriodDays is raised.`);
else if (data.coverage.partial) log(`Note: your Claude Code history on this computer starts ${codeFirstDay}.`);
for (const p of written) console.log(p);
openPage(written[0]);

// ---------- page building (also used by --render) ----------
function buildHtml(pageData) {
  const tpl = fs.readFileSync(path.join(SKILL, 'assets', 'template.html'), 'utf8');
  const json = JSON.stringify(pageData).replace(/</g, '\\u003c');
  return tpl.replace('/*__WRAPPED_DATA__*/null', () => json); // a function, so "$'" in a prompt can't be read as a replace pattern
}
// The public copy keeps the story but drops anything that identifies what you worked on:
// prompt text, project and chat names, skill/command/connector names, and Claude's awards (which quote prompts).
function publicCopy(d) {
  const c = structuredClone(d);
  c.publicCopy = true;
  c.firstPrompt = null;
  c.projects = [];
  if (c.longestSession) c.longestSession.project = null;
  if (c.chat?.longest) c.chat.longest.name = null;
  c.skills = []; c.slash = []; c.mcp = []; c.agentTypes = [];
  if (c.words) { delete c.words.awards; delete c.words.genres; }
  return c;
}
function renderAll(d) {
  const wordsPath = path.join(OUT_DIR, `claude-wrapped-${d.year}.words.json`);
  let words = null;
  try { words = JSON.parse(fs.readFileSync(wordsPath, 'utf8')); } catch {}
  const pageData = { ...d, words };
  delete pageData.candidates; delete pageData.phrases; delete pageData.openers; delete pageData.openerTotals; // award raw material never goes into a page
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const out = [path.join(OUT_DIR, `claude-wrapped-${d.year}.html`)];
  fs.writeFileSync(out[0], buildHtml(pageData));
  if (PUBLIC_COPY) {
    out.push(path.join(OUT_DIR, `claude-wrapped-${d.year}-public-copy.html`));
    fs.writeFileSync(out[1], buildHtml(publicCopy(pageData)));
  }
  return out;
}
function openPage(p) {
  if (!OPEN) return;
  try {
    if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', p], { detached: true, stdio: 'ignore' }).unref();
    else if (process.platform === 'darwin') spawn('open', [p], { detached: true, stdio: 'ignore' }).unref();
    else spawn('xdg-open', [p], { detached: true, stdio: 'ignore' }).unref();
  } catch {}
}
