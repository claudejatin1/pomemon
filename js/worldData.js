// Map of Elyndra: regions, towns, roads, waters and hidden places. Coordinates are metres, +x east, +z south.
export const SIZE = 1024, HALF = 512, N = 513, STEP = SIZE / (N - 1);

export const REGIONS = [
  { id: 'meadow', name: 'Willowmere Vale', at: [10, 200], biome: 'meadow', badges: 0, levels: [3, 8], music: 'field' },
  { id: 'forest', name: 'Whisperwood', at: [-250, 160], biome: 'forest', badges: 0, levels: [6, 12], music: 'forest' },
  { id: 'coast', name: 'Azure Coast', at: [-190, 370], biome: 'coast', badges: 1, levels: [12, 17], music: 'coast' },
  { id: 'highlands', name: 'Stonebarrow Highlands', at: [265, 210], biome: 'highlands', badges: 2, levels: [17, 22], music: 'mountain' },
  { id: 'plains', name: 'Voltspire Plateau', at: [330, -70], biome: 'plains', badges: 3, levels: [22, 27], music: 'field' },
  { id: 'marsh', name: 'Duskmoor', at: [60, -60], biome: 'marsh', badges: 4, levels: [27, 32], music: 'dark' },
  { id: 'volcano', name: 'Emberfall Rift', at: [-255, -110], biome: 'volcano', badges: 5, levels: [32, 37], music: 'mountain' },
  { id: 'snow', name: 'Frostholm Tundra', at: [-205, -340], biome: 'snow', badges: 6, levels: [37, 43], music: 'snow' },
  { id: 'ruins', name: 'Aurelia Ruins', at: [215, -330], biome: 'ruins', badges: 7, levels: [42, 48], music: 'ruins' },
  { id: 'summit', name: 'Crown Summit', at: [5, -410], biome: 'summit', badges: 8, levels: [47, 52], music: 'snow' },
];

export const BIOMES = {
  meadow: { g1: '#8cc152', g2: '#6aa83e', dirt: '#c9a26a', rock: '#9a938a', grass: 1, fog: '#bfe3f2', sky: '#4fa3e0', blade: 1, tall: 0.5, trees: [['oak', 0.55], ['birch', 0.25], ['bush', 0.5]], dens: 0.16, flowers: ['#ffffff', '#ffd84a', '#ff8ab0', '#8ab8ff'], weather: { clear: 6, rain: 2, sun: 2 } },
  forest: { g1: '#4f8a3a', g2: '#3a6e34', dirt: '#7a5c3e', rock: '#7c8078', grass: 1, fog: '#a8d0b8', sky: '#5aa8c8', blade: 1.2, tall: 0.55, trees: [['oak', 0.6], ['pine', 0.6], ['bush', 0.5], ['mush', 0.12]], dens: 0.62, flowers: ['#e0c8ff', '#fff', '#a8e8ff'], weather: { clear: 4, rain: 3, fog: 3 } },
  coast: { g1: '#a4c860', g2: '#86b050', dirt: '#ecd9a4', rock: '#b8aa94', grass: 0.8, fog: '#c8eefa', sky: '#3fa8ea', blade: 0.9, tall: 0.45, trees: [['palm', 0.75], ['bush', 0.35]], dens: 0.14, flowers: ['#ff8a6a', '#ffd84a', '#fff'], weather: { clear: 6, sun: 4, rain: 2 } },
  highlands: { g1: '#a9ad5e', g2: '#8a9450', dirt: '#b08a5e', rock: '#a08a76', grass: 0.7, fog: '#d8dccf', sky: '#6aa8d8', blade: 0.85, tall: 0.45, trees: [['pine', 0.6], ['rock', 0.5], ['bush', 0.2]], dens: 0.2, flowers: ['#ffb84a', '#fff'], weather: { clear: 6, sun: 2, sand: 2 } },
  plains: { g1: '#cdbb58', g2: '#a8a848', dirt: '#a88a5a', rock: '#8a8698', grass: 1, fog: '#cfd0e2', sky: '#7a94d0', blade: 1.25, tall: 0.6, trees: [['oakgold', 0.35], ['rock', 0.25], ['bush', 0.3]], dens: 0.09, flowers: ['#ffe04a', '#b88aff'], weather: { clear: 4, storm: 5, rain: 1 } },
  marsh: { g1: '#5f7a4c', g2: '#4a5f48', dirt: '#5a4c40', rock: '#5f6260', grass: 0.8, fog: '#8f9fae', sky: '#6a7a9a', blade: 1.1, tall: 0.6, trees: [['willow', 0.6], ['dead', 0.35], ['mush', 0.35], ['bush', 0.2]], dens: 0.3, flowers: ['#b8ff8a', '#d08aff'], weather: { fog: 6, rain: 3, clear: 2 } },
  volcano: { g1: '#6a5450', g2: '#4c3c3e', dirt: '#4a3a3a', rock: '#3c3236', grass: 0.25, fog: '#c89a86', sky: '#b0705a', blade: 0.7, tall: 0.5, tallCol: '#c8683a', trees: [['dead', 0.4], ['rock', 0.7], ['ember', 0.25]], dens: 0.2, flowers: ['#ff6a2a', '#ffb84a'], weather: { clear: 4, ash: 5, sun: 2 } },
  snow: { g1: '#d9e6f4', g2: '#b9cfe6', dirt: '#b8c4d2', rock: '#8a9ab0', grass: 0.12, fog: '#e2eefa', sky: '#8ac0ea', blade: 0.6, tall: 0.5, tallCol: '#a8d8e8', trees: [['snowpine', 0.75], ['rock', 0.25], ['ice', 0.18]], dens: 0.26, flowers: ['#bfe8ff', '#fff'], weather: { snow: 6, clear: 4 } },
  ruins: { g1: '#c79a4e', g2: '#a8803e', dirt: '#d8c08a', rock: '#c8b48a', grass: 0.8, fog: '#f0d8b4', sky: '#9a9ad8', blade: 1, tall: 0.55, tallCol: '#e0a040', trees: [['maple', 0.7], ['oakgold', 0.3], ['rock', 0.2], ['bush', 0.2]], dens: 0.24, flowers: ['#ff8a4a', '#fff0b8', '#c88aff'], weather: { clear: 6, sun: 2, fog: 2 } },
  summit: { g1: '#dbe5f2', g2: '#b9c6dd', dirt: '#c9b894', rock: '#7f8aa6', grass: 0.1, fog: '#dfe6f8', sky: '#5a7ad0', blade: 0.6, tall: 0.4, tallCol: '#b8c8f0', trees: [['snowpine', 0.4], ['rock', 0.5]], dens: 0.14, flowers: ['#ffe08a', '#fff'], weather: { clear: 6, snow: 3 } },
};

