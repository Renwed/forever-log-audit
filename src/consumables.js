// Works out who had which consumables, from buffs, casts and the gear logged at pull.
import { CONSUMABLES, WEAPON_ENCHANTS, NOT_CONSUMABLES, ENCHANT_SLOTS } from './config.js';
import { baseName } from './names.js';
import { isBossPull } from './report.js';
import { buildSegments, periods, duration } from './uptime.js';

const DEFAULT_LASTS = { offensive: 60, protection: 3600 };
const COUNTED = ['offensive', 'protection', 'mana', 'health', 'healthstone', 'rune', 'other'];
const POTIONS = ['offensive', 'protection', 'mana', 'health'];
const AT_PULL = ['flask', 'elixir', 'food', 'other'];

const byId = new Map(), byName = new Map();
for (const [cat, list] of Object.entries(CONSUMABLES)) for (const [name, id, extra] of list) {
  const entry = { cat, name, school: cat === 'protection' ? extra : undefined, lasts: (cat === 'offensive' && extra) || DEFAULT_LASTS[cat] };
  if (id && !byId.has(id)) byId.set(id, entry);
  // Food entries are named after a stat, so they must never match on name.
  if (cat !== 'food') for (const n of name.split(' / ')) if (!byName.has(baseName(n))) byName.set(baseName(n), entry);
}
const enchants = new Map(WEAPON_ENCHANTS.map(([name, id]) => [id, name]));
const enchantSpells = new Set(WEAPON_ENCHANTS.map(e => e[2]).filter(Boolean));
const ignored = new Set(NOT_CONSUMABLES.map(n => (typeof n === 'number' ? n : baseName(n))));

// What an ability is: a tracked consumable, a weapon oil or stone, or nothing.
export function classify(id, name) {
  if (baseName(name) === 'well fed') return { cat: 'food', name: byId.get(id)?.cat === 'food' ? `Well Fed: ${byId.get(id).name}` : `Well Fed (#${id})` };
  if (enchantSpells.has(id)) return { cat: 'weapon', name };
  return byId.get(id) ?? byName.get(baseName(name)) ?? null;
}

const LOOKS_ICON = /potion|elixir|flask|trade_alchemy|inv_drink|inv_misc_food/i;
const LOOKS_NAME = /\b(potion|elixir|flask|oil|weightstone|sharpen|juju|healthstone|rune|scroll|tea|smoothie|well fed|draught|brew|tonic|replenish mana|restore (mana|health|energy))\b/i;
export const looksConsumable = a => !ignored.has(a.gameID ?? a.ability) && !ignored.has(baseName(a.name)) && (LOOKS_ICON.test(a.icon || '') || LOOKS_NAME.test(a.name || ''));

// Spell IDs worth loading: everything tracked, plus everything that looks like it should be.
export const consumableIds = abilities => abilities.filter(a => classify(a.gameID, a.name) || looksConsumable(a)).map(a => a.gameID);

// Keep only what we use from the large "combatant info" events.
export const trimInfo = e => ({
  fight: e.fight, sourceID: e.sourceID,
  weapons: e.gear ? [e.gear[15], e.gear[16]].map(g => (g ? { id: g.id, icon: g.icon, enchant: g.temporaryEnchant || 0 } : null)) : null,
  // The slots shown on the Enchants screen: { slot: { icon, enchant } }, leaving out empty ones.
  slots: e.gear?.some(g => g?.id) ? Object.fromEntries(ENCHANT_SLOTS.filter(s => e.gear[s.slot]?.id).map(s => [s.slot, { icon: e.gear[s.slot].icon, enchant: e.gear[s.slot].permanentEnchant || 0 }])) : null,
  auras: e.auras ? e.auras.filter(a => classify(a.ability, a.name) || looksConsumable(a)).map(a => ({ ability: a.ability, name: a.name, icon: a.icon })) : null,
});

// One weapon at pull. state: ok, missing, unknown or unmapped. null means there is no weapon there.
export function weaponState(item, hand) {
  if (item?.enchant) return enchants.has(item.enchant) ? { hand, state: 'ok', name: enchants.get(item.enchant) } : { hand, state: 'unmapped', name: `Enchant #${item.enchant}`, enchant: item.enchant };
  if (!item?.id) return null;
  if (hand === 'Main' || /^inv_(weapon|sword|axe|mace|hammer|staff|spear|knife)/i.test(item.icon || '')) return { hand, state: 'missing' };
  if (/shield|misc|book|offhand|orb|^spell_/i.test(item.icon || '')) return null;
  return { hand, state: 'unknown' };
}

