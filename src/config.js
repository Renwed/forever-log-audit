// ============================================================
//  THE ONE FILE YOU EDIT
// ============================================================

// 1) Your Warcraft Logs client ID (README, step 1). It is not a secret.
export const CLIENT_ID = '01a2a83b-b166-708c-856d-5603949725e4';

// 2) Starting values. You can also change these on the page.
export const DEFAULTS = {
  green: 90,       // uptime % at or above this is green
  yellow: 70,      // at or above this is yellow, below it is red
  minSeconds: 20,  // shorter pulls are listed but left out of averages
  highEndGold: 30,    // Enchants screen: an enchant costing this much or more is listed as high-end
  slackingBelow: 70,  // Consumables screen: a score under this counts as slacking
};

// 3) Tracked debuffs.
//    names     - spell names as Warcraft Logs shows them, without "(Rank 5)".
//                Every rank and spell ID with that name is matched.
//    providers - classes that can bring it. If none is in the raid, and nobody
//                applied it, the cell says "No provider".
//    maxStacks - only for debuffs that stack.
//    beside    - show this one inside another debuff's cell, not as a column.
//    ownUse    - shown and averaged as usual, but never listed under the raid's "Biggest problems".
export const DEBUFFS = [
  { key: 'sunder', label: 'Sunder Armor', short: 'Sunder', names: ['Sunder Armor'], providers: ['Warrior'], maxStacks: 5 },
  { key: 'coe', label: 'Curse of the Elements', short: 'CoE', names: ['Curse of the Elements'], providers: ['Warlock'] },
  { key: 'ff', label: 'Faerie Fire', short: 'Faerie Fire', names: ['Faerie Fire', 'Faerie Fire (Feral)'], providers: ['Druid'] },
  { key: 'jow', label: 'Judgement of Wisdom', short: 'J. Wisdom', names: ['Judgement of Wisdom'], providers: ['Paladin'] },
  { key: 'jol', label: 'Judgement of Light', short: 'J. Light', names: ['Judgement of Light'], providers: ['Paladin'] },
  { key: 'jotc', label: 'Judgement of the Crusader', short: 'J. Crusader', names: ['Judgement of the Crusader'], providers: ['Paladin'] },
  { key: 'demo', label: 'Demoralizing Shout / Roar', short: 'Demo', names: ['Demoralizing Shout', 'Demoralizing Roar'], providers: ['Warrior', 'Druid'] },
  { key: 'tc', label: 'Thunder Clap', short: 'Thunder Clap', names: ['Thunder Clap'], providers: ['Warrior'] },
  { key: 'mark', label: "Hunter's Mark", short: "Hunter's Mark", names: ["Hunter's Mark"], providers: ['Hunter'], ownUse: true },
  { key: 'expose', label: 'Expose Armor', short: 'Expose', names: ['Expose Armor'], providers: ['Rogue'], beside: 'sunder' },
];

