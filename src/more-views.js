// The damage taken, deaths, interrupts and rankings screens.
import { AVOIDABLE } from './config.js';
import { esc, clock, outcome, classOf, help } from './format.js';

const avoid = new Map(AVOIDABLE.flatMap(a => a.ids.map(id => [id, a])));
const big = n => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}m` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(Math.round(n)));
const name = p => `<b class="${classOf(p).trim()}">${esc(p?.name ?? 'Unknown')}</b>`;
const stat = (n, text, c = '') => `<div class="${c}"><b>${n}</b><span>${text}</span></div>`;
const table = (label, heads, body, kind = '') => `<div class="scroll" tabindex="0" aria-label="${label}"><table class="grid sum ${kind}"><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
const bar = share => `<svg class="share" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width="${share.toFixed(1)}" height="6"/></svg>`;
const names = report => new Map(report.abilities.map(a => [a.gameID, a.name]));
const count = (map, key, n = 1) => map.set(key, (map.get(key) || 0) + n);
const ranked = map => [...map].sort((a, b) => b[1] - a[1]);

// Is this hit one the player should have avoided? Some are only for the tanks to take.
export const avoidable = (ability, player, roles) => { const a = avoid.get(ability); return !!a && !(a.tanksOk && roles?.[player] === 'tank'); };

export function damageTotals(report, pulls, people) {
  const fights = new Set(pulls.map(f => f.id)), who = new Set(people.map(p => p.id));
  const players = new Map(people.map(p => [p.id, { player: p, total: 0, hits: 0, by: new Map() }])), abilities = new Map();
  for (const [fight, ability, player, damage, hits] of report.extra.damage) {
    if (!fights.has(fight) || !who.has(player)) continue;
    const boss = pulls.find(f => f.id === fight).name, key = `${boss}|${ability}`;
    const a = abilities.get(key) ?? abilities.set(key, { boss, ability, total: 0, hits: 0, by: new Map() }).get(key);
    a.total += damage; a.hits += hits; count(a.by, player, damage);
    if (!avoidable(ability, player, report.roles)) continue;
    const p = players.get(player), b = p.by.get(ability) ?? p.by.set(ability, [0, 0]).get(ability);
    p.total += damage; p.hits += hits; b[0] += damage; b[1] += hits;
  }
  return { players: [...players.values()].sort((a, b) => b.total - a.total || a.player.name.localeCompare(b.player.name)), abilities: [...abilities.values()].sort((a, b) => b.total - a.total) };
}

export function damageHtml(report, pulls, people) {
  const { players, abilities } = damageTotals(report, pulls, people), nm = names(report), actors = new Map(report.actors.map(a => [a.id, a]));
  const total = players.reduce((n, p) => n + p.total, 0), most = players[0]?.total || 1, clean = players.filter(p => !p.total).length;
  const rows = players.map(p => `<tr><th scope="row">${name(p.player)}</th><td class="wide"><b>${big(p.total)}</b>${bar((100 * p.total) / most)}</td><td>${p.hits}</td>
    <td class="long">${[...p.by].sort((a, b) => b[1][0] - a[1][0]).map(([id, [d, h]]) => `<span>${esc(nm.get(id))} <span class="soft">${big(d)}, ${h} hit${h > 1 ? 's' : ''}</span></span>`).join('') || '<span class="soft">Nothing avoidable</span>'}</td></tr>`).join('');
  const bosses = [...new Set(pulls.map(f => f.name))].map(b => {
    const list = abilities.filter(a => a.boss === b);
    if (!list.length) return '';
    return `<details class="role"><summary><b>${esc(b)}</b><span class="soft">${list.length} abilities</span></summary>${table(`Damage on ${esc(b)}`, ['Ability', 'Damage', 'Hits', 'Players hit', 'Most to', 'Avoidable?'], list.map(a => {
      const top = ranked(a.by)[0], rule = avoid.get(a.ability);
      return `<tr><th scope="row">${esc(nm.get(a.ability) ?? `#${a.ability}`)}</th><td>${big(a.total)}</td><td>${a.hits}</td><td>${a.by.size}</td><td>${name(actors.get(top[0]))} <span class="soft">${big(top[1])}</span></td><td>${rule ? `<span class="chip some">${rule.tanksOk ? 'Yes, except tanks' : 'Yes'}</span> <span class="soft">${esc(rule.tip)}</span>` : '<span class="soft">Not on the list</span>'}</td></tr>`;
    }).join(''), 'plain')}</details>`;
  }).join('');
  return `<div class="stats">${stat(big(total), 'Avoidable damage', total ? 'none' : 'ok')}${stat(players.reduce((n, p) => n + p.hits, 0), 'Avoidable hits')}${stat(clean, 'Players with none', 'ok')}</div>
    <section><h3>Avoidable damage by player</h3>${table('Avoidable damage by player', ['Player', 'Avoidable damage', 'Hits', 'From'], rows, 'lists')}</section>
    <section><h3>Everything that hit the raid, by boss</h3>${bosses || '<p class="soft">No boss abilities hit these players.</p>'}</section>
    ${help('<p class="soft">Which abilities count as avoidable comes from two written boss guides, and only where a guide says to move out of it or that only the tank should be hit. The list is <code>AVOIDABLE</code> in <code>src/config.js</code>, so you can change it. A hit can still be bad luck, or taken on purpose.</p><p class="soft">Damage includes the part that shields absorbed. Plain melee swings, and damage players do to themselves, are left out. Tanks are whoever Warcraft Logs lists as tanks.</p>')}`;
}

