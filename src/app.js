// The page: reads the URL, loads the report, draws the grid and the pull detail.
import { CLIENT_ID, DEFAULTS, DEBUFFS, SITE } from './config.js';
import { getToken, signIn, signOut, finishSignIn, redirectUri } from './auth.js';
import { points } from './api.js';
import { cacheClear } from './cache.js';
import { parseReport, loadReport, loadAdds, isBossPull, isDungeonRun } from './report.js';
import { buildRows, cell, average, pct, duration } from './uptime.js';
import { demoReport } from './demo.js';
import { esc, clock, secs, num, outcome, colour } from './format.js';
import { buildConsumables } from './consumables.js';
import { nightTable, pullTable, playerView } from './consumables-view.js';
import { enchantsHtml } from './enchants.js';
import { raidHtml } from './raid.js';
import { buildSummary } from './summary.js';
import { summaryHtml } from './summary-view.js';
import { hasExtra, loadExtra } from './extra.js';
import { damageHtml, deathsHtml, controlHtml, ranksHtml } from './more-views.js';
import { nightNumbers, compareHtml } from './compare.js';
import { debuffCsv, consumableCsv, discordText } from './export.js';

const $ = id => document.getElementById(id);
const COLUMNS = DEBUFFS.filter(d => !d.beside);

let report = null, view = null, busy = false, eaten = null, other = null, failed = '';

// ---- The page address holds everything needed to reopen the same view ----
const KEYS = ['report', 'demo', 'view', 'fight', 'result', 'boss', 'class', 'player', 'adds', 'with', 'green', 'yellow', 'min'];
const readUrl = () => { const q = new URLSearchParams(location.search); return Object.fromEntries(KEYS.map(k => [k, q.get(k) || ''])); };
let state = readUrl();
function writeUrl(changes, push = false) {
  Object.assign(state, changes);
  const q = new URLSearchParams(KEYS.filter(k => state[k]).map(k => [k, state[k]]));
  history[push ? 'pushState' : 'replaceState'](null, '', location.pathname + (q.size ? `?${q}` : ''));
}
const FILTERS = ['result', 'boss', 'class', 'player'];
const setting = (key, fallback) => { const n = Number(state[key]); return state[key] !== '' && Number.isFinite(n) ? n : fallback; };
const limits = () => ({ green: setting('green', DEFAULTS.green), yellow: setting('yellow', DEFAULTS.yellow), min: setting('min', DEFAULTS.minSeconds) });

// With no screen in the address, a link to one fight opens the debuffs and anything else opens the summary.
const TABS = [['summary', 'Summary'], ['debuffs', 'Debuffs'], ['raid', 'Consumables'], ['consumables', 'Consumable summary'], ['enchants', 'Enchants'], ['damage', 'Damage taken'], ['deaths', 'Deaths'], ['control', 'Interrupts and dispels'], ['ranks', 'Rankings'], ['compare', 'Compare raids']];
const screen = () => (TABS.some(t => t[0] === state.view) ? state.view : state.fight ? 'debuffs' : 'summary');

function say(text, error = false) {
  $('status').hidden = !text;
  $('status').textContent = text || '';
  $('status').className = error ? 'error' : '';
}

// ---- Loading ----
async function open(fresh = false) {
  if (busy) return;
  busy = true;
  failed = '';
  try {
    if (state.demo) report = demoReport();
    else if (state.report && getToken()) report = await loadReport(state.report, say, fresh);
    else { report = null; return; }
    eaten = buildConsumables(report);
    if (state.fight === 'last') state.fight = String(report.fights.filter(isBossPull).at(-1)?.id ?? '');
    if (state.adds) await loadAdds(state.report, report, report.fights.filter(isBossPull), say);
    say('');
  } catch (e) { console.error(e); say(e.message, true); }
  finally { busy = false; draw(); }
  more();
}

// Some screens need more from Warcraft Logs, which loads the first time you open them.
const wantsOther = () => screen() === 'compare' && state.with && other?.code !== state.with;
async function more() {
  if (busy || !report || failed === screen() || (hasExtra(report, screen()) && !wantsOther())) return;
  const now = screen();
  busy = true;
  try {
    if (!hasExtra(report, now)) await loadExtra(state.report, report, now, say);
    if (wantsOther()) {
      const code = state.with, r = state.demo ? demoReport(true) : await loadReport(code, say);
      other = { code, report: r, eaten: buildConsumables(r) };
    }
    say('');
  } catch (e) { console.error(e); failed = now; say(e.message, true); }
  finally { busy = false; draw(); }
  more();
}