// 4) Consumables.
//    Each entry is ['Name', spell ID]. The log's own name is also matched, so an
//    entry can be just ['Name']. IDs come from the Forever game database, not Classic.
//    To add something from the "Unmapped" list on the page, copy its name and ID
//    into the right group below.
export const CONSUMABLES = {
  // Flasks. The Natural flasks are matched by name, because the log's IDs are the only sure ones.
  flask: [
    ["Flask of the Titans", 17626], ["Flask of Distilled Wisdom", 17627], ["Flask of Supreme Power", 17628],
    ["Flask of Chromatic Resistance", 17629], ["Flask of Natural Accuracy"], ["Flask of Natural Aggression"],
    ["Flask of Natural Precision"], ["Flask of Natural Swiftness"],
  ],
  // Elixirs. Several can be active at once.
  elixir: [
    ["Elixir of Minor Strength", 2367], ["Elixir of Minor Agility", 2374], ["Elixir of Minor Fortitude", 2378],
    ["Minor Troll's Blood Elixir", 3219], ["Elixir of Wisdom", 3166], ["Lesser Troll's Blood Elixir", 3222],
    ["Elixir of Lesser Defense", 3220], ["Elixir of Lesser Agility", 3160], ["Elixir of Ogre Strength", 3164],
    ["Elixir of Lesser Fortitude", 3593], ["Troll's Blood Elixir", 3223], ["Elixir of Minor Defense", 673],
    ["Elixir of Fire Power", 7844], ["Elixir of Giant Growth", 8212], ["Elixir of Agility", 11328],
    ["Elixir of Defense", 11349], ["Gift of Arthas", 11371], ["Arcane Elixir", 11390],
    ["Elixir of Greater Intellect", 11396], ["Elixir of Greater Agility", 11334],
    ["Elixir of Greater Strength", 11405], ["Elixir of Shadow Power", 11474],
    ["Winterfall Firewater / Distilled Firewater", 17038], ["Elixir of Greater Defense", 11348],
    ["Elixir of the Sages", 17535], ["Elixir of the Mongoose", 17538], ["Elixir of Brute Force", 17537],
    ["Greater Arcane Elixir", 17539], ["Elixir of Frost Power", 21920], ["Elixir of Holy Power", 1310077],
    ["Minor Arcane Elixir", 1245244], ["Elixir of Minor Force", 1245249], ["Elixir of Cunning", 1250918],
    ["Elixir of the Phalanx", 1250920], ["Minor Cleric's Elixir", 1250922], ["Lesser Cleric's Elixir", 1250924],
    ["Cleric's Elixir", 1250925], ["Greater Cleric's Elixir", 1250926], ["Elixir of Fortitude", 1250928],
    ["Elixir of Greater Fortitude", 1250931], ["Elixir of Wicked Regeneration", 1250932],
    ["Elixir of the Owl", 1250940], ["Elixir of Sages", 1250941], ["Minor Mageblood Elixir", 1250942],
    ["Lesser Mageblood Elixir", 1250944], ["Greater Mageblood Elixir", 1250948], ["Lesser Arcane Elixir", 1250971],
    ["Elixir of Nature Power", 1250972], ["Elixir of Minor Spirit", 1250974], ["Elixir of Lesser Spirit", 1250976],
    ["Elixir of Spirit", 1250978], ["Elixir of Greater Spirit", 1250979], ["Elixir of the Whale", 1250981],
    ["Elixir of Strength", 1250984], ["Elixir of Ferocity", 1250985], ["Elixir of the Grizzly", 1250986],
    ["Elixir of Lesser Intellect", 1250988], ["Elixir of Intellect", 1250989],
  ],
  // Every "Well Fed" buff counts as food. These IDs only add which stat it gives.
  food: [
    ["Agility", 1248420], ["Intellect", 1248421], ["Strength", 1248422], ["Stamina", 1248406],
    ["Spell Damage", 1249520], ["Healing Power", 1249927],
  ],
  // Offensive potions, including the healing-power ones. A third value is how many seconds the buff
  // lasts (60 if left out). It stops one potion being counted for two pulls.
  offensive: [
    ["Rage Potion", 6612], ["Great Rage Potion", 6613], ["Potion of Demon Slaying", 11406, 300],
    ["Mighty Rage Potion", 17528], ["Minor Spellblasting Potion", 1251919], ["Lesser Spellblasting Potion", 1251922],
    ["Spellblasting Potion", 1251923], ["Greater Spellblasting Potion", 1251924],
    ["Superior Spellblasting Potion", 1251931], ["Major Spellblasting Potion", 1251932],
    ["Minor Frenzy Potion", 1251933], ["Lesser Frenzy Potion", 1251935], ["Frenzy Potion", 1251936],
    ["Greater Frenzy Potion", 1251937], ["Superior Frenzy Potion", 1251938], ["Major Frenzy Potion", 1251940],
    ["Minor Mender's Potion", 1251942], ["Lesser Mender's Potion", 1251944], ["Mender's Potion", 1251945],
    ["Greater Mender's Potion", 1251946], ["Superior Mender's Potion", 1251947], ["Major Mender's Potion", 1251948],
    ["Caustic Smog Potion", 1252525], ["Dragonfire Potion", 1252554], ["Potion of Elemental Purging", 1252558, 300],
    ["Potion of Beast Slaying", 1252559, 300],
  ],
  // Protection potions, with the school.
  protection: [
    ["Minor Magic Resistance Potion", 2380, "All magic"], ["Lesser Stoneshield Potion", 4941, "Physical"],
    ["Shadow Protection Potion", 7242, "Shadow"], ["Fire Protection Potion", 7233, "Fire"],
    ["Frost Protection Potion", 7239, "Frost"], ["Holy Protection Potion", 7245, "Holy"],
    ["Nature Protection Potion", 7254, "Nature"], ["Magic Resistance Potion", 11364, "All magic"],
    ["Greater Stoneshield Potion", 17540, "Physical"], ["Greater Frost Protection Potion", 17544, "Frost"],
    ["Greater Fire Protection Potion", 17543, "Fire"], ["Greater Nature Protection Potion", 17546, "Nature"],
    ["Greater Shadow Protection Potion", 17548, "Shadow"], ["Greater Holy Protection Potion", 17545, "Holy"],
    ["Greater Arcane Protection Potion", 17549, "Arcane"],
  ],
  // Mana potions, plus potions that give both health and mana.
  mana: [
    ["Minor Mana Potion", 437], ["Minor Rejuvenation Potion", 2370], ["Lesser Mana Potion", 438],
    ["Mana Potion", 2023], ["Greater Mana Potion", 11903], ["Wildvine Potion", 11387],
    ["Superior Mana Potion / Combat Mana Potion", 17530], ["Major Mana Potion", 17531], ["Lily Root", 18832],
    ["Major Mana Draught", 21395], ["Superior Mana Draught", 21396], ["Major Rejuvenation Potion", 22729],
    ["Restored Mana Potion", 1312702],
  ],
  // Health potions.
  health: [
    ["Minor Healing Potion / Perishable Minor Healing Potion", 439],
    ["Lesser Healing Potion / Perishable Lesser Healing Potion", 440],
    ["Healing Potion / Perishable Healing Potion", 441], ["Greater Healing Potion", 2024],
    ["Superior Healing Potion / Combat Healing Potion", 4042], ["Major Healing Potion", 17534],
    ["Major Healing Draught", 21393], ["Superior Healing Draught", 21394], ["Restored Healing Potion", 1312698],
  ],
  // Healthstones.
  healthstone: [
    ["Healthstone", 5720], ["Greater Healthstone", 5723], ["Lesser Healthstone", 6263], ["Minor Healthstone", 6262],
    ["Major Healthstone", 11732], ["Minor Healthstone", 23468], ["Minor Healthstone", 23469],
    ["Lesser Healthstone", 23470], ["Lesser Healthstone", 23471], ["Healthstone", 23472], ["Healthstone", 23473],
    ["Greater Healthstone", 23474], ["Greater Healthstone", 23475], ["Major Healthstone", 23476],
    ["Major Healthstone", 23477],
  ],
  // Dark Runes and Demonic Runes.
  rune: [
    ["Demonic Rune", 16666], ["Dark Rune", 27869],
  ],
  // Everything else worth seeing: Juju, drinks, scrolls, explosives, mana gems, tea.
  other: [
    ["Scroll of Strength", 8118], ["Scroll of Intellect", 8096], ["Full Moonshine", 438], ["Flash Bundle", 1326475],
    ["Oil of Olaf", 673], ["Explosive Rocket", 1940], ["Scroll of Stamina", 8099], ["Scroll of Spirit", 8112],
    ["Keg of Thunderbrew", 5257], ["Fishliver Oil", 7396], ["Magic Candle", 1337177], ["Swiftfeather Token", 65],
    ["Brimstone", 143], ["Scroll of Agility II", 8116], ["Scroll of Protection II", 8094],
    ["Crystal Basilisk Spine", 1138], ["Scroll of Stamina II", 8100], ["Scroll of Spirit II", 8113],
    ["Scroll of Strength II", 8119], ["Scroll of Intellect II", 8097], ["Scroll of Agility", 8115],
    ["Scroll of Protection", 8091], ["Mug of Shimmer Stout", 29236], ["Rough Dynamite", 4054],
    ["Rough Copper Bomb", 4064], ["Coarse Dynamite", 4061], ["Large Copper Bomb", 4065], ["Small Bronze Bomb", 4066],
    ["Heavy Dynamite / Goblin Fishing Pole", 4062], ["Big Bronze Bomb / Portable Bronze Mortar", 4067],
    ["Iron Grenade", 4068], ["Big Iron Bomb", 4069], ["Scroll of Intellect III", 8098],
    ["Scroll of Protection III", 8095], ["Scroll of Stamina III", 8101], ["Scroll of Spirit III", 8114],
    ["Scroll of Agility III", 8117], ["Scroll of Strength III", 8120], ["Call of the Raptor", 4318],
    ["Faintly Glowing Skull", 16375], ["Stormstout", 5020], ["Fertile Bulb", 5100], ["Bogling Root", 5665],
    ["Raptor Punch", 6114], ["Mana Jade", 10052], ["Ez-Thro Dynamite", 8331], ["Thistle Tea", 9512],
    ["Lollipop / Candy Bar / Chocolate Square / Cactus Apple Surprise / Gingerbread Cookie", 5004],
    ["Mana Citrine", 10057], ["Mana Ruby", 10058], ["R.O.I.D.S.", 10667], ["Lung Juice Cocktail", 10668],
    ["Ground Scorpok Assay", 10669], ["Cerebral Cortex Compound", 10692], ["Gizzard Gum", 10693],
    ["Oil of Immolation", 11350], ["Scroll of Protection IV", 12175], ["Scroll of Spirit IV", 12177],
    ["Scroll of Stamina IV", 12178], ["Scroll of Intellect IV", 12176], ["Scroll of Agility IV", 12174],
    ["Scroll of Strength IV", 12179], ["Solid Dynamite", 12419], ["Mithril Frag Bomb", 12421],
    ["Hi-Explosive Bomb", 12543], ["The Big One", 12562], ["Goblin Sapper Charge", 13241],
    ["M73 Frag Grenade", 13808], ["Crystal Charge", 15239], ["Windblossom Berries", 26030],
    ["Whipper Root Tuber", 15700], ["Night Dragon's Breath", 15701], ["Dragonbreath Chili", 15852],
    ["Juju Flurry", 16322], ["Juju Power", 16323], ["Juju Might", 16329],
    ["Stratholme Holy Water / Anthion's Holy Water", 17291], ["Blessed Sunfruit", 18124],
    ["Blessed Sunfruit Juice", 18140], ["Tea with Sugar", 19199], ["Thorium Grenade", 19769],
    ["Dark Iron Bomb", 19784], ["Clamlette Surprise", 10256], ["Rumsey Rum", 20875], ["Egg Nog", 21149],
    ["Razorlash Root", 21955], ["Gordok Green Grog", 22789], ["Kreeg's Stout Beatdown", 22790],
    ["Ez-Thro Dynamite II", 23000], ["Dense Dynamite", 23063], ["Bottled Alterac Spring Water", 23698],
    ["Rumsey Rum Light", 25037], ["Dirge's Kickin' Chimaerok Chops", 25660], ["Rumsey Rum Dark", 25722],
    ["Rumsey Rum Black Label", 25804], ["Bloodkelp Elixir of Dodging", 27653],
    ["Bloodkelp Elixir of Resistance", 27652], ["Buttermilk Delight", 27720], ["Dark Desire", 27723],
    ["Very Berry Cream", 27721], ["Sweet Surprise", 27722], ["Bubbly Beverage", 29006],
    ["Lesser Mark of the Dawn", 30088], ["Mark of the Dawn", 30089], ["Greater Mark of the Dawn", 30090],
    ["Toasted Smorc", 29334], ["Midsummer Sausage", 29333], ["Fire-toasted Bun", 29332], ["Elderberry Pie", 29335],
    ["Peace Tea", 1249920], ["Royal Tea", 1249921], ["Root Tea", 1249922], ["Triage Tea", 1249923],
    ["Sunny Tea", 1249924], ["Sage's Tea", 1249925], ["Venomous Smoothie", 1249914], ["Slimy Smoothie", 1249915],
    ["Mrrggl Smrrthle", 1249916], ["Calcified Smoothie", 1249917], ["Spicy Smoothie", 1249918],
    ["Wicked Smoothie", 1249919], ["Windstone", 1259231], ["SAF-T Dynamite", 1269155], ["SAF-T Copper Bomb", 1269161],
    ["EZ-Thro Copper Bomb XL", 1269192], ["SAF-T Bronze Bomb", 1269216], ["SAF-T Jumbo Dynamite", 1269264],
    ["EZ-Thro Grenade", 1269270], ["SAF-T Bomb", 1269272], ["Tru-Trigger Frag Bomb", 1269278],
    ["SAF-T Clever Dynamite", 1269282], ["EZ-Thro Thorium Grenade", 1269330], ["EZ-Thro Dark Bomb", 1269334],
    ["Tessa's Tonic", 1295688], ["Explosive Runeshard", 1298707], ["Scroll of Cat Familiar", 1302303],
    ["Scroll of Greater Cryoblast", 1302309], ["Holy Hand Grenade of Alterac", 1317268],
  ],
};

