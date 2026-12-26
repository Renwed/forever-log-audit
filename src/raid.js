// The Consumables screen (view=raid in the link): every player grouped by role, with a score, ticks and coloured tags.
import { esc, classOf, help } from './format.js';
import { atPull, playerTotals } from './consumables.js';
import { duration } from './uptime.js';

const KINDS = ['flask', 'food', 'weapon'];
const DRUNK = ['offensive', 'protection', 'mana', 'health', 'healthstone', 'rune'];
const ROLES = [['tank', 'Tank'], ['healer', 'Healer'], ['dps', 'DPS'], ['', 'Role not known']];
const shorter = (cat, name) => (cat === 'flask' ? name.replace(/^Flask of (the )?/, '') : cat === 'food' ? name.replace(/^Well Fed: /, '') : name);
const add = (map, key, cat, field) => { const t = map.get(key) ?? map.set(key, { name: key, cat, pulls: 0, uses: 0, trash: 0 }).get(key); t[field]++; };

// One player over the given pulls. Pulls under the time limit count for uses only, as on the other screens.
export function raidRow(data, player, pulls, minMs, withTrash) {
  const totals = playerTotals(data, player.id, pulls, minMs, withTrash);
  if (!totals.pulls) return null;
  const mine = pulls.filter(f => f.friendlyPlayers?.includes(player.id)), counted = mine.filter(f => duration(f) >= minMs);
  const tags = new Map(), potions = new Map(), names = { flask: new Set(), food: new Set(), weapon: new Set() };
  for (const f of counted) {
    const s = data.state.get(`${f.id}:${player.id}`);
    for (const cat of ['flask', 'elixir', 'food', 'other']) for (const b of s[cat]) {
      add(tags, b.name, cat, 'pulls');
      if (b.atPull) names[cat]?.add(shorter(cat, b.name));
    }
    for (const n of new Set((s.weapons || []).filter(w => w.name).map(w => w.name))) { add(tags, n, 'weapon', 'pulls'); names.weapon.add(n); }
  }
  const ids = new Set(mine.map(f => f.id));
  for (const u of data.uses) {
    if (u.player !== player.id || !(u.phase === 'trash' ? withTrash : ids.has(u.fight))) continue;
    add(tags, u.name, u.cat, 'uses');
    if (u.phase === 'trash') add(tags, u.name, u.cat, 'trash');
    if (u.phase !== 'trash' && DRUNK.includes(u.cat)) add(potions, u.name, u.cat, 'uses');
  }
  const yes = KINDS.reduce((n, k) => n + totals[k].yes, 0), known = yes + KINDS.reduce((n, k) => n + totals[k].no, 0);
  const order = ['flask', 'elixir', 'food', 'weapon', 'other', ...DRUNK];
  const sorted = m => [...m.values()].sort((a, b) => order.indexOf(a.cat) - order.indexOf(b.cat) || b.uses - a.uses || b.pulls - a.pulls || a.name.localeCompare(b.name));
  return { player, totals, names, counted: counted.length, score: known ? (100 * yes) / known : null, tags: sorted(tags), potions: sorted(potions) };
}

// full: nothing missing. slacking: below the limit. partial: in between. null: the log cannot say.
export const grade = (score, slackingBelow) => (score == null ? null : score === 100 ? 'full' : score < slackingBelow ? 'slacking' : 'partial');
const mean = rows => { const l = rows.filter(r => r.score != null); return l.length ? l.reduce((n, r) => n + r.score, 0) / l.length : null; };
// Rounded down, so 100% always means nothing was missing.
export const whole = n => (n == null ? 'Unknown' : `${Math.floor(n + 1e-9)}%`);
export const COLOUR = { full: 'ok', partial: 'some', slacking: 'none' };

// The row of totals at the top. words: names for full, partial and slacking.
export function statsHtml(rows, slackingBelow, words) {
  const count = g => rows.filter(r => grade(r.score, slackingBelow) === g).length, unknown = count(null);
  const stat = (n, text, c = '') => `<div class="${c}"><b>${n}</b><span>${text}</span></div>`;
  return `<div class="stats">${stat(count('full'), words[0], 'ok')}${stat(count('partial'), words[1], 'some')}${stat(count('slacking'), words[2], 'none')}${unknown ? stat(unknown, 'Unknown') : ''}${stat(whole(mean(rows)), 'Average score')}</div>`;
}