$('load').addEventListener('submit', e => {
  e.preventDefault();
  if (busy) return;
  const r = parseReport($('link').value);
  if (!r) return say('That does not look like a report link. Paste a forever.warcraftlogs.com/reports/… address or a 16-character code.', true);
  if (r.wrongSite) return say('That link is from another Warcraft Logs site. This app reads forever.warcraftlogs.com only.', true);
  report = null; other = null;
  writeUrl({ ...Object.fromEntries(KEYS.map(k => [k, ''])), green: state.green, yellow: state.yellow, min: state.min, report: r.code, fight: r.fight || '' }, true);
  if (!getToken()) { say('Sign in to open this report.'); return draw(); }
  open();
});
addEventListener('popstate', () => {
  const before = state.report + '|' + state.demo;
  state = readUrl();
  if (state.report + '|' + state.demo !== before) { report = null; open(); }
  else if (state.adds && report) open();
  else { draw(); more(); }
});

// ---- Drawing ----
function draw() {
  drawAccount();
  $('main').innerHTML = report ? reportHtml() : introHtml();
  $('footer').innerHTML = report ? footerHtml() : '';
  document.title = report ? `${report.meta.title} – Forever Log Audit` : 'Forever Log Audit';
}

function drawAccount() {
  $('account').innerHTML = !CLIENT_ID ? '' : getToken() ? '<button data-do="signout">Sign out</button>' : '<button class="primary" data-do="signin">Sign in with Warcraft Logs</button>';
}

function introHtml() {
  if (!CLIENT_ID) return `<section class="intro"><h2>One setup step left</h2>
    <ol><li>Open your <a href="${SITE}/api/clients/" target="_blank" rel="noopener">Warcraft Logs client page</a> and choose <b>Create Client</b>.</li>
    <li>Name it, for example, <code>Forever Log Audit</code>.</li>
    <li>For the redirect URL, enter exactly <code>${esc(redirectUri())}</code></li>
    <li>Tick <b>Public Client</b>, then choose <b>Create</b>.</li>
    <li>Copy the client ID into <code>src/config.js</code>, between the quotes on the <code>CLIENT_ID</code> line. Save, then reload this page.</li></ol>
    <p><a href="?demo=1">Look around with sample data first</a></p></section>`;
  return `<section class="intro"><h2>Audit a raid night</h2>
    <p>${getToken() ? 'Paste a report link above to see boss debuff uptime and raid consumables for every pull.' : 'Sign in with Warcraft Logs, then paste a report link to see boss debuff uptime and raid consumables for every pull.'}</p>
    <p><a href="?demo=1">Look around with sample data</a></p></section>`;
}

