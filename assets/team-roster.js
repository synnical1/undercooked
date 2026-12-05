(() => {
  const coachGrid = document.getElementById('coach-grid');
  const playerGrid = document.getElementById('player-grid');
  const searchInput = document.getElementById('roster-search');
  const roleFilter = document.getElementById('roster-role-filter');
  const playerCount = document.getElementById('player-count');
  const resultLabel = document.getElementById('roster-results');
  if (!coachGrid || !playerGrid || !searchInput || !roleFilter) return;

  // The coaching names are deliberately title-based until real coach handles are supplied.
  const coaches = [
    { name: 'NV8E Head Coach', role: 'Head Coach', category: 'coach', marker: 'LEAD STAFF' },
    { name: 'NV8E Tactical Coach', role: 'Tactical Coach', category: 'coach', marker: 'STRATEGY' },
    { name: 'NV8E Performance Coach', role: 'Performance Coach', category: 'coach', marker: 'PERFORMANCE' }
  ];

  // Fictional role assignments for the four newest roster additions.
  const newestPlayers = [
    { name: 'NV8E Synnical', role: 'In-Game Leader', category: 'player', newest: true },
    { name: 'NV8E Flicks', role: 'Fragger', category: 'player', newest: true },
    { name: 'NV8E Ashen', role: 'Flex Player', category: 'player', newest: true },
    { name: 'NV8E defonotspun', role: 'Mechanics Specialist', category: 'player', newest: true }
  ];

  // Additional handles supplied for this fictional NV8E roster preview.
  // Yunite Alpha Jav is intentionally preserved without an NV8E rename.
  const suppliedPlayers = [
  {
    "name": "Yunite Alpha Jav",
    "role": "Fragger",
    "category": "player",
    "newest": false,
    "exception": true
  },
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

  const createCard = (item, index) => {
    const card = make('article', 'native-roster-card native-roster-card--' + item.category);
    card.dataset.role = item.role.toLowerCase();
    card.dataset.name = item.name.toLowerCase();

    const top = make('div', 'roster-card-top');
    top.append(make('span', 'roster-card-marker', item.marker || (item.newest ? 'NEW ADDITION' : 'NATIVE PLAYER')));
    top.append(make('span', 'roster-card-number', String(index + 1).padStart(2, '0')));
    card.append(top);

    const avatar = make('div', 'roster-card-avatar', initials(item.name));
    avatar.setAttribute('aria-hidden', 'true');
    card.append(avatar);

    const copy = make('div', 'roster-card-copy');
    copy.append(make('h3', 'roster-card-name', item.name));
    const role = make('p', 'roster-card-role');
    role.append(make('span', 'roster-role-dot'));
    role.append(document.createTextNode(item.role));
    copy.append(role);
    card.append(copy);

    if (item.newest) card.append(make('span', 'roster-new-badge', 'NEWEST'));
    card.append(make('span', 'roster-card-watermark', item.category === 'coach' ? 'STAFF' : 'NV8E'));
    return card;
  };

  const renderCards = (container, items, emptyText) => {
    container.replaceChildren();
    if (!items.length) {
      const empty = make('div', 'roster-no-results', emptyText);
      container.append(empty);
      return;
    }
    items.forEach((item, index) => container.append(createCard(item, index)));
  };

  let playerItems = newestPlayers.slice();
  let activeSection = 'all';

  const rebuildRoleOptions = () => {
    const roles = [...new Set([...coaches, ...playerItems].map(item => item.role))]
      .sort((a, b) => a.localeCompare(b));
    roleFilter.replaceChildren(new Option('All roles', ''));
    roles.forEach(role => roleFilter.add(new Option(role, role.toLowerCase())));
  };

  const applyFilters = () => {
    const query = searchInput.value.trim().toLowerCase();
    const selectedRole = roleFilter.value;
    const match = item => {
      const matchesQuery = !query || (item.name + ' ' + item.role).toLowerCase().includes(query);
      const matchesRole = !selectedRole || item.role.toLowerCase() === selectedRole;
      return matchesQuery && matchesRole;
    };

    const visibleCoaches = coaches.filter(match);
    const visiblePlayers = playerItems.filter(match);
    const showCoaches = activeSection !== 'players';
    const showPlayers = activeSection !== 'coaches';

    document.querySelector('.native-coaches').hidden = !showCoaches;
    document.querySelector('.native-players').hidden = !showPlayers;

    if (showCoaches) renderCards(coachGrid, visibleCoaches, 'No coaches match that search. Try a different name or role.');
    if (showPlayers) renderCards(playerGrid, visiblePlayers, 'No players match that search. Try a different name or role.');

    const visibleTotal = (showCoaches ? visibleCoaches.length : 0) + (showPlayers ? visiblePlayers.length : 0);
    resultLabel.textContent = visibleTotal + (visibleTotal === 1 ? ' matching profile' : ' matching profiles');
    playerCount.textContent = playerItems.length + (playerItems.length === 1 ? ' PLAYERS' : ' PLAYERS');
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
      const staticNames = new Set(newestPlayers.map(item => item.name.toLowerCase()));
      const published = (Array.isArray(data.items) ? data.items : [])
        .map(item => ({
          name: prefixName(item.title),
          role: String(item.tag || 'Player').trim() || 'Player',
          category: 'player',
          newest: false,
          eventDate: item.eventDate || ''
        }))
        .filter(item => item.name && !staticNames.has(item.name.toLowerCase()));

      published.sort((a, b) => String(b.eventDate).localeCompare(String(a.eventDate)));
      playerItems = [...newestPlayers, ...suppliedPlayers, ...published];
    })
    .catch(() => {
      // Keep the featured local roster visible when the publishing API is unavailable.
      playerItems = [...newestPlayers, ...suppliedPlayers];
    })
    .finally(() => {
      rebuildRoleOptions();
      applyFilters();
    });

  rebuildRoleOptions();
  applyFilters();
  loadPublishedPlayers();
})();