export function deathsHtml(report, pulls, people, pullNo) {
  const who = new Map(people.map(p => [p.id, p])), actors = new Map(report.actors.map(a => [a.id, a]));
  const list = report.extra.deaths.filter(d => who.has(d.id) && pulls.some(f => f.id === d.fight)).sort((a, b) => a.t - b.t);
  if (!list.length) return '<p>Nobody died on these pulls.</p>';
  const kills = new Set(pulls.filter(f => f.kill).map(f => f.id));
  const blow = d => d.blow?.name ?? 'Unknown', hitBy = d => { const s = actors.get(d.source); return s && s.name !== 'Environment' ? s.name : ''; };
  const causes = new Map(), each = new Map(people.map(p => [p.id, { all: 0, first: 0, causes: new Map() }]));
  for (const f of pulls) report.extra.deaths.filter(d => d.fight === f.id).sort((a, b) => a.t - b.t).forEach((d, i) => {
    if (!who.has(d.id)) return;
    const e = each.get(d.id);
    e.all++; if (!i) e.first++;
    count(e.causes, blow(d)); count(causes, blow(d));
  });
  const players = people.filter(p => each.get(p.id).all).sort((a, b) => each.get(b.id).all - each.get(a.id).all || a.name.localeCompare(b.name)).map(p => {
    const e = each.get(p.id);
    return `<tr><th scope="row">${name(p)}</th><td>${e.all}</td><td>${e.first || '<span class="soft">–</span>'}</td><td class="long">${ranked(e.causes).map(([n, c]) => `<span>${esc(n)}${c > 1 ? ` <span class="soft">${c}x</span>` : ''}</span>`).join('')}</td></tr>`;
  }).join('');
  const fights = pulls.map(f => {
    const here = list.filter(d => d.fight === f.id);
    if (!here.length) return '';
    return `<details class="role" open><summary><b>${esc(f.name)}, pull ${pullNo.get(f.id)}</b><span>${outcome(f)} ${clock(f.endTime - f.startTime)}</span><span class="soft">${here.length} death${here.length > 1 ? 's' : ''}</span></summary>${table(`Deaths on ${esc(f.name)}`, ['Player', 'At', 'Killed by', 'Last hits, newest first'], here.map(d => `<tr><th scope="row">${name(who.get(d.id))}</th><td>${clock(d.t - f.startTime)}</td>
      <td>${esc(blow(d))}${hitBy(d) ? ` <span class="soft">from ${esc(hitBy(d))}</span>` : ''}${d.blow && avoidable(d.blow.id, d.id, report.roles) ? ' <span class="chip some">Avoidable</span>' : ''}${d.overkill ? `<small>${big(d.overkill)} overkill</small>` : ''}</td>
      <td class="long">${d.last.map(x => `<span class="${x.heal ? 'kill' : ''}">${x.heal ? '+' : ''}${big(x.amount)} ${esc(x.name)} <span class="soft">${x.t === d.t || d.t - x.t < 50 ? 'at death' : `${((d.t - x.t) / 1000).toFixed(1)} s before`}</span></span>`).join('') || '<span class="soft">Not in the log</span>'}</td></tr>`).join(''), 'plain deaths')}</details>`;
  }).join('');
  const onKills = list.filter(d => kills.has(d.fight)).length;
  return `<div class="stats">${stat(list.length, 'Deaths')}${stat(onKills, 'On kills')}${stat(list.length - onKills, 'On wipes')}${stat(esc(ranked(causes)[0][0]), `Top killer, ${ranked(causes)[0][1]} death${ranked(causes)[0][1] > 1 ? 's' : ''}`, 'none')}</div>
    <section><h3>Who died</h3>${table('Deaths by player', ['Player', 'Deaths', 'First to die', 'Killed by'], players, 'lists')}</section>
    <section><h3>How they died</h3>${fights}</section>
    ${help('<p class="soft">"First to die" counts pulls where that player was the first in the raid to go down. On a wipe, the first deaths usually matter most, because later ones often come from the wipe itself. Feign Death is left out.</p>')}`;
}

