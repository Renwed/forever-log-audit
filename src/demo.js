// Made-up data so you can see the app before signing in (open ?demo=1).
export function demoReport() {
  const people = [['Tankard', 'Warrior'], ['Slamwell', 'Warrior'], ['Hexina', 'Warlock'], ['Oakpaw', 'Druid'], ['Lightsworn', 'Paladin'], ['Candela', 'Paladin'], ['Farshot', 'Hunter']];
  const actors = people.map(([name, subType], i) => ({ id: i + 1, name, subType, type: 'Player' }));
  actors.push({ id: 20, name: 'Sample Guardian', subType: 'Boss', type: 'NPC' }, { id: 21, name: 'Sample Twin East', subType: 'Boss', type: 'NPC' }, { id: 22, name: 'Sample Twin West', subType: 'Boss', type: 'NPC' }, { id: 30, name: 'Sample Imp', subType: 'NPC', type: 'NPC' });
  const abilities = [[1, 'Sunder Armor (Rank 5)'], [2, 'Curse of the Elements (Rank 4)'], [3, 'Faerie Fire (Rank 4)'], [4, 'Judgement of Wisdom (Rank 3)'], [5, 'Judgement of Light (Rank 4)'], [6, 'Judgement of the Crusader (Rank 6)'], [7, 'Demoralizing Shout (Rank 5)'], [8, 'Thunder Clap (Rank 6)']].map(([gameID, name]) => ({ gameID, name }));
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
      [[1, 1], [2, 3], [3, 4], [4, 5], [5, 6], [6, 5], [7, 1], [8, 2]].forEach(([spell, who], i) => {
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
  return { roles, info, casts, buffs, playerDeaths, fights, actors, abilities, debuffs, deaths, hits, adds, fromCache: true, meta: { code: '', title: 'Sample raid (made-up data)', startTime: 1798100000000 } };
}
