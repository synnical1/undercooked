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
    fortnite: 'https://upload.wikimedia.org/wikipedia/commons/0/06/Fortnite_logo_padded.svg',
    siege: 'https://staticctf.ubisoft.com/J3yJr34U2pZ2Ieem48Dwy9uqj5PNUQTn/1eODElfTizop44bMAfGtsP/c8ec581380584fcc4821b015696bf7ab/R6_Siege_Logo_V2_header.png'
  };
  const data = {"fortnite":[{"name":"NV8E Synnical","role":"Player","category":"player","marker":"PLAYER","game":"fortnite","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E 2LLOOSE, Thirty4.","role":"Player","category":"player","marker":"PLAYER","game":"fortnite","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E Leon Is Back浪人","role":"Player","category":"player","marker":"PLAYER","game":"fortnite","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E Luka","role":"Player","category":"player","marker":"PLAYER","game":"fortnite","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E baptetclem2921","role":"Player","category":"player","marker":"PLAYER","game":"fortnite","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"}],"siege":[{"name":"NV8E cayzж","role":"Dual Player","category":"player","marker":"DUAL PLAYER","game":"siege","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E POYO","role":"Dual Player","category":"player","marker":"DUAL PLAYER","game":"siege","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E Adi jufka","role":"Dual Player","category":"player","marker":"DUAL PLAYER","game":"siege","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E adiad.","role":"Dual Player","category":"player","marker":"DUAL PLAYER","game":"siege","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E b3rserk 9","role":"Dual Player","category":"player","marker":"DUAL PLAYER","game":"siege","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"},{"name":"NV8E bardingo dorthe","role":"Dual Player","category":"player","marker":"DUAL PLAYER","game":"siege","fortniteStatus":"Contracted Player for Fortnite","siegeStatus":"Player for Siege"}],"coaches":[{"name":"NV8E NightcorePika","role":"Coach","category":"coach"},{"name":"NV8E trkf spitä!","role":"Coach","category":"coach"},{"name":"NV8E Barteкк","role":"Coach","category":"coach"}],"staff":[{"name":"NV8E 17 Mto.","role":"Manager","category":"manager"},{"name":"NV8E 2022 Retyy","role":"Manager","category":"manager"},{"name":"NV8E Stizo","role":"Manager","category":"manager"},{"name":"NV8E ZENシ","role":"Manager","category":"manager"},{"name":"NV8E Astra 75!","role":"News Team","category":"news"},{"name":"NV8E bab neo","role":"News Team","category":"news"},{"name":"NV8E Copzy.","role":"News Team","category":"news"},{"name":"NV8E ALMA","role":"News Team","category":"news"},{"name":"NV8E Babricka sneezz","role":"News Team","category":"news"},{"name":"NV8E tOnyý 10!","role":"News Team","category":"news"},{"name":"NV8E Adelo13","role":"News Team","category":"news"},{"name":"NV8E 17.isma","role":"News Team","category":"news"},{"name":"NV8E bangoo balencii","role":"News Team","category":"news"},{"name":"NV8E exqufnr","role":"News Team","category":"news"},{"name":"NV8E adamosiev22","role":"News Team","category":"news"},{"name":"NV8E darren81817ツ","role":"News Team","category":"news"},{"name":"NV8E 313 LeMoon.","role":"Analyst","category":"analyst"},{"name":"NV8E yoichi ixovi 11","role":"Analyst","category":"analyst"},{"name":"NV8E bound yhyh","role":"Analyst","category":"analyst"},{"name":"NV8E alias","role":"Analyst","category":"analyst"},{"name":"NV8E LuxyPUSH","role":"Analyst","category":"analyst"},{"name":"NV8E XUWe-DesdS A","role":"Analyst","category":"analyst"},{"name":"NV8E 200iq Sylar btw","role":"Analyst","category":"analyst"}]};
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
    profileDescription.textContent = 'Roster member listed across Fortnite and Rainbow Six Siege.';
    profileGames.replaceChildren();
    [
      {game:'fortnite',label:'FORTNITE',status:item.fortniteStatus},
      {game:'siege',label:'RAINBOW SIX SIEGE',status:item.siegeStatus}
    ].forEach(entry => {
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
    logos.append(logo('fortnite','roster-card-game-logo roster-card-game-logo--fortnite'));
    logos.append(logo('siege','roster-card-game-logo roster-card-game-logo--siege'));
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
  const roles=[...new Set(['Dual Player',...data.coaches.map(item=>item.role),...data.staff.map(item=>item.role)])].sort();
  roleFilter.replaceChildren(new Option('All roles',''));
  roles.forEach(role=>roleFilter.add(new Option(role,role.toLowerCase())));

  function applyFilters(){
    const query=searchInput.value.trim().toLowerCase();
    const selected=roleFilter.value;
    const matches=item=>{
      const label=item.category==='player'?'dual player':item.role.toLowerCase();
      return (!query||item.name.toLowerCase().includes(query)||label.includes(query))
        &&(!selected||label===selected);
    };
    const f=data.fortnite.filter(matches);
    const s=data.siege.filter(matches);
    const c=data.coaches.filter(matches);
    const staff=data.staff.filter(matches);
    render(fortniteGrid,f,'No Fortnite players match your search.');
    render(siegeGrid,s,'No Rainbow Six Siege players match your search.');
    render(coachGrid,c,'No coaches match your search.',true);
    render(staffGrid,staff,'No staff members match your search.',true);
    const total=f.length+s.length+c.length+staff.length;
    resultLabel.textContent=total+' matching '+(total===1?'profile':'profiles');
    playerCount.textContent=data.fortnite.length+' FORTNITE / '+data.siege.length+' SIEGE';
  }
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