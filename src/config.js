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
  slackingBelow: 70,  // consumable summary: a score under this counts as slacking
};

// 3) Tracked debuffs.
//    names     - spell names as Warcraft Logs shows them, without "(Rank 5)".
//                Every rank and spell ID with that name is matched.
//    providers - classes that can bring it. If none is in the raid, and nobody
//                applied it, the cell says "No provider".
//    maxStacks - only for debuffs that stack.
//    beside    - show this one inside another debuff's cell, not as a column.
export const DEBUFFS = [
  { key: 'sunder', label: 'Sunder Armor', short: 'Sunder', names: ['Sunder Armor'], providers: ['Warrior'], maxStacks: 5 },
  { key: 'coe', label: 'Curse of the Elements', short: 'CoE', names: ['Curse of the Elements'], providers: ['Warlock'] },
  { key: 'ff', label: 'Faerie Fire', short: 'Faerie Fire', names: ['Faerie Fire', 'Faerie Fire (Feral)'], providers: ['Druid'] },
  { key: 'jow', label: 'Judgement of Wisdom', short: 'J. Wisdom', names: ['Judgement of Wisdom'], providers: ['Paladin'] },
  { key: 'jol', label: 'Judgement of Light', short: 'J. Light', names: ['Judgement of Light'], providers: ['Paladin'] },
  { key: 'jotc', label: 'Judgement of the Crusader', short: 'J. Crusader', names: ['Judgement of the Crusader'], providers: ['Paladin'] },
  { key: 'demo', label: 'Demoralizing Shout / Roar', short: 'Demo', names: ['Demoralizing Shout', 'Demoralizing Roar'], providers: ['Warrior', 'Druid'] },
  { key: 'tc', label: 'Thunder Clap', short: 'Thunder Clap', names: ['Thunder Clap'], providers: ['Warrior'] },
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

// ---- You should not need to change anything below ----
export const SITE = 'https://forever.warcraftlogs.com';
// The API itself lives on the main Warcraft Logs site; Forever reports are read through it.
export const API = 'https://www.warcraftlogs.com/api/v2/user';
// A boss first hit within this many seconds of the pull counts as active from the pull.
export const PULL_GRACE_MS = 5000;
// Off/on flickers shorter than this are not counted as drops.
export const FLICKER_MS = 100;
