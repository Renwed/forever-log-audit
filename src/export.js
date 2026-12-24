// Turns the filtered view into CSV files and a Discord message.
import { pct, duration } from './uptime.js';
import { atPull, kindUptime } from './consumables.js';
import { KINDS, USES } from './summary.js';
import { clock } from './format.js';

// Quotes a value when needed. Text that a spreadsheet would run as a formula gets a leading '.
const field = v => {
  let s = v == null ? '' : String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
export const toCsv = lines => '\uFEFF' + lines.map(l => l.map(field).join(',')).join('\r\n') + '\r\n';
const round = n => (n == null ? '' : Math.round(n * 100) / 100);
const seconds = f => Math.round(duration(f) / 100) / 10;
const result = f => (f.kill ? 'Kill' : 'Wipe');

export function debuffCsv({ rows, get, debuffs, minMs }) {
  const head = ['Boss', 'Pull', 'Result', 'Boss health left %', 'Length (s)', 'Measured on', 'In averages', ...debuffs.flatMap(d => [`${d.label} %`, ...(d.maxStacks ? [`${d.label} at ${d.maxStacks} stacks %`] : [])])];
  return toCsv([head, ...rows.map(r => [r.fight.name, r.pull, result(r.fight), r.fight.kill ? 0 : round(r.fight.fightPercentage), seconds(r.fight), r.name,
    (r.kind === 'boss' || r.kind === 'group') && duration(r.fight) >= minMs ? 'yes' : 'no',
    ...debuffs.flatMap(d => {
      const c = get(r, d), ok = c.state === 'ok', word = { none: 'No provider', unknown: 'Unknown', na: '' }[c.state];
      return [ok ? round(pct(c)) : word, ...(d.maxStacks ? [ok ? round((100 * c.fullActive) / c.window) : word] : [])];
    })])]);
}

export function consumableCsv({ data, pulls, people, pullNo, fights, trash }) {
  const head = ['Fight', 'Pull', 'Result', 'Length (s)', 'Player', 'Class', 'Flask at pull', 'Flask', 'Flask uptime %', 'Food at pull', 'Food', 'Food uptime %', 'Weapon at pull', 'Main hand', 'Off hand', 'Elixirs', 'Other buffs at pull', 'Died at', ...USES.map(u => u[1])];
  const uses = (list, cat) => list.filter(u => u.cat === cat).map(u => `${u.name}${u.school ? ` (${u.school})` : ''} ${u.phase === 'pre' ? 'pre-pull' : clock(u.t)}`).join('; ');
  const names = (l, start) => l.filter(b => !start || b.atPull).map(b => b.name).join('; ');
  const lines = [head];
  for (const f of pulls) for (const p of people) {
    const s = data.state.get(`${f.id}:${p.id}`);
    if (!s) continue;
    const used = data.uses.filter(u => u.player === p.id && u.fight === f.id && u.phase !== 'trash');
    const buff = k => [atPull(s, k), names(s[k]), s.known || s[k].length ? round(100 * kindUptime(s, k, f)) : ''];
    const hand = h => { const w = s.weapons?.find(x => x.hand === h); return w ? w.name ?? w.state : ''; };
    lines.push([f.name, pullNo.get(f.id), result(f), seconds(f), p.name, p.subType, ...buff('flask'), ...buff('food'), atPull(s, 'weapon'), hand('Main'), hand('Off'), names(s.elixir), names(s.other, true), s.died.map(clock).join('; '), ...USES.map(([k]) => uses(used, k))]);
  }
  if (trash) {
    const groups = new Map();
    for (const u of data.uses) if (u.phase === 'trash') { const k = `${u.fight}:${u.player}`; groups.set(k, [...(groups.get(k) || []), u]); }
    for (const list of groups.values()) {
      const p = people.find(x => x.id === list[0].player), f = fights.get(list[0].fight);
      if (p) lines.push([f?.name ?? 'Trash', '', 'Trash', f ? seconds(f) : '', p.name, p.subType, ...Array(12).fill(''), ...USES.map(([k]) => uses(list, k))]);
    }
  }
  return toCsv(lines);
}

// Names come from the log, so stop them pinging people or changing the formatting.
const plain = s => String(s).replace(/([\\*_~`|>#[\]])/g, '\\$1').replace(/@/g, '@\u200b');

export function discordText(s, { title, date, link, filter }) {
  const p = n => `${Math.round(n)}%`;
  const debuffs = s.averages.filter(a => a.state === 'ok').map(a => `${a.d.short} ${p(a.uptime)}${a.full != null ? ` (${a.d.maxStacks} stacks ${p(a.full)})` : ''}`).join(', ');
  const at = KINDS.map(([k, n]) => { const t = s.totals[k]; return `${n} ${t.yes}/${t.yes + t.no + t.unknown}${t.unknown ? ` (${t.unknown} unknown)` : ''}`; }).join(', ');
  const used = USES.map(([k, n]) => { const t = s.totals[k]; return t.combat + t.pre + t.trash ? `${n} ${t.combat + t.pre}${t.pre ? ` (${t.pre} pre-pull)` : ''}${t.trash ? ` +${t.trash} trash` : ''}` : ''; }).filter(Boolean).join(', ');
  const top = [`**${plain(title)}** (${date})`, `${s.kills} kills, ${s.wipes} wipes${filter ? `. Showing: ${plain(filter)}` : ''}`, '', ...(debuffs ? [`**Average debuff uptime:** ${debuffs}`] : []), `**At pull:** ${at}`, `**Used:** ${used || 'nothing logged'}`];
  const problems = s.problems.map((x, i) => `${i + 1}. ${plain(x.title)}, ${plain(x.text)}`);
  const end = link ? ['', `<${link}>`] : [];
  const build = () => [...top, ...(problems.length ? ['', '**Biggest problems**', ...problems] : []), ...end].join('\n');
  while (build().length > 2000 && problems.length) problems.pop();  // Discord's message limit
  return build();
}