// Each town: plaza centre, facing of its landmark (angle, 0 = south side looking north), house palette.
export const TOWNS = [
  { id: 'willowmere', name: 'Willowmere', region: 'meadow', at: [0, 210], r: 40, wall: '#f6e6c8', beam: '#7a5236', roof: ['#d8604a', '#e08a4a', '#4a9aa8'], houses: 7, lab: 1.0, landmark: null },
  { id: 'fernhollow', name: 'Fernhollow', region: 'forest', at: [-255, 135], r: 42, wall: '#e8dcb8', beam: '#5a4030', roof: ['#5a8a3e', '#7a9a4a', '#8a6a3a'], houses: 7, gym: 0 },
  { id: 'tidewatch', name: 'Tidewatch', region: 'coast', at: [-195, 345], r: 42, wall: '#ffffff', beam: '#5aa0b8', roof: ['#3a8ab8', '#e8785a', '#48b0b0'], houses: 7, gym: 1 },
  { id: 'stonebarrow', name: 'Stonebarrow', region: 'highlands', at: [270, 215], r: 42, wall: '#d2bfa0', beam: '#6a5040', roof: ['#8a5a44', '#a8744a', '#6a5a58'], houses: 7, gym: 2 },
  { id: 'voltspire', name: 'Voltspire', region: 'plains', at: [335, -75], r: 42, wall: '#e6e4ee', beam: '#4a4e78', roof: ['#5a62a8', '#e0b030', '#7a86c8'], houses: 7, gym: 3 },
  { id: 'duskmoor', name: 'Duskmoor Village', region: 'marsh', at: [62, -72], r: 40, wall: '#b8b0b8', beam: '#3a3040', roof: ['#5a4a7a', '#3f5a5a', '#6a4a68'], houses: 7, gym: 4 },
  { id: 'emberfall', name: 'Emberfall', region: 'volcano', at: [-262, -118], r: 42, wall: '#d0a488', beam: '#3a2828', roof: ['#a83a2a', '#5a3a3a', '#d06a30'], houses: 7, gym: 5 },
  { id: 'frostholm', name: 'Frostholm', region: 'snow', at: [-215, -335], r: 42, wall: '#e2d6c8', beam: '#5a4a48', roof: ['#e8f2fc', '#c8def0', '#f2f8ff'], houses: 7, gym: 6 },
  { id: 'aurelia', name: 'Aurelia', region: 'ruins', at: [220, -325], r: 42, wall: '#f2e2ba', beam: '#a8803e', roof: ['#c86a3a', '#8a5ab0', '#d8a03a'], houses: 7, gym: 7 },
  { id: 'crown', name: 'Crown Summit', region: 'summit', at: [5, -425], r: 36, wall: '#f4f2f8', beam: '#8a90b8', roof: ['#5a78c8'], houses: 2, champion: true },
];

