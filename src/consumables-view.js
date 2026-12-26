// The Consumable summary screen (view=consumables in the link): night totals, one pull, and one player.
import { esc, clock, outcome, classOf, help } from './format.js';
import { atPull, kindUptime, playerTotals } from './consumables.js';
import { duration } from './uptime.js';

const USES = [['offensive', 'Offensive'], ['protection', 'Protection'], ['mana', 'Mana'], ['health', 'Health'], ['healthstone', 'Healthstone'], ['rune', 'Runes'], ['other', 'Other']];
const MISSING = '<b class="missing">Missing</b>', UNKNOWN = '<span class="soft">Unknown</span>';
const GAPS = 'Warcraft Logs records nothing between fights. Something used there only shows if its buff is still up at the next pull, so potions, runes and stones used between fights can be missed.';

const when = u => (u.phase === 'pre' ? (u.t == null ? 'pre-pull' : `pre-pull, ${clock(-u.t)} before`) : clock(u.t));
const useText = u => `${esc(u.name)}${u.school ? ` (${esc(u.school)})` : ''} <span class="soft">${when(u)}</span>`;
const th = list => list.map(t => `<th scope="col">${t}</th>`).join('');
const playerLink = p => `<button class="link${classOf(p)}" data-player="${p.id}">${esc(p.name)}</button><br><span class="soft">${esc(p.subType)}</span>`;

const deathText = s => (s.died.length ? `<br><span class="wipe">Died ${s.died.map(clock).join(', ')}</span>` : '');

// What a player had at one pull: flask, food, weapons, elixirs.
function buffCells(s, f) {
  const kind = cat => {
    const st = atPull(s, cat), list = s[cat], up = Math.round(100 * kindUptime(s, cat, f));
    const names = list.map(b => `${esc(b.name)}${b.atPull ? '' : ' <span class="soft">(after pull)</span>'}`).join('<br>');
    const body = st === 'yes' ? names : (st === 'no' ? MISSING : UNKNOWN) + (names ? `<br>${names}` : '');
    return `<td>${body}${list.length ? `<small>up ${up}%</small>` : ''}</td>`;
  };
  const weapons = !s.weapons || !s.weapons.length ? UNKNOWN : s.weapons.map(w => `${s.weapons.length > 1 ? `<span class="soft">${w.hand}:</span> ` : ''}${{ ok: esc(w.name), unmapped: `${esc(w.name)} <span class="soft">(unmapped)</span>`, missing: MISSING, unknown: UNKNOWN }[w.state]}`).join('<br>');
  const elixirs = s.elixir.map(b => `${esc(b.name)} <span class="soft">${b.atPull ? '' : 'after pull, '}${Math.round((100 * b.active) / duration(f))}%</span>`).join('<br>') || (s.known ? '–' : UNKNOWN);
  return kind('flask') + kind('food') + `<td>${weapons}</td><td>${elixirs}</td>`;
}
const otherBuffs = s => s.other.filter(b => b.atPull).map(b => `${esc(b.name)} <span class="soft">at pull</span>`);

export function pullTable(data, f, people) {
  const rows = people.filter(p => f.friendlyPlayers?.includes(p.id)).map(p => {
    const s = data.state.get(`${f.id}:${p.id}`), uses = data.uses.filter(u => u.player === p.id && u.fight === f.id && u.phase !== 'trash');
    const cell = cat => `<td>${[...(cat === 'other' ? otherBuffs(s) : []), ...uses.filter(u => u.cat === cat).map(useText)].join('<br>') || '<span class="soft">–</span>'}</td>`;
    return `<tr><th scope="row">${playerLink(p)}${deathText(s)}</th>${buffCells(s, f)}${USES.map(([c]) => cell(c)).join('')}</tr>`;
  });
  return `<h3>Consumables on this pull</h3><div class="scroll" tabindex="0" aria-label="Consumables on this pull"><table class="grid food"><thead><tr>${th(['Player', 'Flask', 'Food', 'Weapon', 'Elixirs', ...USES.map(u => u[1])])}</tr></thead><tbody>${rows.join('')}</tbody></table></div>
    ${help(`<p class="soft">Percentages are how long the buff was up during the pull. Dying removes elixirs, but not flasks or food. ${GAPS}</p>`)}`;
}