// 5) Weapon oils, stones, poisons and imbues: ['Name', enchant ID in the gear data, spell ID].
export const WEAPON_ENCHANTS = [
    ["Lesser Firestone", 1803, 758], ["Rough Sharpening Stone", 40, 2828], ["Coarse Sharpening Stone", 13, 2829],
    ["Heavy Sharpening Stone", 14, 2830], ["Deadly Poison", 7, 2823], ["Deadly Poison II", 8, 2824],
    ["Rough Weightstone", 19, 3112], ["Coarse Weightstone", 20, 3113], ["Heavy Weightstone", 21, 3114],
    ["Shadow Oil", 25, 3594], ["Frost Oil", 26, 3595], ["Spellstone", 8059, 1237152], ["Instant Toxin", 42, 6650],
    ["Instant Poison", 323, 8679], ["Instant Poison II", 324, 8686], ["Instant Poison III", 325, 8688],
    ["Solid Sharpening Stone", 483, 9900], ["Solid Weightstone", 484, 9903], ["Instant Poison IV", 623, 11338],
    ["Instant Poison V", 624, 11339], ["Instant Poison VI", 625, 11340], ["Deadly Poison III", 626, 11355],
    ["Deadly Poison IV", 627, 11356], ["Dense Sharpening Stone", 1643, 16138], ["Dense Weightstone", 1703, 16622],
    ["Greater Spellstone", 8060, 1237156], ["Major Spellstone", 8061, 1237159], ["Firestone", 1823, 17945],
    ["Greater Firestone", 1824, 17947], ["Major Firestone", 1825, 17949], ["Elemental Sharpening Stone", 2506, 22756],
    ["Minor Wizard Oil", 2623, 25117], ["Minor Mana Oil", 2624, 25118], ["Lesser Wizard Oil", 2626, 25119],
    ["Lesser Mana Oil", 2625, 25120], ["Wizard Oil", 2627, 25121], ["Deadly Poison V", 2630, 25351],
    ["Scroll of Imbue Lesser Flame", 8700, 1295720], ["Scroll of Imbue Frost", 8709, 1302283],
    ["Scroll of Imbue Baleflame", 8706, 1302219], ["Scroll of Imbue Spark", 8707, 1302227],
    ["Scroll of Imbue Accuracy", 8711, 1302306], ["Scroll of Imbue Balefrost", 8714, 1302305],
    ["Scroll of Imbue Flame", 8713, 1302304], ["Scroll of Imbue Manablade", 8715, 1302308],
    ["Scroll of Imbue Greater Flame", 8716, 1302311], ["Scroll of Imbue Greater Frost", 8717, 1302312],
    ["Scroll of Imbue Precision", 8718, 1302310],
];

