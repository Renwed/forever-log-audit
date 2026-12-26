// The Enchants screen: which gear slots had a permanent enchant at each pull.
import { ENCHANTS, ENCHANT_SLOTS, ENCHANT_COSTS } from './config.js';
import { esc, classOf, help } from './format.js';
import { duration } from './uptime.js';
import { grade, whole, COLOUR, statsHtml, roleGroups } from './raid.js';

// The same ID can sit on several slots (1887 is on bracers, gloves and boots), so the slot picks the name.
const names = new Map();
for (const [id, name, ...types] of ENCHANTS) names.set(id, [...(names.get(id) || []), { name, types }]);
export function enchantName(id, type) {
  const list = names.get(id);
  if (!list) return `Enchant #${id}`;
  return (list.find(e => e.types.includes(type)) ?? list[0]).name.replace(/^Enchant .+? - /, '');
}
const costs = new Map(ENCHANT_COSTS.map(([id, type, gold]) => [`${id}:${type}`, { gold }]));

const isScopable = icon => /bow|rifle|gun|musket|blunderbuss/i.test(icon || '');

// One player over the given pulls. An empty slot is not counted, and neither is a slot marked "extra".
export function enchantRow(infos, player, pulls) {
  const mine = pulls.filter(f => f.friendlyPlayers?.includes(player.id));
  if (!mine.length) return null;
  const slots = ENCHANT_SLOTS.map(s => ({ ...s, yes: 0, no: 0, names: new Map(), gaps: [] }));
  let known = 0;
  for (const f of mine) {
    const gear = infos.get(`${f.id}:${player.id}`)?.slots;
    if (!gear) continue;
    known++;
    for (const s of slots) {
      const g = gear[s.slot];
      if (!g) continue;
      if (s.scope && (player.subType !== 'Hunter' || !isScopable(g.icon))) continue;
      if (g.enchant) { s.yes++; s.names.set(g.enchant, (s.names.get(g.enchant) || 0) + 1); } else { s.no++; s.gaps.push(f); }
    }
  }
  const worn = slots.filter(s => s.yes + s.no), scored = worn.filter(s => !s.extra);
  const yes = scored.reduce((n, s) => n + s.yes, 0), all = scored.reduce((n, s) => n + s.yes + s.no, 0);
  const high = worn.flatMap(s => [...s.names].map(([id, pulls]) => ({ label: s.label, name: enchantName(id, s.type), pulls, of: s.yes + s.no, ...costs.get(`${id}:${s.type}`) }))).filter(h => h.gold).sort((a, b) => b.gold - a.gold);
  return { player, known, high, scored, extras: worn.filter(s => s.extra), score: all ? (100 * yes) / all : null };
}

// The same gaps read by fight: slots bare on every pull first, then each fight with anything else missing.
export function gapsByFight(scored) {
  const always = scored.filter(s => s.no && !s.yes), fights = new Map();
  for (const s of scored) if (s.no && s.yes) for (const f of s.gaps) fights.set(f, [...(fights.get(f) || []), s.label]);
  return { always: always.map(s => s.label), fights: [...fights].sort((a, b) => a[0].startTime - b[0].startTime) };
}

export function enchantsHtml(report, pulls, people, { minMs, slackingBelow, highEndGold, pullNo }) {
  const infos = new Map(report.info.map(i => [`${i.fight}:${i.sourceID}`, i]));
  const counted = pulls.filter(f => duration(f) >= minMs);
  const rows = people.map(p => enchantRow(infos, p, counted)).filter(Boolean);
  if (!rows.length) return '<p>No players match these filters.</p>';
  const list = s => [...s.names.keys()].map(id => esc(enchantName(id, s.type))).join(', ');
  const part = s => (s.yes && s.no ? ` <i>${s.no} of ${s.yes + s.no} pulls</i>` : '');
  const extra = s => (!s ? '<span class="soft">–</span>' : !s.yes ? '<span class="soft">None</span>' : `<span class="has">${list(s)}</span>${s.no ? `<small>${s.yes} of ${s.yes + s.no} pulls</small>` : ''}`);
  const byFight = r => {
    const g = gapsByFight(r.scored);
    if (!g.always.length && !g.fights.length) return '';
    return `<details class="gear"><summary>Show missing by fight</summary><ul>${g.always.length ? `<li><b>${r.known === 1 ? 'The only pull' : 'Every pull'}:</b> ${g.always.join(', ')}</li>` : ''}${g.fights.map(([f, l]) => `<li><b>${esc(f.name)}, pull ${pullNo.get(f.id)}:</b> ${g.always.length ? 'also ' : ''}${l.join(', ')}</li>`).join('')}</ul></details>`;
  };
  const row = r => {
    const c = COLOUR[grade(r.score, slackingBelow)] ?? '', name = `<th scope="row"><button class="link${classOf(r.player)}" data-player="${r.player.id}">${esc(r.player.name)}</button></th>`;
    if (r.score == null) return `<tr>${name}<td data-label="Score"><span class="chip score">Unknown</span></td><td data-label="Slots">–</td><td data-label="Missing"><span class="soft">The log has no gear for this player.</span></td><td data-label="Shoulder">–</td><td data-label="High-end">–</td></tr>`;
    const full = r.scored.filter(s => !s.no).length, missing = r.scored.filter(s => s.no), shoulder = r.extras.find(s => s.key === 'shoulder');
    const listed = [...r.scored.filter(s => s.yes), ...r.extras.filter(s => s !== shoulder)];
    const high = r.high.filter(h => h.gold >= highEndGold);
    return `<tr>${name}<td data-label="Score"><span class="chip score ${c}">${whole(r.score)}</span></td>
      <td data-label="Slots"><span class="chip ${missing.length ? 'none' : 'ok'}">${missing.length ? '✗' : '✓'} ${full}/${r.scored.length}</span></td>
      <td data-label="Missing"><div class="chips">${missing.map(s => `<span class="chip none">${s.label}${part(s)}</span>`).join('') || '<span class="soft">–</span>'}</div>
        ${byFight(r)}<details class="gear"><summary>Show enchants</summary><ul>${listed.map(s => `<li><span class="soft">${s.label}:</span> ${list(s) || '<span class="soft">None</span>'}</li>`).join('')}</ul></details></td>
      <td data-label="Shoulder">${extra(shoulder)}</td>
      <td data-label="High-end"><div class="chips">${high.map(h => `<span class="chip high">${h.label}: ${esc(h.name)}${h.pulls < h.of ? ` <i>${h.pulls} of ${h.of} pulls</i>` : ''}</span>`).join('') || '<span class="soft">–</span>'}</div></td></tr>`;
  };
  return `${statsHtml(rows, slackingBelow, ['Fully enchanted', 'Some missing', `Under ${slackingBelow}%`])}
    ${roleGroups(rows, report.roles, ['Player', 'Score', 'Slots', 'Missing', 'Shoulder', 'High-end'], row, 'enchants')}
    ${help(`<p class="soft"><b>Score</b> covers ${ENCHANT_SLOTS.filter(s => !s.extra).map(s => s.label.toLowerCase()).join(', ')}, checked at every pull. The off hand counts only when something is in it, books and orbs included. <b>Shoulder, neck and scope never change the score.</b> Neck and hunter scopes are under "Show enchants".</p>
    <p class="soft"><b>High-end</b> lists the most expensive enchants, going by auction prices on 25 December 2026. Having none of these is not a problem and does not change the score.</p>
    <p class="soft">If someone swapped gear, "3 of 17 pulls" is how often that slot had no enchant, and "Show missing by fight" says which ones. The Slots column counts slots that were enchanted on every pull.</p>`)}`;
}