// One folding table per role.
export const roleGroups = (rows, roles, heads, row, kind = '') => ROLES.map(([key, name]) => {
  const list = rows.filter(r => (roles?.[r.player.id] ?? '') === key), avg = mean(list);
  if (!list.length) return '';
  return `<details class="role" open><summary><b class="r-${key}">${name}</b><span class="soft">${list.length} player${list.length > 1 ? 's' : ''}</span>
    <svg class="meter" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width="${(avg ?? 0).toFixed(1)}" height="6"/></svg><span>${avg == null ? 'Unknown' : `${whole(avg)} average`}</span></summary>
    <table class="raid ${kind}"><thead><tr>${heads.map(t => `<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${list.map(row).join('')}</tbody></table></details>`;
}).join('');

export function raidHtml(data, pulls, people, roles, { minMs, withTrash, slackingBelow }) {
  const rows = people.map(p => raidRow(data, p, pulls, minMs, withTrash)).filter(Boolean);
  if (!rows.length) return '<p>No players match these filters.</p>';

  const check = (r, kind) => {
    const k = r.totals[kind], list = [...r.names[kind]].map(esc).join(', '), known = k.yes + k.no;
    const extra = k.unknown && known ? `<small>${k.unknown} unknown</small>` : '';
    if (!known) return '<span class="soft">Unknown</span>';
    if (!k.no) return `<span class="chip ok">✓ ${list}</span>${extra}`;
    if (!k.yes) return `<span class="chip none">✗ Missing</span>${list ? `<small>${list}</small>` : ''}${extra}`;
    return `<span class="chip some">${k.yes} of ${known} pulls</span><small>${list}</small>${extra}`;
  };
  // Boss potions have their own column, so here they only show if they were used on trash.
  const GROUPS = [['Flask', ['flask'], t => t.uses], ['Food', ['food'], t => t.uses], ['Weapon', ['weapon'], t => t.uses], ['Elixirs', ['elixir'], t => t.uses], ['Other', ['other'], t => t.uses], ['On trash', DRUNK, t => t.trash]];
  const used = r => GROUPS.map(([name, cats, uses]) => {
    const list = r.tags.filter(t => cats.includes(t.cat) && (uses(t) || t.pulls));
    return list.length ? `<dt>${name}</dt><dd>${list.map(t => `<span class="chip t-${t.cat}">${uses(t) ? `${uses(t)}x ` : ''}${esc(t.name)}${t.pulls ? ` <i>${t.pulls}/${r.counted}</i>` : ''}</span>`).join('')}</dd>` : '';
  }).join('');
  const row = r => `<tr><th scope="row"><button class="link${classOf(r.player)}" data-player="${r.player.id}">${esc(r.player.name)}</button></th>
    <td data-label="Score"><span class="chip score ${COLOUR[grade(r.score, slackingBelow)] ?? ''}">${whole(r.score)}</span></td>
    ${KINDS.map(k => `<td data-label="${k[0].toUpperCase() + k.slice(1)}">${check(r, k)}</td>`).join('')}
    <td data-label="Potions and runes"><div class="chips">${r.potions.map(t => `<span class="chip t-${t.cat}">${t.uses}x ${esc(t.name)}</span>`).join('') || '<span class="soft">None</span>'}</div></td>
    <td data-label="Consumables used">${used(r) ? `<dl class="used">${used(r)}</dl>` : '<span class="soft">None</span>'}</td></tr>`;
  return `${statsHtml(rows, slackingBelow, ['Fully buffed', 'Partial', 'Slacking'])}
    ${roleGroups(rows, roles, ['Player', 'Score', 'Flask', 'Food', 'Weapon', 'Potions and runes', 'Consumables used'], row)}
    ${help(`<p class="soft"><b>Score</b> is the share of flask, food and weapon checks that were there at the pull. Unknown is never counted against anyone. Slacking means below ${slackingBelow}%. Potions do not change the score.</p>
    <p class="soft"><b>4x</b> is how many times it was used${withTrash ? ', trash included' : ' on these pulls'}. <b>15/17</b> is how many pulls the buff was on. Elixirs and flasks show pulls, because most are drunk between fights, which Warcraft Logs does not record. The potions column covers boss pulls only. Potions used on trash are listed under "On trash".</p>`)}`;
}
