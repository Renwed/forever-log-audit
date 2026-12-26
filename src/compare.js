// Two raids side by side: the older one on the left, the newer one on the right.
import { DEBUFFS } from './config.js';
import { buildRows, cell, duration } from './uptime.js';
import { buildSummary, KINDS } from './summary.js';
import { raidRow, whole } from './raid.js';
import { enchantRow } from './enchants.js';
import { isBossPull } from './report.js';
import { esc, clock, num, classOf, help } from './format.js';

const mean = l => { const k = l.filter(x => x != null); return k.length ? k.reduce((a, b) => a + b, 0) / k.length : null; };

export function nightNumbers(report, data, { result, boss, minMs, green }) {
  const rows = buildRows(report, { adds: false }).rows.filter(r => (result === 'kills' ? r.fight.kill : result === 'wipes' ? !r.fight.kill : true) && (!boss || String(r.fight.encounterID) === boss));
  const pulls = [...new Map(rows.map(r => [r.fight.id, r.fight])).values()], ids = new Set(pulls.flatMap(f => f.friendlyPlayers || []));
  const people = report.actors.filter(a => a.type === 'Player' && ids.has(a.id)), infos = new Map(report.info.map(i => [`${i.fight}:${i.sourceID}`, i]));
  const summary = buildSummary({ rows, get: (r, d) => cell(r, d, null), debuffs: DEBUFFS.filter(d => !d.beside), pulls, people, data, green, minMs, trash: false });
  const long = pulls.filter(f => duration(f) >= minMs), fights = new Set(pulls.map(f => f.id));
  const deaths = report.playerDeaths.filter(d => fights.has(d.fight));
  const players = new Map(people.map(p => [p.name, { player: p, consumables: raidRow(data, p, pulls, minMs, false)?.score ?? null, enchants: enchantRow(infos, p, long)?.score ?? null, deaths: deaths.filter(d => d.targetID === p.id).length }]));
  const bosses = new Map();
  for (const f of pulls.filter(isBossPull)) {
    const b = bosses.get(f.encounterID) ?? bosses.set(f.encounterID, { name: f.name, pulls: 0, kill: null }).get(f.encounterID);
    b.pulls++; if (f.kill && b.kill == null) b.kill = duration(f);
  }
  return { summary, players, bosses, pulls: pulls.length, deaths: deaths.length, consumables: mean([...players.values()].map(p => p.consumables)), enchants: mean([...players.values()].map(p => p.enchants)) };
}

// better: 1 if a higher number is better, -1 if lower is, 0 if neither.
const change = (a, b, better, show, steps = 0.05) => {
  if (a == null || b == null) return '<td class="soft">–</td>';
  const d = b - a;
  if (Math.abs(d) < steps) return '<td class="soft">Same</td>';
  return `<td class="${better ? (d * better > 0 ? 'kill' : 'wipe') : ''}">${d > 0 ? '+' : '−'}${show(Math.abs(d))}</td>`;
};

