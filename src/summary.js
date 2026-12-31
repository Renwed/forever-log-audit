// The night in numbers: debuff averages, consumable totals and the biggest problems.
import { average, pct, duration } from './uptime.js';
import { atPull, playerTotals } from './consumables.js';

export const KINDS = [['flask', 'Flask'], ['food', 'Food'], ['weapon', 'Weapon oil/stone']];
export const USES = [['offensive', 'Offensive potions'], ['protection', 'Protection potions'], ['mana', 'Mana potions'], ['health', 'Health potions'], ['healthstone', 'Healthstones'], ['rune', 'Dark/Demonic Runes'], ['other', 'Other']];

// rows, get: the debuff grid after filters. people, pulls, data: for the consumables.
export function buildSummary({ rows, get, debuffs, pulls, people, data, green, minMs, trash, rankDebuffs = true }) {
  const main = rows.filter(r => r.kind === 'boss' || r.kind === 'group');
  const counted = main.filter(r => duration(r.fight) >= minMs);
  const pullNo = new Map(main.map(r => [r.fight.id, r.pull]));
  const problems = [];

  const averages = debuffs.map(d => {
    const cells = counted.map(r => ({ row: r, c: get(r, d) })).filter(x => x.c.state === 'ok');
    const field = d.maxStacks ? 'fullActive' : 'active';
    const value = c => (d.maxStacks ? (100 * c.fullActive) / c.window : pct(c));
    const by = {};
    for (const x of cells) for (const [id, ms] of Object.entries(x.c.share || {})) by[id] = (by[id] || 0) + ms;
    const all = Object.values(by).reduce((n, v) => n + v, 0);
    const who = Object.entries(by).sort((x, y) => y[1] - x[1]).map(([id, ms]) => ({ id: +id, share: (100 * ms) / all }));
    const worst = cells.reduce((a, b) => (!a || value(b.c) < value(a.c) ? b : a), null);
    return { d, who, uptime: average(cells.map(x => x.c)), full: d.maxStacks ? average(cells.map(x => x.c), 'fullActive') : null, ranked: average(cells.map(x => x.c), field),
      time: cells.reduce((n, x) => n + x.c.window, 0), worst: worst && { fight: worst.row.fight, pull: worst.row.pull, value: value(worst.c) },
      state: cells.length ? 'ok' : counted.length && counted.every(r => get(r, d).state === 'none') ? 'none' : 'unknown' };
  });

  // Score: the share of the night affected, so one bad pull cannot outrank a problem that lasted all raid.
  const allTime = counted.reduce((n, r) => n + duration(r.fight), 0);
  if (rankDebuffs) for (const a of averages) {
    if (a.d.ownUse || a.ranked == null || a.ranked >= green) continue;
    problems.push({ kind: 'debuff', score: (green - a.ranked) * Math.min(1, a.time / allTime), title: a.d.maxStacks ? `${a.d.label} at ${a.d.maxStacks} stacks` : a.d.label, text: `${a.ranked.toFixed(1)}% average, target ${green}%`, worst: a.worst, who: a.who });
  }

  const totals = { elixirs: null, potted: { yes: 0, of: 0 } };
  for (const [k] of KINDS) totals[k] = { yes: 0, no: 0, unknown: 0 };
  for (const [k] of USES) totals[k] = { combat: 0, pre: 0, trash: 0 };
  const long = pulls.filter(f => duration(f) >= minMs);
  let elixirs = 0, seen = 0;
  for (const p of people) {
    const t = playerTotals(data, p.id, pulls, minMs, trash);
    for (const [k] of [...KINDS, ...USES]) for (const part in totals[k]) totals[k][part] += t[k][part];
    totals.potted.yes += t.potted.yes; totals.potted.of += t.potted.of;
    for (const f of long) {
      const s = data.state.get(`${f.id}:${p.id}`);
      if (s?.known) { seen++; elixirs += s.elixir.filter(b => b.atPull).length; }
    }
    for (const [k, label] of KINDS) {
      const missed = long.filter(f => { const s = data.state.get(`${f.id}:${p.id}`); return s && atPull(s, k) === 'no'; });
      if (!missed.length) continue;
      const there = t[k].yes + t[k].no + t[k].unknown;
      problems.push({ kind: 'player', score: (100 * missed.length) / long.length, player: p, title: `${p.name}: no ${label.toLowerCase()} at pull`, text: `${missed.length} of ${there} pulls`, missed: missed.map(f => ({ fight: f, pull: pullNo.get(f.id) })) });
    }
  }
  if (seen) totals.elixirs = elixirs / seen;
  problems.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));
  return { averages, totals, problems: problems.slice(0, 5), found: problems.length, kills: pulls.filter(f => f.kill).length, wipes: pulls.filter(f => !f.kill).length, time: pulls.reduce((n, f) => n + duration(f), 0), left: pulls.length - long.length };
}
