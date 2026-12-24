// The uptime maths. No page or network code in here, so it can be tested alone.
import { DEBUFFS, PULL_GRACE_MS, FLICKER_MS } from './config.js';
import { bossesOf, isBossPull, matchAbilities } from './report.js';

// Replays the aura events for one debuff on one enemy.
// `seeds` are copies we have proved were already on it when the window opened.
function replay(events, start, end, seeds) {
  const live = new Map();   // one entry per copy: spell + caster
  const seen = new Set();   // casters whose copy we have already met
  const segments = [];
  let t = start, order = 0;
  for (const s of seeds) {
    live.set(s.key, { spell: s.spell, owner: s.owner, stacks: s.stacks, at: order++ });
    seen.add(s.key);
  }
  const advance = to => {
    to = Math.min(Math.max(to, start), end);
    if (live.size && to > t) {
      const copies = [...live.values()];
      const newest = copies.reduce((a, b) => (b.at > a.at ? b : a));
      const known = copies.map(c => c.stacks).filter(n => n != null);
      segments.push({ s: t, e: to, owner: newest.owner, stacks: known.length ? Math.max(...known) : null });
    }
    t = Math.max(t, to);
  };
  for (const ev of events) {
    advance(ev.timestamp);
    const spell = ev.abilityGameID, owner = ev.sourceID, key = `${spell}:${owner}`;
    const first = !seen.has(key);
    seen.add(key);
    // Some debuffs are one shared copy that several players refresh (Sunder Armor).
    const shared = [...live.entries()].filter(([, c]) => c.spell === spell);
    switch (ev.type) {
      case 'applydebuff':
        live.set(key, { spell, owner, stacks: 1, at: order++ });
        break;
      case 'refreshdebuff':
      case 'applydebuffstack':
      case 'removedebuffstack': {
        let copy = live.get(key) ?? shared[0]?.[1];
        const stacks = ev.stack ?? null;
        if (!copy) {
          // Refreshed, but never applied in this window: it was already on.
          if (first && !live.size && !segments.length) {
            const before = ev.type === 'applydebuffstack' && stacks != null ? stacks - 1 : ev.type === 'removedebuffstack' && stacks != null ? stacks + 1 : null;
            return { seed: { key, spell, owner, stacks: before } };
          }
          copy = { spell, owner, stacks: null };
          live.set(key, copy);
        }
        copy.at = order++;
        if (ev.type !== 'removedebuffstack') copy.owner = owner;
        if (stacks != null) copy.stacks = stacks;
        break;
      }
      case 'removedebuff':
        if (live.has(key)) live.delete(key);
        else {
          const touched = shared.find(([, c]) => c.owner === owner);
          if (touched) live.delete(touched[0]);
          // Removed, but never applied in this window: it was already on.
          else if (first) return { seed: { key, spell, owner, stacks: null } };
        }
        break;
    }
  }
  advance(end);
  return { segments };
}

// `known` lists copies another source (such as the aura list at pull) says were on.
export function buildSegments(events, start, end, known = []) {
  const seeds = [...known];
  for (;;) {
    const r = replay(events, start, end, seeds);
    if (!r.seed) return { segments: r.segments, onAtStart: seeds.length > 0 };
    seeds.push(r.seed);
  }
}

// Joins touching segments into plain on-periods.
export function periods(segments, flicker = 0) {
  const out = [];
  for (const g of segments) {
    const last = out.at(-1);
    if (last && g.s - last.e <= flicker) last.e = Math.max(last.e, g.e);
    else out.push({ s: g.s, e: g.e });
  }
  return out;
}
// Lays several bosses' segments over each other: on while any boss has the debuff,
// at the highest stack count any of them has.
export function overlay(segments) {
  const cuts = [...new Set(segments.flatMap(g => [g.s, g.e]))].sort((a, b) => a - b);
  const out = [];
  for (let i = 1; i < cuts.length; i++) {
    const live = segments.filter(g => g.s < cuts[i] && g.e > cuts[i - 1]);
    if (!live.length) continue;
    const known = live.map(g => g.stacks).filter(n => n != null);
    out.push({ s: cuts[i - 1], e: cuts[i], owner: live.at(-1).owner, stacks: known.length ? Math.max(...known) : null });
  }
  return out;
}
const total = list => list.reduce((n, g) => n + g.e - g.s, 0);

