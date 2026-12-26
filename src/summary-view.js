// The night summary screen.
import { esc, clock, num, colour, classOf, help } from './format.js';
import { KINDS, USES } from './summary.js';

const pullLink = x => `<button class="link" data-fight="${x.fight.id}">${esc(x.fight.name)}, pull ${x.pull}</button>`;

export function summaryHtml(s, { limits, filtered, trash, discord, actors }) {
  const appliers = who => who.slice(0, 2).map(w => `${esc(actors.get(w.id)?.name ?? 'Unknown')} ${Math.round(w.share)}%`).join(', ');
  const problem = p => {
    const more = p.kind === 'debuff'
      ? (p.worst ? `Lowest: ${pullLink(p.worst)} at ${num(p.worst.value)}` : '') + (p.who.length ? `. Applied by ${appliers(p.who)}` : '')
      : `${p.missed.slice(0, 3).map(pullLink).join('; ')}${p.missed.length > 3 ? ` and ${p.missed.length - 3} more` : ''}`;
    const title = p.player ? `<button class="link${classOf(p.player)}" data-player="${p.player.id}">${esc(p.player.name)}</button>${esc(p.title.slice(p.player.name.length))}` : esc(p.title);
    return `<li><b>${title}</b><span class="amount">${esc(p.text)}</span><span class="soft">${more}</span></li>`;
  };
  const level = p => `<div class="level ${colour(p, limits)}">${num(p)}<svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect class="fill" width="${p.toFixed(1)}" height="6"/></svg></div>`;
  const shown = filtered ? s.averages.filter(a => a.state === 'ok') : s.averages;
  const debuffs = shown.map(a => a.state !== 'ok'
    ? `<tr><th scope="row">${esc(a.d.label)}</th><td class="none">${a.state === 'none' ? 'No provider' : '–'}</td><td></td></tr>`
    : `<tr><th scope="row">${esc(a.d.label)}</th><td>${level(a.uptime)}${a.full != null ? `<small class="stack ${colour(a.full, limits)}">${a.d.maxStacks} stacks ${num(a.full)}</small>` : ''}</td><td>${a.worst ? `${pullLink(a.worst)}<br><span class="soft">${a.d.maxStacks ? `${a.d.maxStacks} stacks ` : ''}${num(a.worst.value)}</span>` : ''}</td></tr>`).join('');
  const kinds = KINDS.map(([k, n]) => { const t = s.totals[k]; return `<tr><th scope="row">${n} at pull</th><td class="${t.no ? 'short-of' : ''}">${t.yes} of ${t.yes + t.no + t.unknown}${t.unknown ? `<small>${t.unknown} unknown</small>` : ''}</td><td></td></tr>`; }).join('');
  const uses = USES.map(([k, n]) => { const t = s.totals[k]; return `<tr><th scope="row">${n}</th><td>${t.combat + t.pre}${t.pre ? `<small>${t.pre} pre-pull</small>` : ''}</td><td>${trash ? t.trash : '–'}</td></tr>`; }).join('');
  return `<div class="stats"><div class="ok"><b>${s.kills}</b><span>Kill${s.kills === 1 ? '' : 's'}</span></div><div class="${s.wipes ? 'none' : ''}"><b>${s.wipes}</b><span>Wipe${s.wipes === 1 ? '' : 's'}</span></div><div><b>${clock(s.time)}</b><span>On bosses</span></div></div>
    ${s.left ? `<p class="soft">${s.left} short pull${s.left > 1 ? 's are' : ' is'} left out of averages.</p>` : ''}
    <section><h3>Biggest problems</h3>${s.problems.length ? `<ol class="problems">${s.problems.map(problem).join('')}</ol>` : `<p>${filtered ? 'The chosen players had a flask, food and weapon oil/stone at every pull, wherever the log shows it.' : 'Nothing is below target.'}</p>`}
    ${help(`<p class="soft">Ranked by how much of the night was affected: points below the green limit for debuffs, share of pulls for a missing flask, food or weapon oil/stone.${filtered ? ' Debuffs are not ranked while you filter by class or player.' : ''}</p>`)}</section>
    <div class="halves"><section><h3>Average debuff uptime</h3>${shown.length ? '' : '<p class="soft">The chosen players applied none of the tracked debuffs.</p>'}<div class="scroll" tabindex="0" aria-label="Average debuff uptime"${shown.length ? '' : ' hidden'}><table class="grid sum"><thead><tr><th scope="col">Debuff</th><th scope="col">Average</th><th scope="col">Lowest pull</th></tr></thead><tbody>${debuffs}</tbody></table></div></section>
    <section><h3>Consumables</h3><div class="scroll" tabindex="0" aria-label="Consumable totals"><table class="grid sum"><thead><tr><th scope="col">Consumable</th><th scope="col">Boss pulls</th><th scope="col">Trash</th></tr></thead><tbody>${kinds}<tr><th scope="row">Elixirs per player, per pull</th><td>${s.totals.elixirs == null ? 'Unknown' : s.totals.elixirs.toFixed(1)}</td><td></td></tr><tr><th scope="row">Pulls with a potion, per player</th><td>${s.totals.potted.yes} of ${s.totals.potted.of}</td><td></td></tr>${uses}</tbody></table></div>
    <p class="soft">Use between fights is not in the log.${trash ? '' : ' Trash is left out while you filter by pull type or boss.'}</p></section></div>
    <section><h3>Export</h3><p class="buttons"><button data-do="csv-debuffs">Download debuffs CSV</button><button data-do="csv-consumables">Download consumables CSV</button></p>
    <label class="block">Discord summary (you can edit it before copying)<textarea id="discord" rows="14" spellcheck="false">${esc(discord)}</textarea></label>
    <p class="buttons"><button class="primary" data-do="copy-discord">Copy for Discord</button></p></section>`;
}
