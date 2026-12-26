// Data for the damage, deaths, interrupts, rankings and compare screens. Each part loads the first time you open its screen.
import { gql, allEvents } from './api.js';
import { cachePut } from './cache.js';
import { isBossPull } from './report.js';

const LIMIT = 'rateLimitData { limitPerHour pointsSpentThisHour pointsResetIn currentRequest }';
const ask = async (body, code, ids) => (await gql(`query($code: String!, $ids: [Int]) { ${LIMIT} reportData { report(code: $code, allowUnlisted: true) { ${body} } } }`, { code, ids })).reportData.report;
const VERSION = 1;  // raise this if the saved shape below changes

// Hits by enemies, added up per pull, ability and player: [fight, ability, player, damage, hits]. Absorbed damage counts.
export function addUpDamage(events, actors) {
  const kind = new Map(actors.map(a => [a.id, a.type])), sums = new Map();
  for (const e of events) {
    if (kind.get(e.targetID) !== 'Player' || ['Player', 'Pet'].includes(kind.get(e.sourceID)) || e.sourceIsFriendly) continue;
    const amount = (e.amount || 0) + (e.absorbed || 0);
    if (!amount) continue;
    const k = `${e.fight}:${e.abilityGameID}:${e.targetID}`, s = sums.get(k) ?? sums.set(k, [e.fight, e.abilityGameID, e.targetID, 0, 0]).get(k);
    s[3] += amount; s[4]++;
  }
  return [...sums.values()];
}

// Casts that finished: [fight, ability]. A channel that was started and then interrupted is not a finished cast.
export function finishedCasts(casts, stops) {
  const byKey = new Map();
  for (const e of casts) if (e.type === 'cast') { const k = `${e.fight}:${e.sourceID}:${e.sourceInstance || 1}:${e.abilityGameID}`; byKey.set(k, [...(byKey.get(k) || []), e.timestamp]); }
  const out = [];
  for (const [k, times] of byKey) {
    const [fight, source, instance, ability] = k.split(':').map(Number);
    const cut = stops.filter(s => s.fight === fight && s.targetID === source && (s.targetInstance || 1) === instance && s.extraAbilityGameID === ability).map(s => s.timestamp);
    times.forEach((t, i) => { if (!cut.some(c => c >= t && c - t < 10000 && c < (times[i + 1] ?? Infinity))) out.push([fight, ability]); });
  }
  return out;
}

// What killed someone, and the last hits before it, newest first.
export const trimDeath = e => ({
  fight: e.fight, id: e.id, t: e.timestamp, overkill: e.overkill || 0, window: e.deathWindow || 0,
  blow: e.killingBlow ? { id: e.killingBlow.guid, name: e.killingBlow.name } : null,
  source: (e.events || []).find(x => x.type === 'damage')?.sourceID ?? null,
  last: (e.events || []).filter(x => x.type === 'damage' || x.type === 'heal').slice(0, 6).map(x => ({ t: x.timestamp, heal: x.type === 'heal', amount: (x.amount || 0) + (x.absorbed || 0), name: x.ability?.name ?? 'Unknown', source: x.sourceID })),
});

// Damage dealers and tanks are ranked on damage, healers on healing.
export function readRanks(dps, hps) {
  const healing = new Map((hps?.data || []).map(f => [f.fightID, f]));
  return (dps?.data || []).map(f => {
    const list = (from, key, role) => (from?.roles?.[key]?.characters || []).filter(c => c.name && !/ & /.test(c.name)).map(c => ({ name: c.name, cls: c.class, spec: c.spec, role, amount: c.amount, percent: c.rankPercent ?? null, best: !!c.best && c.best !== '-' && c.best === c.rank }));
    return { fight: f.fightID, name: f.encounter?.name, speed: f.speed?.rankPercent ?? null, execution: f.execution?.rankPercent ?? null,
      players: [...list(f, 'tanks', 'tank'), ...list(healing.get(f.fightID), 'healers', 'healer'), ...list(f, 'dps', 'dps')] };
  });
}

