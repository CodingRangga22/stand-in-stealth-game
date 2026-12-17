// Level data for the seven film sets of STAND-IN.
// Every count the title claims is audited from this file by tools/audit.mjs:
// 7 sets, 34 crew placements, 4 crew kinds, 14 costume racks, 21 script pages.
// Coordinates live in set space: 1280 wide, 692 tall, origin at the top-left
// of the playfield under the clapper bar. Angles are radians, 0 is east,
// positive turns clockwise because canvas y grows downward.

const wall = (x, y, w, h, label, kind = 'flat') => ({ x, y, w, h, label, kind });
const rack = (x, y) => ({ x, y });
const page = (x, y) => ({ x, y });
const prop = (id, name, x, y, correct) => ({ id, name, x, y, correct });
const sign = (x, y, text, tone = 'info') => ({ x, y, text, tone });

const ad = (name, points, phase = 0) => ({ kind: 'ad', name, points, phase });
const director = (name, x, y, baseAngle, sweep = 0.85, phase = 0) =>
  ({ kind: 'director', name, points: [[x, y]], baseAngle, sweep, phase });
const camera = (name, x, y, frame) => ({ kind: 'camera', name, points: [[x, y]], frame, phase: 0 });
const boom = (name, points, phase = 0) => ({ kind: 'boom', name, points, phase });