export function measure(segments, start, end, pull, maxStacks) {
  const on = periods(segments);
  const steady = periods(segments, FLICKER_MS);
  const gaps = [];
  steady.forEach((p, i) => {
    const until = steady[i + 1]?.s ?? end;
    if (until - p.e > FLICKER_MS) gaps.push({ at: p.e, ms: until - p.e });
  });
  const share = {};
  for (const g of segments) share[g.owner] = (share[g.owner] || 0) + g.e - g.s;
  const m = {
    active: total(on), window: end - start, on,
    first: on.length ? on[0].s - pull : null,
    drops: gaps.length,
    longest: gaps.reduce((a, b) => (!a || b.ms > a.ms ? b : a), null),
    share,
  };
  if (maxStacks) {
    const full = segments.filter(g => g.stacks >= maxStacks);
    m.fullActive = total(full);
    m.fullFirst = full.length ? full[0].s - pull : null;
    m.unknownStacks = total(segments.filter(g => g.stacks == null));
  }
  return m;
}

export const pct = m => (m && m.window > 0 ? Math.min(100, (100 * m.active) / m.window) : null);

// One row per boss per pull (plus one per kind of add when switched on).
export function buildRows(report, { adds = false } = {}) {
  const actors = new Map(report.actors.map(a => [a.id, a]));
  const matched = matchAbilities(report.abilities);
  const keyOf = new Map(Object.entries(matched).flatMap(([k, list]) => list.map(a => [a.gameID, k])));
  const index = new Map();  // fight : target : instance : debuff -> events
  const add = (k, e) => (index.get(k) ?? index.set(k, []).get(k)).push(e);
  const pulls = report.fights.filter(isBossPull);
  const fightAt = e => e.fight ?? pulls.find(f => e.timestamp >= f.startTime && e.timestamp <= f.endTime)?.id;
  for (const e of report.debuffs) {
    const key = keyOf.get(e.abilityGameID);
    if (!key) continue;
    const unit = `${fightAt(e)}:${e.targetID}:${e.targetInstance || 1}`;
    add(`${unit}:${key}`, e); add(unit, e);
  }
  const deaths = new Map();
  for (const e of report.deaths) deaths.set(`${fightAt(e)}:${e.targetID}:${e.targetInstance || 1}`, e.timestamp);

  const counts = {};
  const rows = [];
  for (const fight of pulls) {
    const pull = (counts[fight.encounterID] = (counts[fight.encounterID] || 0) + 1);
    const classes = new Set((fight.friendlyPlayers || []).map(id => actors.get(id)?.subType));
    const { list, guessed } = bossesOf(fight, actors);
    const bossIds = new Set(list.map(n => n.id));

    const unitCells = (id, inst, start, end) => Object.fromEntries(DEBUFFS.map(d => {
      const events = index.get(`${fight.id}:${id}:${inst}:${d.key}`) || [];
      const { segments, onAtStart } = buildSegments(events, start, end);
      return [d.key, { segments, onAtStart, start, end }];
    }));
    const endOf = (unit, events) => {
      const died = deaths.get(unit);
      const back = died != null && events.some(e => e.type === 'applydebuff' && e.timestamp > died + 1000);
      return died != null && !back ? Math.min(died, fight.endTime) : fight.endTime;
    };
    const base = { fight, pull, classes, guessed };
    const bossRows = [];

    for (const n of list) for (let i = 1; i <= (n.instanceCount || 1); i++) {
      const unit = `${fight.id}:${n.id}:${i}`;
      const events = index.get(unit) || [];
      const seenAt = Math.min(report.hits[`${fight.id}:${n.id}`] ?? Infinity, events[0]?.timestamp ?? Infinity);
      const never = seenAt === Infinity;
      const start = never || seenAt - fight.startTime <= PULL_GRACE_MS ? fight.startTime : seenAt;
      const name = n.actor.name + (n.instanceCount > 1 ? ` #${i}` : '');
      bossRows.push({ ...base, kind: 'boss', name, start, never, units: [unitCells(n.id, i, start, endOf(unit, events))] });
    }
    // Bosses that stood nearby but were never hit or debuffed are named, not measured.
    const fought = bossRows.filter(r => !r.never);
    const idle = fought.length ? bossRows.filter(r => r.never).map(r => r.name) : [];
    const list2 = (fought.length ? fought : bossRows).map(r => ({ ...r, idle }));
    // Several bosses: one grouped row counts in the averages, each boss is shown for reference.
    if (list2.length > 1) {
      rows.push({ ...base, kind: 'group', name: 'All bosses together', idle, never: !fought.length, units: list2.map(r => r.units[0]) });
      for (const r of list2) r.kind = 'part';
    }
    rows.push(...list2);
    if (adds) for (const n of fight.enemyNPCs || []) {
      if (bossIds.has(n.id)) continue;
      const units = [];
      for (const [k, [a, b]] of Object.entries(report.adds[fight.id] || {})) {
        const [id, inst] = k.split(':').map(Number);
        if (id === n.id && b > a) units.push(unitCells(id, inst, a, b));
      }
      if (units.length) rows.push({ ...base, kind: 'add', name: `${actors.get(n.id)?.name ?? 'Unknown enemy'} (add${units.length > 1 ? ` ×${units.length}` : ''})`, start: fight.startTime, units });
    }
  }
  return { rows, matched };
}