// 6) Things that look like consumables but are not. These are never shown as Unmapped.
//    Use a name, or a spell ID when a real consumable shares the same name.
export const NOT_CONSUMABLES = [
  18385,  // Replenish Mana from Robe of the Archmage (gear, not a mana gem)
  'Well Fed XP Boost', 'Flametongue Weapon', 'Conjure Water', 'Conjure Food', 'Conjure Mana Agate', 'Conjure Mana Jade',
  'Conjure Mana Citrine', 'Conjure Mana Ruby', 'Create Healthstone', 'Create Soulstone', 'Thorium Shield Spike',
];

// 7) Gear slots on the Enchants screen. "slot" is the position in the log. Slots marked extra are shown but not scored:
// delete "extra: true" to make one count, or add it to stop one counting.
export const ENCHANT_SLOTS = [
  { key: 'head', label: 'Head', slot: 0, type: 1 },
  { key: 'chest', label: 'Chest', slot: 4, type: 5 },
  { key: 'legs', label: 'Legs', slot: 6, type: 9 },
  { key: 'feet', label: 'Feet', slot: 7, type: 10 },
  { key: 'wrist', label: 'Wrist', slot: 8, type: 6 },
  { key: 'hands', label: 'Hands', slot: 9, type: 7 },
  { key: 'back', label: 'Back', slot: 14, type: 4 },
  { key: 'main', label: 'Main hand', slot: 15, type: 13 },
  { key: 'off', label: 'Off hand', slot: 16, type: 13 },
  { key: 'shoulder', label: 'Shoulder', slot: 2, type: 3, extra: true },
  { key: 'neck', label: 'Neck', slot: 1, type: 2, extra: true },
  { key: 'scope', label: 'Scope', slot: 17, type: 14, extra: true, scope: true },
];