const asDebuff = { applybuff: 'applydebuff', refreshbuff: 'refreshdebuff', applybuffstack: 'refreshdebuff', removebuffstack: 'refreshdebuff', removebuff: 'removedebuff' };

export function buildConsumables(report) {
  const names = new Map(report.abilities.map(a => [a.gameID, a]));
  const actors = new Map(report.actors.map(a => [a.id, a]));
  const pulls = report.fights.filter(isBossPull);
  const fights = new Map(report.fights.map(f => [f.id, f]));
  const what = id => classify(id, names.get(id)?.name);
  const unmapped = new Map();
  const note = (key, name, kind, player) => {
    const u = unmapped.get(key) ?? { key, name, kinds: new Set(), players: new Set(), times: 0 };
    u.kinds.add(kind); u.players.add(player); u.times++;
    unmapped.set(key, u);
  };

  // Casts: potions, runes, healthstones and the rest. Buffs are never counted here.
  const uses = [], lastCast = new Map();
  for (const e of report.casts) {
    if (e.type !== 'cast' || actors.get(e.sourceID)?.type !== 'Player') continue;
    const c = what(e.abilityGameID);
    if (!c) { const a = names.get(e.abilityGameID); if (a && looksConsumable(a)) note(e.abilityGameID, a.name, 'cast', e.sourceID); continue; }
    if (!COUNTED.includes(c.cat)) continue;
    const key = `${e.sourceID}:${c.name}`;
    if (e.timestamp - (lastCast.get(key) ?? -Infinity) < 1000) continue;  // the same use logged twice
    lastCast.set(key, e.timestamp);
    const fight = fights.get(e.fight);
    uses.push({ player: e.sourceID, fight: e.fight, at: e.timestamp, t: fight ? e.timestamp - fight.startTime : null, phase: fight && isBossPull(fight) ? 'combat' : 'trash', cat: c.cat, name: c.name, school: c.school });
  }

  // Buff events, grouped by pull, player and consumable.
  const buffs = new Map();
  for (const e of report.buffs) {
    if (!asDebuff[e.type]) continue;
    const c = what(e.abilityGameID);
    if (!c) { const a = names.get(e.abilityGameID); if (e.type === 'applybuff' && a && looksConsumable(a) && actors.get(e.targetID)?.type === 'Player') note(e.abilityGameID, a.name, 'buff', e.targetID); continue; }
    const k = `${e.fight}:${e.targetID}`;
    const m = buffs.get(k) ?? buffs.set(k, new Map()).get(k);
    const g = m.get(c.name) ?? m.set(c.name, { c, events: [] }).get(c.name);
    g.events.push({ timestamp: e.timestamp, type: asDebuff[e.type], sourceID: 0, abilityGameID: c.name });
  }

  const died = new Map();
  for (const e of report.playerDeaths || []) { const k = `${e.fight}:${e.targetID}`; died.set(k, [...(died.get(k) || []), e.timestamp - fights.get(e.fight).startTime]); }
  const infos = new Map(report.info.map(i => [`${i.fight}:${i.sourceID}`, i]));
  const state = new Map();     // `${fight}:${player}` -> what they had
  const carried = new Map();   // potion buffs still running when the last pull ended
  for (const f of pulls) for (const player of f.friendlyPlayers || []) {
    const k = `${f.id}:${player}`, info = infos.get(k);
    const groups = new Map(buffs.get(k) || []);
    for (const a of info?.auras || []) {
      const c = classify(a.ability, a.name);
      if (!c) { note(a.ability, a.name, 'active at pull', player); continue; }
      const g = groups.get(c.name) ?? { c, events: [] };
      groups.set(c.name, { ...g, aura: true });
    }
    const s = { died: died.get(k) || [], known: !!info?.auras, flask: [], elixir: [], food: [], other: [], weapons: info?.weapons ? [weaponState(info.weapons[0], 'Main'), weaponState(info.weapons[1], 'Off')].filter(Boolean) : null };
    for (const w of s.weapons || []) if (w.state === 'unmapped') note(`enchant ${w.enchant}`, `Weapon enchant ${w.enchant}`, 'weapon at pull', player);
    for (const { c, events, aura } of groups.values()) {
      const seed = aura ? [{ key: `${c.name}:0`, spell: c.name, owner: 0, stacks: null }] : [];
      const r = buildSegments(events, f.startTime, f.endTime, seed);
      const atPull = !!aura || r.onAtStart;
      if (AT_PULL.includes(c.cat)) s[c.cat].push({ name: c.name, atPull, segments: r.segments, active: periods(r.segments).reduce((n, p) => n + p.e - p.s, 0) });
      // A potion buff already running at the pull is a pre-pot, unless we already counted that potion.
      if (c.lasts) {
        const ck = `${player}:${c.name}`, window = c.lasts * 1000;
        if (atPull) {
          const cast = uses.filter(u => u.player === player && u.name === c.name && u.at < f.startTime && f.startTime - u.at <= window).at(-1);
          const running = carried.has(ck) && f.startTime - carried.get(ck) <= window;
          if (cast?.phase === 'trash' && !running) Object.assign(cast, { phase: 'pre', trashFight: cast.fight, fight: f.id, t: cast.at - f.startTime });
          // An earlier pull's potion only explains this buff if it was still running when that pull ended.
          else if (cast?.phase !== 'trash' && !running) uses.push({ player, fight: f.id, at: f.startTime, t: null, phase: 'pre', cat: c.cat, name: c.name, school: c.school });
        }
        if (r.segments.at(-1)?.e === f.endTime) carried.set(ck, f.endTime); else carried.delete(ck);
      }
    }
    state.set(k, s);
  }
  uses.sort((a, b) => a.at - b.at);
  return { uses, state, pulls, unmapped: [...unmapped.values()].sort((a, b) => b.times - a.times) };
}