// The numbers for one cell. `owners` limits it to some players' applications.
export function cell(row, debuff, owners) {
  if (row.kind === 'group') return groupCell(row, debuff, owners);
  const parts = row.units.map(u => {
    const c = u[debuff.key];
    const segs = owners ? c.segments.filter(g => owners.has(g.owner)) : c.segments;
    return { ...measure(segs, c.start, c.end, row.fight.startTime, debuff.maxStacks), onAtStart: c.onAtStart && segs[0]?.s === c.start };
  });
  const applied = row.units.some(u => u[debuff.key].segments.length);
  if (!applied) {
    if (row.never) return { state: 'unknown' };
    if (!debuff.providers.some(c => row.classes.has(c))) return { state: row.classes.size && !row.classes.has(undefined) && !row.classes.has('Unknown') ? 'none' : 'unknown' };
  }
  if (parts.length === 1) return { state: 'ok', ...parts[0], start: row.units[0][debuff.key].start, end: row.units[0][debuff.key].end };
  const sum = k => parts.reduce((n, p) => n + (p[k] || 0), 0);
  const share = {};
  for (const p of parts) for (const [id, ms] of Object.entries(p.share)) share[id] = (share[id] || 0) + ms;
  const firsts = parts.map(p => p.first).filter(x => x != null);
  return {
    state: 'ok', pooled: true, active: sum('active'), window: sum('window'), drops: sum('drops'), share, on: [],
    first: firsts.length ? Math.min(...firsts) : null,
    longest: parts.map(p => p.longest).reduce((a, b) => (!a || (b && b.ms > a.ms) ? b : a), null),
    ...(debuff.maxStacks && { fullActive: sum('fullActive'), fullFirst: null, unknownStacks: sum('unknownStacks') }),
  };
}

function groupCell(row, debuff, owners) {
  const single = row.units.map(u => cell({ ...row, kind: 'part', units: [u] }, debuff, owners));
  const ok = single.filter(c => c.state === 'ok');
  if (!ok.length) return single[0];
  const all = row.units.map(u => u[debuff.key]);
  const start = Math.min(...all.map(u => u.start)), end = Math.max(...all.map(u => u.end));
  const segs = overlay(all.flatMap(u => u.segments).filter(g => !owners || owners.has(g.owner)));
  // Credit covers every boss a player kept it on, so it uses the separate bosses.
  const share = {};
  for (const c of ok) for (const [id, ms] of Object.entries(c.share)) share[id] = (share[id] || 0) + ms;
  return { state: 'ok', ...measure(segs, start, end, row.fight.startTime, debuff.maxStacks), share, segments: segs, start, end, onAtStart: ok.some(c => c.onAtStart && c.start === start) };
}

export const duration = f => f.endTime - f.startTime;

// Average weighted by time, so a long kill counts more than a short wipe.
export function average(cells, field = 'active') {
  const ok = cells.filter(c => c.state === 'ok');
  const time = ok.reduce((n, c) => n + c.window, 0);
  return time ? Math.min(100, (100 * ok.reduce((n, c) => n + c[field], 0)) / time) : null;
}
