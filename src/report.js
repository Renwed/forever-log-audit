// Turns a pasted link into a loaded report.
import { DEBUFFS, CONSUMABLES, NOT_CONSUMABLES, ENCHANT_SLOTS } from './config.js';
import { baseName } from './names.js';
import { gql, allEvents, REPORT_META, REPORT_BODY, PLAYER_ROLES, firstHitsQuery } from './api.js';
import { cacheGet, cachePut } from './cache.js';
import { consumableIds, trimInfo } from './consumables.js';

// Accepts full links, links with ?fight= or #fight=, and bare codes.
export function parseReport(text) {
  const s = text.trim();
  const code = /reports\/((?:a:)?[A-Za-z0-9]{16})(?![A-Za-z0-9])/.exec(s)?.[1] ?? /^((?:a:)?[A-Za-z0-9]{16})(?=$|[?#])/.exec(s)?.[1];
  if (!code) return null;
  const fight = /[?&#]fight=(\d+|last)\b/.exec(s)?.[1] ?? null;
  const host = /([a-z0-9.-]*warcraftlogs\.com)/i.exec(s)?.[1]?.toLowerCase();
  return { code, fight, wrongSite: !!host && host !== 'forever.warcraftlogs.com' };
}

// Spell IDs for each tracked debuff, taken from this report's own data.
export function matchAbilities(abilities) {
  const map = {};
  for (const d of DEBUFFS) {
    const names = new Set(d.names.map(baseName));
    map[d.key] = abilities.filter(a => names.has(baseName(a.name)));
  }
  return map;
}

// Whole-dungeon "Last Run" segments contain many bosses, so they are not pulls.
export const isDungeonRun = f => f.completeRaid || !!f.dungeonPulls?.length;
export const isBossPull = f => f.encounterID > 0 && !isDungeonRun(f);

export function bossesOf(fight, actors) {
  const npcs = (fight.enemyNPCs || []).map(n => ({ ...n, actor: actors.get(n.id) })).filter(n => n.actor);
  const flagged = npcs.filter(n => n.actor.subType === 'Boss');
  if (flagged.length) return { list: flagged, guessed: false };
  const named = npcs.filter(n => n.actor.name === fight.name);
  // Nothing is marked as a boss: use the name match, else every one-off enemy, and say so.
  return { list: named.length ? named : npcs.filter(n => (n.instanceCount || 1) === 1), guessed: true };
}

async function firstHits(code, pulls, actors, say) {
  let jobs = pulls.flatMap(f => bossesOf(f, actors).list.map(n => ({ fight: f.id, target: n.id, start: f.startTime, end: f.endTime })));
  const found = {};
  while (jobs.length) {
    say(`Finding when each boss joined (${jobs.length} left)`);
    const batch = jobs.splice(0, 15);
    const rep = (await gql(firstHitsQuery(batch), { code })).reportData.report;
    batch.forEach((j, i) => {
      const { data, nextPageTimestamp: next } = rep[`h${i}`];
      const hit = data.find(e => e.targetID === j.target);
      if (hit) found[`${j.fight}:${j.target}`] = hit.timestamp;
      else if (next != null && next > j.start) jobs.push({ ...j, start: next });
    });
  }
  return found;
}

// { playerId: 'tank' | 'healer' | 'dps' }. Someone who changed role gets the one they played most.
export function readRoles(details) {
  const d = details?.data?.playerDetails ?? details?.playerDetails ?? details ?? {}, best = {};
  for (const [key, role] of [['tanks', 'tank'], ['healers', 'healer'], ['dps', 'dps']]) for (const p of Array.isArray(d[key]) ? d[key] : []) {
    const n = (p.specs || []).reduce((sum, s) => sum + (s.count || 0), 0);
    if (!best[p.id] || n > best[p.id].n) best[p.id] = { role, n };
  }
  return Object.fromEntries(Object.entries(best).map(([id, b]) => [id, b.role]));
}

export async function loadReport(code, say, fresh = false) {
  say('Checking the report');
  const meta = (await gql(REPORT_META, { code })).reportData.report;
  if (!meta) throw new Error('Report not found, or your Warcraft Logs account cannot see it.');
  if (meta.archiveStatus?.isArchived && !meta.archiveStatus.isAccessible) throw new Error('This report is archived. Your account needs archive access to read it.');

  // The cached copy is used only if the report and the tracked spells are unchanged.
  const stamp = JSON.stringify([5, ENCHANT_SLOTS, meta.revision, meta.segments, meta.endTime, DEBUFFS.map(d => d.names), CONSUMABLES, NOT_CONSUMABLES]);
  const cached = fresh ? null : await cacheGet(code);
  if (cached?.stamp === stamp) return { ...cached, meta, fromCache: true };

  say('Loading fights and players');
  const body = (await gql(REPORT_BODY, { code })).reportData.report;
  const fights = body.fights || [];
  const actors = new Map(body.masterData.actors.map(a => [a.id, a]));
  const pulls = fights.filter(isBossPull);
  let debuffs = [], deaths = [], hits = {}, info = [], buffs = [], playerDeaths = [], roles = {};
  if (pulls.length) {
    const vars = { code, ids: pulls.map(f => f.id), start: pulls[0].startTime, end: Math.max(...pulls.map(f => f.endTime)), side: 'Enemies' };
    const ids = [...new Set(Object.values(matchAbilities(body.masterData.abilities)).flat().map(a => a.gameID))];
    if (ids.length) debuffs = await allEvents({ ...vars, type: 'Debuffs', filter: `ability.id in (${ids.join(',')})` }, n => say(`Loading debuffs (${n.toLocaleString()} events)`));
    say('Loading boss deaths');
    deaths = await allEvents({ ...vars, type: 'Deaths' });
    hits = await firstHits(code, pulls, actors, say);
  }
  const eaten = [...new Set(consumableIds(body.masterData.abilities))];
  const only = `ability.id in (${eaten.join(',')})`;
  if (pulls.length) {
    const vars = { code, ids: pulls.map(f => f.id), start: pulls[0].startTime, end: Math.max(...pulls.map(f => f.endTime)), side: 'Friendlies' };
    say('Loading roles');
    // The audit still works without roles, so a failure here only groups everyone together.
    try { roles = readRoles((await gql(PLAYER_ROLES, { code, ids: vars.ids })).reportData.report.playerDetails); } catch (e) { console.warn('Roles could not be loaded', e); }
    say('Loading gear and buffs at each pull');
    // Feign Death is left out where the log marks it.
    playerDeaths = (await allEvents({ ...vars, type: 'Deaths' })).filter(e => !e.feign).map(e => ({ fight: e.fight, targetID: e.targetID, timestamp: e.timestamp }));
    info = (await allEvents({ ...vars, type: 'CombatantInfo' })).map(trimInfo);
    if (eaten.length) buffs = await allEvents({ ...vars, type: 'Buffs', filter: only }, n => say(`Loading consumable buffs (${n.toLocaleString()} events)`));
  }
  // Casts cover trash as well as bosses.
  const casts = eaten.length && fights.length ? await allEvents({ code, ids: null, start: 0, end: Math.max(...fights.map(f => f.endTime)), type: 'Casts', side: 'Friendlies', filter: only }, n => say(`Loading potion use (${n.toLocaleString()} events)`)) : [];
  const out = { stamp, fights, actors: body.masterData.actors, abilities: body.masterData.abilities, debuffs, deaths, hits, info, buffs, casts, playerDeaths, roles, adds: {} };
  await cachePut(code, out);
  return { ...out, meta, fromCache: false };
}

// Adds need every hit on them, so this only runs when you switch adds on.
export async function loadAdds(code, report, pulls, say) {
  const actors = new Map(report.actors.map(a => [a.id, a]));
  const todo = pulls.filter(f => !report.adds[f.id]);
  for (const [i, f] of todo.entries()) {
    const bosses = new Set(bossesOf(f, actors).list.map(n => n.id));
    const ids = (f.enemyNPCs || []).map(n => n.id).filter(id => !bosses.has(id));
    const span = {};
    if (ids.length) {
      const events = await allEvents({ code, ids: [f.id], start: f.startTime, end: f.endTime, type: 'DamageDone', side: 'Friendlies' },
        n => say(`Loading adds, pull ${i + 1} of ${todo.length} (${n.toLocaleString()} hits)`));
      const want = new Set(ids);
      for (const e of events) {
        if (!want.has(e.targetID)) continue;
        const k = `${e.targetID}:${e.targetInstance || 1}`;
        (span[k] ??= [e.timestamp, e.timestamp])[1] = e.timestamp;
      }
    }
    report.adds[f.id] = span;
  }
  if (todo.length) { const { meta, fromCache, ...save } = report; await cachePut(code, save); }
}