// 8) Permanent enchants: [ID in the log, name, slot types it fits]. An ID missing here shows as "Enchant #123" and still counts.
export const ENCHANTS = [
  [15, 'Light Armor Kit', 5, 7, 9, 10],
  [24, 'Enchant Chest - Minor Intellect', 5],
  [30, 'Crude Scope', 14],
  [32, 'Standard Scope', 14],
  [33, 'Accurate Scope', 14],
  [34, 'Weapon Counterweight', 13],
  [36, 'Enchant: Fiery Blaze', 13],
  [37, 'Weapon Chain', 13],
  [41, 'Enchant Chest - Inferior Stamina', 5],
  [41, 'Enchant Bracer - Inferior Stamina', 6],
  [43, 'Iron Shield Spike', 13],
  [44, 'Enchant Chest - Minor Absorption', 5],
  [63, 'Enchant Chest - Lesser Absorption', 5],
  [65, 'Enchant Cloak - Minor Resistance', 4],
  [66, 'Enchant Bracer - Minor Stamina', 6],
  [66, 'Enchant Boots - Minor Stamina', 10],
  [66, 'Enchant Shield - Minor Stamina', 13],
  [241, 'Enchant Weapon - Lesser Striking', 13],
  [242, 'Enchant Chest - Lesser Stamina', 5],
  [243, 'Enchant Bracer - Minor Spirit', 6],
  [246, 'Enchant Chest - Lesser Intellect', 5],
  [246, 'Enchant Bracer - Minor Intellect', 6],
  [247, 'Enchant Cloak - Minor Agility', 4],
  [247, 'Enchant Bracer - Minor Agility', 6],
  [247, 'Enchant Boots - Minor Agility', 10],
  [248, 'Enchant Bracer - Minor Strength', 6],
  [249, 'Enchant Weapon - Minor Beastslayer', 13],
  [250, 'Enchant Weapon - Minor Striking', 13],
  [254, 'Enchant Chest - Stamina', 5],
  [254, 'Enchant Bracer - Lesser Stamina', 6],
  [254, 'Enchant Boots - Lesser Stamina', 10],
  [255, 'Enchant Shield - Lesser Spirit', 13],
  [256, 'Enchant Cloak - Lesser Fire Resistance', 4],
  [463, 'Mithril Shield Spike', 13],
  [464, 'Mithril Spurs', 10],
  [663, 'Deadly Scope', 14],
  [664, 'Sniper Scope', 14],
  [723, 'Enchant 2H Weapon - Lesser Intellect', 13],
  [744, 'Enchant Cloak - Lesser Protection', 4],
  [783, 'Enchant Cloak - Minor Protection', 4],
  [803, 'Enchant Weapon - Fiery Weapon', 13],
  [804, 'Enchant Cloak - Lesser Shadow Resistance', 4],
  [805, 'Enchant 2H Weapon - Minor Impact', 13],
  [805, 'Enchant Weapon - Greater Striking', 13],
  [823, 'Enchant Bracer - Lesser Strength', 6],
  [843, 'Enchant Chest - Intellect', 5],
  [844, 'Enchant Gloves - Mining', 7],
  [845, 'Enchant Gloves - Herbalism', 7],
  [846, 'Enchant Gloves - Fishing', 7],
  [847, 'Enchant Chest - Minor Stats', 5],
  [848, 'Enchant Cloak - Defense', 4],
  [848, 'Enchant Shield - Lesser Protection', 13],
  [849, 'Enchant Cloak - Lesser Agility', 4],
  [850, 'Enchant Chest - Greater Stamina', 5],
  [851, 'Enchant Bracer - Spirit', 6],
  [851, 'Enchant Boots - Spirit', 10],
  [851, 'Enchant 2H Weapon - Lesser Spirit', 13],
  [851, 'Enchant Shield - Spirit', 13],
  [852, 'Enchant Bracer - Stamina', 6],
  [852, 'Enchant Boots - Stamina', 10],
  [852, 'Enchant Shield - Lesser Stamina', 13],
  [853, 'Enchant Weapon - Lesser Beastslayer', 13],
  [854, 'Enchant Weapon - Lesser Elemental Slayer', 13],
  [856, 'Enchant Necklace - Strength', 2],
  [856, 'Enchant Bracer - Strength', 6],
  [857, 'Enchant Chest - Greater Intellect', 5],
  [863, 'Enchant Shield - Lesser Block', 13],
  [865, 'Enchant Gloves - Skinning', 7],
  [866, 'Enchant Chest - Lesser Stats', 5],
  [884, 'Enchant Cloak - Greater Defense', 4],
  [903, 'Enchant Cloak - Resistance', 4],
  [904, 'Enchant Necklace - Agility', 2],
  [904, 'Enchant Bracer - Agility', 6],
  [904, 'Enchant Boots - Agility', 10],
  [905, 'Enchant Bracer - Intellect', 6],
  [906, 'Enchant Gloves - Advanced Mining', 7],
  [907, 'Enchant Bracer - Greater Spirit', 6],
  [907, 'Enchant Shield - Greater Spirit', 13],
  [908, 'Enchant Chest - Superior Stamina', 5],
  [909, 'Enchant Gloves - Advanced Herbalism', 7],
  [910, 'Enchant Cloak - Stealth', 4],
  [911, 'Enchant Boots - Minor Speed', 10],
  [912, 'Enchant Weapon - Demonslaying', 13],
  [913, 'Enchant Chest - Superior Intellect', 5],
  [923, 'Enchant Bracer - Deflection', 6],
  [924, 'Enchant Bracer - Minor Deflect', 6],
  [925, 'Enchant Necklace - Deflection', 2],
  [925, 'Enchant Bracer - Lesser Deflection', 6],
  [926, 'Enchant Shield - Frost Resistance', 13],
  [927, 'Enchant Bracer - Greater Strength', 6],
  [927, 'Enchant Gloves - Strength', 7],
  [928, 'Enchant Chest - Stats', 5],
  [929, 'Enchant Bracer - Greater Stamina', 6],
  [929, 'Enchant Boots - Greater Stamina', 10],
  [929, 'Enchant Shield - Stamina', 13],
  [930, 'Enchant Gloves - Riding Skill', 7],
  [931, 'Enchant Gloves - Minor Haste', 7],
  [943, 'Enchant Weapon - Striking', 13],
  [963, 'Enchant 2H Weapon - Greater Impact', 13],
  [1483, 'Lesser Arcane Amalgamation', 1, 9],
  [1503, 'Lesser Arcane Amalgamation', 1, 9],
  [1504, 'Lesser Arcane Amalgamation', 1, 9],
  [1505, 'Lesser Arcane Amalgamation', 1, 9],
  [1506, 'Lesser Arcane Amalgamation', 1, 9],
  [1507, 'Lesser Arcane Amalgamation', 1, 9],
  [1508, 'Lesser Arcane Amalgamation', 1, 9],
  [1509, 'Lesser Arcane Amalgamation', 1, 9],
  [1510, 'Lesser Arcane Amalgamation', 1, 9],
  [1704, 'Thorium Shield Spike', 13],
  [1883, 'Enchant Bracer - Greater Intellect', 6],
  [1884, 'Enchant Bracer - Superior Spirit', 6],
  [1885, 'Enchant Bracer - Superior Strength', 6],
  [1886, 'Enchant Bracer - Superior Stamina', 6],
  [1886, 'Enchant Shield - Greater Stamina', 13],
  [1887, 'Enchant Bracer - Greater Agility', 6],
  [1887, 'Enchant Gloves - Agility', 7],
  [1887, 'Enchant Boots - Greater Agility', 10],
  [1888, 'Enchant Cloak - Greater Resistance', 4],
  [1889, 'Enchant Cloak - Superior Defense', 4],
  [1890, 'Enchant Shield - Superior Spirit', 13],
  [1891, 'Enchant Chest - Greater Stats', 5],
  [1892, 'Enchant Chest - Major Stamina', 5],
  [1893, 'Enchant Chest - Major Intellect', 5],
  [1894, 'Enchant Weapon - Icy Chill', 13],
  [1896, 'Enchant 2H Weapon - Superior Impact', 13],
  [1897, 'Enchant 2H Weapon - Lesser Impact', 13],
  [1897, 'Enchant Weapon - Superior Striking', 13],
  [1898, 'Enchant Weapon - Lifestealing', 13],
  [1899, 'Enchant Weapon - Unholy Weapon', 13],
  [1900, 'Enchant Weapon - Crusader', 13],
  [1901, 'Enchant Bracer - Superior Intellect', 6],
  [1903, 'Enchant 2H Weapon - Major Spirit', 13],
  [1904, 'Enchant 2H Weapon - Major Intellect', 13],
  [2443, 'Enchant Weapon - Winter\'s Might', 13],
  [2463, 'Enchant Cloak - Fire Resistance', 4],
  [2483, 'Flame Mantle of the Dawn', 3],
  [2484, 'Frost Mantle of the Dawn', 3],
  [2485, 'Arcane Mantle of the Dawn', 3],
  [2486, 'Nature Mantle of the Dawn', 3],
  [2487, 'Shadow Mantle of the Dawn', 3],
  [2488, 'Chromatic Mantle of the Dawn', 3],
  [2503, 'Core Armor Kit', 5, 7, 9, 10],
  [2504, 'Enchant Weapon - Spell Power', 13],
  [2505, 'Enchant Weapon - Healing Power', 13],
  [2523, 'Biznicks 247x128 Accurascope', 14],
  [2543, 'Arcanum of Rapidity', 1, 9],
  [2544, 'Arcanum of Focus', 1, 9],
  [2545, 'Arcanum of Protection', 1, 9],
  [2563, 'Enchant Gloves - Superior Strength', 7],
  [2563, 'Enchant Weapon - Strength', 13],
  [2563, 'Enchant 2H Weapon - Lesser Strength', 13],
  [2564, 'Enchant Gloves - Superior Agility', 7],
  [2564, 'Enchant Weapon - Agility', 13],
  [2565, 'Enchant Bracer - Mana Regeneration', 6],
  [2566, 'Enchant Bracer - Healing Power', 6],
  [2567, 'Enchant Weapon - Mighty Spirit', 13],
  [2568, 'Enchant Weapon - Mighty Intellect', 13],
  [2583, 'Presence of Might', 1, 9],
  [2584, 'Syncretist\'s Sigil', 1, 9],
  [2585, 'Death\'s Embrace', 1, 9],
  [2586, 'Falcon\'s Call', 1, 9],
  [2587, 'Vodouisant\'s Vigilant Embrace', 1, 9],
  [2588, 'Presence of Sight', 1, 9],
  [2589, 'Hoodoo Hex', 1, 9],
  [2590, 'Prophetic Aura', 1, 9],
  [2591, 'Animist\'s Caress', 1, 9],
  [2603, 'Eternium Fishing Line', 13],
  [2604, 'Zandalar Signet of Serenity', 3],
  [2605, 'Zandalar Signet of Mojo', 3],
  [2606, 'Zandalar Signet of Might', 3],
  [2613, 'Enchant Gloves - Threat', 7],
  [2614, 'Enchant Gloves - Shadow Power', 7],
  [2615, 'Enchant Gloves - Frost Power', 7],
  [2616, 'Enchant Gloves - Fire Power', 7],
  [2617, 'Enchant Gloves - Healing Power', 7],
  [2618, 'Enchant 2H Weapon - Lesser Agility', 13],
  [2619, 'Enchant Cloak - Greater Fire Resistance', 4],
  [2620, 'Enchant Cloak - Greater Nature Resistance', 4],
  [2621, 'Enchant Cloak - Subtlety', 4],
  [2622, 'Enchant Cloak - Dodge', 4],
  [2646, 'Enchant 2H Weapon - Agility', 13],
  [2681, 'Savage Guard', 1, 9],
  [2682, 'Ice Guard', 1, 9],
  [2683, 'Shadow Guard', 1, 9],
  [2715, 'Resilience of the Scourge', 3],
  [2716, 'Fortitude of the Scourge', 3],
  [2717, 'Might of the Scourge', 3],
  [2721, 'Power of the Scourge', 3],
  [7210, 'Enchant Weapon - Dismantle', 13],
  [7223, 'Enchant Chest - Retricutioner', 5],
  [7603, 'Enchant Shield - Law of Nature', 13],
  [7645, 'Enchant Chest - Living Stats', 5],
  [7646, 'Enchant Gloves - Holy Power', 7],
  [7647, 'Enchant Gloves - Arcane Power', 7],
  [7655, 'Enchant Bracer - Spell Power', 6],
  [7656, 'Enchant Bracer - Superior Agility', 6],
  [7656, 'Enchant Bracer - Agility', 6],
  [7659, 'Enchant Off-Hand - Superior Intellect', 13],
  [7660, 'Enchant Off-Hand - Excellent Spirit', 13],
  [7661, 'Enchant Off-Hand - Wisdom', 13],
  [7662, 'Enchant 2H Weapon - Spellblasting', 13],
  [7663, 'Enchant Shield - Excellent Stamina', 13],
  [7664, 'Enchant Shield - Critical Strike', 13],
  [7665, 'Enchant Bracer - Greater Spellpower', 6],
  [7667, 'Enchant Cloak - Agility', 4],
  [7940, 'Enchant Weapon - Grand Crusader', 13],
  [7941, 'Enchant 2H Weapon - Grand Arcanist', 13],
  [7942, 'Enchant Weapon - Grand Sorcerer', 13],
  [7943, 'Enchant 2H Weapon - Grand Inquisitor', 13],
  [8203, 'Enchant Bracer - Lesser Spirit', 6],
  [8203, 'Enchant Boots - Lesser Spirit', 10],
  [8204, 'Enchant Bracer - Lesser Agility', 6],
  [8204, 'Enchant Boots - Lesser Agility', 10],
  [8205, 'Enchant 2H Weapon - Impact', 13],
  [8206, 'Enchant Gloves - Greater Agility', 7],
  [8207, 'Enchant Gloves - Greater Strength', 7],
  [8208, 'Enchant Bracer - Minor Healing Power', 6],
  [8209, 'Enchant Bracer - Lesser Healing Power', 6],
  [8210, 'Enchant Gloves - Advanced Skinning', 7],
  [8211, 'Enchant 2H Weapon - Mighty Spell Power', 13],
  [8212, 'Enchant 2H Weapon - Mighty Healing Power', 13],
  [8213, 'Enchant Gloves - Natural Power', 7],
  [8214, 'Enchant Bracer - Superior Deflection', 6],
  [8215, 'Enchant 2H Weapon - Strength', 13],
  [8216, 'Enchant Weapon - Insight', 13],
  [8217, 'Enchant Weapon - Revelation', 13],
  [8218, 'Enchant Necklace - Spell Power', 2],
  [8219, 'Enchant Necklace - Healing Power', 2],
  [8220, 'Enchant Chest - Absorption', 5],
  [8481, 'Medium Armor Kit', 5, 7, 9, 10],
  [8482, 'Mystic Medium Armor Kit', 5, 7, 9, 10],
  [8483, 'Forceful Medium Armor Kit', 5, 7, 9, 10],
  [8484, 'Heavy Armor Kit', 5, 7, 9, 10],
  [8485, 'Mystic Heavy Armor Kit', 5, 7, 9, 10],
  [8486, 'Forceful Heavy Armor Kit', 5, 7, 9, 10],
  [8487, 'Thick Armor Kit', 5, 7, 9, 10],
  [8488, 'Forceful Thick Armor Kit', 5, 7, 9, 10],
  [8489, 'Mystic Thick Armor Kit', 5, 7, 9, 10],
  [8490, 'Rugged Armor Kit', 5, 7, 9, 10],
  [8491, 'Forceful Rugged Armor Kit', 5, 7, 9, 10],
  [8492, 'Mystic Rugged Armor Kit', 5, 7, 9, 10],
  [8695, 'Enchant Gloves - Lotus Claw', 7],
  [8719, 'Wild Leather Armor Kit', 5, 7, 9, 10],
  [8720, 'SAF-T Ultra Precision Scope', 14],
  [8721, 'Enchant Weapon - Recovery', 13],
  [8726, 'Arcanum of Binding', 13],
  [8734, 'Enchant Bracer - Lesser Intellect', 6],
  [8737, 'Enchant Boots - Speed', 10],
];