export function controlTotals(report, pulls, people) {
  const fights = new Set(pulls.map(f => f.id)), who = new Set(people.map(p => p.id)), c = report.extra.control;
  const spell = () => ({ stopped: 0, finished: 0, by: new Map() });
  const stops = new Map(), dispels = new Map(), each = new Map(people.map(p => [p.id, { stops: new Map(), cures: new Map(), purges: new Map() }]));
  for (const [fight, player, ability] of c.stops) if (fights.has(fight)) {
    const s = stops.get(ability) ?? stops.set(ability, spell()).get(ability);
    s.stopped++; count(s.by, player);
    if (who.has(player)) count(each.get(player).stops, ability);
  }
  for (const [fight, ability] of c.finished) if (fights.has(fight)) (stops.get(ability) ?? stops.set(ability, spell()).get(ability)).finished++;
  for (const [fight, player, ability, buff] of c.dispels) if (fights.has(fight)) {
    const k = `${ability}:${buff}`, s = dispels.get(k) ?? dispels.set(k, { ability, buff, n: 0, by: new Map() }).get(k);
    s.n++; count(s.by, player);
    if (who.has(player)) count(each.get(player)[buff ? 'purges' : 'cures'], ability);
  }
  return { stops, dispels: [...dispels.values()].sort((a, b) => b.n - a.n), each };
}

export function controlHtml(report, pulls, people) {
  const { stops, dispels, each } = controlTotals(report, pulls, people), nm = names(report), actors = new Map(report.actors.map(a => [a.id, a]));
  const sum = m => [...m.values()].reduce((a, b) => a + b, 0), spell = id => esc(nm.get(id) ?? `#${id}`);
  const by = m => ranked(m).map(([id, n]) => `<span>${name(actors.get(id))} <span class="soft">${n}</span></span>`).join('');
  const rows = people.map(p => ({ p, e: each.get(p.id) })).map(x => ({ ...x, n: sum(x.e.stops) + sum(x.e.cures) + sum(x.e.purges) })).filter(x => x.n).sort((a, b) => b.n - a.n)
    .map(({ p, e }) => `<tr><th scope="row">${name(p)}</th>${['stops', 'cures', 'purges'].map(k => `<td>${sum(e[k]) || '<span class="soft">0</span>'}</td>`).join('')}<td class="long">${['stops', 'cures', 'purges'].flatMap(k => ranked(e[k])).map(([id, n]) => `<span>${spell(id)} <span class="soft">${n}</span></span>`).join('')}</td></tr>`).join('');
  const kicks = [...stops].sort((a, b) => b[1].finished + b[1].stopped - a[1].finished - a[1].stopped);
  const stopped = kicks.reduce((n, [, s]) => n + s.stopped, 0), through = kicks.reduce((n, [, s]) => n + s.finished, 0), cures = dispels.filter(d => !d.buff), purges = dispels.filter(d => d.buff);
  const block = (title, list, head) => (list.length ? `<section><h3>${title}</h3>${table(title, [head, 'Removed', 'By'], list.map(d => `<tr><th scope="row">${spell(d.ability)}</th><td>${d.n}</td><td class="long">${by(d.by)}</td></tr>`).join(''), 'lists')}</section>` : '');
  return `<div class="stats">${stat(stopped, 'Casts interrupted', 'ok')}${stat(through, 'Went through', through ? 'none' : '')}${stat(cures.reduce((n, d) => n + d.n, 0), 'Debuffs removed from the raid')}${stat(purges.reduce((n, d) => n + d.n, 0), 'Buffs removed from enemies')}</div>
    <section><h3>By player</h3>${rows ? table('Interrupts and dispels by player', ['Player', 'Interrupts', 'Debuffs removed', 'Enemy buffs removed', 'What'], rows, 'lists') : '<p class="soft">None of these players interrupted or dispelled anything.</p>'}</section>
    <section><h3>Enemy casts</h3>${kicks.length ? table('Enemy casts', ['Spell', 'Interrupted', 'Went through', 'By'], kicks.map(([id, s]) => `<tr><th scope="row">${spell(id)}</th><td>${s.stopped}</td><td class="${s.finished ? 'missing' : ''}">${s.finished}</td><td class="long">${by(s.by)}</td></tr>`).join(''), 'lists') : '<p class="soft">Nothing was interrupted on these pulls.</p>'}</section>
    <div class="halves">${block('Debuffs removed from the raid', cures, 'Debuff')}${block('Buffs removed from enemies', purges, 'Buff')}</div>
    ${help('<p class="soft">"Went through" counts finished casts of any spell that the raid interrupted at least once that night. A spell nobody ever interrupted is not listed, because the log cannot say whether it could have been.</p><p class="soft">Some debuffs should be removed only in the right place, so more dispels is not always better. The totals and spell tables cover the whole raid, even while you filter by class or player.</p>')}`;
}

