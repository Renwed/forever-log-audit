// The Enchants screen: which gear slots had a permanent enchant at each pull.
import { ENCHANTS, ENCHANT_SLOTS } from './config.js';
import { esc, classOf } from './format.js';
import { duration } from './uptime.js';
import { grade, whole, COLOUR, statsHtml, roleGroups } from './raid.js';

// The same ID can sit on several slots (1887 is on bracers, gloves and boots), so the slot picks the name.
const names = new Map();
for (const [id, name, ...types] of ENCHANTS) names.set(id, [...(names.get(id) || []), { name, types }]);
export function enchantName(id, type) {
  const list = names.get(id);
  if (!list) return `Enchant #${id}`;
  return (list.find(e => e.types.includes(type)) ?? list[0]).name.replace(/^Enchant [^-]+ - /, '');
}

const isScopable = icon => /bow|rifle|gun|musket|blunderbuss/i.test(icon || '');

// One player over the given pulls. An empty slot is not counted, and neither is a slot marked "extra".
export function enchantRow(infos, player, pulls) {
  const mine = pulls.filter(f => f.friendlyPlayers?.includes(player.id));
  if (!mine.length) return null;
  const slots = ENCHANT_SLOTS.map(s => ({ ...s, yes: 0, no: 0, names: new Set() }));
  let known = 0;
  for (const f of mine) {
    const gear = infos.get(`${f.id}:${player.id}`)?.slots;
    if (!gear) continue;
    known++;
    for (const s of slots) {
      const g = gear[s.slot];
      if (!g) continue;
      if (s.scope && (player.subType !== 'Hunter' || !isScopable(g.icon))) continue;
      if (g.enchant) { s.yes++; s.names.add(enchantName(g.enchant, s.type)); } else s.no++;
    }
  }
  const worn = slots.filter(s => s.yes + s.no), scored = worn.filter(s => !s.extra);
  const yes = scored.reduce((n, s) => n + s.yes, 0), all = scored.reduce((n, s) => n + s.yes + s.no, 0);
  return { player, known, scored, extras: worn.filter(s => s.extra), score: all ? (100 * yes) / all : null };
}

export function enchantsHtml(report, pulls, people, { minMs, slackingBelow }) {
  const infos = new Map(report.info.map(i => [`${i.fight}:${i.sourceID}`, i]));
  const counted = pulls.filter(f => duration(f) >= minMs);
  const rows = people.map(p => enchantRow(infos, p, counted)).filter(Boolean);
  if (!rows.length) return '<p>No players match these filters.</p>';
  const list = s => [...s.names].map(esc).join(', ');
  const part = s => (s.yes && s.no ? ` <i>${s.no} of ${s.yes + s.no} pulls</i>` : '');
  const extra = s => (!s ? '<span class="soft">–</span>' : !s.yes ? '<span class="soft">None</span>' : `<span class="chip ok">✓ ${list(s)}</span>${s.no ? `<small>${s.yes} of ${s.yes + s.no} pulls</small>` : ''}`);
  const row = r => {
    const c = COLOUR[grade(r.score, slackingBelow)] ?? '', name = `<th scope="row"><button class="link${classOf(r.player)}" data-player="${r.player.id}">${esc(r.player.name)}</button></th>`;
    if (r.score == null) return `<tr>${name}<td data-label="Score"><span class="chip score">Unknown</span></td><td data-label="Slots">–</td><td data-label="Missing"><span class="soft">The log has no gear for this player.</span></td><td data-label="Shoulder">–</td><td data-label="Neck">–</td><td data-label="Scope">–</td></tr>`;
    const full = r.scored.filter(s => !s.no).length, missing = r.scored.filter(s => s.no), get = k => r.extras.find(s => s.key === k);
    return `<tr>${name}<td data-label="Score"><span class="chip score ${c}">${whole(r.score)}</span></td>
      <td data-label="Slots"><span class="chip ${missing.length ? 'none' : 'ok'}">${missing.length ? '✗' : '✓'} ${full}/${r.scored.length}</span></td>
      <td data-label="Missing"><div class="chips">${missing.map(s => `<span class="chip none">${s.label}${part(s)}</span>`).join('') || '<span class="soft">–</span>'}</div>
        <details class="gear"><summary>Show enchants</summary><ul>${r.scored.filter(s => s.yes).map(s => `<li><span class="soft">${s.label}:</span> ${list(s)}</li>`).join('')}</ul></details></td>
      <td data-label="Shoulder">${extra(get('shoulder'))}</td><td data-label="Neck">${extra(get('neck'))}</td><td data-label="Scope">${extra(get('scope'))}</td></tr>`;
  };
  return `${statsHtml(rows, slackingBelow, ['Fully enchanted', 'Some missing', `Under ${slackingBelow}%`])}
    ${roleGroups(rows, report.roles, ['Player', 'Score', 'Slots', 'Missing', 'Shoulder', 'Neck', 'Scope'], row, 'enchants')}
    <p class="soft"><b>Score</b> covers ${ENCHANT_SLOTS.filter(s => !s.extra).map(s => s.label.toLowerCase()).join(', ')}, checked at every pull. The off hand counts only when something is in it, books and orbs included. <b>Shoulder, neck and scope are shown but never change the score.</b> Scope is for hunters.</p>
    <p class="soft">If someone swapped gear, "3 of 17 pulls" is how often that slot had no enchant. The Slots column counts slots that were enchanted on every pull.</p>`;
}