function compute() {
  const { rows, matched } = buildRows(report, { adds: !!state.adds });
  const actors = new Map(report.actors.map(a => [a.id, a]));
  const pulls = report.fights.filter(isBossPull);
  const players = [...new Set(pulls.flatMap(f => f.friendlyPlayers || []))].map(id => actors.get(id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  let owners = null, ownerClasses = null;
  if (state.player || state.class) {
    const chosen = players.filter(p => (!state.player || String(p.id) === state.player) && (!state.class || p.subType === state.class));
    owners = new Set(chosen.map(p => p.id));
    ownerClasses = new Set(chosen.map(p => p.subType));
  }
  const shown = rows.filter(r =>
    (state.result === 'kills' ? r.fight.kill : state.result === 'wipes' ? !r.fight.kill : true) &&
    (!state.boss || String(r.fight.encounterID) === state.boss) &&
    (!owners || r.fight.friendlyPlayers?.some(id => owners.has(id))));
  const get = (row, d) => {
    if (owners && !d.providers.some(c => ownerClasses.has(c)) && !row.units.some(u => u[d.key].segments.some(g => owners.has(g.owner)))) return { state: 'na' };
    return cell(row, d, owners);
  };
  return { rows: shown, matched, actors, pulls, players, get, owners };
}

const counts = row => (row.kind === 'boss' || row.kind === 'group') && duration(row.fight) >= limits().min * 1000;

function cellHtml(c, d, beside) {
  if (c.state === 'none') return '<td class="cell none">No provider</td>';
  if (c.state === 'unknown') return '<td class="cell none">Unknown</td>';
  if (c.state === 'na') return '<td class="cell none">–</td>';
  const p = pct(c), extra = [];
  if (d.maxStacks) { const full = (100 * c.fullActive) / c.window; extra.push(`<span class="stack ${colour(full, limits())}">${d.maxStacks} stacks ${c.unknownStacks ? '≥ ' : ''}${num(full)}</span>`); }
  if (beside && beside.state === 'ok' && beside.active) extra.push(`Expose ${num(pct(beside))}`);
  return `<td class="cell ${colour(p, limits())}">${num(p)}${extra.map(x => `<small>${x}</small>`).join('')}</td>`;
}
const avgHtml = (cells, d) => {
  const p = average(cells);
  if (p == null) return '<td class="none">–</td>';
  return `<td>${num(p)}${d.maxStacks ? `<small class="soft"><br>${d.maxStacks} stacks ${num(average(cells, 'fullActive'))}</small>` : ''}</td>`;
};

function reportHtml() {
  view = compute();
  const now = screen(), food = now !== 'summary' && now !== 'debuffs';
  const l = limits(), { rows, pulls, players } = view;
  const option = (v, text, now) => `<option value="${esc(v)}"${String(v) === now ? ' selected' : ''}>${esc(text)}</option>`;
  const bosses = [...new Map(pulls.map(f => [f.encounterID, f.name]))];
  const classes = [...new Set(players.map(p => p.subType))].sort();
  const skipped = report.fights.filter(isDungeonRun).length;
  const when = new Date(report.meta.startTime).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const filters = `<div class="filters">
    <label>Pulls<select data-set="result">${option('', 'Kills and wipes', state.result)}${option('kills', 'Kills only', state.result)}${option('wipes', 'Wipes only', state.result)}</select></label>
    <label>Boss<select data-set="boss">${option('', 'All bosses', state.boss)}${bosses.map(([id, n]) => option(id, n, state.boss)).join('')}</select></label>
    ${now === 'compare' ? '' : `<label>Class<select data-set="class">${option('', 'All classes', state.class)}${classes.map(c => option(c, c, state.class)).join('')}</select></label>
    <label>Player<select data-set="player">${option('', 'All players', state.player)}${players.filter(p => !state.class || p.subType === state.class).map(p => option(p.id, p.name, state.player)).join('')}</select></label>`}
    ${food ? '' : `<label>Green from %<input type="number" min="0" max="100" data-set="green" value="${l.green}"></label>
    <label>Yellow from %<input type="number" min="0" max="100" data-set="yellow" value="${l.yellow}"></label>`}
    ${['damage', 'deaths', 'control', 'ranks'].includes(now) ? '' : `<label>Average pulls over (s)<input type="number" min="0" data-set="min" value="${l.min}"></label>`}
    ${now !== 'debuffs' ? '' : `<label class="tick"><input type="checkbox" data-set="adds"${state.adds ? ' checked' : ''}>Show adds</label>`}
    ${FILTERS.some(k => state[k]) ? '<button data-do="clear">Clear filters</button>' : ''}
  </div>`;
  const head = `<div class="title"><h2>${esc(report.meta.title)}</h2><span class="soft">${esc(when)}</span><div class="actions">
    ${state.demo ? '' : `<a href="${SITE}/reports/${esc(state.report)}" target="_blank" rel="noopener">Open on Warcraft Logs</a><button class="link" data-do="refresh">Reload from Warcraft Logs</button>`}
    <button class="link" data-do="copy">Copy link to this view</button></div></div>`;
  const notes = [
    view.owners && !food && 'Counting only debuffs applied by the chosen players.',
    skipped && `${skipped} whole-dungeon segment${skipped > 1 ? 's are' : ' is'} not shown, because each covers several bosses.`,
  ].filter(Boolean).map(n => `<p class="soft">${n}</p>`).join('');
  if (!pulls.length) return `${head}<p>This report has no boss pulls.</p>${notes}`;
  const tabs = `<nav class="tabs" aria-label="Screens">${TABS.map(([v, n]) => `<button data-view="${v}"${now === v ? ' aria-current="page"' : ''}>${n}</button>`).join('')}</nav>`;
  if (now === 'compare') return head + tabs + filters + compareScreen();
  if (!hasExtra(report, now)) return head + tabs + filters + waiting(now);
  if (['damage', 'deaths', 'control', 'ranks'].includes(now)) {
    const pullNo = new Map(rows.map(r => [r.fight.id, r.pull])), show = { damage: damageHtml, deaths: deathsHtml, control: controlHtml, ranks: ranksHtml }[now];
    return head + tabs + filters + (rows.length ? show(report, shownPulls(), shownPeople(), pullNo) : '<p>No pulls match these filters.</p>');
  }
  if (now === 'summary') return head + tabs + filters + notes + (rows.length ? nightSummary() : '<p>No pulls match these filters.</p>');
  if (now === 'raid') return head + tabs + filters + notes + (rows.length ? raidHtml(eaten, shownPulls(), shownPeople(), report.roles, { minMs: l.min * 1000, withTrash: withTrash(), slackingBelow: DEFAULTS.slackingBelow }) : '<p>No pulls match these filters.</p>');
  if (now === 'enchants') return head + tabs + filters + notes + (rows.length ? enchantsHtml(report, shownPulls(), shownPeople(), { minMs: l.min * 1000, slackingBelow: DEFAULTS.slackingBelow, highEndGold: DEFAULTS.highEndGold, pullNo: new Map(rows.map(r => [r.fight.id, r.pull])) }) : '<p>No pulls match these filters.</p>');
  if (food) return head + tabs + filters + notes + foodHtml();
  if (state.fight) return head + tabs + filters + notes + detailHtml() + matchedHtml();
  return head + tabs + filters + notes + (rows.length ? gridHtml(rows) : '<p>No pulls match these filters.</p>') + matchedHtml();
}

const waiting = now => (failed === now ? '<p><button data-do="again">Try again</button></p>' : '<p class="soft">Loading from Warcraft Logs…</p>');

function compareScreen() {
  if (!hasExtra(report, 'compare')) return waiting('compare');
  const list = report.extra.compare || [], option = r => `<option value="${esc(r.code)}"${r.code === state.with ? ' selected' : ''}>${esc(date(r.start))}, ${esc(r.title || 'Untitled')}${r.zone ? ` (${esc(r.zone)})` : ''}</option>`, date = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const pick = `<form id="versus" class="filters">${list.length ? `<label>Other raids by this guild<select data-set="with"><option value="">Choose a raid</option>${[[true, 'Same raid'], [false, 'Other reports']].map(([same, label]) => { const l = list.filter(r => !!r.same === same); return l.length ? `<optgroup label="${label}">${l.map(option).join('')}</optgroup>` : ''; }).join('')}</select></label>` : ''}
    <label>Or paste a report link<input id="withlink" autocomplete="off" spellcheck="false" placeholder="Warcraft Logs link or code"></label><button>Compare</button></form>`;
  if (!state.with) return `${pick}<p class="soft">Choose a second raid to see what got better and what got worse.${report.extra.compare ? '' : ' The list of your guild\'s raids could not be loaded, so paste a link instead.'}</p>`;
  if (wantsOther()) return pick + waiting('compare');
  const o = { result: state.result, boss: state.boss, minMs: limits().min * 1000, green: limits().green };
  const two = [{ meta: report.meta, numbers: nightNumbers(report, eaten, o) }, { meta: other.report.meta, numbers: nightNumbers(other.report, other.eaten, o) }].sort((a, b) => a.meta.startTime - b.meta.startTime);
  return pick + compareHtml(...two);
}

// Pulls and players left after the filters, for the consumables screens.
const shownPulls = () => [...new Map(view.rows.map(r => [r.fight.id, r.fight])).values()];
const shownPeople = () => view.players.filter(p => !view.owners || view.owners.has(p.id)).sort((a, b) => a.subType.localeCompare(b.subType) || a.name.localeCompare(b.name));

const withTrash = () => !state.result && !state.boss;

// Everything the summary and the exports need, after the filters.
function nightData() {
  const pulls = shownPulls(), people = shownPeople(), minMs = limits().min * 1000;
  return { rows: view.rows, get: view.get, pulls, people, data: eaten, minMs, green: limits().green, trash: withTrash(), rankDebuffs: !view.owners,
    pullNo: new Map(view.rows.map(r => [r.fight.id, r.pull])), fights: new Map(report.fights.map(f => [f.id, f])) };
}
const day = () => new Date(report.meta.startTime).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function nightSummary() {
  const s = buildSummary({ ...nightData(), debuffs: COLUMNS });
  const filter = [{ kills: 'kills only', wipes: 'wipes only' }[state.result], state.boss && view.rows[0].fight.name, state.class, state.player && view.players.find(p => String(p.id) === state.player)?.name].filter(Boolean).join(', ');
  const discord = discordText(s, { title: report.meta.title, date: day(), filter, link: state.demo ? '' : `${SITE}/reports/${state.report}` });
  return summaryHtml(s, { limits: limits(), filtered: !!view.owners, trash: withTrash(), discord, actors: view.actors });
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

function foodHtml() {
  const pulls = shownPulls(), people = shownPeople();
  const ctx = { min: limits().min, trash: withTrash(), actors: view.actors, fights: new Map(report.fights.map(f => [f.id, f])), nightStart: report.fights[0]?.startTime ?? 0 };
  if (!pulls.length) return '<p>No pulls match these filters.</p>';
  return state.player && people.length === 1 ? playerView(eaten, pulls, people[0], ctx) : nightTable(eaten, pulls, people, ctx);
}

function gridHtml(rows) {
  const beside = Object.fromEntries(DEBUFFS.filter(d => d.beside).map(d => [d.beside, d]));
  const cells = new Map(rows.map(r => [r, Object.fromEntries(COLUMNS.map(d => [d.key, view.get(r, d)]))]));
  const averages = list => COLUMNS.map(d => avgHtml(list.filter(counts).map(r => cells.get(r)[d.key]), d)).join('');
  const groups = Map.groupBy ? Map.groupBy(rows, r => r.fight.encounterID) : rows.reduce((m, r) => m.set(r.fight.encounterID, [...(m.get(r.fight.encounterID) || []), r]), new Map());
  let body = `<tr class="night"><th scope="row">Average, weighted by time</th>${averages(rows)}</tr>`;
  for (const list of groups.values()) {
    // With a single pull the average would only repeat it, so the name goes on the pull's own row.
    const single = list.filter(r => r.kind === 'boss' || r.kind === 'group').length === 1;
    if (!single) body += `<tr class="boss"><th scope="row">${esc(list[0].fight.name)}</th>${averages(list)}</tr>`;
    for (const r of list) {
      const f = r.fight, short = duration(f) < limits().min * 1000;
      const under = r.kind === 'part' || r.kind === 'add';
      body += `<tr class="${under ? 'under ' : ''}${short ? 'short ' : ''}"><th scope="row">
        ${under ? esc(r.name) : `${single ? `<span class="bossname">${esc(f.name)}</span>` : ''}<button class="link" data-fight="${f.id}">Pull ${r.pull}</button> ${outcome(f)} ${clock(duration(f))}`}
        ${r.kind === 'group' || (r.guessed && !under) ? `<br><span class="soft">${esc(r.name)}</span>` : ''}${r.guessed && !under ? ' <span class="soft">(boss guessed)</span>' : ''}
        ${short && !under ? '<br><span class="soft">Not in averages</span>' : ''}</th>
        ${COLUMNS.map(d => cellHtml(cells.get(r)[d.key], d, beside[d.key] && view.get(r, beside[d.key]))).join('')}</tr>`;
    }
  }
  return `<div class="scroll" tabindex="0" aria-label="Debuff uptime by pull"><table class="grid"><thead><tr><th scope="col">Pull</th>${COLUMNS.map(d => `<th scope="col" title="${esc(d.label)}">${esc(d.short)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>
    <p class="soft">${rows.some(r => r.kind === 'group') ? 'On fights with several bosses, the pull row counts a debuff as up while it is on any of them, and only that row goes into the averages. The bosses below it are for reference. ' : ''}Choose a pull to see gaps, first application and who applied each debuff.</p>`;
}

function measured(r, f) {
  const start = Math.min(...r.units.map(u => u.sunder.start)), end = Math.max(...r.units.map(u => u.sunder.end));
  return `Measured over ${clock(end - start)}, from ${clock(start - f.startTime)} to ${clock(end - f.startTime)} of the pull.`;
}

function detailHtml() {
  if (!state.fight) return '';
  const rows = view.rows.filter(r => String(r.fight.id) === state.fight);
  const back = '<button data-fight="">All pulls</button>';
  if (!rows.length) return `<section class="detail" id="detail"><div class="title">${back}</div><p>Fight ${esc(state.fight)} is not a boss pull, or the filters hide it.</p></section>`;
  const list = shownPulls(), at = list.findIndex(x => String(x.id) === state.fight);
  const step = (x, text) => (x ? `<button data-fight="${x.id}" title="${esc(x.name)}">${text}</button>` : `<button disabled>${text}</button>`);
  const site = state.demo ? '' : `<a href="${SITE}/reports/${esc(state.report)}?fight=${rows[0].fight.id}" target="_blank" rel="noopener">This pull on Warcraft Logs</a>`;
  const f = rows[0].fight, len = duration(f);
  const fact = (name, value) => `<span><span>${name}</span> ${value}</span>`;
  const bar = (row, d, c) => {
    if (c.pooled) return '';
    const x = t => ((1000 * (t - f.startTime)) / len).toFixed(1), segs = c.segments ?? row.units[0][d.key].segments;
    const rect = (a, b, fill) => `<rect x="${x(a)}" y="0" width="${Math.max(1, x(b) - x(a)).toFixed(1)}" height="20" class="${fill}"/>`;
    const full = d.maxStacks ? segs.filter(g => g.stacks >= d.maxStacks && (!view.owners || view.owners.has(g.owner))) : [];
    return `<svg class="bar" viewBox="0 0 1000 20" preserveAspectRatio="none" role="img" aria-label="${esc(d.label)} timeline">
      ${rect(f.startTime, c.start, 'off')}${rect(c.end, f.endTime, 'off')}
      ${c.on.map(p => rect(p.s, p.e, d.maxStacks ? 'part' : 'on')).join('')}${full.map(g => rect(g.s, g.e, 'on')).join('')}</svg>`;
  };
  const one = (row, d) => {
    const c = view.get(row, d);
    if (c.state !== 'ok') return `<div class="debuff"><b>${esc(d.label)}</b><span class="soft">${{ none: 'No provider in the raid', unknown: 'Unknown', na: 'The chosen players cannot bring this' }[c.state]}</span></div>`;
    const totalShare = Object.values(c.share).reduce((a, b) => a + b, 0);
    const who = Object.entries(c.share).sort((a, b) => b[1] - a[1]).map(([id, ms]) => `${esc(view.actors.get(+id)?.name ?? 'Unknown')} ${Math.round((100 * ms) / totalShare)}%`).join(', ');
    const facts = [
      fact('First on', c.first == null ? 'never' : c.onAtStart ? 'already on at pull' : secs(c.first)),
      fact('Drops', c.drops),
      c.longest && fact('Longest gap', `${secs(c.longest.ms)} at ${clock(c.longest.at - f.startTime)}`),
      d.maxStacks && fact(`At ${d.maxStacks} stacks`, num((100 * c.fullActive) / c.window)),
      d.maxStacks && !c.pooled && fact(`Reached ${d.maxStacks}`, c.fullFirst != null ? secs(c.fullFirst) : c.unknownStacks ? 'Unknown' : 'never'),
      d.maxStacks && c.unknownStacks > 0 && fact('Stack count unknown for', secs(c.unknownStacks)),
      who && fact('Applied by', who),
    ].filter(Boolean).join('');
    return `<div class="debuff"><div><b>${esc(d.label)}</b>${num(pct(c))}</div><div>${bar(row, d, c)}<div class="facts">${facts}</div></div></div>`;
  };
  return `<section class="detail" id="detail"><div class="title">${back}${step(list[at - 1], '← Previous pull')}${step(list[at + 1], 'Next pull →')}${site}</div>
    <div class="title"><h2>${esc(f.name)}, pull ${rows[0].pull}</h2><span>${outcome(f)} ${clock(len)}</span></div>
    ${rows[0].idle?.length ? `<p class="soft">In the log but never fought on this pull: ${esc(rows[0].idle.join(', '))}.</p>` : ''}
    ${rows.map(r => `${r.kind === 'part' ? `<details class="part"><summary>${esc(r.name)} on its own</summary>` : `<h3>${esc(r.name)}</h3>`}${r.kind !== 'add' ? `<p class="soft">${r.kind === 'group' ? 'On any of the bosses. ' : ''}${measured(r, f)}</p><div class="debuff"><span></span><div class="axis"><span>0:00</span><span>${clock(len / 2)}</span><span>${clock(len)}</span></div></div>` : ''}${DEBUFFS.map(d => one(r, d)).join('')}${r.kind === 'part' ? '</details>' : ''}`).join('')}${pullTable(eaten, f, shownPeople())}</section>`;
}

function matchedHtml() {
  return `<details class="spells"><summary>Spell names and IDs found in this report</summary><ul>${DEBUFFS.map(d => `<li>${esc(d.label)}: ${view.matched[d.key].map(a => `${esc(a.name)} <span class="soft">#${a.gameID}</span>`).join(', ') || '<span class="soft">not seen in this report</span>'}</li>`).join('')}</ul></details>`;
}

function footerHtml() {
  if (state.demo) return 'Sample data. Nothing was loaded from Warcraft Logs.';
  const hour = points.hour == null ? '' : ` This hour: ${Math.round(points.hour).toLocaleString()} of ${points.limit.toLocaleString()} on the API key, resets in ${Math.ceil(points.resetIn / 60)} min.`;
  return `API points used since you opened this page: ${points.spent.toFixed(1)}.${hour} ${report.fromCache ? 'Event data came from this browser\'s saved copy.' : 'Freshly loaded and saved in this browser.'}`;
}

// ---- Clicks and filter changes ----
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-do], [data-fight], [data-view], [data-player]');
  if (!b) return;
  if (b.dataset.view != null) { failed = ''; writeUrl({ view: b.dataset.view }, true); draw(); return more(); }
  if (b.dataset.player != null) { writeUrl({ player: b.dataset.player, view: 'consumables' }, true); draw(); return scrollTo(0, 0); }
  if (b.dataset.fight != null) {
    writeUrl({ fight: b.dataset.fight, view: 'debuffs' }, true);
    draw();
    return scrollTo(0, 0);
  }
  const act = b.dataset.do;
  if (act === 'clear') { writeUrl(Object.fromEntries(FILTERS.map(k => [k, '']))); return draw(); }
  if (act === 'signin') return signIn().catch(err => say(err.message, true));
  if (act === 'signout') { signOut(); await cacheClear(); report = null; other = null; say('Signed out. Saved reports were removed from this browser.'); return draw(); }
  if (act === 'refresh') return open(true);
  if (act === 'again') { failed = ''; draw(); return more(); }
  if (act === 'csv-debuffs') return download(`debuffs-${state.report || 'sample'}.csv`, debuffCsv({ ...nightData(), debuffs: DEBUFFS }));
  if (act === 'csv-consumables') return download(`consumables-${state.report || 'sample'}.csv`, consumableCsv(nightData()));
  if (act === 'copy-discord') {
    try { await navigator.clipboard.writeText($('discord').value); say('Summary copied. Paste it into Discord.'); }
    catch { $('discord').select(); say('Could not copy. The text is selected, so press Ctrl+C.', true); }
    return;
  }
  if (act === 'copy') {
    try { await navigator.clipboard.writeText(location.href); say('Link copied.'); }
    catch { say('Could not copy. Copy the address from the browser bar instead.', true); }
  }
});
document.addEventListener('change', async e => {
  const key = e.target.dataset.set;
  if (!key) return;
  if (busy) return draw();
  writeUrl({ [key]: e.target.type === 'checkbox' ? (e.target.checked ? '1' : '') : e.target.value, ...(key === 'class' && { player: '' }), ...((key === 'boss' || key === 'result') && { fight: '' }) });
  if (key === 'adds' && state.adds) return open();
  if (key === 'with') failed = '';
  draw();
  more();
  document.querySelector(`[data-set="${key}"]`)?.focus();
});

document.addEventListener('submit', e => {
  if (e.target.id !== 'versus') return;
  e.preventDefault();
  if (busy) return;
  const r = parseReport($('withlink').value);
  if (!r || r.wrongSite) return say('That does not look like a report link from forever.warcraftlogs.com.', true);
  if (r.code === state.report) return say('That is the raid you already have open. Paste a different one.', true);
  say(''); failed = '';
  writeUrl({ with: r.code }, true);
  draw();
  more();
});

// ---- Start ----
try { await finishSignIn(); state = readUrl(); } catch (e) { state = readUrl(); say(e.message, true); }
$('link').value = state.report ? `${SITE}/reports/${state.report}` : '';
draw();
if (state.demo || (state.report && getToken())) await open();
else if (state.report && CLIENT_ID && $('status').hidden) say('Sign in to open this report.');