const LOADERS = {
  async damage(code, report, span, say) {
    // Ability 1 is a plain melee swing. Those are nearly all on the tanks, and leaving them out keeps this quick.
    const events = await allEvents({ ...span, type: 'DamageTaken', side: 'Friendlies', filter: 'ability.id != 1' }, n => say(`Loading damage taken (${n.toLocaleString()} hits)`));
    return addUpDamage(events, report.actors);
  },
  async control(code, report, span, say) {
    say('Loading interrupts and dispels');
    const stops = await allEvents({ ...span, type: 'Interrupts', side: 'Friendlies' });
    const dispels = await allEvents({ ...span, type: 'Dispels', side: 'Friendlies' });
    const ids = [...new Set(stops.map(s => s.extraAbilityGameID))].filter(Boolean);
    const casts = ids.length ? await allEvents({ ...span, type: 'Casts', side: 'Enemies', filter: `ability.id in (${ids.join(',')})` }) : [];
    return { stops: stops.map(s => [s.fight, s.sourceID, s.extraAbilityGameID]), dispels: dispels.map(d => [d.fight, d.sourceID, d.extraAbilityGameID, d.isBuff ? 1 : 0]), finished: finishedCasts(casts, stops) };
  },
  async deaths(code, report, span, say) {
    say('Loading deaths');
    const table = (await ask('t: table(fightIDs: $ids, dataType: Deaths)', code, span.ids)).t;
    // Only deaths the event list also has, which leaves out Feign Death.
    const real = new Set(report.playerDeaths.map(d => `${d.fight}:${d.targetID}:${d.timestamp}`));
    return (table?.data?.entries || []).filter(e => real.has(`${e.fight}:${e.id}:${e.timestamp}`)).map(trimDeath);
  },
  async ranks(code, report, span, say) {
    say('Loading rankings');
    const kills = report.fights.filter(f => isBossPull(f) && f.kill).map(f => f.id);
    if (!kills.length) return [];
    const r = await ask('dps: rankings(fightIDs: $ids, playerMetric: dps) hps: rankings(fightIDs: $ids, playerMetric: hps)', code, kills);
    return readRanks(r.dps, r.hps);
  },
  // Other raids by the same guild, to pick from on the compare screen.
  async compare(code, report, span, say) {
    say('Looking for other raids by this guild');
    try {
      const { guild, zone } = (await gql(`query($code: String!) { ${LIMIT} reportData { report(code: $code, allowUnlisted: true) { guild { id } zone { id } } } }`, { code })).reportData.report;
      if (!guild) return [];
      const list = (await gql(`query($g: Int) { ${LIMIT} reportData { reports(guildID: $g, limit: 25) { data { code title startTime zone { id name } } } } }`, { g: guild.id })).reportData.reports.data;
      return list.filter(r => r.code !== code).map(r => ({ code: r.code, title: r.title, start: r.startTime, zone: r.zone?.name ?? '', same: !!zone && r.zone?.id === zone.id }));
    } catch (e) { console.warn('Guild raids could not be listed', e); return null; }
  },
};
export const hasExtra = (report, what) => !(what in LOADERS) || (report.extra?.v === VERSION && what in report.extra);

export async function loadExtra(code, report, what, say) {
  if (report.extra?.v !== VERSION) report.extra = { v: VERSION };
  const pulls = report.fights.filter(isBossPull);
  const span = { code, ids: pulls.map(f => f.id), start: pulls[0]?.startTime, end: Math.max(...pulls.map(f => f.endTime)) };
  report.extra[what] = pulls.length ? await LOADERS[what](code, report, span, say) : [];
  const { meta, fromCache, ...save } = report;
  // The list of raids changes from week to week, so it is not kept.
  await cachePut(code, { ...save, extra: Object.fromEntries(Object.entries(save.extra).filter(([k]) => k !== 'compare')) });
}