// 9) Rough cost in gold to put an enchant on, for the High-end column: [ID, slot type, gold, true if a material had no price].
// Looked up on 25 Dec 2026, mostly from US PvP auction prices. Prices move, so update these now and then. Anything not listed is under 20g or unknown.
export const ENCHANT_COSTS = [
  [8212, 13, 263],  // Enchant 2H Weapon - Mighty Healing Power
  [2613, 7, 184],  // Enchant Gloves - Threat
  [2563, 7, 164],  // Enchant Gloves - Superior Strength
  [2622, 4, 162],  // Enchant Cloak - Dodge
  [2621, 4, 148],  // Enchant Cloak - Subtlety
  [8211, 13, 148],  // Enchant 2H Weapon - Mighty Spell Power
  [2615, 7, 133],  // Enchant Gloves - Frost Power
  [910, 4, 130],  // Enchant Cloak - Stealth
  [2614, 7, 126],  // Enchant Gloves - Shadow Power
  [2617, 7, 121],  // Enchant Gloves - Healing Power
  [2564, 7, 120],  // Enchant Gloves - Superior Agility
  [2619, 4, 119],  // Enchant Cloak - Greater Fire Resistance
  [7662, 13, 111, true],  // Enchant 2H Weapon - Spellblasting
  [2620, 4, 110],  // Enchant Cloak - Greater Nature Resistance
  [2505, 13, 94],  // Enchant Weapon - Healing Power
  [2616, 7, 91],  // Enchant Gloves - Fire Power
  [7942, 13, 87, true],  // Enchant Weapon - Grand Sorcerer
  [8215, 13, 85],  // Enchant 2H Weapon - Strength
  [8213, 7, 81],  // Enchant Gloves - Natural Power
  [7660, 13, 80],  // Enchant Off-Hand - Excellent Spirit
  [7647, 7, 78, true],  // Enchant Gloves - Arcane Power
  [7646, 7, 78, true],  // Enchant Gloves - Holy Power
  [7659, 13, 75],  // Enchant Off-Hand - Superior Intellect
  [2568, 13, 66],  // Enchant Weapon - Mighty Intellect
  [1506, 1, 65],  // Lesser Arcane Amalgamation
  [1506, 9, 65],  // Lesser Arcane Amalgamation
  [1507, 1, 65],  // Lesser Arcane Amalgamation
  [1507, 9, 65],  // Lesser Arcane Amalgamation
  [1508, 1, 65],  // Lesser Arcane Amalgamation
  [1508, 9, 65],  // Lesser Arcane Amalgamation
  [1509, 1, 65],  // Lesser Arcane Amalgamation
  [1509, 9, 65],  // Lesser Arcane Amalgamation
  [1510, 1, 65],  // Lesser Arcane Amalgamation
  [1510, 9, 65],  // Lesser Arcane Amalgamation
  [2504, 13, 64],  // Enchant Weapon - Spell Power
  [7603, 13, 61],  // Enchant Shield - Law of Nature
  [8720, 14, 60],  // SAF-T Ultra Precision Scope
  [2566, 6, 60],  // Enchant Bracer - Healing Power
  [1898, 13, 57],  // Enchant Weapon - Lifestealing
  [1891, 5, 44],  // Enchant Chest - Greater Stats
  [2567, 13, 44],  // Enchant Weapon - Mighty Spirit
  [1904, 13, 42],  // Enchant 2H Weapon - Major Intellect
  [1903, 13, 42],  // Enchant 2H Weapon - Major Spirit
  [2646, 13, 39],  // Enchant 2H Weapon - Agility
  [1901, 6, 31],  // Enchant Bracer - Superior Intellect
  [2564, 13, 29],  // Enchant Weapon - Agility
  [2544, 1, 29],  // Arcanum of Focus
  [2544, 9, 29],  // Arcanum of Focus
  [1887, 10, 25],  // Enchant Boots - Greater Agility
  [925, 2, 22],  // Enchant Necklace - Deflection
  [2565, 6, 22],  // Enchant Bracer - Mana Regeneration
  [2543, 1, 22],  // Arcanum of Rapidity
  [2543, 9, 22],  // Arcanum of Rapidity
  [7661, 13, 21],  // Enchant Off-Hand - Wisdom
  [1885, 6, 21],  // Enchant Bracer - Superior Strength
  [8737, 10, 21],  // Enchant Boots - Speed
  [7665, 6, 20],  // Enchant Bracer - Greater Spellpower
];

