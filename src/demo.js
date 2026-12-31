// Made-up data so you can see the app before signing in (open ?demo=1).
// earlier: a slightly worse raid a week before, for the compare screen.
export function demoReport(earlier = false) {
  const people = [['Tankard', 'Warrior'], ['Slamwell', 'Warrior'], ['Hexina', 'Warlock'], ['Oakpaw', 'Druid'], ['Lightsworn', 'Paladin'], ['Candela', 'Paladin'], ['Farshot', 'Hunter']];
  const actors = people.map(([name, subType], i) => ({ id: i + 1, name, subType, type: 'Player' }));
  actors.push({ id: 20, name: 'Sample Guardian', subType: 'Boss', type: 'NPC' }, { id: 21, name: 'Sample Twin East', subType: 'Boss', type: 'NPC' }, { id: 22, name: 'Sample Twin West', subType: 'Boss', type: 'NPC' }, { id: 30, name: 'Sample Imp', subType: 'NPC', type: 'NPC' });
  const abilities = [[1, 'Sunder Armor (Rank 5)'], [2, 'Curse of the Elements (Rank 4)'], [3, 'Faerie Fire (Rank 4)'], [4, 'Judgement of Wisdom (Rank 3)'], [5, 'Judgement of Light (Rank 4)'], [6, 'Judgement of the Crusader (Rank 6)'], [7, 'Demoralizing Shout (Rank 5)'], [8, 'Thunder Clap (Rank 6)'], [9, 'Hunter\'s Mark (Rank 4)']].map(([gameID, name]) => ({ gameID, name }));
  const fights = [], debuffs = [], deaths = [], hits = {}, adds = {};
  let clock = 0;
  const pull = (name, encounterID, secs, kill, npcs, skill) => {
    const id = fights.length + 1, startTime = clock, endTime = clock + secs * 1000;
    clock = endTime + 90000;
    // Sample Twin fights run without the warlock, to show "No provider".
    const friendlyPlayers = actors.filter(a => a.type === 'Player' && !(encounterID === 902 && a.id === 3)).map(a => a.id);
    fights.push({ id, name, encounterID, startTime, endTime, kill, fightPercentage: kill ? 0 : 62 - 20 * skill, friendlyPlayers, enemyNPCs: [...npcs.map(n => ({ id: n, instanceCount: 1 })), { id: 30, instanceCount: 2 }], dungeonPulls: null });
    adds[id] = { '30:1': [startTime + 15000, Math.min(endTime, startTime + 45000)], '30:2': [startTime + 15000, Math.min(endTime, startTime + 60000)] };
    for (const boss of npcs) {
      hits[`${id}:${boss}`] = startTime + 300;
      if (kill) deaths.push({ timestamp: endTime, targetID: boss, fight: id });
      [[1, 1], [2, 3], [3, 4], [4, 5], [5, 6], [6, 5], [7, 1], [8, 2], [9, 7]].forEach(([spell, who], i) => {
        if (!friendlyPlayers.includes(who)) return;
        const e = (t, type, stack, source = who) => t < endTime && debuffs.push({ timestamp: t, type, sourceID: source, targetID: boss, abilityGameID: spell, fight: id, ...(stack && { stack }) });
        const on = startTime + 1200 + i * 900 * (2 - skill);
        e(on, 'applydebuff');
        if (spell === 1) for (let s = 2; s <= 5; s++) e(on + s * 1500, 'applydebuffstack', s, s % 2 ? 1 : 2);
        const cycle = 40000, gap = (1 - skill) * (i % 4) * 9000;
        if (gap > 0) for (let t = on + cycle; t < endTime; t += cycle) { e(t, 'removedebuff'); e(t + gap, 'applydebuff'); }
      });
    }
  };
  pull('Sample Guardian', 901, 14, false, [20], 0.2);
  pull('Sample Guardian', 901, 95, false, [20], 0.3);
  pull('Sample Guardian', 901, 160, false, [20], 0.65);
  pull('Sample Guardian', 901, 210, true, [20], 0.95);
  pull('Sample Twins', 902, 120, false, [21, 22], 0.5);
  pull('Sample Twins', 902, 185, true, [21, 22], 0.85);
  abilities.push({ gameID: 1251940, name: 'Major Frenzy Potion', icon: 'inv_potione_6.jpg' }, { gameID: 17531, name: 'Restore Mana', icon: 'temp.jpg' }, { gameID: 27869, name: 'Dark Rune', icon: 'inv_misc_rune_04.jpg' }, { gameID: 900001, name: 'Sample Mystery Elixir', icon: 'inv_potion_01.jpg' });
  const aura = (ability, name) => ({ ability, name, icon: 'inv_potion_01.jpg' });
  const info = [], casts = [], buffs = [];
  for (const f of fights) for (const id of f.friendlyPlayers) {
    if (id === 7 && f.id === 2) continue;  // no record, to show "Unknown"
    const auras = [aura(1249520, 'Well Fed'), aura(17538, 'Elixir of the Mongoose')];
    if (id !== 2 || f.id > 3) auras.push(aura(17628, 'Supreme Power'));
    if (id === 5) auras.push(aura(900001, 'Sample Mystery Elixir'));
    const g = (enchant, icon = 'inv_misc_cape_01.jpg') => ({ icon, enchant });
    const slots = { 0: g(id === 3 ? 0 : 2543), 1: g(904), 2: g(id === 7 ? 2483 : 0), 4: g(1891), 6: g(id === 3 ? 0 : 2543), 7: g(8737), 8: g(id === 4 && f.id > 3 ? 0 : 1887), 9: g(id === 3 ? 0 : 1887), 14: g(7667), 15: g(1900), 17: g(id === 7 ? 664 : 0, 'inv_weapon_bow_01.jpg') };
    info.push({ slots, fight: f.id, sourceID: id, weapons: [{ id: 1, icon: 'inv_sword_01.jpg', enchant: id === 4 ? 0 : 2506 }, null], auras });
    casts.push({ timestamp: f.startTime + 20000, type: 'cast', sourceID: id, abilityGameID: id < 3 ? 1251940 : 17531, fight: f.id });
    if (id === 3) casts.push({ timestamp: f.startTime + 60000, type: 'cast', sourceID: id, abilityGameID: 27869, fight: f.id });
    if (id === 1) buffs.push({ timestamp: f.startTime + 9000, type: 'removebuff', sourceID: 1, targetID: 1, abilityGameID: 1251940, fight: f.id });
  }
  const playerDeaths = [{ fight: 2, targetID: 2, timestamp: fights[1].startTime + 40000 }];
  const roles = { 1: 'tank', 2: 'tank', 3: 'dps', 4: 'dps', 5: 'healer', 6: 'healer', 7: 'dps' };
  abilities.push({ gameID: 1289130, name: 'Sample Storm' }, { gameID: 1250494, name: 'Sample Cleave' }, { gameID: 700, name: 'Sample Pulse' }, { gameID: 701, name: 'Sample Heal' }, { gameID: 702, name: 'Sample Curse' });
  const extra = { v: 1, compare: [{ code: 'sample', title: 'Sample raid (made-up data)', start: 1797500000000, zone: 'a week earlier', same: true }],
    damage: fights.flatMap(f => f.friendlyPlayers.flatMap(p => [[f.id, 700, p, 4000, 8], ...(p % 3 ? [[f.id, 1289130, p, 900 * p, p]] : []), ...(p < 3 ? [[f.id, 1250494, p, 5000, 3]] : [])])),
    deaths: [{ fight: 2, id: 2, t: playerDeaths[0].timestamp, overkill: 640, window: 2100, blow: { id: 1289130, name: 'Sample Storm' }, source: 20, last: [{ t: playerDeaths[0].timestamp, amount: 1900, name: 'Sample Storm', source: 20 }, { t: playerDeaths[0].timestamp - 900, heal: true, amount: 800, name: 'Holy Light', source: 5 }, { t: playerDeaths[0].timestamp - 2100, amount: 3100, name: 'Melee', source: 20 }] }],
    control: { stops: [[2, 1, 701], [3, 2, 701], [4, 1, 701]], finished: [[1, 701], [2, 701]], dispels: [[3, 5, 702, 0], [4, 5, 702, 0], [4, 6, 702, 0]] },
    ranks: fights.filter(f => f.kill).map((f, i) => ({ fight: f.id, name: f.name, speed: 71 + i * 9, execution: 88, players: f.friendlyPlayers.map(p => ({ name: actors[p - 1].name, cls: actors[p - 1].subType, spec: '', role: roles[p], amount: 400 + p * 60, percent: [55, 31, 99, 76, 82, 12, 96][p - 1], best: p === 7 })) })) };
  if (earlier) return { roles, info, casts: [], buffs, playerDeaths: [...playerDeaths, { fight: 3, targetID: 3, timestamp: fights[2].startTime + 30000 }], fights: fights.slice(0, 5), actors, abilities, debuffs: debuffs.filter(d => d.abilityGameID !== 8), deaths, hits, adds, fromCache: true, meta: { code: '', title: 'Sample raid (made-up data)', startTime: 1797500000000 } };
  return { extra, roles, info, casts, buffs, playerDeaths, fights, actors, abilities, debuffs, deaths, hits, adds, fromCache: true, meta: { code: '', title: 'Sample raid (made-up data)', startTime: 1798100000000 } };
}