export const ROADS = [
  { w: 3.4, p: [[0, 210], [-50, 200], [-110, 185], [-165, 160], [-215, 145], [-255, 135]] },
  { w: 3.2, p: [[-255, 135], [-262, 185], [-245, 235], [-230, 285], [-205, 320], [-195, 345]] },
  { w: 3.0, p: [[0, 210], [-25, 255], [-70, 300], [-125, 330], [-195, 345]] },
  { w: 3.4, p: [[0, 210], [50, 200], [95, 205], [140, 195], [185, 210], [230, 205], [270, 215]] },
  { w: 3.2, p: [[270, 215], [300, 165], [290, 110], [305, 60], [330, 10], [335, -75]] },
  { w: 3.2, p: [[335, -75], [280, -95], [225, -80], [170, -60], [115, -75], [62, -72]] },
  { w: 2.8, p: [[0, 210], [15, 160], [40, 110], [60, 55], [50, 0], [62, -72]] },
  { w: 3.2, p: [[62, -72], [10, -85], [-45, -105], [-105, -95], [-160, -115], [-210, -110], [-262, -118]] },
  { w: 3.2, p: [[-262, -118], [-290, -165], [-275, -215], [-240, -255], [-235, -300], [-215, -335]] },
  { w: 3.2, p: [[-215, -335], [-160, -350], [-110, -335], [-70, -365], [-35, -400], [5, -425]] },
  { w: 3.2, p: [[5, -425], [45, -395], [85, -360], [130, -345], [175, -340], [220, -325]] },
  { w: 3.0, p: [[62, -72], [90, -130], [130, -185], [165, -240], [200, -280], [220, -325]] },
];
export const RIVERS = [
  { w: 8, p: [[95, 20], [105, 60], [85, 105], [78, 150], [72, 205], [66, 255], [30, 310], [10, 370], [-5, 430], [-10, 510]] },
  { w: 7, p: [[-120, 50], [-175, 62], [-235, 45], [-300, 60], [-360, 45], [-430, 60], [-505, 55]] },
];
export const LAKES = [
  { at: [-118, 48], r: 26 }, { at: [98, 14], r: 20 }, { at: [100, 262], r: 21 }, { at: [30, -110], r: 14 }, { at: [96, -40], r: 13 }, { at: [18, -40], r: 12 },
  { at: [-265, -380], r: 26, ice: true }, { at: [385, 130], r: 18 }, { at: [150, -385], r: 17 },
];
export const LAVA = [{ at: [-320, -80], r: 17 }, { at: [-210, -165], r: 14 }, { at: [-315, -170], r: 12 }];

// Doors into indoor places. `gate` text appears while locked.
export const CAVES = [
  { id: 'echo', name: 'Echo Cavern', at: [322, 252], region: 'highlands', face: 2.4 },
  { id: 'glimmer', name: 'Glimmer Grotto', at: [-150, -385], region: 'snow', face: 0.6 },
  { id: 'hideout', name: 'Eclipse Hideout', at: [118, -118], region: 'marsh', face: 2.6 },
  { id: 'vault', name: 'Vault of Ages', at: [282, -372], region: 'ruins', face: 2.2 },
];
export const SHRINES = [
  { id: 'sun', at: [-55, 130], region: 'meadow', name: 'Sun Shrine' },
  { id: 'moon', at: [160, -300], region: 'ruins', name: 'Moon Altar' },
];
export const CHESTS = [
  ['meadow', 45, 285, 'prism', 5], ['meadow', -60, 240, 'tonic', 3], ['meadow', 120, 165, 'leafstone', 1], ['meadow', -90, 120, 'keenprism', 3], ['meadow', 18, 90, 'tonic', 4],
  ['forest', -330, 190, 'keenprism', 4], ['forest', -300, 100, 'leafstone', 1], ['forest', -190, 100, 'cleanse', 3], ['forest', -350, 130, 'moonstone', 1], ['forest', -210, 215, 'tonic', 5],
  ['coast', -270, 380, 'tidestone', 1], ['coast', -120, 385, 'keenprism', 5], ['coast', -300, 330, 'pearl', 2], ['coast', -90, 350, 'bigtonic', 3],
  ['highlands', 330, 190, 'emberstone', 1], ['highlands', 220, 265, 'pearl', 2], ['highlands', 360, 240, 'royalprism', 2], ['highlands', 215, 150, 'revive', 2],
  ['plains', 400, -100, 'voltstone', 1], ['plains', 280, -30, 'royalprism', 3], ['plains', 380, -20, 'bigtonic', 5], ['plains', 260, -140, 'focustea', 2],
  ['marsh', 5, -30, 'moonstone', 1], ['marsh', 140, -20, 'duskprism', 5], ['marsh', 100, -170, 'revive', 3], ['marsh', -20, -140, 'nectar', 3],
  ['volcano', -340, -130, 'emberstone', 1], ['volcano', -190, -60, 'royalprism', 5], ['volcano', -290, -40, 'maxtonic', 2], ['volcano', -350, -60, 'pearl', 3],
  ['snow', -290, -310, 'froststone', 1], ['snow', -160, -300, 'maxtonic', 3], ['snow', -240, -420, 'royalprism', 5], ['snow', -120, -390, 'nectar', 3],
  ['ruins', 290, -290, 'sunstone', 1], ['ruins', 160, -390, 'maxtonic', 4], ['ruins', 260, -400, 'royalprism', 6], ['ruins', 310, -340, 'ancientcoin', 2],
  ['summit', -40, -440, 'maxtonic', 5], ['summit', 50, -440, 'revive', 5],
];