const SETS = [
  {
    id: 'western',
    number: 1,
    name: 'Western Street',
    costume: 'Cowboy costume',
    costumeColor: '#b45309',
    costumeTrim: '#fbbf24',
    surface: 'gravel',
    surfaceLabel: 'Gravel: loud steps',
    noise: 1.3,
    palette: {
      floor: '#f0bd72', floorAlt: '#e5a95c', speckle: '#b97e35',
      wall: '#b4532a', wallTop: '#8a3b1d', accent: '#0e7490',
      dark: '#3f2a18', prop: '#92400e',
    },
    floorPattern: 'gravel',
    start: { x: 66, y: 606 },
    exit: { x: 1196, y: 58, w: 72, h: 104 },
    mark: { x: 972, y: 286, label: 'SHERIFF MARK' },
    racks: [rack(168, 606), rack(1046, 122)],
    props: [
      prop('badge', 'Sheriff badge', 438, 516, true),
      prop('chicken', 'Rubber chicken', 706, 176, false),
      prop('rocket', 'Toy rocket', 940, 566, false),
    ],
    pages: [page(92, 92), page(646, 84), page(1186, 626)],
    crewOnly: { x: 796, y: 486, w: 330, h: 168, label: 'CREW ONLY' },
    walls: [
      wall(292, 116, 272, 56, 'SALOON'),
      wall(636, 292, 248, 56, 'BANK'),
      wall(176, 300, 132, 54, 'STABLE'),
      wall(506, 420, 96, 74, 'CRATES', 'crates'),
      wall(768, 108, 54, 226, 'FENCE', 'fence'),
      wall(330, 560, 180, 48, 'WAGON', 'wagon'),
    ],
    crew: [
      ad('Marta', [[252, 238], [700, 238]], 0),
      director('Rex', 946, 560, -Math.PI / 2, 0.8, 0.4),
      camera('June', 852, 584, { x: 724, y: 330, w: 250, h: 150 }),
      boom('Theo', [[596, 634], [872, 520]], 0.3),
      ad('Ivy', [[1096, 238], [1096, 478]], 0.55),
    ],
    signs: [
      sign(150, 520, '1. COSTUME FIRST: E AT A RACK'),
      sign(430, 612, 'WALK IN COSTUME = SAFE', 'good'),
      sign(430, 648, 'SPRINT OR WRONG PROP = SUSPICIOUS', 'warn'),
      sign(1030, 430, 'RED LIGHT = TAKE', 'warn'),
      sign(1030, 462, 'STAY OUT OF THE FRAME', 'warn'),
      sign(1128, 196, 'WINGS = EXIT', 'good'),
    ],
    backdrop: 'western',
  },
  {
    id: 'pirate',
    number: 2,
    name: 'Pirate Deck',
    costume: 'Captain coat',
    costumeColor: '#7f1d1d',
    costumeTrim: '#facc15',
    surface: 'metal deck',
    surfaceLabel: 'Metal deck: clangs',
    noise: 1.25,
    palette: {
      floor: '#2f7f86', floorAlt: '#2a7278', speckle: '#1f565c',
      wall: '#8a5a33', wallTop: '#6d4525', accent: '#f59e0b',
      dark: '#173f45', prop: '#5b3a1e',
    },
    floorPattern: 'planks',
    start: { x: 66, y: 96 },
    exit: { x: 1196, y: 528, w: 72, h: 104 },
    mark: { x: 1006, y: 180, label: 'WHEEL MARK' },
    racks: [rack(170, 96), rack(620, 606)],
    props: [
      prop('map', 'Treasure map', 470, 560, true),
      prop('duck', 'Rubber duck', 760, 120, false),
      prop('spoon', 'Wooden spoon', 1110, 420, false),
    ],
    pages: [page(92, 626), page(660, 330), page(1190, 84)],
    crewOnly: { x: 120, y: 300, w: 250, h: 160, label: 'CREW ONLY' },
    walls: [
      wall(300, 180, 240, 54, 'CABIN FLAT'),
      wall(640, 420, 260, 54, 'HOLD FLAT'),
      wall(920, 300, 54, 220, 'MAST', 'mast'),
      wall(420, 330, 104, 78, 'BARRELS', 'barrels'),
      wall(180, 520, 200, 50, 'LONG BOAT', 'boat'),
      wall(820, 92, 190, 50, 'SAIL FLAT', 'sail'),
    ],
    crew: [
      ad('Sal', [[250, 290], [250, 520]], 0.2),
      director('Vera', 560, 120, Math.PI / 2, 0.9, 0.1),
      camera('Omar', 1080, 560, { x: 850, y: 120, w: 240, h: 150 }),
      boom('Nia', [[520, 658], [900, 658]], 0.6),
      ad('Piotr', [[700, 260], [1040, 260]], 0.45),
    ],
    signs: [
      sign(640, 66, 'METAL DECK CLANGS: CROUCH NEAR BOOM', 'warn'),
      sign(1128, 660, 'WINGS = EXIT', 'good'),
    ],
    backdrop: 'pirate',
  },
  {
    id: 'hospital',
    number: 3,
    name: 'Hospital Ward',
    costume: 'Doctor coat',
    costumeColor: '#f8fafc',
    costumeTrim: '#dc2626',
    surface: 'quiet tile',
    surfaceLabel: 'Quiet tile: soft steps',
    noise: 0.45,
    palette: {
      floor: '#e2f6f4', floorAlt: '#c8ecea', speckle: '#7fc4c0',
      wall: '#ffffff', wallTop: '#bae6fd', accent: '#dc2626',
      dark: '#155e63', prop: '#7dd3fc',
    },
    floorPattern: 'tile',
    start: { x: 66, y: 350 },
    exit: { x: 1196, y: 294, w: 72, h: 104 },
    mark: { x: 1010, y: 540, label: 'BEDSIDE MARK' },
    racks: [rack(168, 350), rack(1080, 110)],
    props: [
      prop('stethoscope', 'Stethoscope', 520, 130, true),
      prop('partyhat', 'Party hat', 720, 580, false),
      prop('trumpet', 'Toy trumpet', 300, 590, false),
    ],
    pages: [page(96, 84), page(640, 350), page(1188, 626)],
    crewOnly: { x: 760, y: 90, w: 300, h: 150, label: 'CREW ONLY' },
    walls: [
      wall(300, 220, 250, 52, 'CURTAIN A', 'curtain'),
      wall(300, 440, 250, 52, 'CURTAIN B', 'curtain'),
      wall(640, 300, 220, 52, 'NURSE STATION'),
      wall(920, 430, 54, 190, 'SCREEN', 'curtain'),
      wall(620, 90, 110, 70, 'BEDS', 'beds'),
      wall(620, 540, 110, 70, 'BEDS', 'beds'),
    ],
    crew: [
      ad('Ana', [[600, 350], [600, 130]], 0.15),
      director('Kofi', 1120, 350, Math.PI, 0.75, 0.5),
      camera('Lena', 240, 110, { x: 760, y: 450, w: 250, h: 160 }),
      boom('Milo', [[250, 640], [560, 640]], 0.25),
      ad('Ruth', [[760, 270], [1060, 270]], 0.7),
    ],
    signs: [
      sign(640, 660, 'QUIET TILE: BOOM HEARS LESS', 'good'),
      sign(1128, 250, 'WINGS = EXIT', 'good'),
    ],
    backdrop: 'hospital',
  },
  {
    id: 'lunar',
    number: 4,
    name: 'Lunar Stage',
    costume: 'Astronaut suit',
    costumeColor: '#e2e8f0',
    costumeTrim: '#f97316',
    surface: 'regolith',
    surfaceLabel: 'Regolith: muffled steps',
    noise: 0.55,
    palette: {
      floor: '#aebfd4', floorAlt: '#9db1c9', speckle: '#7186a3',
      wall: '#64748b', wallTop: '#475569', accent: '#f97316',
      dark: '#1e293b', prop: '#94a3b8',
    },
    floorPattern: 'craters',
    start: { x: 66, y: 606 },
    exit: { x: 1196, y: 58, w: 72, h: 104 },
    mark: { x: 990, y: 330, label: 'FLAG MARK' },
    racks: [rack(170, 606), rack(650, 110)],
    props: [
      prop('flag', 'Moon flag', 420, 300, true),
      prop('umbrella', 'Beach umbrella', 820, 590, false),
      prop('kite', 'Kite', 180, 130, false),
    ],
    pages: [page(96, 330), page(700, 470), page(1188, 626)],
    crewOnly: { x: 430, y: 500, w: 300, h: 150, label: 'CREW ONLY' },
    walls: [
      wall(300, 150, 230, 54, 'LANDER FLAT', 'lander'),
      wall(640, 250, 240, 54, 'ROCK FLAT', 'rocks'),
      wall(920, 470, 200, 52, 'HAB FLAT'),
      wall(220, 440, 120, 76, 'CRATES', 'crates'),
      wall(790, 90, 54, 200, 'ANTENNA', 'antenna'),
    ],
    crew: [
      ad('Yuri', [[260, 250], [560, 250]], 0.35),
      director('Sana', 560, 590, -Math.PI / 2, 0.95, 0.2),
      camera('Ilya', 1120, 600, { x: 830, y: 230, w: 260, h: 170 }),
      boom('Petra', [[900, 120], [1120, 120]], 0.5),
      ad('Noor', [[700, 390], [700, 600]], 0.8),
    ],
    signs: [
      sign(640, 660, 'THE FRAME IS THE DANGER DURING TAKE', 'warn'),
      sign(1128, 196, 'WINGS = EXIT', 'good'),
    ],
    backdrop: 'lunar',
  },
  {
    id: 'castle',
    number: 5,
    name: 'Castle Hall',
    costume: 'Knight armor',
    costumeColor: '#94a3b8',
    costumeTrim: '#7c3aed',
    surface: 'stone',
    surfaceLabel: 'Stone: echoing steps',
    noise: 0.9,
    palette: {
      floor: '#cfc4e8', floorAlt: '#bfb1de', speckle: '#8f7fc0',
      wall: '#8d7b68', wallTop: '#6f5f4f', accent: '#7c3aed',
      dark: '#3b2f2f', prop: '#a16207',
    },
    floorPattern: 'stone',
    start: { x: 66, y: 96 },
    exit: { x: 1196, y: 294, w: 72, h: 104 },
    mark: { x: 1030, y: 120, label: 'THRONE MARK' },
    racks: [rack(170, 96), rack(640, 606)],
    props: [
      prop('crown', 'Royal crown', 500, 560, true),
      prop('clownnose', 'Clown nose', 780, 180, false),
      prop('rubbersword', 'Rubber sword', 240, 420, false),
    ],
    pages: [page(96, 626), page(660, 330), page(1188, 626)],
    crewOnly: { x: 880, y: 430, w: 280, h: 170, label: 'CREW ONLY' },
    walls: [
      wall(320, 200, 260, 54, 'TAPESTRY FLAT', 'tapestry'),
      wall(700, 330, 260, 54, 'BANQUET TABLE', 'table'),
      wall(180, 300, 54, 220, 'PILLAR', 'pillar'),
      wall(1040, 220, 54, 200, 'PILLAR', 'pillar'),
      wall(430, 430, 120, 72, 'ARMOR STANDS', 'armor'),
      wall(820, 90, 170, 48, 'BANNER FLAT', 'tapestry'),
    ],
    crew: [
      ad('Bram', [[300, 120], [620, 120]], 0.1),
      director('Odile', 640, 470, -Math.PI / 2, 0.85, 0.65),
      camera('Felix', 180, 620, { x: 860, y: 60, w: 260, h: 160 }),
      boom('Greta', [[760, 620], [1080, 620]], 0.4),
      ad('Hugo', [[590, 300], [590, 560]], 0.6),
    ],
    signs: [
      sign(640, 66, 'STONE ECHOES: SPRINTING CARRIES', 'warn'),
      sign(1128, 250, 'WINGS = EXIT', 'good'),
    ],
    backdrop: 'castle',
  },
  {
    id: 'jungle',
    number: 6,
    name: 'Jungle Temple',
    costume: 'Explorer outfit',
    costumeColor: '#4d7c0f',
    costumeTrim: '#fde68a',
    surface: 'leaf litter',
    surfaceLabel: 'Leaf litter: rustling steps',
    noise: 0.8,
    palette: {
      floor: '#8fce6e', floorAlt: '#7cc25c', speckle: '#4e8a38',
      wall: '#8a7a5c', wallTop: '#6f6248', accent: '#15803d',
      dark: '#23401f', prop: '#78716c',
    },
    floorPattern: 'leaves',
    start: { x: 66, y: 606 },
    exit: { x: 1196, y: 528, w: 72, h: 104 },
    mark: { x: 1020, y: 150, label: 'PEDESTAL MARK' },
    racks: [rack(170, 606), rack(1090, 330)],
    props: [
      prop('idol', 'Golden idol', 460, 180, true),
      prop('snowglobe', 'Snow globe', 760, 560, false),
      prop('teapot', 'Teapot', 300, 420, false),
    ],
    pages: [page(96, 96), page(640, 330), page(1188, 84)],
    crewOnly: { x: 480, y: 460, w: 300, h: 160, label: 'CREW ONLY' },
    walls: [
      wall(300, 280, 250, 54, 'TEMPLE FLAT', 'temple'),
      wall(680, 180, 240, 54, 'VINE FLAT', 'vines'),
      wall(920, 360, 54, 210, 'STATUE', 'statue'),
      wall(180, 150, 120, 74, 'FERNS', 'ferns'),
      wall(560, 430, 130, 72, 'STONE BLOCKS', 'blocks'),
      wall(820, 570, 190, 48, 'LOG FLAT', 'log'),
    ],
    crew: [
      ad('Tomas', [[260, 500], [260, 240]], 0.3),
      director('Ines', 1120, 150, Math.PI, 0.8, 0.15),
      camera('Ravi', 640, 620, { x: 850, y: 80, w: 270, h: 170 }),
      boom('Luz', [[420, 90], [720, 90]], 0.55),
      ad('Mateo', [[760, 300], [1040, 300]], 0.75),
    ],
    signs: [
      sign(350, 660, 'LEAVES RUSTLE: CROUCH PAST BOOM', 'warn'),
      sign(1128, 660, 'WINGS = EXIT', 'good'),
    ],
    backdrop: 'jungle',
  },
  {
    id: 'premiere',
    number: 7,
    name: 'Premiere Carpet',
    costume: 'Star outfit',
    costumeColor: '#be123c',
    costumeTrim: '#facc15',
    surface: 'carpet',
    surfaceLabel: 'Carpet: silent steps',
    noise: 0.35,
    palette: {
      floor: '#f7e8c9', floorAlt: '#f1dcb4', speckle: '#d9bd8a',
      wall: '#7f1d3a', wallTop: '#5f1429', accent: '#dc2626',
      dark: '#33131f', prop: '#b45309',
    },
    floorPattern: 'carpet',
    start: { x: 66, y: 350 },
    exit: { x: 1196, y: 58, w: 72, h: 104 },
    mark: { x: 1000, y: 360, label: 'PODIUM MARK' },
    racks: [rack(170, 350), rack(620, 110)],
    props: [
      prop('trophy', 'Golden trophy', 480, 570, true),
      prop('gnome', 'Garden gnome', 800, 150, false),
      prop('bowlingpin', 'Bowling pin', 300, 140, false),
    ],
    pages: [page(96, 84), page(660, 470), page(1188, 626)],
    crewOnly: { x: 760, y: 500, w: 320, h: 150, label: 'CREW ONLY' },
    walls: [
      wall(320, 240, 260, 52, 'BACKDROP FLAT', 'backdrop'),
      wall(700, 300, 240, 52, 'PRESS WALL', 'backdrop'),
      wall(180, 500, 210, 50, 'STANCHIONS', 'stanchions'),
      wall(920, 130, 54, 190, 'SPOTLIGHT', 'spotlight'),
      wall(520, 420, 110, 70, 'FLOWERS', 'flowers'),
    ],
    crew: [
      ad('Cleo', [[290, 350], [290, 130]], 0.2),
      director('Marc', 1120, 560, -Math.PI / 2, 0.9, 0.45),
      camera('Aiko', 240, 620, { x: 820, y: 270, w: 260, h: 180 }),
      boom('Dario', [[760, 90], [1080, 90]], 0.65),
    ],
    signs: [
      sign(640, 660, 'CARPET IS SILENT: THE FRAME IS NOT', 'warn'),
      sign(1128, 196, 'WINGS = EXIT', 'good'),
    ],
    backdrop: 'premiere',
  },
];

function auditLevelData() {
  const kinds = new Set();
  let crew = 0;
  let racks = 0;
  let pages = 0;
  for (const set of SETS) {
    crew += set.crew.length;
    racks += set.racks.length;
    pages += set.pages.length;
    for (const member of set.crew) kinds.add(member.kind);
  }
  return {
    sets: SETS.length,
    crew,
    crewKinds: kinds.size,
    racks,
    scriptPages: pages,
    tools: 3,
  };
}

function correctPropOf(set) {
  return set.props.find((item) => item.correct);
}