// How long at least one consumable of a kind was up, as a share of the pull.
export const kindUptime = (s, cat, fight) => {
  const segs = s[cat].flatMap(b => b.segments).sort((a, b) => a.s - b.s);
  return periods(segs, 0).reduce((n, p) => n + p.e - p.s, 0) / duration(fight);
};

// yes, no, or unknown when the log holds no record for this player at this pull.
export function atPull(s, cat) {
  if (cat === 'weapon') {
    if (!s.weapons || !s.weapons.length || s.weapons.some(w => w.state === 'unknown')) return s.weapons?.some(w => w.state === 'missing') ? 'no' : 'unknown';
    return s.weapons.some(w => w.state === 'missing') ? 'no' : 'yes';
  }
  return s[cat].some(b => b.atPull) ? 'yes' : s.known ? 'no' : 'unknown';
}

// One player's night over the given pulls. Short pulls count for uses, not for averages.
export function playerTotals(data, player, pulls, minMs, withTrash) {
  const mine = pulls.filter(f => f.friendlyPlayers?.includes(player));
  const counted = mine.filter(f => duration(f) >= minMs);
  const out = { pulls: mine.length };
  for (const cat of ['flask', 'food', 'weapon']) {
    const r = { yes: 0, no: 0, unknown: 0, uptime: null };
    let on = 0, time = 0;
    for (const f of counted) {
      const s = data.state.get(`${f.id}:${player}`);
      r[atPull(s, cat)]++;
      if (cat !== 'weapon' && (s.known || s[cat].length)) { on += kindUptime(s, cat, f) * duration(f); time += duration(f); }
    }
    if (time) r.uptime = (100 * on) / time;
    out[cat] = r;
  }
  const known = counted.map(f => data.state.get(`${f.id}:${player}`)).filter(s => s.known);
  out.elixirs = known.length ? known.reduce((n, s) => n + s.elixir.filter(b => b.atPull).length, 0) / known.length : null;
  const ids = new Set(mine.map(f => f.id));
  const potted = new Set(data.uses.filter(u => u.player === player && u.phase !== 'trash' && POTIONS.includes(u.cat)).map(u => u.fight));
  out.potted = { yes: counted.filter(f => potted.has(f.id)).length, of: counted.length };
  const uses = data.uses.filter(u => u.player === player && (u.phase === 'trash' ? withTrash : ids.has(u.fight)));
  for (const cat of COUNTED) {
    const l = uses.filter(u => u.cat === cat);
    out[cat] = { combat: l.filter(u => u.phase === 'combat').length, pre: l.filter(u => u.phase === 'pre').length, trash: l.filter(u => u.phase === 'trash').length };
  }
  return out;
}
