(() => {
  const fortniteGrid = document.getElementById('fortnite-player-grid');
  const siegeGrid = document.getElementById('siege-player-grid');
  const coachGrid = document.getElementById('coach-grid');
  const staffGrid = document.getElementById('staff-grid');
  const searchInput = document.getElementById('roster-search');
  const roleFilter = document.getElementById('roster-role-filter');
  const playerCount = document.getElementById('player-count');
  const resultLabel = document.getElementById('roster-results');
  const profileDialog = document.getElementById('roster-profile-dialog');
  const profileName = document.getElementById('roster-profile-name');
  const profileMonogram = document.getElementById('roster-profile-monogram');
  const profileDepartment = document.getElementById('roster-profile-department');
  const profileDescription = document.getElementById('roster-profile-description');
  const profileGames = document.getElementById('roster-profile-games');
  const profileClose = document.querySelector('.roster-profile-close');
  if (!fortniteGrid || !siegeGrid || !coachGrid || !staffGrid || !searchInput || !roleFilter) return;

  const logoUrls = {
    fortnite: '../assets/games/fortnite.svg',
    siege: '../assets/games/siege.png'
  };
  // Original handles from b9d8c3dc7, excluding non-player departments.
  // Preview assignments only. The 11 existing profiles document both games.
  const data = {
  "coaches": [
    {
      "name": "NV8E NightcorePika",
      "role": "Coach",
      "category": "coach"
    },
    {
      "name": "NV8E trkf spitä!",
      "role": "Coach",
      "category": "coach"
    },
    {
      "name": "NV8E Barteкк",
      "role": "Coach",
      "category": "coach"
    }
  ],
  "staff": [
    {
      "name": "NV8E 17 Mto.",
      "role": "Manager",
      "category": "manager"
    },
    {
      "name": "NV8E 2022 Retyy",
      "role": "Manager",
      "category": "manager"
    },
    {
      "name": "NV8E Stizo",
      "role": "Manager",
      "category": "manager"
    },
    {
      "name": "NV8E ZENシ",
      "role": "Manager",
      "category": "manager"
    },
    {
      "name": "NV8E Astra 75!",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E bab neo",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E Copzy.",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E ALMA",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E Babricka sneezz",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E tOnyý 10!",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E Adelo13",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E 17.isma",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E bangoo balencii",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E exqufnr",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E adamosiev22",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E darren81817ツ",
      "role": "News Team",
      "category": "news"
    },
    {
      "name": "NV8E 313 LeMoon.",
      "role": "Analyst",
      "category": "analyst"
    },
    {
      "name": "NV8E yoichi ixovi 11",
      "role": "Analyst",
      "category": "analyst"
    },
    {
      "name": "NV8E bound yhyh",
      "role": "Analyst",
      "category": "analyst"
    },
    {
      "name": "NV8E alias",
      "role": "Analyst",
      "category": "analyst"
    },
    {
      "name": "NV8E LuxyPUSH",
      "role": "Analyst",
      "category": "analyst"
    },
    {
      "name": "NV8E XUWe-DesdS A",
      "role": "Analyst",
      "category": "analyst"
    },
    {
      "name": "NV8E 200iq Sylar btw",
      "role": "Analyst",
      "category": "analyst"
    }
  ],
  "both": [
    "NV8E Synnical",
    "NV8E 2LLOOSE, Thirty4.",
    "NV8E Leon Is Back浪人",
    "NV8E Luka",
    "NV8E baptetclem2921",
    "NV8E cayzж",
    "NV8E POYO",
    "NV8E Adi jufka",
    "NV8E adiad.",
    "NV8E b3rserk 9",
    "NV8E bardingo dorthe",
    "NV8E Flicks",
    "NV8E Ashen",
    "NV8E defonotspun",
    "NV8E 2077",
    "NV8E OPA",
    "NV8E macseni",
    "NV8E Usama",
    "NV8E ALEX Nm",
    "NV8E alex"
  ],
  "fortniteOnly": [
    "NV8E Snack",
    "NV8E Chill Ragist シ",
    "NV8E Damusreyli 43!",
    "NV8E Dasa Prelog Leks",
    "NV8E DiNo",
    "NV8E YaYzYbtw6363",
    "NV8E 野牛",
    "NV8E KAMILEK",
    "NV8E SEBA",
    "NV8E edi king",
    "NV8E ibrr",
    "NV8E Děků",
    "NV8E ALUCARDシ",
    "NV8E BOH TU",
    "NV8E TRYAGAIN",
    "NV8E oxy ツ",
    "NV8E 32FlokiĨ",
    "NV8E sekaygOd",
    "NV8E mirooz!",
    "NV8E 6Pasha",
    "NV8E orab",
    "NV8E Pikus61",
    "NV8E Szumich.",
    "NV8E twin jonix",
    "NV8E Xdrisss 4",
    "NV8E Young t1chiz",
    "NV8E 009 Devox",
    "NV8E 00zเตค7",
    "NV8E 07 czystej",
    "NV8E 07 Lucas!",
    "NV8E HIRO",
    "NV8E OFlo",
    "NV8E 17.Levan",
    "NV8E 17YAS GAlent aki",
    "NV8E 18Luxus",
    "NV8E 19 CXSHY!",
    "NV8E 1904 frozs",
    "NV8E 2008. ronaldo.",
    "NV8E 2001Q jorge",
    "NV8E 2001Q G00uch",
    "NV8E 2016ChinoHills",
    "NV8E Kroma",
    "NV8E Nekroz",
    "NV8E 7070707070707...",
    "NV8E Rxnnyツ",
    "NV8E Gyro",
    "NV8E H",
    "NV8E Adam 力",
    "NV8E adda.",
    "NV8E AdixQLF",
    "NV8E asx raghal",
    "NV8E ZØD1B0tta-.gO_h4rd",
    "NV8E blljer",
    "NV8E baba esgin",
    "NV8E Babsi On Crr",
    "NV8E BaNzal_off",
    "NV8E baquélélé",
    "NV8E barciu 7!",
    "NV8E BarrxxEU",
    "NV8E プブプ",
    "NV8E Bela Talbot",
    "NV8E Ben on hight 7ツ"
  ],
  "siegeOnly": [
    "NV8E OVY",
    "NV8E Clumpy!",
    "NV8E Retraс",
    "NV8E Detect efortbot!",
    "NV8E evo bekas",
    "NV8E 私ŁARVVA 神",
    "NV8E 2 ymcd1!",
    "NV8E SLONECZNIK",
    "NV8E בר",
    "NV8E Frytafv",
    "NV8E BÉÀRY",
    "NV8E NIKLXZZZ",
    "NV8E Шлл",
    "NV8E LOCOCRISdios",
    "NV8E Χρήστος Μπόγιας",
    "NV8E W RyZex ау лол",
    "NV8E Bad_Mate",
    "NV8E LitrOL",
    "NV8E KvKs",
    "NV8E 2k20",
    "NV8E Boomskip.",
    "NV8E sablisback",
    "NV8E Tik 7rsh",
    "NV8E polegche",
    "NV8E xey garfield.",
    "NV8E 007 ASER",
    "NV8E 00PV",
    "NV8E 02REYZZ 81",
    "NV8E Mały chuj",
    "NV8E ブイプブ",
    "NV8E Obli",
    "NV8E 1606Baro",
    "NV8E 17s 189",
    "NV8E 18998199",
    "NV8E 18x!",
    "NV8E 1900 Tondrat",
    "NV8E 2 friska",
    "NV8E 200IQ DINOH",
    "NV8E 2001Q Sharke",
    "NV8E 200IQRILEY",
    "NV8E 2022-Antho",
    "NV8E luca goty",
    "NV8E neptron",
    "NV8E Pixyy.",
    "NV8E Thsiss",
    "NV8E VAZEЕл",
    "NV8E Adam mamoa ga...",
    "NV8E RAZVAN07",
    "NV8E Aditooo011",
    "NV8E Astrolopiteco 12",
    "NV8E afasonda",
    "NV8E Lordkzer!",
    "NV8E B4tman Angel!",
    "NV8E babos debtenjyer",
    "NV8E Вапу",
    "NV8E Bapukozz",
    "NV8E barbe blancheeee",
    "NV8E barroso_cigano",
    "NV8E Bart 10OUSD",
    "NV8E BasBellingooll.",
    "NV8E Ben 200E"
  ],
  "documented": [
    "NV8E Synnical",
    "NV8E 2LLOOSE, Thirty4.",
    "NV8E Leon Is Back浪人",
    "NV8E Luka",
    "NV8E baptetclem2921",
    "NV8E cayzж",
    "NV8E POYO",
    "NV8E Adi jufka",
    "NV8E adiad.",
    "NV8E b3rserk 9",
    "NV8E bardingo dorthe"
  ]
};
  function player(name, game, primary=game) {
    const dual = game === 'both';
    return {
      name, game, primary, category:'player', marker:dual?'DUAL PLAYER':'PLAYER',
      role:dual?'Dual Player':'Player', confirmed:data.documented.includes(name),
      fortniteStatus: game==='siege' ? null : data.documented.includes(name) ? 'Contracted Player for Fortnite' : 'Provisional assignment',
      siegeStatus: game==='fortnite' ? null : data.documented.includes(name) ? 'Player for Siege' : 'Provisional assignment'
    };
  }
  const players = [
    ...data.both.map((name,index)=>player(name,'both',
      (index < 5 || (index >= 11 && index < 16)) ? 'fortnite' : 'siege')),
    ...data.fortniteOnly.map(name=>player(name,'fortnite')),
    ...data.siegeOnly.map(name=>player(name,'siege'))
  ];
  const allNames = new Set(players.map(item=>item.name.toLowerCase()));
  const division = document.getElementById('division');
  const controls = document.querySelector('.native-player-controls');
  const section = grid => grid.closest('section');
  function showGroup(grid, items, label, staff=false) {
    const group = section(grid);
    group.hidden = !items.length;
    group.querySelector('.roster-section-count').textContent = items.length+' '+label+(items.length===1?'':label==='COACH'?'ES':'S');
    render(grid,items,'No matches',staff);
  }
  const make = (tag, className, content) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (content !== undefined) element.textContent = content;
    return element;
  };
  const initials = name => {
    const words = String(name).replace(/^NV8E\s+/i, '').trim().split(/\s+/).filter(Boolean);
    return words.length > 1 ? (words[0][0] + words[1][0]).toUpperCase() : (words[0] || 'NE').slice(0,2).toUpperCase();
  };
  const logo = (game, extraClass='') => {
    const image = document.createElement('img');
    image.className = 'roster-game-logo ' + extraClass;
    image.src = logoUrls[game];
    image.alt = game === 'fortnite' ? 'Fortnite' : 'Rainbow Six Siege';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.onerror = () => { image.hidden = true; };
    return image;
  };

  function openProfile(item) {
    profileName.textContent = item.name;
    profileMonogram.textContent = initials(item.name);
    profileDepartment.textContent = item.marker;
    document.querySelector('.roster-profile-kicker').textContent = 'NATIVE / ' + item.marker + ' PROFILE';
    profileDescription.textContent = item.confirmed ? 'Listed for Fortnite and Rainbow Six Siege.' : 'Game assignment awaiting confirmation.';
    profileGames.replaceChildren();
    [
      {game:'fortnite',label:'FORTNITE',status:item.fortniteStatus},
      {game:'siege',label:'RAINBOW SIX SIEGE',status:item.siegeStatus}
    ].filter(entry=>entry.status).forEach(entry => {
      const row = make('div','roster-profile-game');
      row.append(logo(entry.game,'roster-profile-game-logo'));
      const copy = make('div','roster-profile-game-copy');
      copy.append(make('span','roster-profile-game-name',entry.label));
      copy.append(make('strong','roster-profile-game-status',entry.status));
      row.append(copy);
      profileGames.append(row);
    });
    if (typeof profileDialog.showModal === 'function') profileDialog.showModal();
    else profileDialog.setAttribute('open','');
  }

  function createPlayerCard(item,index) {
    const card=make('article','native-roster-card native-roster-card--player');
    card.tabIndex=0;
    card.setAttribute('role','button');
    card.setAttribute('aria-haspopup','dialog');
    card.setAttribute('aria-label','Open player profile for '+item.name);
    card.dataset.name=item.name.toLowerCase();
    const open=()=>openProfile(item);
    card.addEventListener('click',open);
    card.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();open();}
    });
    const top=make('div','roster-card-top');
    top.append(make('span','roster-card-marker',item.marker));
    top.append(make('span','roster-card-number',String(index+1).padStart(2,'0')));
    card.append(top);
    const logos=make('div','roster-card-game-logos');
    if(item.fortniteStatus) logos.append(logo('fortnite','roster-card-game-logo roster-card-game-logo--fortnite'));
    if(item.siegeStatus) logos.append(logo('siege','roster-card-game-logo roster-card-game-logo--siege'));
    card.append(logos);
    const identity=make('div','roster-card-copy');
    identity.append(make('h3','roster-card-name',item.name));
    identity.append(make('p','roster-card-role',item.marker));
    card.append(identity);
    card.append(make('span','roster-card-open-label','VIEW PLAYER PROFILE'));
    return card;
  }

  function createStaffCard(item,index) {
    const card=make('article','native-roster-card native-roster-card--staff');
    const top=make('div','roster-card-top');
    top.append(make('span','roster-card-marker',item.role.toUpperCase()));
    top.append(make('span','roster-card-number',String(index+1).padStart(2,'0')));
    card.append(top);
    const profile=make('div','roster-card-profile');
    profile.append(make('div','roster-card-avatar',initials(item.name)));
    card.append(profile);
    const copy=make('div','roster-card-copy');
    copy.append(make('h3','roster-card-name',item.name));
    copy.append(make('p','roster-card-role',item.role.toUpperCase()));
    card.append(copy);
    return card;
  }

  function render(container,items,emptyText,staff=false) {
    container.replaceChildren();
    if(!items.length){container.append(make('div','roster-no-results',emptyText));return;}
    items.forEach((item,index)=>container.append(staff?createStaffCard(item,index):createPlayerCard(item,index)));
  }
  const roles=[...new Set(['Player','Dual Player',...data.coaches.map(item=>item.role),...data.staff.map(item=>item.role)])].sort();
  roleFilter.replaceChildren(new Option('All roles',''));
  roles.forEach(role=>roleFilter.add(new Option(role,role.toLowerCase())));

  function applyFilters(){
    const query=searchInput.value.trim().toLowerCase();
    const selected=roleFilter.value;
    const game=division.value;
    const matches=item=>{
      const role=item.role.toLowerCase();
      return (!query || item.name.toLowerCase().includes(query) || role.includes(query))
        && (!selected || selected===role || (selected==='player' && item.category==='player'));
    };
    const filtered=players.filter(item=>matches(item) && (!game || item.game===game || item.game==='both'));
    const dual=filtered.filter(item=>item.game==='both');
    const fortnite=filtered.filter(item=>item.primary==='fortnite' || (game==='fortnite' && item.game==='both'));
    const siege=filtered.filter(item=>item.primary==='siege' || (game==='siege' && item.game==='both'));
    const staff=game?[]:data.staff.filter(matches);
    const coaches=game?[]:data.coaches.filter(matches);
    const dualOnly=selected==='dual player';
    showGroup(fortniteGrid,game==='siege' || dualOnly?[]:fortnite,'PLAYER');
    showGroup(siegeGrid,game==='fortnite' || dualOnly?[]:siege,'PLAYER');
    showGroup(document.getElementById('dual-grid'),dualOnly?dual:[],'PLAYER');
    showGroup(coachGrid,coaches,'COACH',true);
    showGroup(staffGrid,staff,'STAFF MEMBER',true);
    const total=filtered.length+staff.length+coaches.length;
    resultLabel.textContent=total ? total+' matching '+(total===1?'member':'members') : 'No matches. Try another name or filter.';
    playerCount.textContent=filtered.length+' players · '+dual.length+' dual';
    controls.querySelector('.division-counts').textContent=game ? filtered.length+' including dual players' : fortnite.length+' Fortnite / '+siege.length+' Siege';
  }
  division.addEventListener('change',applyFilters);
  document.getElementById('clear-roster').onclick=()=>{
    searchInput.value=division.value=roleFilter.value='';
    applyFilters();
    searchInput.focus();
  };
  // Merge published additions only when the live service supplies a game.
  fetch('/api/content/player',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(payload=>{
    for(const entry of payload?.items || []){
      const raw=String(entry.title||'').trim();
      if(!raw)continue;
      const name=/^NV8E /i.test(raw)?raw:'NV8E '+raw;
      const game=String(entry.game || entry.tag || '').trim().toLowerCase();
      const mapped=({fortnite:'fortnite',siege:'siege','rainbow six siege':'siege',both:'both','dual player':'both'})[game];
      if(typeof mapped!=='string' || allNames.has(name.toLowerCase()))continue;
      players.push(player(name,mapped,mapped==='both'?'fortnite':mapped));
      allNames.add(name.toLowerCase());
    }
    if(payload?.items?.length)applyFilters();
  }).catch(()=>{});
  searchInput.addEventListener('input',applyFilters);
  roleFilter.addEventListener('change',applyFilters);
  profileClose?.addEventListener('click',()=>profileDialog.close());
  profileDialog?.addEventListener('click',event=>{if(event.target===profileDialog)profileDialog.close();});
  searchInput.addEventListener('keydown',event=>{if(event.key==='Escape'){searchInput.value='';applyFilters();}});
  document.addEventListener('keydown',event=>{
    const target=event.target;
    const typing=target&&(target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(target.tagName));
    if(event.key==='/'&&!typing){event.preventDefault();searchInput.focus();}
  });
  applyFilters();
})();
