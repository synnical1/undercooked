(() => {
  const coachGrid = document.getElementById('coach-grid');
  const playerGrid = document.getElementById('player-grid');
  const searchInput = document.getElementById('roster-search');
  const roleFilter = document.getElementById('roster-role-filter');
  const playerCount = document.getElementById('player-count');
  const resultLabel = document.getElementById('roster-results');
  if (!coachGrid || !playerGrid || !searchInput || !roleFilter) return;

  // Coaches are real roster handles, not generic title-only placeholders.

  // Assigned competitive roles for the four latest roster additions.
  const newestPlayers = [
    { name: 'NV8E Synnical', role: 'In-Game Leader', category: 'player', newest: true },
    { name: 'NV8E Flicks', role: 'Fragger', category: 'player', newest: true },
    { name: 'NV8E Ashen', role: 'Flex Player', category: 'player', newest: true },
    { name: 'NV8E defonotspun', role: 'Mechanics Specialist', category: 'player', newest: true }
  ];

  // Additional handles supplied for the NV8E roster.
  const suppliedPlayers = [
  {
    "name": "NV8E 2077",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E OPA",
    "role": "Controller",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E macseni",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Usama",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E ALEX Nm",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E alex",
    "role": "Scout",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Snack",
    "role": "Controller",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E bonsoir buckuu",
    "role": "Support",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E bound yhyh",
    "role": "Flex Player",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E casino!",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E OVY",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Chill Ragist シ",
    "role": "Flex Player",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Clumpy!",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Copzy.",
    "role": "Support",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Damusreyli 43!",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Retraс",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E darren81817ツ",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Dasa Prelog Leks",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Detect efortbot!",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E DiNo",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E evo bekas",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E POYO",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E XUWe-DesdS A",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E YaYzYbtw6363",
    "role": "Flex Player",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E 私ŁARVVA 神",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E 这是黑子的结局",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E 野牛",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E 2 ymcd1!",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E KAMILEK",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E SLONECZNIK",
    "role": "Controller",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E SEBA",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E בר",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E ZENシ",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E 이다인.",
    "role": "Flex Player",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E edi king",
    "role": "Scout",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Frytafv",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E ibrr",
    "role": "Flex Player",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E 8.o",
    "role": "Controller",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E alias",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E BÉÀRY",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Děků",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Leon Is Back浪人",
    "role": "Controller",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E NIKLXZZZ",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E ALMA",
    "role": "Controller",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E ALUCARDシ",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E プ",
    "role": "Scout",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Шлл",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E BOH TU",
    "role": "Flex Player",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E LOCOCRISdios",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E why so salty",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E TRYAGAIN",
    "role": "Scout",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E Χρήστος Μπόγιας",
    "role": "Anchor",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E oxy ツ",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": false
  },
  {
    "name": "NV8E W RyZex ау лол",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false,
    "exception": false
  }
];

  const additionalPlayers = [
  {
    "name": "NV8E 32FlokiĨ",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Bad_Mate",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Stizo",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E sekaygOd",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E LitrOL",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E mirooz!",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E trkf spitä!",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E exqufnr",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E KvKs",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Gold-28",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 313 LeMoon.",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 6Pasha",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2k20",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E orab",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Boomskip.",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E louu",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Pikus61",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E sablisback",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E seger.ve",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Szumich.",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E tOnyý 10!",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Tik 7rsh",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E twin jonix",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E polegche",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Xdrisss 4",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E xey garfield.",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E yoichi ixovi 11",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Young t1chiz",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E RobMasterUUZ",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 007 ASER",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 009 Devox",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 00PV",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 00zเตค7",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 02REYZZ 81",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 07 czystej",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Mały chuj",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 07 Lucas!",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E ブイプブ",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E HIRO",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Oasis pêche",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Obli",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E cayzж",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E OFlo",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 1606Baro",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 17 Mto.",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 17.isma",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 17.Levan",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 17s 189",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 17YAS GAlent aki",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 18998199",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 18Luxus",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 18x!",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 19 CXSHY!",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2LLOOSE, Thirty4.",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 1900 Tondrat",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 1904 frozs",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2 friska",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2008. ronaldo.",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 200IQ DINOH",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2001Q jorge",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2001Q Sharke",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 200iq Sylar btw",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2001Q G00uch",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 200slFISH",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 200IQRILEY",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2016ChinoHills",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2022 Retyy",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 2022-Antho",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Kroma",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E luca goty",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E LuxyPUSH",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E NightcorePika",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Nekroz",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E neptron",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E 7070707070707...",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Pixyy.",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Rxnnyツ",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Thsiss",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Tiktok_BoB2016",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Gyro",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Luka",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E VAZEЕл",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E H",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Adam mamoa ga...",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Adam 力",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E adamosiev22",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Adamtify",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E RAZVAN07",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E adda.",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E ADDME1234E",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Adelo13",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Adi jufka",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E adiad.",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Aditooo011",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E AdixQLF",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Adler Dequ",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Astrolopiteco 12",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Astra 75!",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E asx raghal",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E afasonda",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E TEZZY VYX 当",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E ZØD1B0tta-.gO_h4rd",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Lordkzer!",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E blljer",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E bab neo",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E b3rserk 9",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E B4tman Angel!",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E baba esgin",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E babos debtenjyer",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Babricka sneezz",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Babsi On Crr",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Baby gangx",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E bangoo balencii",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Вапу",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E BaNzal_off",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E baptetclem2921",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Bapukozz",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E baquélélé",
    "role": "Scout",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E barbe blancheeee",
    "role": "Controller",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E barciu 7!",
    "role": "In-Game Leader",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E bardingo dorthe",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E barroso_cigano",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E BarrxxEU",
    "role": "Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Bart 10OUSD",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E プブプ",
    "role": "Clutch Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Barteкк",
    "role": "Entry Fragger",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E BasBellingooll.",
    "role": "Anchor",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Bela Talbot",
    "role": "Support",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Ben 200E",
    "role": "Flex Player",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E Ben on hight 7ツ",
    "role": "Mechanics Specialist",
    "category": "player",
    "newest": false
  },
  {
    "name": "NV8E ben shelton 10",
    "role": "Scout",
    "category": "player",
    "newest": false
  }
];

  const normalizeRosterName = value => String(value || '')
    .replace(/^NV8E\s+/i, '')
    .normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

  const staffAssignments = new Map(([["17 Mto.","Manager"],["2022 Retyy","Manager"],["Stizo","Manager"],["ZENシ","Manager"],["Astra 75!","News Team"],["bab neo","News Team"],["Copzy.","News Team"],["ALMA","News Team"],["Babricka sneezz","News Team"],["tOnyý 10!","News Team"],["Adelo13","News Team"],["17.isma","News Team"],["bangoo balencii","News Team"],["exqufnr","News Team"],["adamosiev22","News Team"],["darren81817ツ","News Team"],["313 LeMoon.","Analyst"],["yoichi ixovi 11","Analyst"],["bound yhyh","Analyst"],["alias","Analyst"],["LuxyPUSH","Analyst"],["XUWe-DesdS A","Analyst"],["200iq Sylar btw","Analyst"],["Tiktok_BoB2016","Content Creator"],["TEZZY VYX 当","Content Creator"],["why so salty","Content Creator"],["Adamtify","Content Creator"],["プ","Content Creator"],["ben shelton 10","Content Creator"],["RobMasterUUZ","Content Creator"],["8.o","Content Creator"],["이다인.","Content Creator"],["Baby gangx","Content Creator"],["seger.ve","Content Creator"],["bonsoir buckuu","Content Creator"],["200slFISH","Content Creator"],["louu","Content Creator"],["Adler Dequ","Content Creator"],["ADDME1234E","Content Creator"],["Oasis pêche","Content Creator"],["casino!","Video Editor"],["这是黑子的结局","Video Editor"],["Gold-28","Video Editor"],["NightcorePika","Coach"],["trkf spitä!","Coach"],["Barteкк","Coach"]]).map(([name, role]) => [normalizeRosterName(name), role]));
  const staffMarkers = { coach: 'COACHING', manager: 'MANAGEMENT', news: 'NEWS TEAM', analyst: 'ANALYST', creator: 'CONTENT CREATOR', editor: 'VIDEO EDITOR' };
  const departmentByRole = { 'Coach': 'coach', 'Manager': 'manager', 'News Team': 'news', 'Analyst': 'analyst', 'Content Creator': 'creator', 'Video Editor': 'editor' };
  const assignDepartment = item => {
    const role = staffAssignments.get(normalizeRosterName(item.name));
    if (!role) return item;
    const category = departmentByRole[role];
    return { ...item, category, role, marker: staffMarkers[category] };
  };
  const staticRoster = [...newestPlayers, ...suppliedPlayers, ...additionalPlayers].map(assignDepartment);
  const coaches = staticRoster.filter(item => item.category === 'coach');

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const prefixName = (value) => {
    const name = String(value || '').trim();
    if (!name) return '';
    return /^NV8E\s/i.test(name) ? name : 'NV8E ' + name;
  };

  const initials = (name) => {
    const clean = name.replace(/^NV8E\s+/i, '').trim();
    const words = clean.split(/\s+/).filter(Boolean);
    return words.length > 1
      ? (words[0][0] + words[1][0]).toUpperCase()
      : clean.slice(0, 2).toUpperCase();
  };

  const featuredGrid = document.getElementById('featured-grid');
  const featuredSection = document.querySelector('.native-featured-players');
  const shuffleButton = document.getElementById('roster-shuffle');
  const sortSelect = document.getElementById('roster-sort');
  const profileDialog = document.getElementById('roster-profile-dialog');
  const profileName = document.getElementById('roster-profile-name');
  const profileMonogram = document.getElementById('roster-profile-monogram');
  const profileDepartment = document.getElementById('roster-profile-department');
  const profileDescription = document.getElementById('roster-profile-description');
  const profileCopy = document.getElementById('roster-profile-copy');
  const profileClose = document.querySelector('.roster-profile-close');

  const departmentNames = {
    player: 'PLAYER',
    coach: 'COACH',
    manager: 'MANAGER',
    news: 'NEWS TEAM',
    analyst: 'ANALYST',
    creator: 'CONTENT CREATOR',
    editor: 'VIDEO EDITOR'
  };

  const shuffleRoster = items => {
    const shuffled = items.slice();
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
    }
    return shuffled;
  };

  let selectedProfile = null;
  let playerItems = shuffleRoster(staticRoster.filter(item => item.category !== 'coach'));
  let activeSection = 'all';

  const copyTag = async (name, button, originalLabel) => {
    try {
      await navigator.clipboard.writeText(name);
      button.textContent = 'COPIED';
    } catch {
      button.textContent = 'COPY UNAVAILABLE';
    }
    window.setTimeout(() => { button.textContent = originalLabel; }, 1500);
  };

  const openProfile = item => {
    selectedProfile = item;
    const department = departmentNames[item.category] || 'NATIVE MEMBER';
    const visibleRole = item.category === 'player' ? 'PLAYER' : item.role;
    profileName.textContent = item.name;
    profileMonogram.textContent = initials(item.name);
    profileDepartment.textContent = department;
    profileDescription.textContent = item.category === 'player'
      ? 'Listed on the Native Esports Fortnite roster.'
      : 'Listed in the Native Esports ' + visibleRole.toLowerCase() + ' department.';
    profileCopy.textContent = 'COPY ' + (item.category === 'player' ? 'PLAYER' : 'MEMBER') + ' TAG';
    if (typeof profileDialog.showModal === 'function') profileDialog.showModal();
    else profileDialog.setAttribute('open', '');
  };

  const createCard = (item, index, variantOffset = 0) => {
    const card = make('article', 'native-roster-card native-roster-card--' + item.category);
    const visibleRole = item.category === 'player' ? 'Player' : item.role;
    card.dataset.role = visibleRole.toLowerCase();
    card.dataset.name = item.name.toLowerCase();
    card.dataset.category = item.category;
    card.dataset.variant = String((index + variantOffset) % 4);
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-haspopup', 'dialog');
    card.setAttribute('aria-label', 'Open profile for ' + item.name);

    const open = () => openProfile(item);
    card.addEventListener('click', event => {
      if (event.target.closest('button')) return;
      open();
    });
    card.addEventListener('keydown', event => {
      if (event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      open();
    });

    const top = make('div', 'roster-card-top');
    top.append(make('span', 'roster-card-marker', item.marker || (item.category === 'player' ? 'PLAYER' : 'NATIVE STAFF')));
    top.append(make('span', 'roster-card-number', String(index + 1).padStart(2, '0')));
    card.append(top);

    const profile = make('div', 'roster-card-profile');
    const avatar = make('div', 'roster-card-avatar', initials(item.name));
    avatar.setAttribute('aria-hidden', 'true');
    profile.append(avatar);

    const identity = make('div', 'roster-card-identity');
    identity.append(make('span', 'roster-card-overline', 'NATIVE / NV8E'));
    identity.append(make('span', 'roster-card-code', 'VIEW PROFILE ↗'));
    profile.append(identity);
    card.append(profile);

    const copy = make('div', 'roster-card-copy');
    copy.append(make('h3', 'roster-card-name', item.name));
    const role = make('p', 'roster-card-role');
    role.append(make('span', 'roster-role-dot'));
    role.append(document.createTextNode(item.category === 'player' ? 'PLAYER' : item.role));
    copy.append(role);
    card.append(copy);

    const copyButton = make('button', 'roster-copy-button', 'COPY TAG');
    copyButton.type = 'button';
    copyButton.setAttribute('aria-label', 'Copy ' + item.name);
    copyButton.addEventListener('click', event => {
      event.stopPropagation();
      copyTag(item.name, copyButton, 'COPY TAG');
    });
    card.append(copyButton);

    card.append(make('span', 'roster-card-watermark', item.category === 'player' ? 'NV8E' : item.category.toUpperCase()));
    return card;
  };

  const renderCards = (container, items, emptyText) => {
    container.replaceChildren();
    if (!items.length) {
      container.append(make('div', 'roster-no-results', emptyText));
      return;
    }
    items.forEach((item, index) => container.append(createCard(item, index)));
  };

  const renderFeatured = () => {
    if (!featuredGrid) return;
    featuredGrid.replaceChildren();
    newestPlayers.forEach((item, index) => {
      const card = createCard(item, index, 2);
      card.classList.add('native-roster-card--featured');
      featuredGrid.append(card);
    });
  };

  const rebuildRoleOptions = () => {
    const roles = [...new Set([...coaches, ...playerItems].map(item => item.category === 'player' ? 'Player' : item.role))]
      .sort((a, b) => a.localeCompare(b));
    roleFilter.replaceChildren(new Option('All roles', ''));
    roles.forEach(role => roleFilter.add(new Option(role, role.toLowerCase())));
  };

  const orderedPlayers = () => {
    const list = playerItems.slice();
    const sort = sortSelect?.value || 'random';
    if (sort === 'name-asc') list.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    if (sort === 'name-desc') list.sort((a, b) => b.name.localeCompare(a.name, undefined, { sensitivity: 'base' }));
    return list;
  };

  const applyFilters = () => {
    const query = searchInput.value.trim().toLowerCase();
    const selectedRole = roleFilter.value;
    const match = item => {
      const visibleRole = item.category === 'player' ? 'Player' : item.role;
      const matchesQuery = !query || (item.name + ' ' + visibleRole).toLowerCase().includes(query);
      const matchesRole = !selectedRole || visibleRole.toLowerCase() === selectedRole;
      return matchesQuery && matchesRole;
    };

    const showCoaches = activeSection === 'all' || activeSection === 'coaches';
    const showRoster = activeSection !== 'coaches';
    const visibleCoaches = showCoaches ? coaches.filter(match) : [];
    const visiblePlayers = showRoster ? orderedPlayers().filter(item => {
      if (activeSection === 'all') return true;
      if (activeSection === 'players') return item.category === 'player';
      return item.category === activeSection;
    }).filter(match) : [];

    document.querySelector('.native-coaches').hidden = !showCoaches;
    document.querySelector('.native-players').hidden = !showRoster;
    if (featuredSection) featuredSection.hidden = !(activeSection === 'all' || activeSection === 'players') || Boolean(query) || Boolean(selectedRole && selectedRole !== 'player');

    if (showCoaches) renderCards(coachGrid, visibleCoaches, 'No coaches match that search. Try a different name or role.');
    if (showRoster) renderCards(playerGrid, visiblePlayers, 'No profiles match that search. Try a different name or role.');

    const visibleTotal = visibleCoaches.length + visiblePlayers.length;
    resultLabel.textContent = visibleTotal + (visibleTotal === 1 ? ' matching profile' : ' matching profiles');
    const players = playerItems.filter(item => item.category === 'player').length;
    const staff = playerItems.length - players + coaches.length;
    playerCount.textContent = players + ' PLAYERS / ' + staff + ' STAFF';
  };

  document.querySelectorAll('[data-roster-filter]').forEach(button => {
    button.addEventListener('click', () => {
      activeSection = button.dataset.rosterFilter;
      document.querySelectorAll('[data-roster-filter]').forEach(filter => {
        const active = filter === button;
        filter.classList.toggle('is-active', active);
        filter.setAttribute('aria-pressed', String(active));
      });
      applyFilters();
    });
  });

  searchInput.addEventListener('input', applyFilters);
  roleFilter.addEventListener('change', applyFilters);
  sortSelect?.addEventListener('change', applyFilters);
  shuffleButton?.addEventListener('click', () => {
    playerItems = shuffleRoster(playerItems);
    if (sortSelect) sortSelect.value = 'random';
    applyFilters();
  });

  profileClose?.addEventListener('click', () => profileDialog.close());
  profileDialog?.addEventListener('click', event => {
    if (event.target === profileDialog) profileDialog.close();
  });
  profileCopy?.addEventListener('click', () => {
    if (selectedProfile) copyTag(selectedProfile.name, profileCopy, 'COPY ' + (selectedProfile.category === 'player' ? 'PLAYER' : 'MEMBER') + ' TAG');
  });

  searchInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      searchInput.value = '';
      applyFilters();
    }
  });

  document.addEventListener('keydown', event => {
    const target = event.target;
    const isTyping = target && (target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(target.tagName));
    if (event.key === '/' && !isTyping) {
      event.preventDefault();
      searchInput.focus();
    }
  });

  const loadPublishedPlayers = () => fetch('/api/content/player', { cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error('Roster additions unavailable');
      return response.json();
    })
    .then(data => {
      const seen = new Set(staticRoster.map(item => normalizeRosterName(item.name)));
      const published = (Array.isArray(data.items) ? data.items : [])
        .map(item => ({
          name: prefixName(item.title),
          role: String(item.tag || 'Player').trim() || 'Player',
          category: 'player',
          newest: false,
          eventDate: item.eventDate || ''
        }))
        .filter(item => {
          const key = normalizeRosterName(item.name);
          if (!key || seen.has(key)) return false;
          seen.add(key);
          return true;
        });

      published.sort((a, b) => String(b.eventDate).localeCompare(String(a.eventDate)));
      playerItems = shuffleRoster([...staticRoster.filter(item => item.category !== 'coach'), ...published]);
    })
    .catch(() => {
      playerItems = shuffleRoster(staticRoster.filter(item => item.category !== 'coach'));
    })
    .finally(() => {
      rebuildRoleOptions();
      applyFilters();
    });

  const requestedSearch = new URLSearchParams(window.location.search).get('search');
  if (requestedSearch) searchInput.value = requestedSearch;

  renderFeatured();
  rebuildRoleOptions();
  applyFilters();
  loadPublishedPlayers();
})();