const shade = p => (p == null ? '' : p >= 100 ? 'p-gold' : p >= 99 ? 'p-pink' : p >= 95 ? 'p-orange' : p >= 75 ? 'p-purple' : p >= 50 ? 'p-blue' : p >= 25 ? 'p-green' : 'p-grey');
export function ranksHtml(report, pulls, people) {
  const shown = new Set(pulls.map(f => f.id)), fights = report.extra.ranks.filter(r => shown.has(r.fight));
  if (!fights.length) return '<p>No rankings for these pulls. Warcraft Logs ranks boss kills only, and a new report can take a while to be ranked.</p>';
  const mean = l => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null), show = p => (p == null ? '–' : Math.floor(p));
  const wanted = new Set(people.map(p => p.name)), rows = new Map();
  for (const f of fights) for (const c of f.players) if (wanted.has(c.name)) {
    const r = rows.get(c.name) ?? rows.set(c.name, { name: c.name, subType: c.cls, at: new Map(), roles: new Map() }).get(c.name);
    r.at.set(f.fight, c); count(r.roles, c.role);
  }
  const all = [...rows.values()].map(r => ({ ...r, role: ranked(r.roles)[0][0], avg: mean([...r.at.values()].map(c => c.percent).filter(p => p != null)) }));
  const heads = ['Player', 'Average', ...fights.map(f => esc(f.name))];
  const group = (role, title) => {
    const list = all.filter(r => r.role === role).sort((a, b) => (b.avg ?? -1) - (a.avg ?? -1));
    if (!list.length) return '';
    return `<tr class="boss"><th scope="row">${title}</th>${'<td></td>'.repeat(fights.length + 1)}</tr>${list.map(r => `<tr><th scope="row">${name(r)}</th><td class="cell ${shade(r.avg)}">${show(r.avg)}</td>${fights.map(f => { const c = r.at.get(f.fight); return c ? `<td class="cell ${shade(c.percent)}" title="${esc(c.spec)}${c.best ? ', personal best' : ''}">${show(c.percent)}${c.best ? '<span class="sr"> personal best</span><span aria-hidden="true"> ★</span>' : ''}<small class="soft">${big(c.amount)} ${c.role === 'healer' ? 'HPS' : 'DPS'}</small></td>` : '<td class="none">–</td>'; }).join('')}</tr>`).join('')}`;
  };
  const line = (label, key) => `<tr class="night"><th scope="row">${label}</th><td class="${shade(mean(fights.map(f => f[key]).filter(p => p != null)))}">${show(mean(fights.map(f => f[key]).filter(p => p != null)))}</td>${fights.map(f => `<td class="${shade(f[key])}">${show(f[key])}</td>`).join('')}</tr>`;
  return `<div class="scroll" tabindex="0" aria-label="Rankings"><table class="grid ranks"><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${line('Raid speed', 'speed')}${line('Raid execution', 'execution')}${group('dps', 'DPS')}${group('healer', 'Healers')}${group('tank', 'Tanks')}</tbody></table></div>
    <p class="soft">Each number is the percentile on Warcraft Logs: 94 means better than 94% of ranked players of the same class and spec on that boss. ★ is a personal best.</p>
    ${help('<p class="soft">Healers are ranked on healing, everyone else on damage, and tanks are ranked on damage too. Only kills are ranked. Percentiles move as more raids are logged, so use "Reload from Warcraft Logs" for fresh ones. Averages and percentiles are rounded down.</p>')}`;
}