// 10) Boss damage that players can avoid, from the Method and classicwowforever.com guides for Hyjal Summit (read 26 Dec 2026).
// tanksOk: only a tank should be taking this, so hits on tanks do not count. The IDs come from a real log.
// Not here on purpose: hits where the first target has no choice, such as Ricochet, Storm Leap, Heaven's Wrath and Arcane Bloom.
export const AVOIDABLE = [
  { ids: [1250494], boss: 'Bandalar', tanksOk: true, tip: 'Cone in front of the boss' },
  { ids: [1263738], boss: 'Gharalis', tip: 'Rotting Spit pool, move out' },  // the smaller hits; 1263733 is the spit itself
  { ids: [1289433], boss: 'Kathris', tip: 'Puddle on the floor' },
  { ids: [1258572], boss: 'Ancient of Decay', tanksOk: true, tip: 'Cone in front of the boss' },
  { ids: [1315458], boss: 'Ancient of Decay', tip: 'Exploding mushroom, walk off it' },
  { ids: [1313148], boss: 'Time-Lost Battalion', tanksOk: true, tip: 'Fire patches on the floor' },
  { ids: [1272606], boss: 'Sylvestris', tip: 'Arrows on the floor, step out' },
  { ids: [1294728], boss: 'Anara', tip: 'Move when the cast ends' },
  { ids: [1271414], boss: 'Anara', tip: 'Pool left after a dispel' },
  { ids: [1300821], boss: 'Elder Minderel', tip: 'Beam on the floor, step off' },
  { ids: [1289053], boss: 'Tracker Stillwind', tip: 'Cone, step sideways' },
  { ids: [1294269], boss: 'Tracker Stillwind', tanksOk: true, tip: 'Stay 5 yards from the tank' },
  { ids: [1288847, 1294444], boss: 'Tracker Stillwind', tip: 'Step off the frost rings and traps' },
  { ids: [1289130], boss: 'Council of Thorns', tip: 'Storm on the floor, walk out' },
  { ids: [1315237], boss: 'Nythus', tanksOk: true, tip: 'Breath in front of the boss' },
  { ids: [1269904], boss: 'The Wild King', tanksOk: true, tip: 'Jumps to anyone within 10 yards of the tank' },
];

// ---- You should not need to change anything below ----
export const SITE = 'https://forever.warcraftlogs.com';
// The API itself lives on the main Warcraft Logs site; Forever reports are read through it.
export const API = 'https://www.warcraftlogs.com/api/v2/user';
// A boss first hit within this many seconds of the pull counts as active from the pull.
export const PULL_GRACE_MS = 5000;
// Off/on flickers shorter than this are not counted as drops.
export const FLICKER_MS = 100;