export function nightTable(data, pulls, people, ctx) {
  const min = ctx.min * 1000;
  const kind = (k, up = true) => {
    const n = k.yes + k.no + k.unknown;
    if (!n) return '<td class="soft">–</td>';
    return `<td class="${k.no ? 'short-of' : ''}">${k.yes} of ${n}${up && k.uptime != null ? `<small>up ${Math.round(k.uptime)}%</small>` : ''}${k.unknown ? `<small>${k.unknown} unknown</small>` : ''}</td>`;
  };
  const count = c => {
    const main = c.combat + c.pre;
    const extra = [c.pre && `${c.pre} pre-pull`, c.trash && `+${c.trash} on trash`].filter(Boolean).map(x => `<small>${x}</small>`).join('');
    return `<td>${main || extra ? main : '<span class="soft">0</span>'}${extra}</td>`;
  };
  const sum = {}, pots = { yes: 0, of: 0 };
  const rows = people.map(p => {
    const t = playerTotals(data, p.id, pulls, min, ctx.trash);
    if (!t.pulls) return '';
    pots.yes += t.potted.yes; pots.of += t.potted.of;
    for (const [c] of USES) for (const k of ['combat', 'pre', 'trash']) (sum[c] ??= { combat: 0, pre: 0, trash: 0 })[k] += t[c][k];
    for (const c of ['flask', 'food', 'weapon']) for (const k of ['yes', 'no', 'unknown']) (sum[c] ??= { yes: 0, no: 0, unknown: 0, uptime: null })[k] += t[c][k];
    return `<tr><th scope="row">${playerLink(p)}</th>${kind(t.flask)}${kind(t.food)}${kind(t.weapon, false)}<td>${t.elixirs == null ? UNKNOWN : t.elixirs.toFixed(1)}</td><td>${t.potted.of ? `${t.potted.yes} of ${t.potted.of}` : '–'}</td>${USES.map(([c]) => count(t[c])).join('')}</tr>`;
  }).join('');
  if (!rows) return '<p>No players match these filters.</p>';
  const total = `<tr class="night"><th scope="row">Everyone</th>${kind(sum.flask)}${kind(sum.food)}${kind(sum.weapon, false)}<td></td><td>${pots.yes} of ${pots.of}</td>${USES.map(([c]) => count(sum[c])).join('')}</tr>`;
  return `<div class="scroll" tabindex="0" aria-label="Consumables for the night"><table class="grid food"><thead><tr>${th(['Player', 'Flask at pull', 'Food at pull', 'Weapon at pull', 'Elixirs per pull', 'Pulls with a potion', ...USES.map(u => u[1])])}</tr></thead><tbody>${total}${rows}</tbody></table></div>
    <p class="soft">Red means it was missing on at least one pull. Choose a player to see their whole night.</p>
    ${help(`<p class="soft">"Weapon at pull" needs an oil, stone or poison on every weapon. "Pulls with a potion" counts pulls with an offensive, protection, mana or health potion.${ctx.trash ? '' : ' Trash is left out while you filter by pull type or boss.'}</p><p class="soft">${GAPS}</p>`)}${unmappedHtml(data, ctx.actors)}`;
}

export function playerView(data, pulls, player, ctx) {
  const mine = pulls.filter(f => f.friendlyPlayers?.includes(player.id));
  const uses = data.uses.filter(u => u.player === player.id);
  const rows = mine.map(f => {
    const s = data.state.get(`${f.id}:${player.id}`), used = uses.filter(u => u.fight === f.id && u.phase !== 'trash');
    return `<tr><th scope="row"><button class="link" data-fight="${f.id}">${esc(f.name)}</button><br>${outcome(f)} ${clock(duration(f))}${duration(f) < ctx.min * 1000 ? '<br><span class="soft">Not in averages</span>' : ''}${deathText(s)}</th>${buffCells(s, f)}<td>${[...otherBuffs(s), ...used.map(useText)].join('<br>') || '<span class="soft">Nothing</span>'}</td></tr>`;
  }).join('');
  const trash = ctx.trash ? uses.filter(u => u.phase === 'trash') : [];
  return `<div class="title"><h2 class="${classOf(player).trim()}">${esc(player.name)}</h2><span class="soft">${esc(player.subType)}</span><button class="link" data-player="">All players</button></div>
    ${nightTableRow(data, pulls, player, ctx)}
    <p class="soft">Healthstones, Dark Runes and Demonic Runes share one cooldown, so using one means less of the other. Mana gems and Thistle Tea share it too.</p>
    <div class="scroll" tabindex="0" aria-label="Every pull for this player"><table class="grid food"><thead><tr>${th(['Pull', 'Flask', 'Food', 'Weapon', 'Elixirs', 'Used'])}</tr></thead><tbody>${rows}</tbody></table></div>
    <h3>On trash</h3>${ctx.trash ? (trash.length ? `<ul>${trash.map(u => `<li>${esc(u.name)} <span class="soft">${esc(ctx.fights.get(u.fight)?.name ?? 'Trash')}, ${clock(u.at - ctx.nightStart)} into the raid</span></li>`).join('')}</ul>` : '<p class="soft">Nothing logged on trash.</p>') : '<p class="soft">Hidden while you filter by pull type or boss.</p>'}
    <p class="soft">${GAPS}</p>`;
}

function nightTableRow(data, pulls, player, ctx) {
  const t = playerTotals(data, player.id, pulls, ctx.min * 1000, ctx.trash);
  const parts = [['Flask', t.flask], ['Food', t.food], ['Weapon', t.weapon]].map(([n, k]) => `<span><span>${n} at pull</span> ${k.yes} of ${k.yes + k.no + k.unknown}${k.unknown ? ` (${k.unknown} unknown)` : ''}</span>`);
  parts.push(`<span><span>Pulls with a potion</span> ${t.potted.yes} of ${t.potted.of}</span>`);
  for (const [c, n] of USES) { const k = t[c]; parts.push(`<span><span>${n}</span> ${k.combat + k.pre}${k.pre ? ` (${k.pre} pre-pull)` : ''}${k.trash ? ` +${k.trash} trash` : ''}</span>`); }
  return `<div class="facts big">${parts.join('')}</div>`;
}

export function unmappedHtml(data, actors) {
  if (!data.unmapped.length) return '<p class="soft">Unmapped: none. Every consumable-looking buff and cast in this report is recognised.</p>';
  return `<section class="unmapped"><h3>Unmapped (${data.unmapped.length})</h3><p class="soft">These look like consumables but are not in the config file. Add them to a group in <code>src/config.js</code>, or to <code>NOT_CONSUMABLES</code> to hide them.</p>
    <ul>${data.unmapped.map(u => `<li>${esc(u.name)} <code>${esc(typeof u.key === 'number' ? `#${u.key}` : u.key)}</code> <span class="soft">${[...u.kinds].join(', ')}, ${u.times} time${u.times > 1 ? 's' : ''}: ${esc([...u.players].map(id => actors.get(id)?.name).filter(Boolean).slice(0, 6).join(', '))}${u.players.size > 6 ? ` and ${u.players.size - 6} more` : ''}</span></li>`).join('')}</ul></section>`;
}