export function compareHtml(older, newer) {
  const a = older.numbers, b = newer.numbers, points = n => n.toFixed(1), int = n => String(Math.round(n));
  const day = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const head = first => `<thead><tr><th scope="col">${first}</th>${[older, newer].map(r => `<th scope="col">${esc(r.meta.title)}<br>${esc(day(r.meta.startTime))}</th>`).join('')}<th scope="col">Change</th></tr></thead>`;
  const line = (label, x, y, better, show, diff = show, steps) => `<tr><th scope="row">${label}</th><td>${x == null ? '–' : show(x)}</td><td>${y == null ? '–' : show(y)}</td>${change(x, y, better, diff, steps)}</tr>`;
  const table = (first, body) => `<div class="scroll" tabindex="0" aria-label="${first}"><table class="grid sum versus">${head(first)}<tbody>${body}</tbody></table></div>`;
  const share = (s, k) => { const t = s.totals[k], n = t.yes + t.no; return n ? (100 * t.yes) / n : null; };
  const overall = [
    line('Boss kills', a.summary.kills, b.summary.kills, 1, int), line('Wipes', a.summary.wipes, b.summary.wipes, -1, int), line('Time on bosses', a.summary.time, b.summary.time, 0, clock, clock, 500),
    line('Player deaths', a.deaths, b.deaths, -1, int), line('Deaths per pull', a.pulls ? a.deaths / a.pulls : null, b.pulls ? b.deaths / b.pulls : null, -1, points),
    line('Consumables score', a.consumables, b.consumables, 1, whole, points), line('Enchants score', a.enchants, b.enchants, 1, whole, points),
    ...KINDS.map(([k, n]) => line(`${n} at pull`, share(a.summary, k), share(b.summary, k), 1, num, points)),
    line('Elixirs per player, per pull', a.summary.totals.elixirs, b.summary.totals.elixirs, 1, points),
  ].join('');
  const debuffs = a.summary.averages.map((x, i) => { const y = b.summary.averages[i]; return line(esc(x.d.label), x.uptime, y.uptime, 1, num, points) + (x.d.maxStacks ? line(`${esc(x.d.label)}, ${x.d.maxStacks} stacks`, x.full, y.full, 1, num, points) : ''); }).join('');
  const bosses = [...new Map([...a.bosses, ...b.bosses]).keys()].map(id => {
    const x = a.bosses.get(id), y = b.bosses.get(id), text = z => (!z ? '<span class="soft">Not pulled</span>' : `${z.kill == null ? 'No kill' : clock(z.kill)} <span class="soft">${z.pulls} pull${z.pulls > 1 ? 's' : ''}</span>`);
    return `<tr><th scope="row">${esc((y ?? x).name)}</th><td>${text(x)}</td><td>${text(y)}</td>${change(x?.kill, y?.kill, -1, clock, 500)}</tr>`;
  }).join('');
  const both = [...b.players].filter(([n]) => a.players.has(n)).sort((x, y) => x[1].player.subType.localeCompare(y[1].player.subType) || x[0].localeCompare(y[0]));
  const pair = (x, y, better, show, diff) => { const c = change(x, y, better, diff); return `<td>${x == null ? '–' : show(x)} → ${y == null ? '–' : show(y)}</td>${c}`; };
  const players = both.map(([n, y]) => { const x = a.players.get(n); return `<tr><th scope="row"><b class="${classOf(y.player).trim()}">${esc(n)}</b></th>${pair(x.consumables, y.consumables, 1, whole, points)}${pair(x.enchants, y.enchants, 1, whole, points)}${pair(x.deaths, y.deaths, -1, int, int)}</tr>`; }).join('');
  const left = [...a.players.keys()].filter(n => !b.players.has(n)), joined = [...b.players.keys()].filter(n => !a.players.has(n));
  return `<div class="halves"><section><h3>Overall</h3>${table('Overall', overall)}</section><section><h3>Average debuff uptime</h3>${table('Debuff', debuffs)}</section></div>
    <div class="halves"><section><h3>Kill times</h3>${table('Boss', bosses)}</section>
    <section><h3>Players in both raids</h3>${both.length ? `<div class="scroll" tabindex="0" aria-label="Players in both raids"><table class="grid sum"><thead><tr><th scope="col">Player</th><th scope="col">Consumables</th><th scope="col">Change</th><th scope="col">Enchants</th><th scope="col">Change</th><th scope="col">Deaths</th><th scope="col">Change</th></tr></thead><tbody>${players}</tbody></table></div>` : '<p class="soft">Nobody is in both raids.</p>'}
    ${left.length ? `<p class="soft">Only in the older raid: ${esc(left.join(', '))}.</p>` : ''}${joined.length ? `<p class="soft">Only in the newer raid: ${esc(joined.join(', '))}.</p>` : ''}</section></div>
    ${help('<p class="soft">The older raid is always on the left, and Change is newer minus older. Green is better, red is worse. Scores and averages work the same way as on their own screens. If the two raids fought different bosses, choose one boss above for a fair comparison.</p>')}`;
}
