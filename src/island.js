'use strict'
;(() => {
  const downloads = typeof programs === 'undefined' ? null : programs
  const B = Book,
    {
      S,
      get,
      name,
      type,
      day,
      hm,
      region,
      stage,
      fmt,
      pct,
      read,
      save,
      match,
      normalize,
      cost,
      taste,
      moves,
      prop,
      jobs,
    } = B
  const $ = (s) => document.querySelector(s)
  const esc = (x) =>
    String(x ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;')
  const paths = {
    map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16m6-14v16',
    catch: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M3 12h6m6 0h6m-12 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    dex: 'M4 4q4-2 8 1 4-3 8-1v15q-4-2-8 1-4-3-8-1V4m8 1v15M7 8h2m-2 4h2m6-4h2m-2 4h2',
    grow: 'M12 21V10M12 15C6 16 3 13 3 8c6 0 9 2 9 7zm0-5c0-5 4-8 10-8-1 7-4 9-10 8zM6 21h12',
    kit: 'M4 7h16a2 2 0 0 1 2 2v10H2V9a2 2 0 0 1 2-2zM8 7V4h8v3M2 12h20m-13-1v3m6-3v3',
    find: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
    sync: 'M20 9a8 8 0 0 0-14-3L3 9m0-6v6h6m-5 6a8 8 0 0 0 14 3l3-3m0 6v-6h-6',
    box: 'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M8 5l9 5',
    close: 'M5 5l14 14M5 19 19 5',
    back: 'm14 5-7 7 7 7M7 12h14',
    next: 'm9 6 6 6-6 6',
    down: 'm5 9 7 7 7-7',
    plus: 'M12 4v16M4 12h16',
    tick: 'm4 12 5 5L20 6',
    star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
    shine: 'm10 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2zM19 1v6m-3-3h6m-3 12v6m-3-3h6',
    cal: 'M4 5h16v16H4zM8 2v6m8-6v6M4 11h16M8 15h2m4 0h2M8 18h2',
    timer: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l4 2',
    play: 'm7 4 12 8-12 8z',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    copy: 'M9 8h12v13H9zM5 16H3V3h12v2',
    expand: 'M3 4h18v16H3zM12 11h9v9h-9z',
    pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0zm-11 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    gem: 'M2 9l5-6h10l5 6-10 12zM2 9h20m-14 0 4-6 4 6-4 12z',
    tower: 'M4 21h16M7 21 9 9H6V3h3v2h6V3h3v6h-3l2 12M8 14h8M8 9h8',
    medal: 'M7 3h10v6a5 5 0 1 1-10 0zM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5M12 14v6m-5 1h10',
    bolt: 'm14 2-10 12h7l-1 8L20 9h-7z',
    link: 'M13 3h8v8m0-8L10 14M9 5H4v15h15v-5',
    flag: 'M5 22V3q4-2 8 0t7 0v10q-4 2-7 0t-8 0',
    upload: 'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
    moon: 'M20 15A8 8 0 0 1 9 4a9 9 0 1 0 11 11z',
    save: 'M5 3h14v18l-7-5-7 5z',
  }
  const navIcons = { map: 'flag', ranks: 'medal', swap: 'sync', dex: 'catch', catch: 'shine' }
  const ic = (k, n = 18) =>
    `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k] || paths.map}"/></svg>`
  const typePaths = {
    normal: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    fire: 'M13 2q1 6-3 9L7 7Q-2 20 12 22Q26 19 13 2zM11 21q-2-3 2-7 4 4 1 7',
    water: 'M12 2Q4 11 4 14a8 8 0 0 0 16 0Q20 11 12 2zM8 14q0 3 3 4',
    grass: 'M4 20 16 8M5 19Q0 6 21 3q-1 20-16 16z',
    electric: 'M14 2 4 14h7l-1 8 10-12h-7z',
    ice: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4',
    fighting:
      'M4 12V7a2 2 0 0 1 4 0v3-5a2 2 0 0 1 4 0v5-6a2 2 0 0 1 4 0v6-4a2 2 0 0 1 4 0v10l-4 5H8L3 15v-3h9l-2 4',
    poison: 'M7 16a7 7 0 1 1 10 0v4H7zM8 11h2m4 0h2M10 18v2m4-2v2',
    ground: 'm2 19 7-14 4 8 3-6 6 12H2M7 19l3-6',
    flying: 'M3 19Q4 5 21 4l-3 5H11h6l-3 5H9h4l-3 5z',
    psychic: 'M20 17C26 3 5-3 3 11s18 14 14 2q-3-6-7-2-2 4 2 4',
    bug: 'M6 9h12v6a6 6 0 0 1-12 0zM8 9V5h8v4M6 2l3 3m9-3-3 3m-3 4v12M3 8l3 4m15-4-3 4M3 17l3-2m15 2-3-2',
    rock: 'M3 17 5 7l10-4 6 7-2 9-11 2zM5 7l7 5 9-2M12 12l-4 9',
    ghost: 'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 10v2m6-2v2',
    dragon: 'M3 12 11 3v4l9-4-3 8 4 6-7 4-8-3 7-1 2-4-6-2-4 4zM11 8h1',
    dark: 'M19 5a9 9 0 1 0 2 11A9 9 0 0 1 19 5z',
    steel: 'M7 3h10l5 9-5 9H7l-5-9zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    fairy: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3zM4 3v4M2 5h4',
  }
  const typeGlyph = (k, n = 14) =>
    `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${typePaths[k] || paths.gem}"/></svg>`
  const logo = '<span class="emblem chLogo" aria-hidden="true"></span>'
  const sprite = (id, size = 52, shiny = false) => {
    const m = get(id)
    if (!m) return ''
    return Stamps.draw(m, size, shiny)
  }
  const b = (label, action, c = '', title = '') =>
    `<button type="button" class="${c}" data-do="${esc(action)}" ${title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : ''}>${label}</button>`
  const headAction = (icon, label, action) =>
    b(icon === 'next' ? label + ic('next', 14) : ic(icon, 16) + label, action, 'chip headAction')
  const toolboxAction = () => headAction('kit', '工具箱', 'nav:kit')
  const savedAction = (count = 0) => headAction('save', '队伍夹' + (count ? ' ' + count : ''), 'go:saved')
  const pill = (s, active = false) => `<span class="pill ${active ? 'positive' : ''}">${s}</span>`
  const types = (id) =>
    (get(id)?.typesZh || [])
      .map(
        (t) =>
          `<i class="type" style="--t:${Object.values(D.meta.types).find((x) => x.zh === t)?.color || '#5890a6'}">${t}</i>`,
      )
      .join('')
  const buttons = (entries, v, act, extra = '') =>
    `<div class="tabs ${extra}">${entries.map(([id, text]) => b(text, act + ':' + id, String(v) === String(id) ? 'on' : '')).join('')}</div>`
  const keys = {
    map: '攻略首页',
    catch: '神兽对战',
    ranks: '精灵评分',
    swap: '交换推荐',
    dex: '图鉴补全',
    kit: '工具箱',
  }
  const locs = {
    caves: ['地下通道', 20, 37, 'gem'],
    catch: ['神兽挑战', 50, 24, 'shine'],
    tower: ['对战塔', 82, 38, 'tower'],
    candy: ['糖果工厂', 17, 71, 'bolt'],
    bloc: ['方块首领', 49, 59, 'medal'],
    nursery: ['培育屋', 82, 72, 'grow'],
  }
  const flavor = { atk: '辣', def: '酸', spa: '涩', spd: '苦', spe: '甜', all: '全色' }
  const roles = {
    legends: '神兽追闪',
    weekly: '每周备战',
    ...Object.fromEntries(SnapshotTools.list().map(([k, [, t]]) => [k, t])),
    candy: '糖果工厂',
    bloc: '方块首领',
    caves: '地下通道',
    tower: '对战塔',
    nursery: '培育屋',
    raid: '团体战',
    day: '今日攻略',
    ledger: '神兽配队',
    league: '精英联盟',
    ranks: '精灵评分',
    grow: '培养计划',
    swap: '交换推荐',
    caveRanks: '逐洞配队',
    updates: '版本更新',
    review: '已派队伍',
    target: '挑战配队',
    mon: '图鉴',
    route: '补全计划',
    dexPlan: '地区异色加成',
    budget: '培养预算',
    box: '我的 Box',
    saved: '已存队伍',
    arena: '自选试阵',
    kit: '工具箱',
  }
  const legacy = {
    offline: 'rest',
    scorer: 'ranks',
    exchange: 'swap',
    reels: 'casino',
    mine: 'caves',
    factory: 'candy',
    blocks: 'bloc',
    raids: 'raid',
    today: 'day',
    tower: 'tower',
    nursery: 'nursery',
    eggs: 'nursery',
    box: 'box',
    sim: 'arena',
    trial: 'arena',
    'win-rate': 'arena',
    changelog: 'updates',
  }
  let mode = 'map',
    panel = 'day',
    id = 382,
    tier = 6,
    scope = 'ready',
    filter = 'fresh',
    term = '',
    dexPlanState = { region: '', method: 'all', view: 'shiny', limit: 20 },
    nurseryEgg = 0,
    routeMode = 'shiny',
    routeFocus = 0,
    customShiny = read('dexCustomShiny', true),
    routeArea = '',
    routeChapter = 0,
    dexFilter = 'all',
    area = '',
    member = null,
    train = false,
    queueBatch = false,
    focusSlot = 0,
    weekFilter = 0,
    sorted = false
  let extra = {
    caves: {
      loan: MinePlans.get(S.info)?.loan || 'ready',
      timeSave: !!MinePlans.get(S.info)?.timeSave,
      previewReset: false,
    },
    candy: {},
    bloc: {},
    league: { scope: 'ready' },
    tower: {},
  }
  let caveTab = 'dispatch',
    caveRankMode = 'box',
    caveRankLoan = 'ready'
  let radarStart = 0,
    chosen = read('routeSet', []).filter((n) => get(n)),
    pinned = read('trainWatch', []).filter((n) => get(n))
  let routeDone = read('routeDone', []),
    plans = read('lineups', []),
    readyToSync = false
  let clickRows = [],
    seenJob = null,
    delay,
    homeDelay,
    scanTimer,
    pointerDown = false,
    pointerReset,
    phoneSheet = false,
    searchStack = [],
    renderAt = 0,
    boxQuery = '',
    shade = false
  const mobile = () => matchMedia('(max-width:850px)').matches
  const root = $('#journey'),
    pop = $('#popup')
  let feedback
  function flash(s) {
    $('#flash').textContent = s
    $('#flash').classList.add('show')
    clearTimeout(feedback)
    feedback = setTimeout(() => $('#flash').classList.remove('show'), 2600)
  }
  function modal(title, content, kind = '') {
    pop.className = kind
    pop.innerHTML = `<div class="dialogHead"><h2>${title}</h2>${b(ic('close'), 'close', 'round', '关闭')}</div>${content}`
    if (!pop.open) pop.showModal()
    pop.scrollTop = 0
  }

  let wideView = read('readerWide' + mode, false)
  let gemType = '',
    gemOpen = false,
    order = 0,
    rankId = 0
  const uiApi = {
    itemArt: SnapshotTools.art,
    esc,
    sprite,
    name,
    fmt,
    pct,
    types,
    ic,
    go: (key) =>
      Object.hasOwn(keys, key) ? navigate('nav', key) : Object.hasOwn(panels, key) && navigate('go', key),
    mon: (n) => navigate('mon', n),
    budget: (n) => navigate('budget', n),
    watched: (n) => pinned.includes(n),
    toggleWatch: (n) => {
      pinned = save('trainWatch', toggle(pinned, n))
    },
  }
  function duelBoard(mini = false) {
    const tab = mini ? (S.box && S.targets.some((t) => !t.reg) ? 'missing' : 'all') : filter
    return Duels.table({
      S,
      get,
      name,
      types,
      stage,
      pct,
      sprite,
      esc,
      b,
      ic,
      filter: tab,
      pinned,
      gemType: mini ? '' : gemType,
      order: mini ? 0 : order,
      scope: mini ? 'ready' : scope,
      term: mini ? '' : term,
      chosen: mini ? 0 : id,
      tier,
      mini,
    })
  }
  function queueDuels(rows, mini = false) {
    if (!S.box) return
    const p = mini ? 'ready' : scope
    // Both modes use fixed independent samples. One elite run supplies all five tiers.
    const enqueue = (t, n, level) => B.boss(t.id, n, p, false, level)
    if (mini) {
      const openShiny = rows.filter((t) => t.open && !t.reg)
      for (const t of openShiny) enqueue(t, 6, 1)
      if (!S.fresh.length) {
        const start = radarStart >= S.elites.length ? 0 : radarStart
        for (const t of S.elites.slice(start, start + 7)) enqueue(t, t.next, 1)
      }
      const visible = duelBoard(true).rows
      for (const t of visible) {
        enqueue(t, 6, t.open && !t.reg ? 1 : 0)
        enqueue(t, Math.min(t.next || 5, 5), t.elite && !t.open ? 1 : -1)
        if (t.hasNormal) enqueue(t, 7, t.normalReady ? 1 : -1)
      }
      return
    }
    B.focusBossRows?.(
      rows.map((t) => t.id),
      p,
    )
    const sorted = [...rows].sort(
      (a, b) =>
        Number(b.open && !b.reg) - Number(a.open && !a.reg) ||
        Number(b.elite) - Number(a.elite) ||
        Number(!!b.normalReady) - Number(!!a.normalReady),
    )
    if (id) {
      const opened = S.targets.find((t) => t.id === id)
      enqueue({ id }, tier, 3)
      for (const k of [6, Math.min(opened?.next || 5, 5), ...(opened?.hasNormal ? [7] : [])]) {
        if (k !== tier) enqueue({ id }, k, 2)
      }
    }
    const primaryOf = (t) =>
      gemType
        ? Math.min(t.next || 1, 5)
        : Math.abs(order) ||
          (filter === 'normal'
            ? 7
            : filter === 'elite' || (!t.open && t.elite)
              ? t.next
              : !t.open && !t.elite && t.normalReady
                ? 7
                : 6)
    const siblingsOf = (t, primary) => {
      const eliteRep = Math.min(t.next || 5, 5)
      const list = [6, eliteRep, ...(t.hasNormal ? [7] : [])]
      return list.filter((k) => !(k === primary || (primary >= 1 && primary <= 5 && k === eliteRep)))
    }
    const actionable = sorted.filter((t) => (t.open && !t.reg) || t.elite || t.normalReady || filter === 'normal')
    const passive = sorted.filter((t) => !((t.open && !t.reg) || t.elite || t.normalReady || filter === 'normal'))
    for (const t of actionable) {
      const n = primaryOf(t)
      if (!t.roam || n !== 7) enqueue(t, n, 1)
    }
    for (const t of actionable) {
      for (const k of siblingsOf(t, primaryOf(t))) enqueue(t, k, 0)
    }
    for (const t of passive) {
      const n = primaryOf(t)
      if (!t.roam || n !== 7) enqueue(t, n, -1)
    }
    for (const t of passive) {
      for (const k of siblingsOf(t, primaryOf(t))) enqueue(t, k, -2)
    }
  }
  function homeBosses() {
    const board = duelBoard(true)
    return `<div class="guideHeading duTitle"><h2>${ic('shine', 21)} ${S.box && S.targets.some((t) => !t.reg) ? '未收集的异色' : '神兽配队'}</h2>${S.box ? board.summary : ''}${headAction('next', '查看全部', 'nav:catch')}</div>${board.content()}`
  }
  function duControlsHtml() {
    if (!S.box) return ''
    const gemColor = gemType ? D.meta.types[gemType]?.color || '#7851a8' : ''
    const gemTrigger = gemType
      ? `<span class="duGemActive" style="--t:${gemColor}"><button type="button" data-do="gemToggle" aria-expanded="${gemOpen}" aria-label="目标宝石：${esc(type(gemType))}宝石">${typeGlyph(gemType, 14)}<span>${esc(type(gemType))}宝石</span>${ic('down', 12)}</button><button type="button" data-do="gemPick:" aria-label="清除目标宝石" title="清除目标宝石">✕</button></span>`
      : `<button type="button" class="duGemBtn" data-do="gemToggle" aria-expanded="${gemOpen}">${ic('gem', 14)}<span>目标宝石</span>${ic('down', 13)}</button>`
    const sortSeg = !gemType
      ? `<div class="duSortSeg" role="group" aria-label="排序档位">${[
          [0, '可打优先'],
          [7, '普通'],
          [1, 'Ⅰ'],
          [2, 'Ⅱ'],
          [3, 'Ⅲ'],
          [4, 'Ⅳ'],
          [5, 'Ⅴ'],
          [6, '✦ 异色'],
        ]
          .map(([t, s]) => {
            const on = Math.abs(order) === t
            const dir = on && t > 0 ? (order > 0 ? ' ↑' : ' ↓') : ''
            return `<button type="button" data-do="sortTier:${t}" class="${on ? 'on' : ''}" aria-pressed="${on}">${s}${dir}</button>`
          })
          .join('')}</div>`
      : '<span class="duGemSortHint">可领取优先 · 按过关用时</span>'
    const menu = gemOpen
      ? `<div class="duGemMenu" role="group" aria-label="选择目标宝石"><div class="duGemHead"><b>按待领首通宝石筛选</b><button type="button" data-do="gemPick:" class="${!gemType ? 'on' : ''}" aria-pressed="${!gemType}">全部宝石</button></div><div class="duGemGrid">${Live.dailyMeta.types
          .map(
            (k) =>
              `<button type="button" data-do="gemPick:${k}" style="--t:${D.meta.types[k]?.color || '#7851a8'}" class="duTypeChip ${gemType === k ? 'on' : ''}" aria-pressed="${gemType === k}">${typeGlyph(k, 14)}<span>${esc(type(k))}</span></button>`,
          )
          .join('')}</div></div>`
      : ''
    return `<div class="duControlRow">${gemTrigger}${sortSeg}</div>${menu}`
  }
  function refreshDuControls() {
    const el = $('#duControls')
    if (el) el.innerHTML = duControlsHtml()
  }
  function catchMain() {
    const options = S.box
      ? [
          ['missing', '未收集 ' + S.targets.filter((t) => !t.reg).length],
          ['fresh', '可打异色 ' + S.fresh.length],
          ['elite', '精英首通 ' + S.elites.length],
          ['normal', '普通未抓 ' + (S.normals?.length || 0)],
          ['caught', '已收集 ' + S.targets.filter((t) => t.reg).length],
        ]
      : []
    options.push(['all', '全部 ' + S.targets.length], ['star', '关注'])
    const scopeTips = {
      ready: ['当前可借', '使用当前在盒精灵与今日仍可借用的好友卡'],
      own: ['仅自有', '不使用好友支援，仅按当前在盒自有精灵配队'],
      all: ['全名单预演', '纳入培育屋/地下在途精灵及全部好友卡（忽略今日已借次数，供次日或调队参考）'],
    }
    const scopeButtons = S.box
      ? `<div class="duScope" role="group" aria-label="出战与借用范围">${Object.entries(scopeTips)
          .map(
            ([k, [txt, tip]]) =>
              `<button type="button" class="${scope === k ? 'on' : ''}" aria-pressed="${scope === k}" data-do="scope:${k}" title="${esc(tip)}">${txt}</button>`,
          )
          .join('')}</div>`
      : ''
    const scopeExplain =
      scope === 'all'
        ? '<span class="duScopeNote">全名单预演：含培育屋/地下在途精灵 + 全部好友卡（忽略今日已借限制）</span>'
        : scope === 'own'
          ? '<span class="duScopeNote">仅自有：排除好友借用，仅用当前在盒精灵</span>'
          : ''
    const legendHtml = S.box
      ? `${scopeExplain}<span class="duKeyItem">按 ×3 估算平均用时，含重试。普通和异色看捕获耗时，精英看过关耗时。</span><span class="duKeyItem"><i class="duDotBorder"></i>当前可打</span><span class="duKeyItem"><i class="duDotSave"></i>另有高胜率队可对比</span><span class="duKeyItem"><b>✓</b>已完成</span>`
      : '点任意档位查看解锁与挑战条件'
    return (
      header(
        '神兽对战',
        '<nav class="lgTools" aria-label="神兽工具">' +
          headAction('medal', '精英联盟', 'go:league') +
          headAction('shine', '神兽追闪', 'go:legends') +
          (SnapshotTools.registered('rest') ? headAction('timer', '捕获预测', 'go:rest') : '') +
          headAction('bolt', '自选试阵', id ? 'arenaBoss:' + id + ':' + tier : 'go:arena') +
          savedAction() + '</nav>',
      ) +
      `<div class="page duPage">
       <div class="duBar">${buttons(options, filter, 'filter', 'duTabs')}
       <label class="duSearch">${ic('find', 16)}<input id="duSearch" type="search" value="${esc(term)}" placeholder="搜名字、属性、编号"></label></div>
       ${!S.box ? '<div class="duIntro">同步后自动计算普通、精英五阶与异色共七档用时和胜率' + b('同步 Box', 'sync', 'primary') + '</div>' : ''}
       <div class="duBar duSub" ${S.box ? '' : 'hidden'}><div id="duSummary"></div>
       ${scopeButtons}</div>
       <div class="duKey"><div class="duKeyNote">${legendHtml}</div>${S.box ? `<div id="duControls" class="duControls">${duControlsHtml()}</div>` : ''}</div>
       <div id="duList"></div></div>`
    )
  }
  function renderBoard(replaceDetail = false, scroll = false, enqueue = false) {
    refreshDuControls()
    const host = $('#duList')
    if (!host) return
    const before = $('[data-expanded]')
    const old = before?.parentNode
    const oldTop = old?.getBoundingClientRect().top
    const selected = before && old?.dataset.duelId === String(id)
    let board = duelBoard()
    if (enqueue) {
      queueDuels(board.rows)
      board = duelBoard()
    }
    $('#duSummary').innerHTML = S.box ? board.summary : ''
    const body = host.querySelector('.duRows')
    // Avoid replacing the whole list (and the open team) for every background result.
    if (body && !enqueue && !replaceDetail && body.children.length === board.rows.length) {
      const nodes = new Map(Array.from(body.children, (x) => [+x.dataset.duelId, x]))
      if (board.rows.every((t) => nodes.has(t.id))) {
        for (const [i, t] of board.rows.entries()) {
          const current = nodes.get(t.id)
          if (current.dataset.pending === 'false') {
            if (body.children[i] !== current) body.insertBefore(current, body.children[i])
            continue
          }
          const markup = board.row(t)
          if (current._last !== markup) {
            const wrapper = document.createElement('template')
            wrapper.innerHTML = markup
            const next = wrapper.content.querySelector('.duGrid')
            const focus = current.querySelector('.duGrid :focus')?.dataset.do
            current.dataset.pending = next.parentElement.dataset.pending
            current.firstElementChild.replaceWith(next)
            current._last = markup
            if (focus)
              Array.from(next.children)
                .find((n) => n.dataset.do === focus)
                ?.focus({ preventScroll: true })
          }
          if (body.children[i] !== current) body.insertBefore(current, body.children[i])
        }
        if (selected) $('.duPage').scrollTop += old.getBoundingClientRect().top - oldTop
        return
      }
    }
    host.innerHTML = board.content()
    const detail = $('[data-expanded]')
    if (detail) {
      if (selected && !replaceDetail) detail.replaceWith(before)
      else detail.innerHTML = target()
      const row = $('[data-expanded]').parentNode
      if (scroll) row.scrollIntoView({ block: 'nearest' })
      else if (selected && oldTop != null) $('.duPage').scrollTop += row.getBoundingClientRect().top - oldTop
    } else if (enqueue) seenJob = null
  }
  function openDuel(n, t, skip = false) {
    if (!B.ids.includes(n)) return
    t = Number.isInteger(t) && t >= 1 && t <= 7 ? t : 6
    const same = panel === 'ledger' && id === n && tier === t
    if (panel !== 'ledger') {
      const old = state()
      if (!skip) history.replaceState({ view: old, depth: history.state?.depth || 0 }, '')
      mode = 'catch'
      panel = 'ledger'
      term = ''
      gemType = ''
      gemOpen = false
      order = 0
      filter = S.box && !S.shiny.has(n) ? 'missing' : 'all'
      id = n
      tier = t
      train = false
      phoneSheet = false
      if (!skip)
        history.pushState(
          { view: state(), depth: (history.state?.depth || 0) + 1 },
          '',
          '#hunt/' + id + '/' + tier,
        )
      render()
    } else {
      id = same ? 0 : n
      tier = t
      train = false
      history.replaceState(
        { view: state(), depth: history.state?.depth || 0 },
        '',
        id ? '#hunt/' + id + '/' + tier : '#catch',
      )
      clickRows = []
      seenJob = null
      renderBoard(true, false, true)
    }
    const current = $('.duBox.opened')
    if (current) {
      const delta = current.getBoundingClientRect().top - $('.duPage').getBoundingClientRect().top
      if (delta > Math.max(110, $('.duPage').clientHeight * 0.31) || delta < 0)
        $('.duPage').scrollTop += delta - 12
    }
  }
  function toolPage(label, side) {
    return header(label, side) + '<div class="page afterPage"><div id="afterPage"></div></div>'
  }

  function toggleReader() {
    const was = $('.page').scrollTop
    wideView = save('readerWide' + mode, !wideView)
    root.classList.toggle('wideView', wideView)
    const btn = $('[data-do="reader"]')
    if (btn) btn.innerHTML = readerButton()
    $('.page').scrollTop = was
  }
  const readerButton = () =>
    ic(wideView ? 'list' : 'expand', 15) + (wideView ? '图鉴' : '宽屏')
  function showMap() {
    if (!document.querySelector('link[href="src/ocean.css"]')) {
      const l = document.createElement('link')
      l.rel = 'stylesheet'
      l.href = 'src/ocean.css'
      document.head.append(l)
    }
    modal('地点导航', mapBody(), 'chartDialog')
    $('#radar').innerHTML = radar()
  }

  function navBar() {
    return `<header class="top">${b(logo + '<span>龙猫<span class="chAccent">来了</span><small>冒险手册</small></span>', 'nav:map', 'wordmark', '龙猫来了首页')}
 <nav>${Object.entries(keys)
   .map(([key, s]) =>
     b(
       ic(navIcons[key] || key, 19) + s,
       'nav:' + key,
       (mode === 'grow' ? 'ranks' : mode) === key ? 'active' : '',
     ),
   )
   .join('')}</nav>
 ${b(ic('find', 19) + '<span>搜精灵、招式、工具</span><kbd>/</kbd>', 'search', 'findBar', '搜索')}
 <div class="userBar">${window.handbookReader?.outdated ? b('更新助手', 'getUpdate', 'readerUpdate chip') : ''}${b(ic('box', 18) + '<span>Box' + (S.box ? ' <strong>' + S.members.length + '</strong>' : '') + '</span>', 'go:box', 'boxBtn', '我的 Box')}
 ${b(ic('sync', 18) + '<span>同步</span>', 'sync', 'syncBtn', readyToSync ? '正在同步' : '同步 Box')}</div></header>`
  }
  const helpText = {
    caves: '同步后先看还剩几趟、哪些队伍将返程。比较同一批空位的换洞净收益，再决定是否花碎片。游戏里换完主题请先保存并同步，旧派遣方案随之更新。',
    candy: '选择游戏今天显示的属性，再选奖励层数。先试免培养队，比较到达率和缺少的材料。地下在途的成员要等返程后才能按计划上场。',
    bloc: '核对首领和口味，再选要冲的阶段。看模拟到达率和每个成员的伤害贡献，调整阵容后再复测。',
    tower: '先选本周目标层。塔里连续作战会损耗体力，已在挑战中时请按本次阵容查看估算。换队或领完奖励后重新同步。',
    league: '选择地区和精英阶数，比较整轮通过率和各场表现。先看最容易掉队的关卡，再核对借员、首通奖励和培养成本。',
    raid: '先在游戏里确认今日地区和首领。若使用重抽，保存后重新同步。团战日期按巴黎时间计算。',
    weekly: '周二超级团战按巴黎日期开放。普通捕获、精英和异色阶段分开计算，世界首领请先核对当前属性与盾量。',
    target: '选择普通、精英或异色阶段。胜率优先适合稳过，省时队会把失败与重试计入平均用时。借员可用性按同步时的好友卡判断。',
    ledger: '点开目标，比较每个阶段的队伍。全名单预演可能包含在途成员，实际出发前切回当前可用并核对借员。',
    legends: '先选目标再计算。单独规划只用当前 Box，整条收集路线会沿用前一步取得的成员。每次实际捕获后重新同步。',
    arena: '将推荐队带入试阵，或逐个选人。先保留原练度跑一轮，再单独改动一个站位、口味或禁招，对比同一目标。',
    nursery: '普通百变怪放专属位，异色百变怪放辅助位才有加成。旧进度进入游戏完成培育屋结算后请重新同步。更换辅助前先检查锁定和未领取产出。',
    eggs: '查看已在槽位中的蛋与后续批次。改变亲本、辅助或树果后请重新同步，已产出的蛋按产蛋时的条件计算。',
    swap: '选普通或异色，再选想换入的精灵。分区时看个体获得地和目标的可获得地区。检查挂单占用、家族空位和进化材料后再交换。',
    offers: '看挂单的到期时间和预计匹配情况。前往游戏取消或完成挂单后，重新同步才会更新名额。',
    idle: '保存当前冒险队后同步，比较在线和离线一小时的收益。经验糖果按本次金币能购买的数量折算，角色换区后重新计算。',
    dexPlan: '先查看各地区缺口，再点补全计划按地图选目标。领取限时异色蛋后记得重新同步，避免重复刷图。',
    route: '每张地图独立估时，默认续用当前侧生效的树果。樱子果会限制常驻遭遇仅出现常见精灵，换果后请重新同步。',
    mon: '点击头像切换异色。分支对比展示进化前后种族值差异，点具体分支查看属性、招式和道具来源。',
    box: '同步只读取已保存进度。手册导入仅用于分析，不会覆盖游戏。要恢复游戏进度，请在游戏的设置 › 账号中操作，导入前的进度在原浏览器保留 14 天。',
    ranks: '综合分在同一口味下加权。分项榜可以选不同口味，比较同一个体时请留意等级、阶数和禁招。',
    grow: '选择当前与目标练度，先看缺口再决定是否投入。重复培养同一只时，以同步后的实际库存为准。',
    stones: '按获取来源查看条件。同一个奖池内的多种石头共用次数，不能相加。间隔至少 30 秒再同步可估计刷取速度。',
    rest: '进入目标战斗并保存后再同步，核对捕获模式、树果和保底。平均时间会受动画和实际胜负影响。',
    taste: '先筛选想提升的属性，对比当前口味和目标值，再选择停手方案。替换口味后请按新存档重算。',
    casino: '用当前地区的金币比较两条代币路线。游戏期间的奖品留在原区，换区或结束本局后请重新同步。',
  }

  function festivalRows(rows) {
    const label = { ready: '可领取', claimed: '已领取', locked: '待通关', unknown: '待同步' }
    return rows.map(r => '<div class="fg-' + r.state + '"><strong>' + region[r.key] +
      '</strong><span>' + label[r.state] + '</span><small>' +
      (r.missing != null ? '缺 ' + r.missing + ' / ' : '候选 ') + r.total + ' 家族</small></div>').join('')
  }

  function festivalCard(compact = false) {
    const f = Live.festivalPlan(S.info)
    if (!f) return ''
    const h = Math.ceil((f.end - Date.now()) / 3600000)
    const time = h > 24 ? '剩 ' + Math.floor(h / 24) + ' 天 ' + h % 24 + ' 小时' : '剩 ' + minutes(f.end)
    const known = f.ready !== null
    const summary = known ? (f.claimed === 6 ? '六区已领齐' : f.ready + ' 颗可领 · 已领 ' + f.claimed + '/6') : '每区一颗，最多六颗'
    return `<section class="festival42${compact ? ' compact' : ''}"><div class="festivalTop">
      ${sprite(175, 52, true)}<div><strong>二十万训练家 · 异色蛋</strong><small>${summary} · ${time}</small></div>
      ${b(known ? '领取说明' : '活动详情', 'festivalInfo', 'chip')}</div>
      ${known && !compact ? '<div class="festivalRegions">' + festivalRows(f.rows) + '</div>' : ''}
      ${compact && f.ready ? '<p>先到游戏「活动」领蛋，保存并同步后再安排刷图。</p>' : ''}</section>`
  }

  function festivalDetails() {
    const plan = Live.festivalPlan(S.info)
    if (!plan) return flash('本次活动已结束')
    modal('六区异色蛋', `<div class="guide42">
      <p>北京时间 1 月 16 日 07:00 截止。每通关一个地区联盟，就能在游戏「活动」页领一颗该区异色蛋。活动期间新通关也算。</p>
      <div class="festivalRegions">${festivalRows(plan.rows)}</div>
      <p>游戏优先选择从未拥有过异色的家族，仍可能重复。缺口按候选家族统计，和图鉴缺少的物种数不同。</p>
      <p>${plan.ready == null ? '同步活动开始后的完整进度，查看领取状态。' : '在游戏内领取后，保存并重新同步即可更新。'}</p>
      ${b('查看图鉴补全','nav:dex','primary')} ${b('同步进度','sync','chip')}</div>`)
  }

  function header(title, side = '', icon = '', kicker = '') {
    const back = mode !== 'dex' ? '' : panel === 'route'
      ? b(ic('back', 15) + '图鉴补全', 'nav:dex', 'dxBackPlan')
      : panel === 'mon' ? b(ic('back', 15) + '补全计划', 'go:route', 'dxBackPlan') : ''
    return `<header class="sheetTitle">${back}${icon ? '<i>' + (SnapshotTools.art(icon, 21) || ic(icon, 21)) + '</i>' : ''}<div>${kicker ? '<small>' + kicker + '</small>' : ''}<h2>${title}${helpText[panel] ? b(ic('dex', 15), 'help42', 'help42', '使用指南') : ''}</h2></div>${side}${mode === 'dex' && panel !== 'dexPlan' ? b(readerButton(), 'reader', 'chip viewSwitch', wideView ? '显示左侧图鉴列表' : '收起左侧列表全宽查看') : ''}</header>`
  }
  const spanTime = (t) => {
    const n = Math.max(0, Math.ceil(t))
    return (n >= 60 ? Math.floor(n / 60) + '小时' : '') + (n % 60 || !n ? (n % 60) + '分' : '')
  }
  const minutes = (m) => spanTime((m - Date.now()) / 60000)
  const due = () => {
    const ends = S.info?.caveEnds || []
    return ends.filter((x, i) => S.info.caves[i]?.busy && x && x <= Date.now()).length
  }
  const available = (k) =>
    k === 'catch'
      ? S.box
        ? S.fresh.length + ' 只'
        : '75 只'
      : k === 'nursery'
        ? S.info?.nursery
          ? 'Lv.' + S.info.nursery.level
          : ''
        : k === 'tower'
          ? S.info
            ? TowerPlan.best(S.info.tower) + ' 层'
            : ''
          : S.left[k] != null
            ? k === 'caves' && due()
              ? due() + ' 待领'
              : S.left[k] === 0
                ? '已完成'
                : S.left[k] + (k === 'caves' ? ' 趟' : ' 次')
            : ''
  const myDate = () => {
    const d = new Date()
    return [d.getMonth() + 1, d.getDate()].join(' 月 ') + ' 日　周' + '日一二三四五六'[d.getDay()]
  }
  function mapBody() {
    return `<section class="isle"><div class="ocean">${Object.entries(locs)
      .map(
        ([k, [label, x, y, ico]]) =>
          `<div class="spot s-${k} ${panel === k ? 'lit' : ''}" style="--x:${x}%;--y:${y}%">${b(`<span class="placard">${ic(ico, 16)}<b>${label}</b>${available(k) ? '<em>' + available(k) + '</em>' : ''}</span>`, k === 'catch' ? 'nav:catch' : 'go:' + k, 'place', label + ' ' + available(k))}</div>`,
      )
      .join('')}</div>
 <div class="mapButtons">${b(ic('list', 19) + ' 今日清单', 'go:day', panel === 'day' ? 'sel' : '', '今日清单')}${b(ic('save', 17) + ' 队伍夹' + (plans.length ? ' ' + plans.length : ''), 'go:saved', panel === 'saved' ? 'sel' : '')}</div>
 <div class="mapButtons schedule">${b(ic('cal', 18) + ' 团战时间表', 'go:raid', panel === 'raid' ? 'sel' : '')}</div><div id="radar"></div></section>`
  }
  function radar() {
    const fresh = S.box
      ? S.fresh
      : S.targets.filter((t) => [144, 145, 146, 150, 249, 250, 382].includes(t.id))
    const list = fresh.length ? fresh : S.elites
    const start = radarStart >= list.length ? 0 : radarStart
    const shown = list.slice(start, start + 7)
    return `<div class="radarBody"><div class="radarTag"><strong>${ic('shine', 17)} ${!S.box ? '热门神兽' : fresh.length ? '异色待抓' : '精英可打'}</strong><small>${S.box ? list.length + ' 个可挑战' : '查看配队'}</small></div><div class="radarMons">${shown
      .map((t) => {
        const stage = fresh.length ? 6 : t.next
        const j = jobs.get(B.bossKey(t.id, stage))
        const p = Duels.recommended(Duels.extract(j?.result, stage))
        return b(
          sprite(t.id, 58, stage === 6) +
            '<span>' +
            (p?.team
              ? Duels.pace(p)
                ? Duels.duration(Duels.goalTime(p), true)
                : pct(p.value)
              : name(t.id)) +
            '</span>',
          'fight:' + t.id + ':' + stage,
          '',
          name(t.id),
        )
      })
      .join(
        '',
      )}</div>${list.length > 7 ? b(ic('next'), 'radar', 'round', '下一组') : ''}${headAction('next', '全部', 'nav:catch')}</div>`
  }
  function attainable(r) {
    if (r.growth) return r.growth.recommended ? r.growth.recommendedCurrent : r.growth.current
    return r.checkpoints.filter((c) => c.prob >= 0.8).at(-1)
  }
  function dailyLine(k, label, desc, power, ico, tone = 'green', done = false) {
    return b(
      `<span class="taskIcon ${tone}">${ico}</span><span class="rowWords"><strong>${label}${k === 'caves' ? '<em id="mineDownload"></em>' : ''}</strong><small>${desc}</small></span><span class="rowValue">${power}</span>${ic('next', 16)}`,
      'go:' + k,
      'row task ' + (done ? 'done' : ''),
    )
  }
  function sessionJobs() {
    return [...jobs.values()].filter((j) => ['candy', 'bloc', 'tower', 'caves'].includes(j.opt.mode))
  }
  const remainingLabel = (k) =>
    S.left[k] === null
      ? '待同步'
      : S.left[k] === 0
        ? '✓ 已完成'
        : '剩 ' + S.left[k] + (k === 'caves' ? ' 趟' : ' 次')
  function routeSummary() {
    const v = window.personalCaves?.summary(S.info)
    if (v?.state === 'running') return '正在推演今日路线 · ' + fmt(v.percent || 0) + '%'
    if (v?.state === 'done' && Number.isFinite(v.total)) {
      const amount = fmt(v.total) + (v.high > v.total ? '–' + fmt(v.high) : '')
      return '预计至尊 ' + amount + ' 颗 · 首批 ' + v.parallel + ' 队'
    }
    if (v?.state === 'expired' || v?.state === 'error') return '请同步最新进度'
    if (v?.state === 'stopped') return '今日推演已停止'
    const pick = MinePlans.get(S.info)
    if (!S.info || S.left.caves === 0) return ''
    if (pick?.key === 'premium') return '今日至尊 · 推演已暂停'
    return pick ? '常规路线 · ' + MinePlans.names[pick.key] : '比较收益，选今日路线'
  }
  function cavePower(summary) {
    const left = remainingLabel('caves')
    if (!summary) return left
    return (
      '<span class="caveRemaining">' +
      left +
      '</span><span class="caveMobile">' +
      esc(summary.split(' · ')[0].replace('正在推演今日路线', '推演中')) +
      '</span>'
    )
  }
  function updateCaves() {
    const metrics = $('#mrProjection')
    if (metrics) metrics.innerHTML = MinePlans.report(window.personalCaves?.report(S.info))
    const el = $('#activityList [data-do="go:caves"] .rowWords small')
    const message = routeSummary()
    if (el) {
      if (message) el.textContent = message
      else if (el.textContent.startsWith('预计至尊') || el.textContent.startsWith('正在推演'))
        el.textContent = '同步后查看今日路线'
      const power = el.closest('button')?.querySelector('.rowValue')
      if (power) power.innerHTML = cavePower(message)
    }
  }
  function today() {
    const l = S.info,
      a = B.times(),
      s = a[0],
      r = s?.raids[focusSlot] || s?.raids[0]
    const now = Date.now(),
      current = s?.at <= now
    const jobsList = sessionJobs(),
      doing = jobsList.filter((j) => j.worker || j.state === 'waiting').length
    const next = S.info?.caveEnds.filter((x) => x > now).sort((a, b) => a - b)[0]
    const raid = Object.keys(S.raid).length,
      roll = S.draw.reg || S.draw.first,
      rerollKey = S.draw.reroll
    const rows = [
      [
        'caves',
        '地下通道',
        due()
          ? due() + ' 队待领'
          : l
            ? l.caves.filter((c) => !c.busy).length + ' 个空位' + (next ? ' · ' + hm(next) + ' 返程' : '')
            : '比较晶洞和糖果收益',
        remainingLabel('caves'),
        SnapshotTools.art('caves', 44),
        'violet',
        S.left.caves === 0 && !due(),
      ],
      [
        'candy',
        '糖果工厂',
        S.candy
          ? type(S.candy) + '系 · ' + (l?.candyLastFloor ? '上次 ' + l.candyLastFloor + ' 层' : '看奖励')
          : '选择属性配队',
        remainingLabel('candy'),
        SnapshotTools.art('candy', 44),
        'rose',
        S.left.candy === 0,
      ],
      [
        'bloc',
        '方块首领',
        S.boss && S.flavor
          ? name(S.boss) + ' · ' + get(S.boss).typesZh.join('/') + ' · ' +
            (S.flavor === 'all' ? '全色' : flavor[S.flavor] + '味')
          : S.boss
            ? name(S.boss) + ' · 请选择口味'
            : S.blocLoading
              ? '读取今日日历…'
              : '请选择首领和口味',
        remainingLabel('bloc'),
        S.boss ? sprite(S.boss, 56) : SnapshotTools.art('bloc', 44),
        'amber',
        S.left.bloc === 0,
      ],
      [
        'raid',
        '每日异色团战',
        S.raid[roll]
          ? region[roll] +
            ' · ' +
            name(S.raid[roll]) +
            (rerollKey && S.raid[rerollKey] && !S.draw.done?.[roll]
              ? '（重抽 → ' + region[rerollKey] + ' · ' + name(S.raid[rerollKey]) + '）'
              : '')
          : raid
            ? raid + ' 区轮换'
            : '等游戏更新',
        S.draw.done?.[roll]
          ? '✓ 已完成'
          : S.draw.reg
            ? S.draw.from
              ? '已重抽'
              : '已抽取'
            : S.draw.first
              ? '待抽取'
              : '看六区',
        SnapshotTools.art('raid', 44),
        'cyan',
        !!S.draw.done?.[roll],
      ],
      ...(S.wish
        ? [
            (() => {
              const resetBj = Live.wishResetBj?.(S.info?.tick) || '北京时间 07:00'
              const d0 = S.info?.wishReport?.draws?.[0]?.byRank?.[S.wish.rank]
              const m0 = d0 ? Live.wishGiftMeta?.(d0, name) : null
              const giftText = m0
                ? (m0.rare ? '✦ ' : '') +
                  m0.label +
                  (m0.key === 'egg' || m0.key === 'geode' || m0.key === 'hatch' ? '' : ' ' + m0.amountText)
                : ''
              const prepHint =
                !S.wish.done && d0
                  ? d0.key === 'levels'
                    ? ' · 先塞满寄放位'
                    : d0.key === 'hatch'
                      ? ' · 先填满蛋槽'
                      : ''
                  : ''
              const desc = S.wish.done
                ? giftText
                  ? `下次：${giftText} · ${resetBj} 刷新`
                  : `R${S.wish.rank} 奖池 · ${resetBj} 刷新`
                : giftText
                  ? `本次：${giftText}${prepHint}`
                  : `${S.wish.knownRank ? 'R' + S.wish.rank : 'R0–R5'} 奖池 · ${resetBj} 刷新`
              return [
                'wish',
                '基拉祈心愿',
                desc,
                !l ? '看奖池' : S.wish.done ? '✓ 已完成' : '可许愿',
                sprite(385, 52, S.wish.shiny) || ic('star', 28),
                'green',
                S.wish.done,
              ]
            })(),
          ]
        : []),
    ].sort((a, b) => Number(a[6]) - Number(b[6]))
    const pick = rows
      .map(([k, label, description, v, ico, tone, done]) => {
        const j = jobsList.filter((j) => j.opt.mode === k).at(-1)
        const res = j?.result
        if (j?.error) v = '重试'
        if (j?.worker || j?.state === 'waiting') v = j.worker ? (j.progress || 1) + '%' : '排队中'
        if (res && k !== 'caves' && k !== 'bloc')
          description =
            k === 'tower'
              ? TowerPlan.summary(res)
              : (attainable(res)?.label || res.checkpoint.label) +
                ' · ' +
                Duels.rate(attainable(res)?.prob ?? res.growth?.recommended?.prob ?? res.baseline.prob)
        if (k === 'caves') {
          const message = routeSummary()
          if (message || hasLocalRoute()) {
            description = message || description
            v = cavePower(message)
          } else if (res?.schedule) {
            const q = res.schedule.review || res.schedule
            description = '长期均值 · 至尊 ' + fmt(q.geodes?.[4], 2) + ' 颗'
          }
        }
        return dailyLine(k, label, description, v, ico, tone, done)
      })
      .join('')
    return `<div class="page dayPage ${S.box ? 'synced' : 'unlinked'}">
    <div class="dayHeading"><div><h1>今日攻略</h1><small>${myDate()}</small></div><div>
    ${headAction('grow', '培养', 'nav:grow')}
    ${savedAction(plans.length)}
    ${l ? b(ic('bolt', 17) + (doing ? '计算中 · ' + doing : queueBatch ? '查看配队' : '一键配队'), 'batch', 'accent', '一键计算日常队伍') : headAction('upload', '导入存档', 'go:box')}</div></div>
     ${!l ? `<div class="connect">${ic('sync', 20)}<div><strong>${S.box ? '更新日常进度' : '同步我的 Box'}</strong><small>${S.box ? '当前仅有精简 Box' : Site.publicPage ? '存档留在当前浏览器' : '仅在点击时读取已保存的进度'}</small></div>${b('同步', 'sync', 'primary')}</div>` : ''}
    ${festivalCard()}
    <div class="guideTop"><div id="activityList">${pick}</div><div class="eventStack">
     ${r ? `<div class="feature"><div class="fringe"></div><div class="featureText"><small><i></i>${current ? '章节团战 · 进行中' : '下场团战 · ' + hm(s.at)}</small><h2>${r.nameZh}</h2><div>第 ${r.chapter} 章 · ${raidRating(r.megaId) ? fmt(HandbookRatings.grade(raidRating(r.megaId).score), 1) + ' 分 · ' : ''}${current ? '剩 ' + minutes(s.at + 3600000) : minutes(s.at) + '后'}</div><div class="featureBtns"><button class="raidLink" data-do="raidDraft:${r.megaId}">参考配队 ${ic('next', 13)}</button>${headAction('next', '时间表', 'go:raid')}</div></div>${b(sprite(r.megaId, 140), 'mon:' + r.megaId, 'featureBoss')}${s.raids.length > 1 ? b('切换 ' + (s.raids.indexOf(r) + 1) + '/' + s.raids.length, 'switchRaid', 'switchRaid') : ''}</div>` : ''}
    ${raidHome()}</div></div>
    ${Weekly.links(S, uiApi)}
    <div id="homeBosses">${homeBosses()}</div>
    <div class="snapHeading"><h2>${ic('timer', 20)} 更多玩法</h2>${headAction('next', '<small>' + (l ? new Date(l.tick).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' ' + hm(l.tick) + ' · 手动同步' : '未同步') + '</small>', 'go:box')}</div>
    ${quickTools()}
     </div>`
  }
  function stoneSummary() {
    const rows = S.info?.stoneReport?.rows
    if (!rows) return ''
    const pending = rows.filter(r => r.pending).length
    if (pending) return pending + ' 颗待领取'
    const next = rows.filter(r => r.forecast?.color === '异色').length
    return next ? next + ' 种下颗为异色' : ''
  }
  function quickTools() {
    const p = S.info?.nursery
    const desc = p
      ? `Lv.${p.level} · 蛋 ${p.occupied ?? '—'}/${p.eggs} · 寄放 ${p.trainees.length}/${p.slots}`
      : '孵异色、极速冲级与辅助搭配'
    return (
      '<section class="quickTools" aria-label="更多玩法">' +
      [['nursery', [0, '培育屋', desc, 'mint']], ...SnapshotTools.list()]
        .map(([k, [, title, text, tone]]) =>
          b(
            '<div class="quickPic">' +
              SnapshotTools.art(k, 44) +
              '</div><div class="quickText"><strong>' +
              title +
              '</strong><small>' +
              ((k === 'stones' && stoneSummary()) || text) +
              '</small></div>' +
              ic('next', 16),
            'go:' + k,
            'quickItem ' + tone,
          ),
        )
        .join('') +
      '</section>'
    )
  }
  function loadView(j) {
    if (!j) return emptyBox()
    seenJob = j.key
    if (j.error) return `<div class="empty">${esc(j.error)}${b('重试', 'retry', 'primary')}</div>`
    if (j.worker?.loading) return `<div class="waiting" data-running><div class="inline"><strong>等待程序下载完成</strong>${b('停止', 'cancel', 'bare')}</div><progress hidden max="100"></progress><small></small></div>`
    return `<div class="waiting" data-running><div class="inline"><strong>${j.opt.comparison && j.worker ? '正在计算派遣路线 · ' + (j.progress || 0) + '%' : j.worker ? (j.opt.mode === 'tower' ? '正在核算培养用料' : j.opt.mode === 'candy' ? ((j.progress || 0) >= 48 ? '正在核算提升思路' : '正在计算推荐配队') : j.opt.planGoals ? '正在复测培养方案' : '正在配队') : '等待前一项计算'}</strong>${b('停止', 'cancel', 'bare')}</div><progress max="100" value="${j.progress || 1}"></progress><small>${esc(j.label || (j.opt.mode === 'tower' ? '正在读取本周进度' : '正在读取队伍'))} · 可切到其他地点</small></div>`
  }
  function emptyBox() {
    return `<section class="empty"><span class="chBook" aria-hidden="true"></span><h3>${S.box ? '需要完整的游戏进度' : '用你的精灵配队'}</h3>${b('同步 Box', 'sync', 'primary')}${b('导入本地存档', 'file', 'chip')}</section>`
  }
  function brief(title, extra = '') {
    return `<div class="secTitle"><h3>${title}</h3>${extra}</div>`
  }
  function loanStatus(m) {
    const row = S.info?.loans?.find(
      (x) => (x.loanKey && x.loanKey === m.loanKey && x.owner === m.owner) || (x.key && x.key === m.key),
    )
    if (!row) return ''
    if (row.away) return '在途'
    if (panel === 'caves' && row.underUsed === day()) return '今日已用'
    if (!row.day || row.day === day()) {
      if (row.usedToday) return '今日已用'
      if (row.ownerUsed >= 3) return '今日借满'
    }
    return ''
  }
  function lineStats(m) {
    const source =
      m.source === 'loan'
        ? '借自 ' + DuelPlans.lender(m, S.info?.loans) + (loanStatus(m) ? '（' + loanStatus(m) + '）' : '')
        : m.source === 'under'
          ? '地下'
          : m.source === 'daycare'
            ? '寄放'
            : m.source === 'recruit' || m.i < -1
              ? '需获得'
              : m.i >= 0
                ? '#' + (m.i + 1)
                : ''
    return [source, 'R' + m.rank, 'Lv.' + m.level].filter(Boolean).join(' · ')
  }
  function inferSimContext(report) {
    if (panel === 'ledger' || (mode === 'map' && panel === 'day' && id)) {
      return { scene: 'hunt', target: id || 382, tier: tier || 6 }
    }
    if (panel === 'league') return { scene: 'league' }
    if (panel === 'weekly') return globalThis.Weekly?.simContext?.(S) || null
    if (panel === 'candy') {
      const cType = extra.candy.type || S.candy || 'water'
      const stageGoal =
        report?.checkpoint?.stage ||
        extra.candy.stage ||
        B.candyInfo?.(cType, extra.candy.nowOnly)?.autoStage ||
        50
      return { scene: 'candy', candyType: cType, goalStage: stageGoal }
    }
    if (panel === 'bloc') {
      return { scene: 'bloc', blocBoss: S.boss || 143, blocFlavor: S.flavor || 'atk' }
    }
    if (panel === 'caves') {
      return {
        scene: 'underground',
        caveTheme: report?.theme || 'flooded',
        fromFloor: report?.floor || 1,
      }
    }
    return null
  }
  function lineup(team, label, sub = '', detail = false, report, simMeta = null) {
    if (!team?.length) return '<div class="note">没有合适的出场成员</div>'
    return teamCard(teamSet(team, label, sub, report, simMeta), detail)
  }
  function teamSet(team, label, sub, report, simMeta = null) {
    const shares = report && DuelPlans.damageShares({ ...report, team })
    const rest = shares ? Math.round((100 - shares.reduce((v, x) => v + x, 0)) * 10) / 10 : 0
    if (rest > 0) sub = (sub ? sub + ' · ' : '') + '轮换其他队员伤害 ' + rest + '%'
    const mvNames = (v) => v.map((k) => Live.moveNameZh(k, type)).join('、')
    const sim = simMeta || inferSimContext(report)
    return {
      title: label,
      subtitle: sub,
      ...(sim ? { sim } : {}),
      rawTeam: team.map((m) => ({
        id: m.id,
        i: Number.isInteger(m.i) ? m.i : -1,
        level: m.level,
        rank: m.rank,
        shiny: !!m.shiny,
        shinyBonus: m.shinyBonus,
        godBonus: m.godBonus,
        source: m.source,
        ownerName: m.source === 'loan' ? DuelPlans.lender(m, S.info?.loans) : '',
        loanKey: m.loanKey || m.key || '',
        up: m.up,
        h: m.h,
        ban: Array.isArray(m.ban) ? m.ban.slice() : [],
        tastePreset: m.tastePreset || '',
        dislike: m.dislike || '',
      })),
      units: team.map((m, i) => {
        const orig = S.box?.mons[m.i],
          mv = Live.battleMoves(m, orig?.id === m.id ? orig : null),
          banText = mv?.disabled.length ? '禁 ' + mvNames(mv.disabled) : '',
          restoreText = mv?.restore.length ? '恢复 ' + mvNames(mv.restore) : ''
        return {
          id: m.id,
          shiny: !!m.shiny,
          label: lineStats(m),
          share: shares?.[i],
          up: m.up,
          h: m.h,
          banText,
          restoreText,
          extra: [taste(m) || '口味未定', moves(m), shares ? '伤害 ' + shares[i] + '%' : '']
            .filter(Boolean)
            .join(' · '),
        }
      }),
      stamp: S.info?.tick,
      time: Date.now(),
    }
  }
  function unitTasteHtml(m) {
    if (m.up || m.h) {
      const tags = Object.entries(m.up || {})
        .filter(([k, v]) => prop[k] && v > 0)
        .map(([k, v]) => `<span class="dgUp">${esc(prop[k])} +${pct(Live.bonus(v))}</span>`)
      if (prop[m.h]) tags.push(`<span class="dgDown">${esc(prop[m.h])} −20%</span>`)
      return `<span class="dgTaste">${tags.join('') || '<span class="dgNeutral">无口味</span>'}</span>`
    }
    const first = (m.extra || '').split(' · ')[0]
    const legacy =
      first &&
      !first.startsWith('禁 ') &&
      !first.startsWith('恢复 ') &&
      !first.startsWith('伤害 ') &&
      !first.startsWith('#')
        ? first
        : ''
    return `<span class="dgTaste"><span class="dgNeutral">${esc(!legacy || legacy === '口味未定' ? '无口味' : legacy)}</span></span>`
  }
  function unitMovesHtml(m) {
    let ban = m.banText,
      restore = m.restoreText
    if (ban === undefined && restore === undefined && m.extra) {
      for (const part of m.extra.split(' · ')) {
        if (part.startsWith('禁 ')) ban = part
        else if (part.startsWith('恢复 ')) restore = part
      }
    }
    return (
      (ban ? `<small class="unitMove unitBan">${esc(ban)}</small>` : '') +
      (restore ? `<small class="unitMove unitRestore">${esc(restore)}</small>` : '')
    )
  }
  function teamCard(set) {
    const index = clickRows.push(set) - 1
    return `<div class="squad"><div class="inline"><h3>${esc(set.title)}</h3>${set.sim?.scene === 'league' ? '' : b(ic('bolt', 13) + ' 自选测胜率', 'tryTeam:' + index, 'dgTryBtn', '带着这套阵容去自选试阵台替换成员或改禁招测算')}${b(ic('save', 16), 'store:' + index, 'round', '存入队伍夹')}${b(ic('copy', 16), 'copy:' + index, 'round', '复制阵容')}</div>
 ${set.subtitle ? '<small>' + esc(set.subtitle) + '</small>' : ''}
 <div class="units ${set.units.length > 6 ? 'many' : ''}">${set.units.map((m, i) => b(`<i>${i + 1}</i>${sprite(m.id, 65, m.shiny)}<b>${m.shiny ? '✦' : ''}${name(m.id)}</b><small>${m.label.startsWith('借') ? esc(m.label.split(' · ')[0]) + ' · ' : m.label.startsWith('需') ? '需获得 · ' : ''}${m.label.match(/R\d+/)?.[0] || ''} ${m.label.match(/Lv\.\d+/)?.[0] || ''}</small>${unitTasteHtml(m)}${DuelPlans.damageBar(m.share)}${unitMovesHtml(m)}`, 'mon:' + m.id, m.label.startsWith('借') ? 'guest' : '')).join('')}</div></div>`
  }
  function teamText(set) {
    return [
      set.title,
      set.subtitle,
      ...set.units.map((m, i) =>
        [i + 1 + '. ' + (m.shiny ? '✦' : '') + name(m.id), m.label, m.extra].filter(Boolean).join(' · '),
      ),
    ]
      .filter(Boolean)
      .join('\n')
  }
  function stash(set) {
    const { rawTeam, ...clean } = set
    plans = [clean, ...plans.filter((x) => teamText(x) !== teamText(clean))].slice(0, 20)
    save('lineups', plans)
    flash('已存入队伍夹')
  }
  function saved() {
    return (
      header('队伍夹', headAction('bolt', '自选试阵', 'go:arena') + pill(plans.length + ' / 20')) +
      '<div class="page">' +
      (plans
        .map(
          (set, i) =>
            `<div class="inline markTime"><small>${new Date(set.time).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}${set.stamp !== S.info?.tick ? ' · 旧进度' : ''}</small>${b('移除', 'remove:' + i, 'bare')}</div>${teamCard(set)}`,
        )
        .join('') ||
        `<div class="empty"><span class="chBook" aria-hidden="true"></span><h3>还没保存过队伍</h3><p>配好队点 ${ic('save')}，或去自选试阵搭配测试。</p>${b('去自选试阵', 'go:arena', 'primary')}${b('去选神兽', 'nav:catch', 'chip')}</div>`) +
      '</div>'
    )
  }
  function band(value, what, subtitle, more = '') {
    return `<div class="outcome"><div><small>${what}</small><strong>${value}</strong><p>${subtitle}</p></div>${more}</div>`
  }
  function upgrades(x, label) {
    const changes = x.changes || []
    return `<details class="details"><summary>${label}</summary>${changes
      .map((c) => {
        const a = c.before || c.m,
          o = c.to
        return a && o
          ? `<div class="miniChange">${sprite(a.id, 44, a.shiny)}<span>${name(a.id)}<small>R${a.rank} Lv.${a.level} → R${o.rank} Lv.${o.level}</small></span></div>${DuelPlans.blocRanks(c, { cost, esc })}`
          : ''
      })
      .join(
        '',
      )}${x.bill ? '<p>消耗　' + (cost(x.bill.used) || '无') + '</p>' + (x.bill.affordable ? '' : '<p class="warn">还缺　' + (cost(x.bill.missing) || '库存待确认') + '</p>') : ''}${DuelPlans.feeding(x.bill, x.changes, uiApi)}${x.team || x.best?.team ? lineup(x.team || x.best.team, label, '', false, x.team ? x : x.best) : ''}</details>`
  }
  function target() {
    const t = S.targets.find((t) => t.id === id)
    if (!t) return header('神兽对战') + emptyBox()
    const z = tier === 6,
      init = tier === 7
    const mark = init
      ? t.roam
        ? t.normalDone
          ? '已捕获 · 道路游走'
          : '道路游走遭遇'
        : t.normalDone
          ? '已捕获 · 预演'
          : t.normalReady
            ? '可挑战'
            : t.normalReason || '前置未齐 · 预演'
      : z
        ? t.reg
          ? '已收集 · 预演'
          : t.open
            ? '可挑战'
            : t.reason
        : tier === t.next && t.elite
          ? '可首通'
          : tier < t.next
            ? '已通关 · 预演'
            : t.row?.reason || '未开放 · 预演'
    const title = name(id) + ' · ' + (z ? '异色挑战' : init ? '普通捕获' : '精英 ' + stage[tier])
    const top =
      '<div class="duDetailTop"><b>' +
      esc(title) +
      '</b><small>' +
      esc(mark) +
      '</small>' +
      star(id) +
      b('收起 ' + ic('down', 13), 'fight:' + id + ':' + tier, 'bare') +
      '</div>'
    const first = top + '<div class="duBody">'
    if (init && t.roam) {
      const info = get(id)?.legendInfo
      return (
        first +
        `<div class="dgVerdict"><b>道路游走捕获</b><span>该神兽初次获取在地区野外道路随机遭遇（单球约 1.2%），无定点首领关卡；捕获本体后将解锁「${esc(info?.place || '定点关卡')}」的精英 Ⅰ–Ⅴ 与异色挑战。</span></div>` +
        (info?.cond ? `<p class="note">解锁条件：${esc(info.cond)}</p>` : '') +
        `<div class="inline">${b('看精英 Ⅰ 配队', 'fight:' + id + ':1', 'chip')}${b('看 ✦ 异色配队', 'fight:' + id + ':6', 'chip')}${b('图鉴与出没详情', 'mon:' + id, 'chip')}</div></div>`
      )
    }
    if (!S.box) {
      const d = D.core.targets.find((t) => t.id === id),
        sample = d?.low || d?.high
      const ref =
        z && sample
          ? brief(
              '异色满练样本 · 区域加成 20%',
              b(ic('bolt', 13) + ' 带样本去自选测胜率', 'arenaBoss:' + id + ':' + tier, 'dgTryBtn') +
                pill(sample.wins + '/' + sample.n + ' 胜'),
            ) +
            '<div class="units">' +
            sample.ids.map((i) => b(sprite(i, 60, true) + '<b>' + name(i) + '</b>', 'mon:' + i)).join('') +
            '</div>'
          : brief('自选试阵', b(ic('bolt', 13) + ' 去自选配队测胜率', 'arenaBoss:' + id + ':' + tier, 'dgTryBtn'))
      return first + ref + emptyBox() + '</div>'
    }
    const screen = B.boss(id, tier, scope, false, 3)
    if (!screen?.result) return first + loadView(screen) + '</div>'
    const job = train ? B.boss(id, tier, scope, true, 3) : null
    const { current: v, original, base, training } = Duels.detail(screen.result, job?.result, tier)
    if (!v?.team?.length) return first + '<p>' + esc(v?.reason || '本档没有可用队伍') + '</p></div>'
    const view = DuelPlans.view(partyUI(title))
    let html = first + view.original(v, original, base)
    const goals = Duels.milestones(base?.value)
    if (goals.length) {
      if (!job) {
        html += b(
          ic('grow', 17) +
            ' 提升胜率 · 从 ' +
            esc(Duels.rate(base.value)) +
            ' 起 <span>' +
            goals.map((x) => Duels.rate(x)).join('　') +
            '</span>',
          'deep',
          'dgStart',
        )
      } else if (!job.result) {
        html += loadView(job)
      } else {
        html += view.growth(base, training, job.picked)
      }
    }
    return html + '</div>'
  }
  function partyUI(title) {
    return {
      name,
      esc,
      b,
      sprite,
      ic,
      fmt,
      pct,
      cost,
      prop,
      moves,
      taste,
      loanStatus,
      register: (...args) => clickRows.push(teamSet(...args)) - 1,
      loans: S.info?.loans,
      scope,
      tier,
      title,
    }
  }
  function towerPage() {
    const j = B.daily('tower', extra.tower)
    const richUi = { ...uiApi, b, loadView, register: (...args) => clickRows.push(teamSet(...args)) - 1 }
    return (
      header('对战塔', headAction('cal', '每周备战', 'go:weekly'), 'tower') +
      '<div class="page">' +
      (j?.result ? TowerPlan.show(j.result, richUi) : loadView(j)) +
      '</div>'
    )
  }
  function rewardText(text) {
    const colors = {
      红色: '#bc3c48',
      黄色: '#936000',
      蓝色: '#2560ae',
      绿色: '#147750',
      粉色: '#bd377d',
      彩虹: '#733cbb',
    }
    return esc(text || '').replace(
      /红色|黄色|蓝色|绿色|粉色|彩虹/g,
      (k) => '<b style="color:' + colors[k] + '">◆ ' + k + '</b>',
    )
  }
  function blocControls(job) {
    const meta = Live.dailyMeta
    const boss = meta.bosses
      .map(
        (id) =>
          '<button type="button" data-do="blocBoss:' +
          id +
          '" aria-pressed="' +
          (S.boss === id) +
          '">' +
          sprite(id, 52) +
          '<strong>' +
          name(id) +
          '</strong><span>' +
          types(id) +
          '</span></button>',
      )
      .join('')
    const tastes = meta.flavors
      .map(
        (key) =>
          '<button type="button" data-do="blocTaste:' +
          key +
          '" aria-pressed="' +
          (S.flavor === key) +
          '"><i class="ls-cube ls-' +
          (key === 'all' ? 'rainbow' : key) +
          '"></i>' +
          (key === 'all' ? '全色' : flavor[key] + '味') +
          '</button>',
      )
      .join('')
    const ready = S.boss && S.flavor
    const stats = { atk: '物攻', def: '物防', spa: '特攻', spd: '特防', spe: '速度' }
    const desc = ready
      ? name(S.boss) +
        '<span>' + types(S.boss) + '</span><span class="blocTasteNow"><i class="ls-cube ls-' +
        (S.flavor === 'all' ? 'rainbow' : S.flavor) + '"></i>' +
        (S.flavor === 'all' ? '全色' : flavor[S.flavor] + '味 · ' + stats[S.flavor]) +
        '</span>'
      : S.boss
        ? '请选择口味'
        : S.flavor
          ? '请选择首领'
          : S.blocLoading
            ? '读取日历中，也可以手选'
            : '未读到今日组合，请按游戏画面选择'
    const source =
      S.blocToday && S.blocFrom === '手动选择'
        ? b('恢复今日组合', 'blocRestore', 'bare')
        : S.blocFrom || (S.blocLoading ? '读取中…' : b('重读日历', 'blocReload', 'bare'))
    return (
      '<section class="blocPick"><div class="blocAction"><strong class="blocSelected" aria-live="polite">' +
      desc +
      '</strong>' +
      (!S.box
        ? b('同步 Box', 'sync', 'primary')
        : job
          ? ''
          : '<button class="primary" data-do="blocStart" ' +
            (ready ? '' : 'disabled') +
            '>开始配队</button>') +
      '</div><h3>选择首领<small>' +
      source +
      '</small></h3><div class="blocGrid">' +
      boss +
      '</div><h3>选择口味</h3><div class="blocFlavors">' +
      tastes +
      '</div></section>'
    )
  }
  function compactDaily(k) {
    const candy = k === 'candy',
      o = extra[k],
      meta = Live.dailyMeta
    const j = B.daily(k, o),
      r = j?.result
    const title = roles[k],
      hint = remainingLabel(k)
    let html = header(title, savedAction(), '', hint) + '<div class="page">'
    if (S.box?.mons?.some(m => !m.away && m.source === 'under') || o.nowOnly) {
      const toggle = (key, title, active) => '<button type="button" data-do="dailyScope:' + key +
        '" class="' + (active ? 'on' : '') + '" aria-pressed="' + active + '">' + title + '</button>'
      html += '<div class="duBar"><strong>出场范围</strong><div class="duScope" role="group" aria-label="出场范围">' +
        toggle('ready', '仅立即上场', !!o.nowOnly) + toggle('all', '含地下在途', !o.nowOnly) + '</div></div>'
    }
    if (!candy) {
      html += blocControls(j)
      if (!j) return html + '</div>'
    } else {
      const activeType = o.type || S.candy
      const baseInfo = activeType && B.candyInfo ? B.candyInfo(activeType, o.nowOnly) : null
      const curStage = o.stage || 0
      html +=
        '<div class="factoryTypes" role="group" aria-label="工厂属性">' +
        meta.types
          .map(
            (key) =>
              '<button type="button" class="type" data-do="candyType:' +
              key +
              '" style="--t:' +
              D.meta.types[key].color +
              '" aria-pressed="' +
              (activeType === key) +
              '">' +
              type(key) +
              '</button>',
          )
          .join('') +
        '</div>'
      if (baseInfo) {
        const { steady, autoStage, cached } = baseInfo
        const effectiveStage = curStage || autoStage || Math.min(1000, steady + 5)
        const isRare = (st) => !!(meta.candy.find((t) => t.stage === st)?.qty?.[0] > 0)
        const quickStages = (() => {
          const anchor = autoStage || Math.min(1000, steady + 5)
          const picks = new Set()
          if (anchor + 5 <= 1000) picks.add(anchor + 5)
          for (const t of meta.candy) {
            if (t.stage > anchor && t.qty?.[0] > 0) {
              picks.add(t.stage)
              if (picks.size >= 4) break
            }
          }
          if (anchor + 20 <= 1000) picks.add(anchor + 20)
          return [...picks].sort((x, y) => x - y).slice(0, 4)
        })()
        const ranges = [
          [5, 100, '5～100 层'],
          [105, 250, '105～250 层'],
          [255, 500, '255～500 层'],
          [505, 750, '505～750 层'],
          [755, 1000, '755～1000 层'],
        ]
        const rangeIdx =
          Number.isInteger(o.stageRange) && ranges[o.stageRange]
            ? o.stageRange
            : Math.max(
                0,
                ranges.findIndex(([lo, hi]) => effectiveStage >= lo && effectiveStage <= hi),
              )
        const [rLo, rHi] = ranges[rangeIdx] || ranges[0]
        const autoSelected = !curStage || curStage === autoStage
        const stageDrawer = o.stageOpen
          ? '<div class="candyStageMenu" role="group" aria-label="选择目标层数"><div class="candyRangeHead"><div class="candyRangeTabs">' +
            ranges
              .map(
                ([, , lb], idx) =>
                  '<button type="button" data-do="candyRange:' +
                  idx +
                  '" class="' +
                  (rangeIdx === idx ? 'on' : '') +
                  '" aria-pressed="' +
                  (rangeIdx === idx) +
                  '">' +
                  lb +
                  '</button>',
              )
              .join('') +
            '</div><small class="candyRareNote">★ 含神奇糖果 ×5 · ✓ 已缓存</small></div><div class="candyFloorGrid">' +
            meta.candy
              .filter((t) => t.stage >= rLo && t.stage <= rHi)
              .map((t) => {
                const rare = t.qty?.[0] > 0
                const on = effectiveStage === t.stage
                const hit = cached?.has(t.stage)
                return (
                  '<button type="button" data-do="candyStage:' +
                  t.stage +
                  '" class="' +
                  (on ? 'on ' : '') +
                  (rare ? 'rare ' : '') +
                  (hit ? 'cached' : '') +
                  '" aria-pressed="' +
                  on +
                  '" title="' +
                  t.label +
                  ' · ' +
                  t.reward +
                  (hit ? '（已缓存）' : '') +
                  '">' +
                  t.stage +
                  (rare ? '★' : '') +
                  (hit ? '<i aria-hidden="true">✓</i>' : '') +
                  '</button>'
                )
              })
              .join('') +
            '</div></div>'
          : ''
        html +=
          '<div class="candyStageWrap"><div class="candyStageBar"><div class="candyQuickTags" role="group" aria-label="目标档位"><span class="candyStageLabel">目标</span>' +
          '<button type="button" class="candyTag ' +
          (autoSelected ? 'on ' : '') +
          (cached?.has(0) ? 'cached' : '') +
          '" data-do="candyStage:0" aria-pressed="' +
          autoSelected +
          '">✦ 下一档 · ' +
          autoStage +
          '层' +
          (isRare(autoStage) ? '<em>★糖</em>' : '') +
          '</button>' +
          quickStages
            .map((st) => {
              const on = curStage === st
              const hit = cached?.has(st)
              return (
                '<button type="button" class="candyTag ' +
                (on ? 'on ' : '') +
                (hit ? 'cached' : '') +
                '" data-do="candyStage:' +
                st +
                '" aria-pressed="' +
                on +
                '"><span>' +
                st +
                '层</span>' +
                (isRare(st) ? '<em>★糖</em>' : '') +
                '</button>'
              )
            })
            .join('') +
          '</div><div class="candyStepper"><button type="button" data-do="candyStep:-5" aria-label="目标减 5 层" title="减 5 层" ' +
          (effectiveStage <= 5 ? 'disabled' : '') +
          '>−5</button><button type="button" class="candyDrawerBtn ' +
          (o.stageOpen ? 'on' : '') +
          '" data-do="candyDrawer" aria-expanded="' +
          !!o.stageOpen +
          '"><span>第 ' +
          effectiveStage +
          ' 层</span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg></button><button type="button" data-do="candyStep:5" aria-label="目标加 5 层" title="加 5 层" ' +
          (effectiveStage >= 1000 ? 'disabled' : '') +
          '>+5</button></div></div>' +
          stageDrawer +
          '</div>'
      }
      if (!j) {
        const targetStage = baseInfo ? curStage || baseInfo.autoStage : 0
        const stageNode = targetStage ? meta.candy.find((t) => t.stage === targetStage) : null
        const desc = !activeType
          ? '<strong>请选择今日工厂属性</strong><span>选好上方彩色属性后，点右侧按钮开始计算</span>'
          : baseInfo && targetStage
            ? '<i class="type" style="--t:' +
              D.meta.types[activeType].color +
              '">' +
              type(activeType) +
              '</i><strong>第 ' +
              targetStage +
              ' 层</strong><span>' +
              (stageNode ? rewardText(stageNode.reward) : '') +
              (baseInfo.steady ? ' · 模拟达标至第 ' + baseInfo.steady + ' 层' : '') +
              '</span>'
            : '<i class="type" style="--t:' +
              D.meta.types[activeType].color +
              '">' +
              type(activeType) +
              '</i><strong>' +
              type(activeType) +
              '系糖果工厂</strong><span>' +
              (S.candy === activeType
                ? '今日属性 · 模拟完成后可切换目标档位'
                : S.candy
                  ? '自选属性 · ' + b('切回今日' + type(S.candy) + '系', 'candyType:' + S.candy, 'bare')
                  : '点击右侧按钮计算推荐阵容与提升思路') +
              '</span>'
        const btn = !S.box
          ? b('同步 Box', 'sync', 'primary')
          : '<button type="button" class="primary" data-do="candyStart" ' +
            (activeType ? '' : 'disabled') +
            '>' +
            (baseInfo && targetStage ? '计算第 ' + targetStage + ' 层' : '开始配队') +
            '</button>'
        return html + '<div class="blocAction candyAction"><div class="candySelected" aria-live="polite">' + desc + '</div>' + btn + '</div></div>'
      }
    }
    if (!r)
      return (
        html +
        loadView(j) +
        (!candy && j?.preview?.team
          ? '<div class="preview">' +
            lineup(
              j.preview.team,
              '初步配队 · ' + esc(j.preview.label || title),
              '到达率 ' + pct(j.preview.prob),
            ) +
            '</div>'
          : '') +
        '</div>'
      )
    const activeTeam = candy && r.growth ? r.growth.recommended?.team : r.baseline?.team
    if (activeTeam?.length) {
      const underN = activeTeam.filter((m) => m.source === 'under').length
      if (underN) {
        const busyEnds = (S.info?.caves || [])
          .map((c, idx) => (c?.busy ? S.info?.caveEnds?.[idx] || 0 : 0))
          .filter((t) => t > 0)
        const futureEnds = busyEnds.filter((t) => t > Date.now())
        const timeHint = futureEnds.length
          ? `（${futureEnds.length > 1 ? '最晚 ' : '预计 '}${new Date(Math.max(...futureEnds)).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })} 返程）`
          : busyEnds.length
            ? '（派遣已到点可领回）'
            : ''
        html += `<div class="dailyWaitNote">推荐阵容含 ${underN} 只地下派遣中成员${timeHint}，可等返程后再开打</div>`
      }
    }
    if (candy && r.growth)
      return (
        html +
        FactoryPlans.show(r, j.pick || 0, {
          ...partyUI(type(o.type || S.candy) + '系工厂 · ' + r.checkpoint.label),
          manual: !!o.stage,
          filter: o.filter || 'all',
        }) +
        '</div>'
      )
    const base = r.baseline,
      c = r.checkpoint
    const goal = (!o.stage && attainable(r)) || c
    const label = goal.label,
      prob = goal !== c ? goal.prob : base.prob
    html += band(pct(prob), label + ' 到达率', rewardText(goal.reward), pill(base.n + ' 场'))
    if (goal !== c && c.label !== goal.label)
      html += '<small>下一目标 ' + c.label + ' · 到达率 ' + pct(base.prob) + '</small>'
    html += lineup(base.team, title + ' · ' + label, esc(base.rewards || ''), false, base)
    const reserve = r.alternatives?.find(row => row.team.some(m => !base.team.some(x => x.i === m.i)))
    if (reserve)
      html += '<details class="details"><summary>免培养替补 · ' + c.label + ' 到达率 ' + pct(reserve.prob) +
        '</summary>' + lineup(reserve.team, title + ' · 免培养替补', esc(reserve.rewards), false, reserve) + '</details>'
    const upgradesList = r.options
    if (upgradesList?.length)
      html +=
        brief('培养备选 · ' + c.label) +
        upgradesList
          .slice(0, 4)
          .map((x) =>
            upgrades(
              x,
              pct(x.prob ?? x.best?.value) + ' · ' + (x.bill?.affordable ? '材料足够' : '需补材料'),
            ),
          )
          .join('')
    html +=
      brief('沿途奖励') +
      r.checkpoints
        .map(
          (t) =>
            `<div class="rewardRow"><b>${t.label}</b><span>${rewardText(t.reward)}</span><strong>${t.claimed ? '已领' : pct(t.prob)}</strong></div>`,
        )
        .join('')
    return html + '</div>'
  }
  const caveNames = Live.caveNames
  function caveBaysStrip(l) {
    if (!l?.caves?.length) return ''
    const bestFloor = Math.max(S.box?.underground?.best || 0, l.floor || 0)
    const maxStart = [1, 25, 50, 75, 100, 150].filter((f) => f === 1 || bestFloor >= f).at(-1) || 1
    return (
      `<div class="ugMetaStrip"><span>今日剩余 <b>${S.left.caves} / ${S.capacity}</b> 趟</span>` +
      `<span>最高解锁起点 <b>${maxStart} 层</b>${bestFloor ? '（历史最高 ' + bestFloor + ' 层）' : ''}</span>` +
      `<span>坑位 <b>${l.caves.filter((c) => !c.busy).length} 空闲 / ${l.caves.length}</b></span></div>` +
      '<div class="bayGrid">' +
      l.caves
        .map(
          (a, i) =>
            `<div><small>${i + 1} 号 · ${a.busy ? (l.caveEnds[i] > Date.now() ? hm(l.caveEnds[i]) + ' 返' : '待领取') : '空闲'}</small><b>${B.caveName(a.theme)}</b>${B.caveTags(a.theme)}</div>`,
        )
        .join('') +
      '</div>' +
      MinePlans.rerollBudget(l, S.left.caves, S.box?.eliteProgress?.access?.underground)
    )
  }
  const supremeGemSvg =
    '<svg class="ugSupremeGem" aria-hidden="true" viewBox="0 0 32 32" width="22" height="22"><path fill="#47447d" d="M3 10 11 3h12l7 8-4 14-12 5L3 22Z"/><path fill="#a189eb" d="m4 11 8-7h10l7 7-5 13-10 4L4 21Z"/><path fill="#ffe09d" d="M6 12 12 6l9-1 6 7-4 11-9 3-7-6Z"/><path fill="#e77836" d="m8 14 7-6 8 2 2 7-7 7-10-4Z"/><path d="m10 15 6-6 5 4-3 9-6-3Z" fill="#fff4aa"/><path d="m16 9 5 4-3 9Z" fill="#ffc448"/><path d="m24 0 1.4 4.6L30 6l-4.6 1.4L24 12l-1.4-4.6L18 6l4.6-1.4Z" fill="#fff"/></svg>'
  function caveNavBar() {
    const tripCount = S.info?.trips ? S.info.trips.sent || S.info.trips.active?.length || '' : ''
    const tabs = [
      ['dispatch', '日常派遣', '常规均值配队'],
      ['supreme', '至尊晶洞推演', '逐趟落层推演 · 进阶'],
      ['ranks', '逐洞配队', '我的 Box / 满练参考'],
      ['review', '已派队伍' + (tripCount ? ' ' + tripCount : ''), '今日实绩与纪录'],
    ]
    return (
      '<nav class="ugNav" aria-label="地下通道功能">' +
      tabs
        .map(([k, title, sub]) => {
          const isSup = k === 'supreme'
          return (
            `<button type="button" class="ugTab ${isSup ? 'ugTabSupreme' : ''} ${caveTab === k ? 'on' : ''}" data-do="caveTab:${k}" aria-pressed="${caveTab === k}">` +
            (isSup
              ? `<span class="ugSupRow">${supremeGemSvg}<strong>${esc(title)}</strong><em class="ugSupBadge">核心推演</em></span>`
              : `<strong>${esc(title)}</strong>`) +
            `<small>${esc(sub)}</small></button>`
          )
        })
        .join('') +
      '</nav>'
    )
  }
  function caveView() {
    const l = S.info
    const heading = header('地下通道', savedAction(plans.length), 'caves', remainingLabel('caves'))
    const nav = caveNavBar()
    if (caveTab === 'ranks') {
      return heading + `<div class="page" id="app">${nav}<div id="afterPage"></div></div>`
    }
    if (caveTab === 'review') {
      if (!l?.trips) {
        return (
          heading +
          `<div class="page" id="app">${nav}<div class="duIntro">` +
          (l
            ? '这份 Box 缺少派遣记录。请重新同步完整进度或导入游戏存档 JSON。'
            : '同步一次完整进度或导入存档 JSON，即可查看今日已派队伍与洞窟最高纪录。') +
          b(l ? '同步本机 Box' : '同步 Box', l ? 'localSync' : 'sync', 'primary') +
          '</div></div>'
        )
      }
      return heading + `<div class="page" id="app">${nav}<div id="afterPage"></div></div>`
    }
    if (caveTab === 'supreme') {
      const risk =
        '<div class="ugRiskNote" role="note">至尊晶洞推演会预读后续掉落。</div>'
      if (!l) return heading + `<div class="page" id="app">${nav}${risk}${emptyBox()}</div>`
      const full =
        (!Site.publicPage || Site.ready()) &&
        ['Chrome 本机', '本机存档'].includes(read('live', null)?.source) &&
        l.tick > 0 &&
        l.seq?.length === S.box?.mons?.length
      const bays = caveBaysStrip(l)
      if (!full) {
        return (
          heading +
          `<div class="page" id="app">${nav}${risk}${bays}<div class="mrMissing">请同步或导入完整存档，才能推演本次地下路线。` +
          b(Site.publicPage ? '同步 Box' : '同步本机 Box', Site.publicPage ? 'sync' : 'localSync', 'primary') +
          b('导入存档 JSON', 'file', 'chip') +
          '</div></div>'
        )
      }
      if (S.left.caves === 0) {
        return (
          heading +
          `<div class="page" id="app">${nav}${risk}${bays}<div class="empty"><h3>今天的探险次数已用完</h3><p>日切重置后同步最新存档即可推演新一天的至尊路线。</p>` +
          b('查看已派队伍', 'caveTab:review', 'primary') +
          b('常规派遣明日预演', 'cavePreviewReset', 'chip') +
          '</div></div>'
        )
      }
      return (
        heading +
        `<div class="page" id="app">${nav}${risk}<div id="mineStudy">${bays}<div id="ugSupremeHost"></div></div></div>`
      )
    }
    if (!l) {
      return (
        heading +
        `<div class="page" id="app">${nav}<div class="duIntro">尚未导入完整进度，仍可先点上方「逐洞配队 → 全图鉴满练参考」查看 12 洞窟最强阵容与可达层数。${b('看满练参考', 'caveQuickRef', 'chip')}</div>${emptyBox()}</div>`
      )
    }
    const bays = caveBaysStrip(l)
    if (S.left.caves === 0 && !extra.caves.previewReset) {
      return (
        heading +
        `<div class="page" id="app">${nav}${bays}<div class="empty"><h3>今天的派遣已用完</h3><p>可以核对今日已派队伍的通关实绩，或提前预演明日日切后的常规派遣阵容。</p>` +
        b('查看已派队伍', 'caveTab:review', 'primary') +
        b('预演明日重置路线', 'cavePreviewReset', 'chip') +
        '</div></div>'
      )
    }
    const pick = MinePlans.get(l)
    const pickedKey = pick?.key && pick.key !== 'premium' ? pick.key : null
    const title = extra.caves.previewReset
      ? '明日重置预演 · 常规路线'
      : pickedKey
        ? '常规路线 · ' + MinePlans.names[pickedKey]
        : '常规日常派遣 · 选择目标路线'
    const subHint = extra.caves.previewReset
      ? '按明日满次数预演，寄养与在途成员暂不计入'
      : pickedKey
        ? '点表格任意一行可即时切换路线，未刷新页面前保留计算结果'
        : '按公开奖池估算长期平均收益。'
    const supremeSummary = MinePlans.report(window.personalCaves?.report(l))
    return (
      heading +
      `<div class="page" id="app">${nav}<div id="mineStudy">` +
      `<div class="mrHeading"><div><h3>${title}</h3><small>${subHint}</small></div>` +
      `${extra.caves.previewReset && S.left.caves === 0 ? b('退出预演', 'cavePreviewReset', 'chip') : ''}` +
      `${b('重新计算', 'mineAgain', 'chip')}</div>` +
      `${supremeSummary ? `<div id="mrProjection">${supremeSummary}</div>` : ''}` +
      `<section class="passages">${bays}<section id="mineChoices"><div id="mrAverages"></div></section><div id="mrParties"></div></section></div></div>`
    )
  }
  function activeMineKey(plans) {
    const picked = MinePlans.get(S.info)?.key
    if (picked && picked !== 'premium' && (!plans || plans[picked])) return picked
    if (plans?.both?.rows?.length) return 'both'
    return plans ? Object.keys(plans).find((k) => plans[k]?.rows?.length) || 'both' : ''
  }
  function mountAverages() {
    const choices = $('#mineChoices')
    if (!choices) return
    const l = S.info
    const j = B.daily('caves', extra.caves)
    const plans = j?.result?.plans || j?.previous || j?.plans
    const key = activeMineKey(plans)
    const plan = plans?.[key]
    const explicit = MinePlans.get(l)?.key
    if (j?.result && explicit && explicit !== 'premium' && plans?.[explicit]?.schedule?.follow) {
      MinePlans.set(l, explicit, extra.caves.loan, plans[explicit].schedule.follow, extra.caves.timeSave)
    }
    const loan = buttons(
      [
        ['ready', '可借好友'],
        ['own', '只用自己的'],
        ['all', '全名单预演'],
      ],
      extra.caves.loan,
      'loan',
      'stretch',
    )
    const timeSwitch = `<button type="button" class="ugTimeToggle ${extra.caves.timeSave ? 'on' : ''}" data-do="mineTimeSave" role="switch" aria-checked="${!!extra.caves.timeSave}" title="${extra.caves.timeSave ? '已开启省时间：主目标期望相近时选总用时最短，无主目标产出的副队按最快结束排班' : '默认关闭：日切窗口内只按总奖励最大化排班，绝不为了省几分钟牺牲碎片或糖果'}"><span class="ugSwitchTrack"><span class="ugSwitchDot"></span></span><span>省时间</span></button>`
    const loading = j?.result ? '' : loadView(j)
    if (j?.previous && !j.result && !j.error) j.label = '正在按新条件复核'

    const none = j?.result && !Object.values(plans).some((p) => p.rows?.length)
    const leftCount = extra.caves.previewReset && S.left.caves === 0 ? S.capacity : S.left.caves
    const modeNote = extra.caves.timeSave
      ? '已开启「省时间」：保住主目标期望前提下优先耗时最短（高阶目标下无产出的凑数副队按最快收工排班）'
      : '当前默认「奖励最大化」：日切前能派出即可，不比谁耗时短，所有队伍与副队均按总奖励越多越好选层'
    const table = `
      <div class="mrBar"><b>${extra.caves.previewReset && S.left.caves === 0 ? '明日预演 ' + leftCount + ' 趟' : '剩余 ' + leftCount + ' 趟'} · 6 种目标对比（点行切换阵容）</b><div class="ugMineControls">${timeSwitch}${loan}</div></div>
      <div id="mrGrid" ${!plans && (j?.error || j?.worker?.loading) ? 'hidden' : ''}>${MinePlans.grid(plans, key, !!j?.result, !!extra.caves.timeSave)}</div>
      ${loading}${none ? '<p>' + esc(Object.values(plans)[0]?.notes?.[0] || '没有可派的队伍，收队后再同步。') + '</p>' : ''}
      <small class="mrHint">${modeNote} · 同一浏览器会话内缓存结果，点右上角「重新计算」可刷新</small>
    `
    const teams =
      plan && (j?.result || j?.previous || plan.schedule?.followMode === 'continued')
        ? ordinaryTeams(plan, key)
        : ''
    $('#mrAverages').innerHTML = table
    $('#mrParties').innerHTML = teams
  }
  function ordinaryTeams(plan, key) {
    const s = MinePlans.summary(plan)
    if (!s || !plan.rows?.length) return ''
    const rows = plan.rows.map((x, i) => ({ ...x, ...s.rows?.[i] }))
    const first = rows.filter((x) => !x.tentative),
      later = rows.filter((x) => x.tentative)
    const starts = first[0]?.startMin
    const title = first.length
      ? (starts > 0.01 ? caveTime(s, starts) + ' 后派' : '现在可派') + ' · ' + first.length + ' 队'
      : '收队刷新后再派'
    const status =
      s.followMode === 'continued'
        ? '沿用今天的预留队'
        : s.followMode === 'replanned'
          ? '已按原目标重排 · ' + esc(s.followReason || '队伍有变')
          : ''
    const teamLoot = (x) =>
      '平均至尊 ' +
      fmt(x.geodes?.[4], 3) +
      ' · 传说 ' +
      fmt(x.geodes?.[3], 2) +
      ' · 糖果 ' +
      fmt(x.candy, 1) +
      ' · 碎片 ' +
      fmt(x.shards, 0)
    let html =
      brief(title, b('重新计算', 'mineAgain', 'chip')) +
      (status ? '<small class="mrHint">' + status + '</small>' : '') +
      '<div class="mrSub">' +
      MinePlans.names[key] +
      (extra.caves.timeSave ? ' · 省时间模式' : ' · 奖励最大化') +
      ' · 预计派 ' +
      fmt(s.count, 1) +
      ' 趟 · ' +
      spanTime(s.minutes) +
      '　' +
      teamLoot(s) +
      ' · 晶洞 Ⅲ / Ⅱ / Ⅰ　' +
      [2, 1, 0].map((i) => fmt(s.geodes?.[i], 1)).join(' / ') +
      '</div>'
    html +=
      '<div class="mrTeams">' +
      first
        .map((x) => {
          const passText = x.mean < x.floor ? '首层未过' : '预计通过 ' + fmt(x.mean, 0) + ' 层'
          return lineup(
            x.team,
            x.bay +
              1 +
              ' 号 · ' +
              B.caveName(x.theme) +
              ' · ' +
              x.floor +
              ' 层出发 → ' +
              passText,
            caveTime(s, x.startMin + x.minutes) + ' 预计返回 · ' + teamLoot(x),
            false,
            x,
          )
        })
        .join('') +
      '</div>'
    if (later.length)
      html += `<details class="details"><summary>后续预留 ${later.length} 队 · 刷新后同步确认</summary>${later
        .map((x, i) =>
          lineup(
            x.team,
            '预留 ' +
              (i + 1) +
              ' · ' +
              (x.themes || [])
                .slice(0, 2)
                .map((y) => B.caveName(y.theme) + ' ' + pct(y.p, 0))
                .join(' / '),
            teamLoot(x),
            false,
            x,
          ),
        )
        .join('')}</details>`
    return html
  }
  function changeMine(key, replan = false) {
    const j = B.daily('caves', extra.caves)
    const old = MinePlans.get(S.info)
    const targetKey = key || activeMineKey(j?.result?.plans) || 'both'
    const next = j?.result?.plans?.[targetKey]
    if (!replan && !next?.rows?.length) return
    const wasContinued =
      old?.key &&
      old.key !== 'premium' &&
      old.key !== targetKey &&
      j?.result?.plans?.[old.key]?.schedule?.followMode === 'continued'
    MinePlans.set(S.info, targetKey, extra.caves.loan, replan ? null : next?.schedule?.follow, extra.caves.timeSave)
    if (replan || wasContinued) {
      if (j) B.stop(j.key)
      const fresh = B.daily('caves', extra.caves)
      if (!replan && fresh && j?.result?.plans) fresh.previous = j.result.plans
    }
    sheet(true)
    flash((replan ? '正在重新计算 · ' : '已切换至 · ') + MinePlans.names[targetKey])
  }
  const star = (n) =>
    b(
      ic('star', 20),
      'star:' + n,
      'round ' + (pinned.includes(n) ? 'marked' : ''),
      pinned.includes(n) ? '取消关注' : '关注',
    )
  function entry(n, sub = '', right = '', act = 'mon:' + n, shiny = false) {
    return b(
      sprite(n, 54, shiny) +
        '<span class="rowWords"><strong>' +
        name(n) +
        '</strong><small>' +
        esc(sub) +
        '</small></span>' +
        right +
        ic('next', 14),
      act,
      'row',
    )
  }
  let raidJob
  function raidDraft(target) {
    raidJob?.terminate()
    const r = tideRaids.find((x) => x.megaId === target)
    const title = name(target) + ' · 第 ' + r.chapter + ' 章'
    modal(title, '<p>正在比较出场次序…</p>')
    const w = (raidJob = new Worker('work/raid.js'))
    function finish(text) {
      w.terminate()
      if (raidJob === w && pop.open) modal(title, text)
    }
    w.onerror = () => finish('<p>计算未完成，请刷新重试。</p>')
    w.onmessage = ({ data: x }) => {
      if (x.error) return finish('<p>' + esc(x.error) + '</p>')
      const info =
        (x.own ? '我的 Box' : '满练普通形态') + ' · ' + x.wins + '/' + x.n + ' 胜 · ' + pct(x.wins / x.n)
      const set = {
        title,
        subtitle: info,
        time: Date.now(),
        chapter: true,
        sim: { scene: 'raid', raidTarget: target, raidShiny: false },
        rawTeam: x.team,
        units: x.team.map((m) => ({
          id: m.id,
          shiny: m.shiny,
          label: 'Lv.' + m.level + ' · ' + m.rank + '阶',
          extra: m.i != null ? '#' + (m.i + 1) : '',
        })),
      }
      finish('<p>' + esc(r.placeZh) + '</p>' + teamCard(set))
    }
    w.postMessage({ target, box: S.box, night: S.clock.night })
  }
  const raidRating = (n) => window.Rankings?.raidScore(n)
  function dailyOpponents(compact = false) {
    const all = Object.keys(region)
      .slice(0, 6)
      .map((k) => {
        const n = Number(S.raid[k])
        return { k, n, score: n && get(n) ? raidRating(n) : null }
      })
    const best = all
      .filter((x) => x.score && !S.draw.done?.[x.k])
      .sort((a, b) => b.score.score - a.score.score)[0]
    if (!all.some((x) => get(x.n)))
      return (
        '<div class="raNone">' +
        SnapshotTools.art('raid', 38) +
        '<div><b>今日对手待同步</b><small>在游戏里打开团战后同步 Box</small></div>' +
        b('同步', 'sync', 'chip') +
        '</div>'
      )
    return `<div class="raGrid ${compact ? 'raSmall' : ''}">${all
      .map((x) => {
        const { k, n, score } = x,
          done = S.draw.done?.[k],
          got = S.shiny.has(n),
          picked = S.draw.reg === k,
          first = !S.draw.reg && S.draw.first === k,
          reroll = S.draw.reroll === k,
          from = !picked && S.draw.from === k
        if (!get(n)) return '<div class="raEntry raWait"><small>' + esc(region[k]) + '</small>待公布</div>'
        const value = score ? fmt(HandbookRatings.grade(score.score), 1) : '暂无评分',
          title = score?.id && score.id !== n ? name(score.id) + ' ' + value : value,
          badge = done
            ? '已完成'
            : picked
              ? S.draw.from
                ? '已重抽'
                : '已抽取'
              : first
                ? '首抽落点'
                : reroll
                  ? '重抽落点'
                  : from
                    ? '原抽取'
                    : got
                      ? '已收集'
                      : x === best
                        ? '最高分'
                        : '',
          cls = picked
            ? 'drawn'
            : first
              ? 'drawn pending'
              : reroll
                ? 'reroll'
                : done
                  ? 'complete'
                  : from
                    ? 'abandoned'
                    : best === x
                      ? 'highest'
                      : ''
        return b(
          `<div class="raArea">${esc(region[k])} <em>${badge}</em></div>${sprite(n, compact ? 46 : 73, true)}<div class="raText"><strong>${esc(name(n))}</strong>${compact ? '' : types(n)}<div class="raScore">${esc(title)}${compact || !score ? '' : '<small>第 ' + score.rank + ' 名</small>'}</div>${compact ? '' : '<small>' + (got ? '✓ 异色已收集' : '异色未收集') + '</small>'}</div>`,
          score ? 'score:' + score.id : 'mon:' + n,
          'raEntry ' + cls,
          name(n) + ' · ' + title,
        )
      })
      .join('')}</div>`
  }
  function raidHome() {
    return (
      '<section class="raHome"><div class="raTop"><strong>' +
      ic('medal', 17) +
      ' 每日团战</strong>' +
      headAction('next', '综合评分', 'go:raid') +
      '</div>' +
      dailyOpponents(true) +
      '</section>'
    )
  }

  function raids() {
    const slots = B.times(),
      list = slots.flatMap((s) => s.raids.map((r) => ({ ...r, at: s.at })))
    const picked = weekFilter ? list.filter((r) => r.megaId === weekFilter) : list
    const curKey = S.draw.reg || S.draw.first,
      nextKey = S.draw.reroll,
      fromKey = S.draw.from,
      curMon = curKey ? Number(S.raid[curKey]) : 0,
      nextMon = nextKey ? Number(S.raid[nextKey]) : 0,
      nextGot = !!(nextMon && S.shiny.has(nextMon))
    const nextBadge = nextKey
      ? `<span class="pill ${nextGot ? 'raWarnPill' : 'raNextPill'}">再抽必落 → ${esc(region[nextKey])}${nextGot ? '（已收集）' : ''}</span>`
      : ''
    const drawPills =
      S.draw.reg && fromKey
        ? pill(region[S.draw.reg] + '已重抽（原' + region[fromKey] + '）')
        : S.draw.reg
          ? pill(region[S.draw.reg] + (S.draw.done?.[S.draw.reg] ? '已完成' : '已抽取')) +
            (nextBadge ? ' ' + nextBadge : '')
          : S.draw.first
            ? pill('首抽 → ' + region[S.draw.first]) + (nextBadge ? ' ' + nextBadge : '')
            : pill('每日轮换')
    let verdict = '',
      verdictCls = ''
    if (curKey && nextKey && get(curMon) && get(nextMon)) {
      const curGot = S.shiny.has(curMon),
        curSc = raidRating(curMon)?.score ?? -1,
        nextRating = raidRating(nextMon),
        nextSc = nextRating?.score ?? -1
      if (!curGot && nextGot) {
        verdict = `再随机一次会跳去已收集的${region[nextKey]}（${name(nextMon)}）且不可退回，建议保留${region[curKey]}`
        verdictCls = 'warn'
      } else if (curGot && !nextGot) {
        verdict = `当前${region[curKey]}异色已收集，再随机一次必落未收集的${region[nextKey]}（${name(nextMon)}），建议重抽`
        verdictCls = 'good'
      } else if (nextSc > curSc) {
        const nextTitle =
          nextRating?.id && nextRating.id !== nextMon
            ? `${name(nextMon)} → ${name(nextRating.id)} ${fmt(HandbookRatings.grade(nextSc), 1)} 分`
            : name(nextMon)
        verdict = `再随机一次必落更高分的${region[nextKey]}（${nextTitle}），${curGot && nextGot ? '两区均已收集' : '建议重抽'}`
        verdictCls = curGot && nextGot ? '' : 'good'
      } else {
        verdict = `再随机一次会落到较低分的${region[nextKey]}（${name(nextMon)}）且不可退回，建议保留${region[curKey]}`
        verdictCls = 'warn'
      }
    } else if (S.draw.reg && fromKey) {
      verdict = `已使用今日重抽机会：原${region[fromKey]}已作废，当前锁定${region[S.draw.reg]}`
    }
    let prev = ''
    return (
      header('每日团战') +
      '<div class="page">' +
      brief('今日异色', '<span class="raPills">' + drawPills + '</span>') +
      dailyOpponents() +
      `<div class="raFoot"><small class="raHint">按进化链与超级形态中的最高分显示${nextKey || (!S.draw.reg && S.draw.first) ? ' · 落点为预读结果' : ''}</small>${verdict ? `<small class="raVerdict ${verdictCls}">${esc(verdict)}</small>` : ''}</div>` +
      brief('章节团战', pill('本地时间 · 还需满足天气')) +
      '<div class="raBosses" role="group" aria-label="筛选章节团战首领">' +
      `<button type="button" data-do="weekBoss:0" aria-pressed="${!weekFilter}"><span class="raAllIcon">${ic('cal', 22)}</span><strong>全部</strong><small>${list.length} 场</small></button>` +
      tideRaids
        .map(
          (r) =>
            `<button type="button" data-do="weekBoss:${r.megaId}" aria-pressed="${weekFilter === r.megaId}" title="${esc(r.nameZh)} · 第 ${r.chapter} 章">${sprite(r.megaId, 46)}<strong>${esc(r.nameZh.replace(/^超级/, ''))}</strong><small>第 ${r.chapter} 章</small></button>`,
        )
        .join('') +
      '</div>' +
      (picked
        .map((r) => {
          const date = new Date(r.at).toLocaleDateString('zh-CN', {
              month: 'long',
              day: 'numeric',
              weekday: 'short',
            }),
            head = prev === date ? '' : brief(date)
          prev = date
          return (
            head +
            `<button class="row" data-do="raidDraft:${r.megaId}"><strong>${hm(r.at)}</strong>${sprite(r.megaId, 52)}<span class="rowWords"><strong>${r.nameZh}</strong><small>第 ${r.chapter} 章 · ${r.placeZh}</small></span>${raidRating(r.megaId) ? '<b class="raWeekScore">' + fmt(HandbookRatings.grade(raidRating(r.megaId).score), 1) + ' 分</b>' : ''}${r.at <= Date.now() ? pill('本时段', true) : ''}${ic('link', 15)}</button>`
          )
        })
        .join('') || '<p>近七天没有符合条件的团战</p>') +
      '</div>'
    )
  }
  function nursery() {
    return (
      header('培育屋', toolboxAction(), 'nursery', '孵异色 · 极速冲级 · 挂机搭配') +
      '<div class="page"><div id="nurseryPlan"></div></div>'
    )
  }
  function libraryHead(title, icon, extra = '') {
    return `<div class="libHead"><h1>${ic(icon, 25)}${title}</h1>${extra}</div><label class="lookup">${ic('find', 20)}<input type="search" id="term" autocomplete="off" placeholder="${mode === 'kit' ? '找工具' : '搜名字、编号、属性、地点或招式'}" value="${esc(term)}"></label>`
  }
  const toggle = (arr, k) => (arr.includes(k) ? arr.filter((n) => n !== k) : [...arr, k])
  const padNum = (n) => '#' + String(n).padStart(3, '0')
  const addBtn = (n) =>
    b(
      chosen.includes(n) ? '✓' : '＋',
      'add:' + n,
      'plus ' + (chosen.includes(n) ? 'on' : ''),
      (chosen.includes(n) ? '移出自选 ' : '加入自选 ') + name(n),
    )
  function searchRows(q, filter = () => true) {
    const result = []
    for (const m of D.dex)
      if (filter(m)) {
        const hit = match(m, q)
        if (!q || hit) result.push({ m, hit, p: !q || hit === 'exact' ? 0 : hit === 'name' ? 1 : 2 })
      }
    return result.sort((a, b) => a.p - b.p)
  }
  function dexRowsList() {
    const { missing, normal, coverage } = DexGuide.progress()
    if ((dexFilter === 'normal' && !coverage.normalKnown) || (dexFilter === 'shiny' && !coverage.known))
      return { blocked: true, list: [], missing, normal, coverage }
    const list = searchRows(
      normalize(term),
      (m) =>
        (!area || area === m.region) &&
        (dexFilter === 'normal'
          ? normal.has(m.id)
          : dexFilter === 'shiny'
            ? missing.has(m.id)
            : dexFilter === 'star'
              ? pinned.includes(m.id)
              : true),
    )
    return { blocked: false, list, missing, normal, coverage }
  }
  function syncDexSelection() {
    if (panel !== 'mon') return
    const { blocked, list } = dexRowsList()
    if (!blocked && list.length && !list.some(({ m }) => m.id === id)) {
      id = list[0].m.id
    }
    shade = dexFilter === 'shiny'
  }
  function dexTiles() {
    const { blocked, list } = dexRowsList()
    const countEl = $('#dxShownCount')
    if (countEl) countEl.textContent = blocked ? '待同步' : list.length + ' 种'
    if (blocked)
      return (
        '<div class="dxRead"><p>同步存档后可按缺失状态筛选该类图鉴</p>' +
        b(ic('sync', 15) + ' 同步完整图鉴', 'sync', 'primary') +
        '</div>'
      )
    return (
      list
        .map(({ m, hit, p }) => {
          const mark = S.shiny.has(m.id)
            ? '<i class="dxMark is-shiny" title="已登记异色">✦</i>'
            : S.normal.has(m.id)
              ? '<i class="dxMark is-got" title="已登记普通">✓</i>'
              : ''
          return `<div class="tile dexTile ${id === m.id && panel === 'mon' ? 'selected' : ''}">${b(`<span class="tileTop"><span>${padNum(m.num)}</span>${mark}</span>${sprite(m.id, 48, dexFilter === 'shiny')}<strong>${esc(name(m.id))}</strong><small>${p === 2 ? '<span class="dxHit">' + esc(hit) + '</span>' : types(m.id)}</small>`, 'mon:' + m.id, 'species')}${addBtn(m.id)}</div>`
        })
        .join('') || '<p class="dxEmptyTile">没有匹配的精灵</p>'
    )
  }
  function dexMain() {
    const { missing, normal, coverage, list, blocked } = dexRowsList()
    const inArea = (pred) => D.dex.filter((m) => (!area || area === m.region) && pred(m)).length
    const scopes = [
      ['all', '全部', inArea(() => true)],
      ['normal', '缺普通', coverage.normalKnown ? inArea((m) => normal.has(m.id)) : null],
      ['shiny', '缺异色', coverage.known ? inArea((m) => missing.has(m.id)) : null],
      ['star', '关注', inArea((m) => pinned.includes(m.id))],
    ]
    return (
      `<div class="dxLibBar">` +
      `<div class="dxLibTop">` +
      `<div class="dxLibTitle"><h1>精灵图鉴</h1><span id="dxShownCount" class="dxCount">${blocked ? '待同步' : list.length + ' 种'}</span></div>` +
      b(esc(region[area] || '全部地区') + ic('down', 13), 'dexOrigin', 'dxOrigin', '精灵所属地区') +
      b(ic('map', 15) + '补全计划', 'go:route', 'chip dxMobileOnly') +
      `</div>` +
      `<label class="lookup dxLookup">${ic('find', 16)}<input type="search" id="term" autocomplete="off" placeholder="搜名称、编号、属性、地点或招式" value="${esc(term)}"></label>` +
      `<div class="dxScopes" role="group" aria-label="图鉴状态筛选">${scopes
        .map(([k, label, cnt]) =>
          b(
            label + (cnt != null ? ` <small>${cnt}</small>` : ''),
            'dexFilter:' + k,
            dexFilter === k ? 'on' : '',
          ),
        )
        .join('')}</div>` +
      `</div>` +
      '<div class="tiles dxGrid" id="tiles">' +
      dexTiles() +
      '</div>'
    )
  }
  const routeSlots = ['', '早晨', '白天', '早晨 / 白天', '夜间', '早晨 / 夜间', '白天 / 夜间', '全天']
  let fieldJob
  // Full imports are attached immediately after Book.commit. Wait until
  // that transaction finishes before requesting a local calculation.
  async function loadField() {
    const info = S.info
    await Promise.resolve()
    if (panel !== 'route' || !info || info !== S.info || !SnapshotTools.ready?.() || fieldJob?.info === info) return
    const job = fieldJob = { info }
    try {
      job.value = await SnapshotTools.field()
    } catch {
      job.value = { message: '未能读取队伍，请重新同步完整存档。' }
    }
    if (panel === 'route' && job === fieldJob && info === S.info) sheet(true)
  }
  function routeData() {
    const forecast = fieldJob?.info === S.info ? fieldJob?.value : null
    const at = Date.now()
    const { missing, normal, coverage } = DexGuide.progress()
    const custom = routeMode === 'custom'
    const focus = routeMode === 'track'
    const shiny = custom ? customShiny : routeMode !== 'normal'
    const known = focus || custom || (shiny ? coverage.known : coverage.normalKnown)
    const targets = focus ? [routeFocus] : custom ? chosen.filter(n => !routeDone.includes(n))
      : known ? shiny ? missing : normal : shiny ? coverage.pool : coverage.normalPool
    const regions = coverage.regions.map(r => ({
      key: r.key, name: region[r.key], open: r.open,
      complete: forecast?.complete?.includes(r.key) ?? (coverage.normalKnown && !r.normalMissing.length),
    }))
    const result = DexRoutes.fieldPlan({
      table: D.field, chapters: D.chapters, regions, targets, shiny,
      unlocked: S.info?.chapter, area: routeArea, chapter: routeChapter, forecast, at,
    })
    const track = focus ? DexRoutes.trackWild(forecast?.wild, result.maps, routeFocus, routeChapter) : null
    if (track) track.buffs = result.buffs
    return { ...result, custom, shiny, known, regions, forecast, focus, track, complete: !focus && !custom && known && !targets.size }
  }
  function routeTime(hours) {
    if (hours == null) return '暂无法估算'
    if (hours < 1) return Math.max(1, Math.ceil(hours * 60)) + ' 分钟'
    if (hours < 24) return fmt(hours, 1) + ' 小时'
    return fmt(hours / 24, 1) + ' 天'
  }
  const mapTitle = m => m.region + ' ' + String(m.mapNo).padStart(2, '0') + ' · ' + m.title
  const routeEstimate = m => m.phases ? routeTime(m.hours) : fmt(m.laps, 0) + ' 轮'
  function fieldOdds(m, buffs, checked, boost) {
    const parts = []
    if (m.baseOdds !== 1) {
      parts.push((checked ? '当前野闪率' : '未计树果') + ' 1/' + m.odds)
      if (m.baseOdds === 1024) parts.push('当地普图 ×2')
      else if (buffs.shiny) parts.push('基础 1/2048')
      if (buffs.shiny) parts.push('星桃果 ×2')
      else if (checked) parts.push('星桃果未生效')
    }
    const capture = boost || buffs.capture?.mult
    if (capture) parts.push((capture === 1.5 ? '金蔓莓果' : '蔓莓果') + '捕获率 ×' + capture)
    if (buffs.rare) parts.push(({ 'cheri-berry': '仅普通', 'bluk-berry': '少见权重 ×2', 'nanab-berry': '稀有权重 ×2' })[buffs.rare.key])
    if (buffs.dex) parts.push('当地未登记权重 ×3')
    if (Object.keys(buffs).length) parts.push('默认续果')
    return parts.join(' · ') || '按基础捕获率'
  }
  function fieldSpeed(m) {
    const slow = m.items.at(-1)
    const chance = -Math.expm1(-slow.rate) * 100
    const first = m.first && m.items.length > 1 ? '<b>抓到首种约 ' + routeTime(m.first) + '</b> · ' : ''
    if (m.hours == null) return first + '未模拟到可捕获' + esc(name(slow.id)) + '的胜场，请检查队伍。'
    const odds = chance < 0.01 ? '低于 0.01%' : '约 ' + fmt(chance, 2) + '%'
    const pace = m.phases.map((p, i) => ['早', '昼', '夜'][i] + ' ' + Math.round(p.seconds) + ' 秒').join(' / ')
    return first + '24 小时内抓到' + (m.items.length > 1 ? '最难补的' : '') + esc(name(slow.id)) + '概率' + odds +
      '<div>队伍每轮用时约 ' + pace + '</div>'
  }
  function dexPicker(title, action, selected, rows) {
    const buttons = rows.map(([key, label, count]) =>
      b(esc(label) + (count == null ? '' : '<small>' + count + ' 种</small>'),
        action + ':' + key, key === selected ? 'on' : '')).join('')
    modal(title, '<div class="dxPicker ' + action + '">' + buttons + '</div>')
  }
  function wildPicker() {
    const ids = new Set(D.field.flat().map(row => row[0]))
    modal('单只追闪', '<input id="dxFindWild" placeholder="输入精灵名称或编号" aria-label="搜索追闪目标" autocomplete="off"><div class="dxWildList"></div>')
    const input = $('#dxFindWild')
    input.oninput = () => {
      const rows = searchRows(normalize(input.value), m => ids.has(m.id))
      $('.dxWildList').innerHTML = rows.map(({ m }) =>
        b(sprite(m.id, 34, true) + '<span>' + esc(name(m.id)) + '<small>' + padNum(m.num) + '</small></span>',
          'wildTarget:' + m.id)).join('') || '<p>没有匹配的常驻野外精灵。</p>'
    }
    input.oninput()
    input.focus()
  }
  function wildSteps(hit) {
    const before = hit.before ? '先完成 ' + fmt(hit.before, 0) + ' 次普通野遇，再' : '直接'
    return before + '从第 ' + hit.ch + ' 章开头刷到本章第 ' + hit.slot + ' 次野遇。'
  }
  function wildStage(hit) {
    return hit.chance < 1 ? '进化阶段随机，目标形态约占 ' + fmt(100 * hit.chance, 1) + '%。' : ''
  }
  const wildCondition = hit => hit.boost ? '需提前用' + (hit.boost === 1.5 ? '金蔓莓果' : '蔓莓果') : '捕获判定通过'
  function wildAlternative(track) {
    if (!track?.earlier) return ''
    const alt = track.pick
    return alt ? '保持当前捕获倍率，最早第 ' + fmt(alt.count, 0) + ' 次有机会。' +
      mapTitle(alt.map) + ' · ' + routeSlots[alt.slots] + '。' + wildSteps(alt) + wildStage(alt) :
      '按当前捕获倍率，预览范围内暂无通过捕获判定的机会。'
  }
  function wildView(track, pending) {
    const pick = track?.earlier || track?.pick
    const target = esc(name(routeFocus))
    const first = track?.first
    return `<section class="dxHunt">
      <div class="dxHuntHead">${sprite(routeFocus, 50, true)}<div><small>单只追闪</small><strong>${target}</strong></div>
        ${b('换目标', 'wildPicker', 'chip')}${b(ic('close', 16), 'routeKind:shiny', 'quiet', '退出追闪')}</div>
      ${pick ? `<div class="dxHuntGoal"><b>第 ${fmt(pick.count, 0)} 次野遇</b><span>${wildCondition(pick)}</span></div>
        <strong>${esc(mapTitle(pick.map))} · ${routeSlots[pick.slots]}</strong>
        <p>${wildSteps(pick)}${wildStage(pick)}</p>
        <small>${fieldOdds(pick.map, track.buffs, true, pick.boost)}</small>`
        : `<p>${pending ? '正在核对野遇顺序…' : !track ? '同步完整存档后可查看下一次野闪和目标出现的机会。' :
          '当前范围内，接下来 ' + fmt(track.horizon, 0) + ' 次野遇未找到能直接通过捕获判定的刷点。'}</p>`}
      ${first && !first.passes && first.count !== pick?.count
        ? '<p>第 ' + fmt(first.count, 0) + ' 次就可能遇到异色' + target + '，但按当前倍率无法通过捕获判定。</p>' : ''}
      ${track?.earlier ? '<p class="dxEarlier">' + esc(wildAlternative(track)) + '</p>' : ''}
      ${track ? `<div class="dxHuntFoot"><small>从同步后的下一次普通野遇开始计数，换图前请打完当前野战。仍需战胜并尝试捕获。</small>
        ${b('同步核对', 'sync', 'chip')}</div>
        <details><summary>哪些情况会影响结果？</summary><small>按常驻遭遇池推演，已启用的树果默认续用。天气、特殊事件、换果、战败重来或跳过野怪都可能改变结果。预读存在游戏进度重置或封号风险。</small></details>` : ''}
    </section>`
  }
  function routeView() {
    const { plans, maps, other, custom, shiny, known, regions, complete, forecast, buffs, focus, track } = routeData()
    const timed = !!forecast?.rows
    const pending = !forecast && SnapshotTools.ready?.()
    const kind = shiny ? '异色' : '普通'
    const modes = [['shiny', '异色'], ['normal', '普通'], ['track', '单只追闪'], ['custom', '自选 ' + chosen.length]]
    const tabs = (options, value, action, label) =>
      '<div class="dxChoices" role="group" aria-label="' + label + '">' +
      options.map(([k, t]) => `<button type="button" data-do="${action}:${k}" aria-pressed="${k === value}">${esc(t)}</button>`).join('') + '</div>'
    const selected = maps.find(m => m.ch === routeChapter)
    const target = ({ id: n, slots }) =>
      '<div class="dxTarget">' +
      (custom ? b(routeDone.includes(n) ? '✓' : '', 'check:' + n, 'tick ' + (routeDone.includes(n) ? 'on' : ''), '勾选 ' + name(n)) : '') +
      b(sprite(n, 36, shiny) + '<span>' + esc(name(n)) + (slots && slots !== 7 ? '<small>' + routeSlots[slots] + '</small>' : '') + '</span>',
        'mon:' + n + (shiny ? ':shiny' : ':normal'), 'dxTargetName') +
      (shiny && !focus && !custom ? b(ic('shine', 15), 'wildTarget:' + n, 'dxAim', '追闪' + name(n)) : '') +
      (custom ? b(ic('close', 13), 'add:' + n, 'quiet', '移出 ' + name(n)) : '') + '</div>'
    function card(m, index) {
      const ids = m.items.map(t => t.id)
      const unpicked = ids.filter(n => !chosen.includes(n))
      const preview = custom ? ids.length : mobile() ? 4 : shiny ? 5 : 6
      const count = (known && !custom && !focus ? (m.total > ids.length ? '补' : '缺') : '') + kind + ' ' + ids.length + ' 种'
      const total = m.total > ids.length ? '另有 ' + (m.total - ids.length) + ' 种在其他地图更容易抓' : ''
      const next = shiny && forecast?.wild?.next?.[m.odds]
      const pick = custom ? '' : unpicked.length
        ? b('＋ 加入自选', 'pickMap:' + unpicked.join(','), 'dxPick')
        : '<span class="dxPicked">✓ 已加入自选</span>'
      return `<details class="dxLap" ${index === 0 ? 'open' : ''}>
        <summary>
          <span class="dxIndex">${String(index + 1).padStart(2, '0')}</span>
          <span class="dxLapName"><small>${focus ? '常规挂机备选' : index ? '接着刷' : '优先反复刷'} · 第 ${m.ch} 章</small><strong>${esc(mapTitle(m))}</strong></span>
          <span class="dxLapCount">${ic(shiny ? 'shine' : 'catch', 16)}${count}</span>
          <span class="dxLapTime"><small>${timed ? '刷齐概率 50%' : '基础轮数参考'}</small><strong>${pending ? '推演中…' : routeEstimate(m)}</strong></span>${ic('down', 17)}
        </summary>
        <div class="dxLapBody">
          <div class="dxLapInfo"><span>${pending ? '正在核对队伍和树果…' : fieldOdds(m, buffs, !!forecast?.buffs)}</span>${pick}</div>
          ${next ? `<div class="dxNext">${ic('shine', 15)}本图下一次野闪 · 第 ${fmt(next, 0)} 次野遇 <small>任意种类</small></div>` : ''}
          ${timed ? `<div class="dxSpeed">${fieldSpeed(m)}</div>` : ''}
          ${total ? `<div class="dxMapTotal">${total}${b('只刷本图 ' + m.total + ' 种' + ic('next', 12), 'routeMap:' + m.ch, 'quiet')}</div>` : ''}
          <div class="dxTargets">${m.items.slice(0, preview).map(target).join('')}</div>
          ${ids.length > preview ? `<details class="dxMoreTargets"><summary>其余 ${ids.length - preview} 种 ${ic('down', 14)}</summary>
            <div class="dxTargets">${m.items.slice(preview).map(target).join('')}</div></details>` : ''}
        </div></details>`
    }
    const side = b(ic('dex', 15) + '找精灵', 'dexLibrary', 'chip dxMobileOnly') +
      (plans.length ? b(ic('copy', 15) + '复制', 'copyroute', 'chip dxCopyBtn') : '')
    const empty = complete
      ? (shiny ? '六区异色加成池已全部集齐。' : '六区普通图鉴已全部集齐。')
      : custom && !chosen.length ? '点精灵旁的「＋」添加自选目标。'
      : custom && chosen.length === routeDone.length ? '自选目标已全部勾选。'
      : !maps.length ? '当前地区还没有可刷的地图。'
      : '这里没有待补的常驻野外目标。可切换地图，或回图鉴补全查看其他途径。'
    const extra = (title, ids) => ids.length
      ? `<h3 class="dxOtherTitle">${title} · ${ids.length}</h3><div class="dxTargets">${ids.map(id => target({ id })).join('')}</div>` : ''
    return header('补全计划', side, 'map') +
      `<div class="page dxRoutePage">
        ${festivalCard(true)}
        ${buffs?.rare?.key === 'cheri-berry' ? '<p class="berry42">樱子果生效中 · 常驻野遇只会出现常见精灵，其他稀有度目标请换果后重新同步。</p>' : ''}
        <div class="dxPlanTools">
          ${tabs(modes, routeMode, 'routeKind', '补全目标')}
          ${custom && chosen.length ? b((customShiny ? '刷异色' : '刷普通') + ic('sync', 14), 'dexCustom', 'dxSelect', '切换自选捕获类型') : ''}
          ${custom && chosen.length ? b('清空自选', 'clear', 'quiet') : ''}
        </div>
        <div class="dxMapTools">
          ${tabs([['', '全部'], ...regions.map(r => [r.key, r.name])], routeArea, 'routeArea', '刷图地区')}
          ${b((selected ? esc(mapTitle(selected)) : '全部地图') + ic('down', 14), 'dexMaps', 'dxSelect dxMap')}
        </div>
        ${focus ? wildView(track, pending) : ''}
        ${!known ? '<div class="dxPreview">当前为示例，' + b('同步 Box', 'sync', 'quiet') + ' 后只显示你还缺的目标。</div>' : ''}
        ${known && !pending && !timed && plans.length ? '<div class="dxPreview">' + esc(forecast?.message || '同步完整存档后自动估时，当前轮数未计队伍和树果。') + b('同步', 'sync', 'quiet') + '</div>' : ''}
        <details class="dxEstimate" ${plans.length ? '' : 'hidden'}><summary>${plans.length} 条路线 · ${timed ? '当前队伍离线挂机' : pending ? '正在用当前队伍推演' : '按整章通关估算'} · 怎么算的？ ${ic('down', 13)}</summary>
          ${timed ? `<p>队伍为 ${forecast.team.map(id => esc(name(id))).join('、')}。每图早、昼、夜各模拟 ${forecast.samples} 次，离线每步 1.12 秒，计入战败重试，假设每场野战胜利后花 3 步尝试捕获。各图均从现在起单独连续刷，1 天按 24 小时算。</p>` : '<p>轮数假设每轮打赢全部野怪并尝试捕获，按早、昼、夜时长加权。缺少完整队伍时不换算天数。</p>'}
          <p>每种目标的预计捕获数来自野战胜场数 × 出现概率 × 捕获率${shiny ? ' × 野闪率。基础野闪率 1/2048，当地普通图鉴集齐 ×2，星桃果有效时再 ×2。蔓莓果只提高捕获率' : ''}。按早晨 8–10 点、白天 10–20 点、夜间 20–次日 8 点分段${timed ? '，假设同步时启用的树果用完就续，不检查库存' : ''}。</p>
          <p>用泊松分布估算每种至少抓到一次的概率，再相乘。刷齐指整组都抓到的概率达到 50%，仍有一半可能要更久。下一次野闪按同步后的普通野遇次数计算，种类随刷点变化。每种只分配到${timed ? '未来 24 小时' : '每轮'}捕获机会最高的地图，按可补种数排序。只算常驻野怪，不计特殊天气、轮换、群战、进化和队伍升级。</p>
        </details>
        ${plans.map(card).join('') || '<p class="dxNothing">' + empty + '</p>'}
        ${custom ? extra(routeArea || routeChapter ? '当前地图范围外或需其他途径' : '需其他途径或尚未解锁', other) + extra('已勾选 · 仅本机', routeDone) : ''}
      </div>`
  }
  let wishRankPick = null,
    wishModalRank = null
  function shortWishCell(item) {
    const meta = Live.wishGiftMeta?.(item, name)
    if (!meta) return { rare: false, icon: '', label: '', val: '' }
    if (item.key === 'egg')
      return { rare: true, icon: item.id ? sprite(item.id, 20, true) : '', label: '✦ ' + meta.label, val: '×1' }
    if (item.key === 'geode') return { rare: true, icon: '', label: '✦ ' + meta.label, val: '×1' }
    if (item.key === 'levels')
      return { rare: false, icon: '', label: '寄放宠升级', val: item.n >= 100 ? '全满' : '+' + item.n + '级' }
    if (item.key === 'hatch') return { rare: false, icon: '', label: '在孵蛋秒孵', val: '全部' }
    if (item.key === 'exp-candy-big') return { rare: false, icon: '', label: '经验糖 BIG', val: '×' + item.n }
    if (item.key === 'golden-razz-berry') return { rare: false, icon: '', label: '金蔓莓果', val: '×' + item.n }
    if (item.key === 'money')
      return {
        rare: false,
        icon: '',
        label: '金币',
        val: (item.n % 10000 === 0 ? item.n / 10000 + '万' : item.n.toLocaleString('zh-CN')) + '₽',
      }
    return { rare: false, icon: '', label: meta.label, val: '×' + item.n }
  }
  function wishPrepNote(draws, r) {
    const d0 = draws[0].byRank[r]
    const p = S.info?.nursery
    if (d0.key === 'levels') {
      if (p) {
        const unmaxed = (p.trainees || []).filter((t) => (t.level || 0) < 100).length
        const cap = p.slots || 4
        return unmaxed < cap
          ? ['is-warn', `准备：先在培育屋放满 ${cap} 只未满级精灵（当前 ${unmaxed}/${cap}）`]
          : ['is-ok', `就绪：已寄放 ${unmaxed}/${cap} 只未满级精灵，可直接许愿`]
      }
      return ['is-warn', '准备：许愿前先在培育屋放满未满级寄放精灵']
    }
    if (d0.key === 'hatch') {
      if (p) {
        const occ = p.occupied ?? 0,
          cap = p.eggs || 4
        return occ < cap
          ? ['is-warn', `准备：先把蛋槽凑满 ${cap} 颗在孵蛋（当前 ${occ}/${cap}）`]
          : ['is-ok', `就绪：蛋槽已满 ${occ}/${cap} 颗，可直接秒孵`]
      }
      return ['is-warn', '准备：许愿前先把培育屋蛋槽填满']
    }
    if (d0.key === 'egg') return ['is-rare', '直接出异色蛋，无需调整培育屋槽位']
    const upEgg = [4, 5].find((hi) => hi > r && draws[0].byRank[hi]?.key === 'egg')
    if (upEgg != null)
      return [
        'is-rare',
        `提示：先升到 R${upEgg} 再许愿，本次可变为 ✦ ${Live.wishGiftMeta(draws[0].byRank[upEgg], name).label}`,
      ]
    const upGeode =
      d0.key !== 'geode' ? [1, 2, 3, 4, 5].find((hi) => hi > r && draws[0].byRank[hi]?.key === 'geode') : undefined
    if (upGeode != null)
      return [
        'is-rare',
        `提示：先升到 R${upGeode} 再许愿，本次可变为 ✦ ${Live.wishGiftMeta(draws[0].byRank[upGeode], name).label}`,
      ]
    return ['is-ok', '无需调整培育屋槽位，可直接领取']
  }
  function wishPoolHtml(rank, actPrefix) {
    const r = Number.isInteger(rank) && rank >= 0 && rank <= 5 ? rank : S.wish?.rank ?? 5
    const report = S.info?.wishReport
    const underground = report
      ? report.underground
      : !S.box || (S.box.underground?.slots || 0) > 0 || (S.info?.chapter || 100) >= 14
    const pool = Live.wishPool(r, { underground, mega: true })
    const resetBj = Live.wishResetBj?.(S.info?.tick) || '北京时间 07:00'
    const rankTabs = buttons(
      [0, 1, 2, 3, 4, 5].map((n) => [n, 'R' + n + (S.wish?.knownRank && S.wish.rank === n ? '★' : '')]),
      r,
      actPrefix,
    )
    let forecastHtml = ''
    if (report?.draws?.length) {
      const d0 = report.draws[0].byRank[r]
      const m0 = Live.wishGiftMeta(d0, name)
      const isOwnRank = !S.wish?.knownRank || r === S.wish.rank
      const badge = (isOwnRank ? '' : 'R' + r + ' · ') + (S.wish?.done ? '下次预测' : '本次预测')
      const leadPic = d0.key === 'egg' && d0.id ? sprite(d0.id, 32, true) : ''
      const [prepTone, prepText] = wishPrepNote(report.draws, r)
      const ahead = report.draws
        .slice(1, 7)
        .map((row, idx) => {
          const cell = shortWishCell(row.byRank[r])
          return `<div class="wishAheadCell ${cell.rare ? 'is-rare' : ''}"><small>第${idx + 2}次</small><b>${cell.icon}${esc(cell.label)}</b><span>${esc(cell.val)}</span></div>`
        })
        .join('')
      forecastHtml =
        `<div class="wishPlan">` +
        `<div class="wishLead ${m0.rare ? 'is-rare' : ''}"><span class="wishBadge">${esc(badge)}</span><b>${leadPic}${m0.rare ? '✦ ' : ''}${esc(m0.label)}</b><strong>${esc(m0.amountText)}</strong></div>` +
        `<div class="wishPrep ${prepTone}">${esc(prepText)}</div>` +
        (ahead ? `<div class="wishAhead">${ahead}</div>` : '') +
        `</div>`
    } else {
      forecastHtml = `<div class="wishEmpty"><span>同步完整存档后可直接查看每次许愿结果</span>${b('同步', Site.publicPage ? 'sync' : 'localSync', 'chip')}</div>`
    }
    const activeRows = pool.active
      .map(
        (g) =>
          `<div class="wishRow ${g.rare ? 'is-rare' : ''}"><b>${g.rare ? '✦ ' : ''}${esc(g.label)}</b><span>${esc(g.amountText)}</span><strong>${g.pct}%</strong></div>`,
      )
      .join('')
    const lockedRows = pool.locked
      .map(
        (g) =>
          `<div class="wishRow is-locked"><b>${esc(g.label)}</b><span>${esc(g.amountText)}</span><strong>${esc(g.reason)}</strong></div>`,
      )
      .join('')
    return (
      `<div class="wishBox">` +
      `<div class="wishTags"><span>0 占槽 · 放盒生效</span><span>${esc(resetBj)} 刷新</span>${report ? '' : '<span class="is-warn">许愿前先塞满寄放与蛋槽</span>'}</div>` +
      rankTabs +
      forecastHtml +
      `<div class="wishList">${activeRows}${lockedRows}</div>` +
      `</div>`
    )
  }
  function showWishModal(rank) {
    const explicit = Number.isInteger(rank) && rank >= 0 && rank <= 5
    wishModalRank = explicit ? rank : null
    const r = explicit ? rank : S.wish?.rank ?? 5
    const status = S.wish
      ? S.info
        ? S.wish.done
          ? '✓ 今日已领'
          : '今日可许愿'
        : 'R' + r + ' 奖池'
      : 'R0–R5 奖池'
    modal(
      '基拉祈心愿 · ' + status,
      wishPoolHtml(r, 'wishModalRank') + `<div class="wishFoot">${b('去培育屋', 'go:nursery', 'chip')}</div>`,
      'wishDialog',
    )
  }
  function profile() {
    const m = get(id),
      t = S.targets.find((t) => t.id === id),
      l = m.legendInfo
    if (!m) return header('图鉴') + '<p>暂无资料</p>'
    const branches = new Map(Live.evolutionComparison(m, get, S).map(row => [row.id, row]))
    const comparison = id => {
      const row = branches.get(id)
      if (!row) return ''
      const marks = [row.normal && '普通已登记', row.shiny && '异色已登记'].filter(Boolean)
      const sign = n => (n > 0 ? '+' : '') + n
      return '<span class="evolution42"><b>' + prop[row.best[0]] + ' ' + sign(row.best[1]) + '</b>' +
        (row.loss ? '<em>' + prop[row.loss[0]] + ' ' + row.loss[1] + '</em>' : '') +
        '<span>总值 ' + sign(row.total) + '</span><span>' + (marks.join(' · ') || (S.box ? '未登记' : '待同步')) + '</span></span>'
    }
    const evoRow = (o, before) =>
      `<div class="dxEvoItem">${b(
        sprite(o.id, branches.has(o.id) ? 56 : 40, shade) +
          '<span class="rowWords"><strong>' +
          esc(name(o.id)) +
          '</strong><small>' +
          esc((before ? '前身 · ' : '进化 · ') + o.cond) +
          '</small>' + comparison(o.id) + '</span>' +
          types(o.id) +
          ic('next', 14),
        'mon:' + o.id,
        'row dxEvoRow',
      )}${
        o.itemSource?.first?.zh
          ? '<details class="dxItemWhere"><summary>进化道具来源</summary><p>' +
            esc(o.itemSource.first.zh) +
            '</p></details>'
          : ''
      }</div>`
    const inRoute = chosen.includes(id)
    const movesList = m.learn401 || m.topMoves || []
    return (
      header(
        name(id),
        (mode !== 'dex' ? headAction('dex', '全图鉴', 'dexBrowse:' + id) : '') + star(id),
        '',
        padNum(m.num) + ' · ' + (region[m.region] || '形态'),
      ) +
      '<div class="page dxProfile">' +
      `<div class="dxHero">${b(
        sprite(id, 64, shade),
        'shade',
        'dxAvatar ' + (shade ? 'is-shiny' : ''),
        '点击切换普通与异色立绘',
      )}<div class="dxHeroMeta"><div class="dxHeroTop"><b>${types(id)}</b><small>${esc(m.nameEn || '')}</small></div><div class="dxHeroPills">${pill(S.normal.has(id) ? '✓ 普通已登记' : '普通未登记', S.normal.has(id))}${pill(S.shiny.has(id) ? '✦ 异色已登记' : '异色未登记', S.shiny.has(id))}</div></div>${b(
        (shade ? '✦ 异色' : '普通') + ' · 切换',
        'shade',
        'chip dxShadeBtn ' + (shade ? 'on' : ''),
      )}</div>` +
      `<div class="dxActions">${D.field?.some(rows => rows.some(([n]) => n === id)) ? b(ic('shine', 14) + '追闪这只', 'wildTarget:' + id, 'primary') : ''}${t ? b(ic('shine', 14) + '挑战配队', 'fight:' + id + ':' + (t.normalReady ? 7 : t.elite ? t.next : 6), 'primary') : ''}${b(
        (inRoute ? '✓ 已在自选' : '＋ 加入自选'),
        'add:' + id,
        'chip ' + (inRoute ? 'on' : ''),
      )}${chosen.length ? b('查看自选 (' + chosen.length + ')', 'go:route:custom', 'chip') : ''}${b(
        ic('grow', 14) + '算培养',
        'budget:' + id,
        'chip',
      )}</div>` +
      ratingHint(id) +
      (id === 385
        ? brief('每日心愿', pill(S.wish?.done ? '今日已领' : '每日 1 次', !!S.wish && !S.wish.done)) +
          wishPoolHtml(wishRankPick ?? S.wish?.rank ?? 5, 'wishMonRank')
        : '') +
      (l
        ? brief('获取条件') +
          `<div class="dxCard dxLegendCard"><div><b>${esc(l.place)}</b>${l.env ? `<span class="pill">${esc(l.env)}</span>` : ''}</div><p>${esc(l.cond)}</p></div>`
        : '') +
      (m.habitats.length
        ? brief('出没地点', pill(m.habitats.length + ' 处')) +
          `<div class="dxCard dxSpots">${m.habitats.map((t) => '<div class="dxSpot">' + ic('pin', 14) + '<span>' + esc(t) + '</span></div>').join('')}</div>`
        : '') +
      (m.evoFrom || m.evoTo.length
        ? brief(branches.size ? '进化分支 · 种族值变化' : '进化链') +
          '<div class="dxCard dxEvos">' +
          (m.evoFrom ? evoRow(m.evoFrom, true) : '') +
          m.evoTo.map((o) => evoRow(o, false)).join('') +
          '</div>'
        : '') +
      brief('种族值', pill('合计 ' + m.bst)) +
      '<div class="dxCard dxStats">' +
      Object.entries(m.stats)
        .map(
          ([k, v]) =>
            `<div class="dxStat"><span>${prop[k]}</span><i style="--w:${Math.min(100, Math.round((v / 200) * 100))}%"></i><b>${v}</b></div>`,
        )
        .join('') +
      '</div>' +
      brief('升级招式', pill(movesList.length + ' 招 · 威力 / 命中')) +
      '<div class="dxCard dxMoves">' +
      (movesList
        .map((x) => {
          const tColor = Object.values(D.meta.types).find((t) => t.zh === x.typeZh)?.color || '#5890a6'
          return `<div class="dxMove"><span class="dxMoveLv">Lv.${x.lv}</span><strong>${esc(x.nameZh)}</strong>${x.typeZh ? `<i class="type" style="--t:${tColor}">${esc(x.typeZh)}</i>` : '<span></span>'}<b>${x.power || '—'}<small> / ${x.acc || '—'}</small></b></div>`
        })
        .join('') || '<p class="dxNothing">暂无招式记录</p>') +
      '</div>' +
      '</div>'
    )
  }

  function ratingHint(n, mode = 'overall') {
    const entry = HandbookRatings.formScore(n)
    if (!entry) return ''
    const score = entry.scores[mode]
    if (!Number.isFinite(score)) return ''
    const rec = HandbookRatings.recommendation(n, mode)
    const flavor = { atk: '辣', spa: '涩', spe: '甜', def: '酸', spd: '苦' }
    const up = (k, x) => '<span class="pmUp">' + flavor[k] + ' · ' + prop[k] + ' +' + x + '%</span>'
    const label = {
      overall: '综合',
      bosses: '神兽',
      biomes: '地下',
      candy: '工厂',
      tower: '对战塔',
      league: '联盟',
    }[mode]
    const pair = rec
      ? (rec.second ? up(rec.up, rec.split[0]) + up(rec.second, rec.split[1]) : up(rec.up, 20)) +
        '<span class="pmDown">' +
        prop[rec.down] +
        ' −20%</span>'
      : '中性口味'
    return (
      '<div class="pmRate"><b>' +
      label +
      ' ' +
      HandbookRatings.grade(score, mode).toFixed(1) +
      '</b>' +
      pair +
      headAction('medal', '看评分', 'score:' + n) +
      '</div>'
    )
  }
  const legendTool = ['go:legends', '神兽追闪', 'star', '闪光 异色 神兽目标 捕获路线 培养 补抓']
  const teamTools = [
    ['nav:ranks', '精灵评分', navIcons.ranks, '属性榜 潜力 排行榜 scorer'],
    ['nav:swap', '交换推荐', navIcons.swap, '我想换 交换 异色 换入 进化链'],
    ['go:arena', '自选试阵', 'bolt', '自选配队 自选配对 胜率测试 模拟 试算 阵容 禁招 试阵'],
    ['go:day', '今日清单', 'cal', '每日 日常'],
    ['go:saved', '队伍夹', 'save', '保存 阵容'],
    ['go:box', '我的 Box', 'box', '存档 导入 同步'],
    ['nav:catch', '神兽对战', navIcons.catch, '精英 异色 闪光 胜率 用时 配队'],
    ['go:league', '精英联盟', 'medal', '连续战 首通 宝石 联盟配队'],
    ['nav:dex', '图鉴补全', navIcons.dex, '路线 进化 招式'],
    ['nav:grow', '培养计划', 'grow', '评分 预算 宝石'],
  ]
  const dailyTools = [
    ['go:caves', '地下通道', 'gem', '挖矿 晶洞 已派队伍 通关层数 历史 记录 派遣 复盘'],
    ['go:bloc', '方块首领', 'medal', '口味'],
    ['go:candy', '糖果工厂', 'bolt', '属性'],
    ['go:tower', '对战塔', 'tower', '爬塔'],
  ]
  const toolsList = [
    ...teamTools,
    ...dailyTools,
    ['go:nursery', '培育屋 · 孵蛋与冲级', 'grow', '孵蛋预览 产蛋 生蛋 异色 蛋 离线 经验 冲级 升级 辅助 糖果 晶洞'],
    ['go:weekly', '每周备战', 'shine', '阿尔宙斯 世界首领 护盾 周二 传说超级团体战 每周团战 三相'],
    ['go:raid', '每日团战', 'cal', '超级 章节 每日'],
    ...SnapshotTools.list().map(([k, [, title, desc]]) => [
      'go:' + k,
      title,
      ({ idle: 'moon', taste: 'box', stones: 'gem', rest: 'catch', offers: 'list' })[k] || 'star',
      desc + ' ' + ({ idle: '挂机 地图 队伍 练级 经验糖果 异色 闪光 金币 离线 在线 收益', taste: '口味 方块', rest: '离线 当前神兽挑战 盖欧卡 定点 投球 抓到 球数 时间 序列', casino: '游戏厅 转轴' }[k] || ''),
    ]),
    ['go:updates', '版本更新', 'flag', '更新公告 版本公告 更新日志 攻略更新 新功能 1.2.0 1.1.0 0.6.42'],
    legendTool,
  ]
  const toolIcon = (action, icon, size) =>
    SnapshotTools.art(action.split(':')[1], size) || ic(icon, size)
  function toolGrid(q) {
    const rows = toolsList.filter(([, t, , hint]) => (t + hint).toLowerCase().includes(q))
    return rows.map(([k, t, i]) => b('<i>' + toolIcon(k, i, 19) + '</i>' + t, k, 'tool')).join('') || '<p>未找到工具</p>'
  }
  function kitGrid(q) {
    if (q) return '<div class="toolGrid">' + toolGrid(q) + '</div>'
    const group = (label, rows, extraClass = '') =>
      brief(label) +
      `<div class="toolGrid${extraClass ? ' ' + extraClass : ''}">` +
      rows
        .map(([k, t, i, desc]) =>
          b('<i>' + toolIcon(k, i, 22) + '</i><strong>' + t + '</strong>' + ic('next', 16), k, 'tool'),
        )
        .join('') +
      '</div>'
    return (
      group('每日配队', dailyTools, 'dailyTools') +
      brief('更多玩法') +
      quickTools() +
      group('图鉴与队伍', [legendTool, ...teamTools]) +
      group('版本公告', [['go:updates', '版本更新', 'flag']])
    )
  }
  function kitMain() {
    return libraryHead('工具箱', 'kit') + '<div id="tiles">' + kitGrid(normalize(term)) + '</div>'
  }
  function boxRows() {
    const q = normalize(boxQuery)
    return (
      S.members
        .map((m, i) => ({ ...m, i }))
        .filter((m) => get(m.id) && (!q || match(get(m.id), q)))
        .map((m) =>
          entry(
            m.id,
            lineStats(m),
            m.away ? pill('外出') : types(m.id),
            'budget:' + m.id + ':' + m.i,
            m.shiny,
          ),
        )
        .join('') || '<p>无匹配成员</p>'
    )
  }
  function boxPanel() {
    return (
      header(
        '我的 Box',
        (Site.publicPage ? headAction('sync', window.handbookReader?.outdated ? '更新助手' : '同步助手', 'getUpdate') : '') +
          headAction('upload', '导入存档', 'file'),
      ) +
      '<div class="page">' +
      band(
        S.members.length + ' 只',
        '本机阵容',
        S.info
          ? '游戏存档 · ' + new Date(S.info.tick).toLocaleString('zh-CN')
          : S.box
            ? '精简 Box'
            : '尚未导入',
        b(ic('sync') + ' 同步', 'sync', 'primary'),
      ) +
      '<div class="inline">' +
      pill(esc(read('live', null)?.source || '本地') + ' · 手动同步') +
      (read('live', null)?.checked ? '<small>上次同步 ' + new Date(read('live', null).checked).toLocaleString('zh-CN') + '</small>' : '') +
      buildLabel() +
      (S.box ? b('挂机推荐', 'go:idle', 'chip') : '') +
      (S.box ? b('导出 Box', 'download', 'chip') + b('清除 Box', 'clearSnapshot', 'bare') : '') +
      (document.documentElement.dataset.tideBridge ? b('同步本机默认用户', 'localSync', 'chip') : '') +
      '</div>' +
      (S.box
        ? '<label class="lookup">' +
          ic('find') +
          '<input type="search" id="boxQuery" placeholder="在 Box 中查找" value="' +
          esc(boxQuery) +
          '"></label><div id="boxRows">' +
          boxRows() +
          '</div>'
        : '') +
      '</div>'
    )
  }
  function searchHTML(q) {
    const tools = toolGrid(q),
      results = q ? searchRows(q).slice(0, 45) : []
    return (
      (tools.startsWith('<p>') ? '' : '<div class="toolGrid">' + tools + '</div>') +
      (q
        ? results
            .map(({ m, p, hit }) =>
              entry(
                m.id,
                p === 2 ? hit : '#' + m.num + ' · ' + (m.habitats[0] || m.legendInfo?.place || m.nameEn),
                types(m.id),
              ),
            )
            .join('') || (tools.startsWith('<p>') ? '<p>换个关键词试试</p>' : '')
        : '')
    )
  }
  function search() {
    modal(
      '快速查找',
      '<label class="lookup">' +
        ic('find') +
        '<input id="query" type="search" autocomplete="off" placeholder="搜精灵、招式、地点或工具"></label><div id="results">' +
        searchHTML('') +
        '</div>',
      'searchDialog',
    )
    $('#query').focus()
  }
  const leftViews = { map: mapBody, catch: catchMain, dex: dexMain, kit: kitMain }
  const caveRankSessions = new Map()
  function caveRankKey(modeName = caveRankMode, loanMode = caveRankLoan) {
    if (modeName === 'dex') return 'dex-max-150'
    if (!S.box) return ''
    return ['box', B.versionOf(), loanMode, S.left?.caves === 0 ? 'reset' : 'live'].join(':')
  }
  function clearBoxCaveRanks() {
    for (const [k, sess] of caveRankSessions) {
      if (k.startsWith('box:')) {
        sess.worker?.terminate()
        sess.worker = null
        caveRankSessions.delete(k)
      }
    }
  }
  function stopCaveRankSession(key = caveRankKey()) {
    const sess = caveRankSessions.get(key)
    if (!sess || sess.state !== 'running') return
    sess.worker?.terminate()
    sess.worker = null
    sess.state = 'stopped'
    sess.label = '计算已暂停（已完成 ' + sess.doneCount + ' / ' + sess.total + ' 洞），点「重新计算」可重跑'
    if (panel === 'caves' && caveTab === 'ranks') drawCaveRanks()
  }
  function startCaveRankSession(force = false) {
    const fullDex = caveRankMode === 'dex'
    if (!fullDex && !S.box) return null
    const key = caveRankKey()
    const existing = caveRankSessions.get(key)
    if (existing && !force) return existing
    existing?.worker?.terminate()
    const total = Object.keys(caveNames).length
    const firstTheme = Object.keys(caveNames)[0]
    const sess = {
      key,
      fullDex,
      loan: caveRankLoan,
      state: 'running',
      progress: 1,
      doneCount: 0,
      total,
      activeTheme: firstTheme,
      label: '准备比较 12 个洞窟…',
      error: '',
      caves: new Map(),
      openThemes: existing?.openThemes || new Set(),
      worker: null,
    }
    caveRankSessions.set(key, sess)
    const worker = (sess.worker = new Worker('work/planner.js'))
    const syncView = (updatedTheme) => {
      if (panel === 'caves' && caveTab === 'ranks' && sess.key === caveRankKey()) {
        updateCaveRanksDOM(sess, updatedTheme)
      }
    }
    worker.onready = () => { if (sess.worker === worker) syncView() }
    worker.onerror = () => {
      if (sess.worker !== worker) return
      worker.terminate()
      sess.worker = null
      sess.state = 'error'
      sess.error = '计算程序加载失败，请点「重新计算」重试。'
      syncView()
    }
    worker.onmessage = ({ data }) => {
      if (sess.worker !== worker) return
      if (data.error) {
        worker.terminate()
        sess.worker = null
        sess.state = 'error'
        sess.error = data.error
        return syncView()
      }
      if (data.theme) sess.activeTheme = data.theme
      if (Number.isFinite(data.done)) sess.doneCount = data.done
      if (Number.isFinite(data.value)) sess.progress = Math.max(sess.progress, Math.min(100, data.value))
      if (data.label) sess.label = data.label
      if (data.partial) {
        sess.caves.set(data.partial.theme, data.partial)
        sess.doneCount = sess.caves.size
        const keys = Object.keys(caveNames)
        const nextIdx = keys.indexOf(data.partial.theme) + 1
        sess.activeTheme = keys[nextIdx] || ''
        syncView(data.partial.theme)
        return
      }
      if (data.result) {
        worker.terminate()
        sess.worker = null
        sess.state = 'done'
        sess.progress = 100
        sess.doneCount = total
        sess.activeTheme = ''
        sess.label = fullDex
          ? '全图鉴满练参考计算完成 · 每洞列出最强 10 支三人队与可达层数（未刷新页面前保留）'
          : '我的 Box 逐洞配队计算完成 · 每洞最多 20 队（未刷新页面前保留）'
        syncView()
        return
      }
      syncView()
    }
    worker.postMessage({
      box: fullDex ? null : S.box,
      info: fullDex ? null : S.info,
      all: true,
      opt: {
        mode: 'caves',
        kind: 'rank',
        theme: firstTheme,
        fullDex,
        limit: fullDex ? 10 : 20,
        deep: true,
        noUpgrades: true,
        useLoans: !fullDex && caveRankLoan !== 'own',
        fullLoans: false,
        reset: !fullDex && S.left?.caves === 0,
      },
    })
    return sess
  }
  function caveScoreText(sess, k) {
    const r = sess.caves.get(k)
    if (r) {
      const best = r.rows[0]
      return best
        ? ' · 均 ' +
            best.mean.toFixed(1) +
            ' 层 · 80% ' +
            best.lo +
            '–' +
            best.hi +
            ' 层 · 最高 ' +
            Math.max(...r.rows.map((x) => x.best)) +
            ' 层'
        : ' · 暂无可用阵容'
    }
    if (sess.state === 'running') return sess.activeTheme === k ? ' · 计算中…' : ' · 等待计算'
    if (sess.state === 'stopped') return ' · 已暂停'
    return ' · 待计算'
  }
  function caveDetailBody(r, fullDex) {
    const title = B.caveName(r.theme)
    if (!r.rows.length) return '<p class="note">' + esc(r.notes.join(' ') || '暂无符合限制的三人队伍。') + '</p>'
    return (
      '<p class="note">' +
      esc(r.notes.join(' ')) +
      '</p>' +
      r.rows
        .map((x, i) =>
          lineup(
            x.team,
            title + (fullDex ? ' · 满练参考 #' : ' #') + (i + 1) + ' · 平均 ' + x.mean.toFixed(1) + ' 层',
            '起层 ' +
              r.floor +
              ' · ' +
              x.n +
              ' 次模拟 · 中间 80% 在 ' +
              x.lo +
              '–' +
              x.hi +
              ' 层 · 样本最高 ' +
              x.best +
              ' 层',
            false,
            { ...x, theme: r.theme, floor: r.floor },
          ),
        )
        .join('')
    )
  }
  function caveRanksProgressHtml(sess) {
    if (sess.state === 'error') {
      return `<div class="empty">${esc(sess.error)}${b('重新计算', 'caveRankRerun', 'primary')}</div>`
    }
    if (sess.worker?.loading)
      return `<div class="waiting ugRankWait">等待程序下载完成 ${b('停止', 'caveRankStop', 'bare')}</div>`
    if (sess.state === 'running') {
      return `<div class="waiting ugRankWait" role="status"><div class="inline"><strong>正在计算逐洞配队 · 已完成 ${sess.doneCount} / ${sess.total} 洞（${sess.progress}%）</strong>${b('停止', 'caveRankStop', 'bare')}</div><progress max="100" value="${sess.progress}"></progress><small>${esc(sess.label)} · 切到其他标签或页面后结果自动保留</small></div>`
    }
    return `<div class="ugRankBanner"><span>${esc(sess.label)}</span>${b(ic('sync', 15) + ' 重新计算', 'caveRankRerun', 'chip')}</div>`
  }
  function updateCaveRanksDOM(sess, updatedTheme) {
    const host = $('#afterPage')
    if (!host) return
    const statusBox = host.querySelector('#caveRankStatus')
    if (statusBox) statusBox.innerHTML = caveRanksProgressHtml(sess)
    for (const k of Object.keys(caveNames)) {
      const node = host.querySelector('#rc-' + k)
      if (!node) continue
      const scoreEl = node.querySelector('.caveScore')
      if (scoreEl) scoreEl.textContent = caveScoreText(sess, k)
      if (updatedTheme === k && node.open && node.children.length <= 1 && sess.caves.has(k)) {
        node.insertAdjacentHTML('beforeend', caveDetailBody(sess.caves.get(k), sess.fullDex))
      }
    }
  }
  function drawCaveRanks() {
    const host = $('#afterPage')
    if (!host) return
    const modeTabs = buttons(
      [
        ['box', '我的 Box' + (S.box ? '（' + S.members.length + ' 只）' : '')],
        ['dex', '全图鉴满练参考'],
      ],
      caveRankMode,
      'caveRankMode',
      'ugSourceTabs',
    )
    const loanTabs =
      caveRankMode === 'box' && S.box
        ? buttons(
            [
              ['ready', '含可借好友'],
              ['own', '仅自有'],
            ],
            caveRankLoan,
            'caveRankLoan',
            'duScope',
          )
        : ''
    if (caveRankMode === 'box' && !S.box) {
      host.innerHTML =
        `<div class="ugRankTop">${modeTabs}</div>` +
        `<div class="duIntro">尚未导入自己的 Box，可先同步进度，或切换到上方「全图鉴满练参考」查看全服满练三人组能下到多少层。${b('切换到全图鉴满练参考', 'caveRankMode:dex', 'chip')}</div>` +
        emptyBox()
      return
    }
    const sess = startCaveRankSession(false)
    host.innerHTML =
      `<div class="ugRankTop">${modeTabs}<div class="ugRankRight">${loanTabs}${sess.state === 'running' ? b('重新计算', 'caveRankRerun', 'chip') : ''}</div></div>` +
      `<div id="caveRankStatus">${caveRanksProgressHtml(sess)}</div>` +
      Object.keys(caveNames)
        .map((k) => {
          const isOpen = sess.openThemes.has(k)
          const r = sess.caves.get(k)
          return (
            `<details class="rankCave" id="rc-${k}" ${isOpen ? 'open' : ''}><summary>` +
            B.caveName(k) +
            B.caveTags(k) +
            `<span class="caveScore">${esc(caveScoreText(sess, k))}</span></summary>` +
            (isOpen && r ? caveDetailBody(r, sess.fullDex) : '') +
            '</details>'
          )
        })
        .join('')
    for (const k of Object.keys(caveNames)) {
      const node = host.querySelector('#rc-' + k)
      if (!node) continue
      node.ontoggle = () => {
        if (node.open) {
          sess.openThemes.add(k)
          const r = sess.caves.get(k)
          if (r && node.children.length <= 1) {
            node.insertAdjacentHTML('beforeend', caveDetailBody(r, sess.fullDex))
          }
        } else {
          sess.openThemes.delete(k)
        }
      }
    }
  }
  function mountCaveRanks() {
    drawCaveRanks()
  }
  const ANNOUNCEMENTS = [
    {
      ver: '1.2.0',
      tag: '当前版本',
      sub: '规则基线 0.6.42',
      title: '地下换洞、精英联盟与六区活动',
      intro:
        '核对空位和碎片再决定是否换洞。精英联盟可看整轮胜率，方块首领和糖果工厂可按当前可用成员选队。',
      items: [
        [
          '适配游戏 0.6.42',
          '新增二十万训练家活动领取进度与进化分支对比。更新交换地区判断、培育屋锁定和跨区树果。新版进度文件可直接导入手册。',
        ],
        [
          '自选试阵',
          '支持从我的 Box 自由组队，或从任意推荐队伍一键带入试阵；可随时调整站位、开关禁招、切换口味或模拟满练，估算神兽对战、每周备战、糖果工厂、方块首领、地下通道与每日团战六大场景的胜率及耗时。',
        ],
        [
          '地下通道 · 逐洞配队与派遣复盘',
          '新增 12 个主题洞窟的逐洞三人模拟，支持切换「我的 Box」与「全图鉴满练参考」，可中途暂停并在未刷新页面前自动保留已算完结果；新增「已派队伍」复盘历史到达层数。',
        ],
        [
          '培育屋 · 孵蛋与冲级一体化',
          '整合异色孵蛋概率、孵化槽位规划、寄放极速冲级预计耗时以及双辅助位加成搭配推荐。',
        ],
        [
          '图鉴补全与六区异色加成',
          '新增关都至卡洛斯六大地区异色加成阶段规划，支持按进化、交换、孵蛋、地图、团体战、神兽等获取方式筛选补图路线。',
        ],
        [
          '910 形态实战评分与数据校准',
          '核对 0.6.42 图鉴面板与等级招式规则，保留神兽、地下通道、对战塔、糖果工厂四项实战评分与推荐口味，联动培养材料预算。',
        ],
        [
          '日常与更多玩法升级',
          '方块首领支持读取同步日历或手选首领与口味；糖果工厂提供免培养首推队及下一档培养方案；对战塔新增奖励预览与爬塔用料核算；神兽对战支持省时队与高胜率队对比及首通宝石智能排序；宝可方块新增属性筛选、完成标记与两种停手方案；游戏城新增两条五线代币路线。',
        ],
      ],
      links: [
        ['自选试阵', 'go:arena'],
        ['逐洞配队', 'go:caveRanks'],
        ['培育屋', 'go:nursery'],
        ['图鉴补全', 'nav:dex'],
        ['精灵评分', 'nav:ranks'],
        ['宝可方块', 'go:taste'],
      ],
    },
    {
      ver: '1.1.0',
      tag: '架构与图库',
      sub: '同步助手分离',
      title: '全形态双色精灵图与网页独立化',
      intro: '配队引擎与攻略界面全部迁入网页本地运行，普通攻略更新只需刷新页面，无需重复安装扩展。',
      items: [
        [
          '1,820 张普通与异色精灵图实装',
          '覆盖全部 910 个图鉴形态的普通与异色像素图标，在图鉴、排行榜、配队卡片与每周备战中全面支持双态展示。',
        ],
        [
          '网页端与 Box 同步助手解耦',
          'Chrome / Edge 同步助手精简为仅在手动点击时读取游戏进度与检查助手版本；原始存档只留在当前浏览器内存中计算，不向服务器上传。',
        ],
        [
          '每周备战专页上线',
          '集中整合周二传说超级团体战、阿尔宙斯三相及世界首领各护盾阶段的针对性配队与阶段提示。',
        ],
      ],
      links: [
        ['每周备战', 'go:weekly'],
        ['我的 Box', 'go:box'],
      ],
    },
    {
      ver: '1.0.0',
      tag: '首发上线',
      sub: '龙猫来了 · 冒险手册',
      title: '今日攻略、神兽六档配队与市场交换',
      intro: '无需导入存档即可查图鉴、评分与神兽满练样本；同步 Box 后即可使用个人配队与日常规划。',
      items: [
        [
          '今日攻略与日常一键配队',
          '打开即看当日待办清单与每日超级团体战倒计时，支持一键计算日常推荐阵容并将常用队伍收藏至队伍夹。',
        ],
        [
          '神兽六档配队与交换工具箱',
          '上线 75 个神兽目标的精英五档与异色挑战配队、市场交换推荐，以及超级石收藏、已挂订单匹配时间等存档工具。',
        ],
      ],
      links: [
        ['今日攻略', 'go:day'],
        ['神兽对战', 'nav:catch'],
        ['交换推荐', 'nav:swap'],
      ],
    },
  ]
  function updatesPage() {
    const version = document.querySelector('meta[name="handbook-version"]')?.content || ANNOUNCEMENTS[0].ver
    return (
      '<div class="page upPage">' +
      '<section class="upBanner">' +
      '<div class="upBannerMain">' +
      '<div class="upMeta">' +
      pill('手册 v' + esc(version), true) +
      pill('游戏规则 0.6.42') +
      buildLabel() +
      '</div>' +
      '<h3>龙猫来了 · 中文版本更新公告</h3>' +
      '<p>日常攻略、评分榜与配队算法随网页实时更新，直接刷新页面即可生效；仅在同步助手提示有新版时才需覆盖解压插件。</p>' +
      '</div>' +
      '<div class="upBannerActions">' +
      b(ic('box', 16) + ' 我的 Box', 'go:box', 'chip') +
      b(ic('sync', 16) + ' 同步进度', 'sync', 'primary') +
      '</div>' +
      '</section>' +
      ANNOUNCEMENTS.map(
        (rel, idx) =>
          `<article class="upCard ${idx === 0 ? 'latest' : ''}">` +
          '<header class="upHead">' +
          `<div class="upVer"><strong>v${esc(rel.ver)}</strong><span class="upBadge ${idx === 0 ? 'now' : ''}">${esc(rel.tag)}</span><small>${esc(rel.sub)}</small></div>` +
          `<h3>${esc(rel.title)}</h3>` +
          `<p class="upIntro">${esc(rel.intro)}</p>` +
          '</header>' +
          '<ul class="upList">' +
          rel.items
            .map(([head, body]) => `<li><strong>${esc(head)}</strong><span>${esc(body)}</span></li>`)
            .join('') +
          '</ul>' +
          (rel.links?.length
            ? '<div class="upLinks"><small>直达功能：</small>' +
              rel.links.map(([label, act]) => b(label + ' ' + ic('next', 13), act, 'chip')).join('') +
              '</div>'
            : '') +
          '</article>',
      ).join('') +
      (Site.publicPage
        ? ''
        : '<details class="upMaint" id="upMaint"><summary>本机维护 · 上游规则对账</summary><div class="upMaintBody" id="upMaintBody"></div></details>') +
      '</div>'
    )
  }
  function mountUpdates() {
    if (Site.publicPage) return
    const box = $('#upMaint'),
      host = $('#upMaintBody')
    if (!box || !host) return
    const req = async (path, head = '') => {
      const r = await fetch('/upstream' + path, {
        method: 'POST',
        headers: { 'X-Tide': 'updates', 'X-Revision': head },
      })
      if (!r.ok) throw Error()
      return r.json()
    }
    async function run(path, head) {
      host.innerHTML = '<p class="note">正在核对上游规则模块…</p>'
      try {
        if (head) {
          const r = await req(path, head)
          host.textContent =
            r?.answer || (r?.state === 'running' ? '正在本机只读核验…' : '未完成核验，请重试')
          if (r?.state === 'running') setTimeout(() => host.isConnected && run('/status', head), 3000)
          return
        }
        const r = await req(path)
        const mods = r.modules?.length ? '涉及模块：' + esc(r.modules.join(' · ')) : '未检测到核心模块差异'
        host.innerHTML =
          '<label class="upCheck"><input type="checkbox" id="autoCheck" ' +
          (read('checkUpstream', true) ? 'checked' : '') +
          '> 自动检查上游规则变动</label><p><strong>' +
          (r.changed ? '上游参考库有新变动，可按模块做本机只读核验' : '当前已与参考规则基线一致') +
          '</strong></p><p class="note">' +
          mods +
          '</p>' +
          (r.changed ? '<button class="primary" type="button" id="checkLocal">在本机启动只读核验</button>' : '')
        host.querySelector('#autoCheck').onchange = (e) => save('checkUpstream', e.target.checked)
        if (r.changed) host.querySelector('#checkLocal').onclick = () => run('/review', r.head)
      } catch {
        host.textContent = '暂时无法连接上游检查，请稍后重试。'
      }
    }
    let loaded = false
    box.ontoggle = () => {
      if (box.open && !loaded) {
        loaded = true
        run('/check')
      }
    }
  }
  const panels = {
    legends: () => header('神兽追闪', headAction('shine', '神兽对战', 'nav:catch')) + '<div class="page lgPage" data-legends></div>',
    caveRanks: caveView,
    updates: () => header('版本更新', toolboxAction(), 'flag', '龙猫来了 · 中文更新公告') + updatesPage(),
    ...Object.fromEntries(
      SnapshotTools.list().map(([k, [, t]]) => [
        k,
        () => header(t, toolboxAction()) + SnapshotTools.panel(k),
      ]),
    ),
    weekly: () =>
      header('每周备战', Weekly.tabs(S, uiApi), 'shine') +
      Weekly.page(S, { ...uiApi, b, loadView, register: (...args) => clickRows.push(teamSet(...args)) - 1 }),
    ledger: catchMain,
    league: () => {
      const state = extra.league
      const rows = Live.earnRows(S.box, S.clock).filter(r => r.kind === 'league')
      const selected = rows.find(r => r.id === state.region) || rows.find(r => r.open && r.nextTier) || rows[0]
      state.region = selected.id
      state.tier ||= selected.nextTier || selected.best || 1
      const job = B.league(state.region, state.tier, state.scope, false, state.train)
      return header('精英联盟', savedAction() + toolboxAction(), 'medal') +
        '<div class="page">' + Duels.league({
          S, rows, state, job, region, stage, type, esc, b, emptyBox, loadView, lineup, name, cost,
        }) + '</div>'
    },
    ranks: () => toolPage('精灵评分', headAction('grow', '培养计划', 'nav:grow')),
    swap: () => toolPage('交换推荐', headAction('list', '已挂订单', 'go:offers')),
    review: caveView,

    day: today,
    raid: raids,
    nursery,
    mon: profile,
    grow: () => toolPage('培养计划', headAction('medal', '精灵评分', 'nav:ranks')),
    route: routeView,
    dexPlan: () =>
      header(
        '图鉴补全',
        b(ic('shine', 20) + '补全计划' + ic('arrow', 17), 'dexBrowse', 'headAction dxLaunch'),
        'dex',
        '六区进度 · 异色加成',
      ) + '<div class="page">' + festivalCard(true) + '<div data-dex-plan></div></div>',
    saved,
    arena: () =>
      header(
        '自选试阵',
        savedAction(plans.length) + toolboxAction(),
        'bolt',
        '调整站位、禁招和练度，模拟阵容胜率',
      ) +
      Arena.page(
        S,
        {
          ...uiApi,
          b,
          flash,
          register: (...args) => clickRows.push(teamSet(...args)) - 1,
        },
        plans,
      ),
    caves: caveView,
    box: boxPanel,
    candy: () => compactDaily('candy'),
    bloc: () => compactDaily('bloc'),
    tower: towerPage,
  }
  function readCalendar(retry = false) {
    const pending = B.loadBloc(retry)
    if (!S.blocLoading || S.blocFrom) return
    pending.then(() => {
      if (!S.blocLoading && (panel === 'bloc' || (panel === 'day' && mode === 'map'))) sheet(true)
    })
  }
  function showDownload() {
    const home = $('#mineDownload')
    if (home) home.textContent = downloads.background()
    const bar = $('#programDownload')
    if (!bar) return
    const state = downloads.status()
    bar.hidden = !state
    if (!state) return
    bar.querySelector('span').textContent = state.label + (state.failed ? '' : ' · ' + state.percent + '%')
    const meter = bar.querySelector('progress')
    meter.hidden = state.failed
    meter.value = state.percent
    bar.querySelector('button').hidden = !state.failed
  }
  if (downloads) downloads.onchange = showDownload
  function sheet(keep = false) {
    if (panel !== 'legends') window.Legends?.leave()
    if (!S.blocLoading && (panel === 'bloc' || (panel === 'day' && mode === 'map'))) readCalendar()
    if (panel === 'caveRanks') {
      panel = 'caves'
      caveTab = 'ranks'
    } else if (panel === 'review') {
      panel = 'caves'
      caveTab = 'review'
    }
    B.focusCaves(panel === 'caves')
    downloads?.focus(panel, caveTab)
    const y = keep ? $('.page')?.scrollTop : 0
    clickRows = []
    seenJob = null
    if (mode === 'kit' && panel === 'day') {
      mountMine(false)
      return
    }
    if (fieldJob && fieldJob.info !== S.info) fieldJob = null
    $('.sheet').innerHTML = panels[panel]()
    if (panel === 'route') loadField()
    if (panel === 'nursery')
      NurseryPlan.mount($('#nurseryPlan'), S, { ...uiApi, emptyBox, eggId: nurseryEgg })
    if (panel === 'dexPlan') DexGuide.mount($('[data-dex-plan]'), { ...uiApi, b }, dexPlanState)
    if (panel === 'legends') Legends.mount($('[data-legends]'), S, {
      ...uiApi, b, get, type, stage, region, cost,
      tryTeam(battle) {
        Arena.importLineup({
          title: name(battle.target) + ' · 神兽追闪',
          sim: { scene: 'hunt', target: battle.target, tier: battle.tier || 7 },
          rawTeam: battle.team,
        }, S)
        navigate('go', 'arena')
      },
    })
    if (panel === 'ledger') renderBoard(true, false, true)
    if (panel === 'ranks' || panel === 'grow')
      Rankings.mount($('#afterPage'), uiApi, { id: rankId || undefined, grow: panel === 'grow', member })
    if (panel === 'swap') {
      const page = $('#afterPage')
      Swaps.mount(page, uiApi)
      if (S.box && !S.info?.swap)
        page.insertAdjacentHTML(
          'afterbegin',
          '<div class="duIntro sw-old">需要完整进度才能核对交换限制和材料。' +
            b(Site.publicPage ? '同步 Box' : '同步本机 Box', 'localSync', 'primary') +
            '</div>',
        )
    }
    if (panel === 'caves' && caveTab === 'review' && S.info?.trips && $('#afterPage')) {
      Trips.mount($('#afterPage'), uiApi)
    }
    if (panel === 'caves' && caveTab === 'ranks') mountCaveRanks()
    if (panel === 'updates' && !Site.publicPage) mountUpdates()
    if (panel === 'caves' && caveTab === 'dispatch') mountAverages()
    mountMine(panel === 'caves' && caveTab === 'supreme')
    // A Chrome-backed daily route needs the same full save after manual sync.
    // Only this page's button opts into that source, never an import or a different tab.
    const syncButton = $('.syncBtn')
    const localMine =
      !Site.publicPage && panel === 'caves' && snap?.source === 'Chrome 本机' && islandBridge.premiumDay()
    if (syncButton && (localMine || syncButton.dataset.do === 'localSync')) {
      syncButton.dataset.do = localMine ? 'localSync' : 'sync'
      syncButton.querySelector('span').textContent = localMine ? '同步本机' : '同步'
      syncButton.title = localMine ? '同步本机默认用户的完整存档' : '同步 Box'
      syncButton.setAttribute('aria-label', syncButton.title)
    }
    if (SnapshotTools.registered(panel)) SnapshotTools.mount()
    if (downloads) {
      $('.sheetTitle')?.insertAdjacentHTML('afterend',
        '<div id="programDownload" hidden role="status"><span></span><progress aria-label="下载进度" max="100"></progress><button class="chip" hidden data-do="retryDownload">重新下载</button></div>')
      showDownload()
    }
    if (y && $('.page')) $('.page').scrollTop = y
  }
  let weeklyTimer
  const showsWeek = () => panel === 'weekly' || (mode === 'map' && panel === 'day')
  function updateWeeklyClock() {
    if (!document.hidden && showsWeek() && Date.now() >= Weekly.nextChange?.()) render(true, true)
  }
  document.addEventListener('visibilitychange', updateWeeklyClock)
  function render(keep = false, right = false) {
    const y = keep ? $('.library')?.scrollTop : 0,
      x = keep ? $('.page')?.scrollTop : 0
    const split = mode === 'dex' && panel !== 'dexPlan'
    wideView = read('readerWide' + mode, false)
    const kitOnly = mode === 'kit' && panel === 'day'
    root.className = [
      phoneSheet ? 'detailOpen' : '',
      split ? 'splitView' : '',
      wideView ? 'wideView' : '',
      kitOnly ? 'kitOnly' : '',
      mode === 'map' && panel === 'day' ? 'homeView' : '',
    ].join(' ')
    root.dataset.mode = mode
    root.dataset.panel = panel
    const left = split || kitOnly ? '<section class="left library">' + leftViews[mode]() + '</section>' : ''
    root.innerHTML = navBar() + '<main class="desk">' + left + '<section class="sheet"></section></main>'
    sheet()
    clearTimeout(weeklyTimer)
    if (showsWeek()) {
      const boundary = Weekly.nextChange?.()
      if (boundary) weeklyTimer = setTimeout(updateWeeklyClock, Math.max(0, boundary - Date.now()) + 20)
    }
    if (y && $('.library')) $('.library').scrollTop = y
    if (right && x && $('.page')) $('.page').scrollTop = x
    document.title =
      '龙猫来了 · 冒险手册 · ' +
      (panel === 'day' ? keys[mode] : ['mon', 'budget', 'target'].includes(panel) ? name(id) : roles[panel])
  }
  function tiles() {
    if ($('#tiles'))
      $('#tiles').innerHTML = {
        catch: () => '',
        dex: dexTiles,
        kit: () => kitGrid(normalize(term)),
      }[mode]()
  }
  function refresh() {
    B.invalidate()
    clearBoxCaveRanks()
    extra.caves.loan = MinePlans.get(S.info)?.loan || 'ready'
    extra.caves.timeSave = !!MinePlans.get(S.info)?.timeSave
    extra.caves.previewReset = false
    if (S.left.caves === 0) window.personalCaves?.forget()
    queueBatch = false
    radarStart = 0
    if (!S.box) filter = 'all'
    else if (panel === 'ledger' && !id) filter = S.targets.some((t) => !t.reg) ? 'missing' : 'all'
    extra.candy = {}
    extra.bloc = {}
    extra.league = { scope: 'ready' }
    render(true)
    radarScan()
  }
  function patchHomeBosses() {
    const host = $('#homeBosses')
    if (!host) return
    const board = duelBoard(true)
    if (S.box) {
      for (const t of board.rows) {
        if (!jobs.has(B.bossKey(t.id, 6, 'ready'))) B.boss(t.id, 6, 'ready', false, 0)
        if (!jobs.has(B.bossKey(t.id, 1, 'ready')))
          B.boss(t.id, Math.min(t.next || 5, 5), 'ready', false, -1)
      }
    }
    const body = host.querySelector('.duRows')
    if (body && body.children.length === board.rows.length) {
      const sum = host.querySelector('.duSummary')
      if (sum && S.box && sum.outerHTML !== board.summary) sum.outerHTML = board.summary
      for (const [i, t] of board.rows.entries()) {
        const current = body.children[i]
        const markup = board.row(t)
        if (current._last !== markup) {
          const tpl = document.createElement('template')
          tpl.innerHTML = markup
          const next = tpl.content.firstElementChild
          if (next) {
            next._last = markup
            current.replaceWith(next)
          }
        }
      }
      return
    }
    host.innerHTML = homeBosses()
  }
  function patchRadar() {
    const el = $('#radar')
    if (!el) return
    const html = radar()
    if (el._last !== html) {
      el._last = html
      el.innerHTML = html
    }
  }
  function patchTodayProgress() {
    const listEl = $('#activityList')
    if (!listEl || mode !== 'map' || panel !== 'day') return sheet(true)
    const tpl = document.createElement('template')
    tpl.innerHTML = today()
    const nextList = tpl.content.querySelector('#activityList')
    if (nextList && listEl.innerHTML !== nextList.innerHTML) listEl.innerHTML = nextList.innerHTML
    const btn = $('.dayHeading [data-do="batch"]'),
      nextBtn = tpl.content.querySelector('.dayHeading [data-do="batch"]')
    if (btn && nextBtn && btn.innerHTML !== nextBtn.innerHTML) btn.innerHTML = nextBtn.innerHTML
  }
  function scheduleHomeUpdate() {
    if (homeDelay) return
    const busy = [...jobs.values()].some(
      (x) => x.key.startsWith('boss-') && (x.worker || x.state === 'waiting'),
    )
    const flush = () => {
      homeDelay = null
      if (pointerDown) {
        homeDelay = setTimeout(flush, 120)
        return
      }
      patchHomeBosses()
      patchRadar()
    }
    homeDelay = setTimeout(flush, busy ? 280 : 50)
  }
  function radarScan() {
    clearTimeout(scanTimer)
    if (S.box && mode === 'map' && panel === 'day') {
      scanTimer = setTimeout(() => {
        if (!S.box || mode !== 'map' || panel !== 'day') return
        const list = S.targets.filter((t) => !t.reg)
        queueDuels(list.length ? list : S.targets.slice(0, 6), true)
        patchHomeBosses()
        patchRadar()
      }, 80)
    }
  }
  const gameLink =
    '<a href="https://pokecatch-online.app/" target="_blank" rel="noopener noreferrer">打开游戏</a>'
  function buildLabel() {
    const meta = k => document.querySelector('meta[name="handbook-' + k + '"]')?.content
    const build = meta('web')
    const reader = window.handbookReader
    const status = reader?.outdated ? ' · 助手有更新' : reader?.installed ? ' · 助手已连接' : ''
    return build ? '<small>网页 ' + esc(build) + status + '</small>' : ''
  }
  function connectBox() {
    const phone =
      /Android|iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent))
    const edge = navigator.userAgent.includes('Edg/')
    const address = edge ? 'edge://extensions' : 'chrome://extensions'
    const importButton = b('导入存档 JSON', 'file', phone ? 'primary' : 'chip')
    if (phone)
      return modal(
        '添加我的 Box',
        '<p>在手机上选择存档文件，或在电脑上用 Chrome / Edge 同步游戏。</p>' + importButton,
        'connectBox',
      )
    const reader = window.handbookReader
    const replacing = reader?.outdated || !reader?.installed
    modal(
      '同步我的 Box',
      `<div class="setupCard">
      <strong>同步助手 · Chrome / Edge</strong><div>${buildLabel()}</div>
      <p>存档只在本机处理。攻略更新后刷新网页即可。</p>
      <button class="primary" id="getCompanion">${reader?.outdated ? '下载新版助手' : replacing ? '下载同步助手' : '重新下载助手'}</button>
      </div><ol><li>解压 ZIP。已安装旧版的用户请覆盖原助手目录。</li>
      <li>打开 <code>${address}</code> <button class="chip" id="copyAddress">复制</button>，开启「开发者模式」。更新点「重新加载」，首次安装选「加载已解压的扩展程序」。</li>
      <li>在同一浏览器${gameLink}，刷新手册后点「同步」。</li></ol>
      <div class="setupAlt">已有存档文件？${importButton}</div>`,
      'connectBox',
    )
    const download = $('#getCompanion'),
      copyButton = $('#copyAddress')
    copyButton.onclick = async () => {
      try {
        await navigator.clipboard.writeText(address)
        copyButton.textContent = '已复制'
      } catch {
        copyButton.textContent = '请手动复制'
      }
    }
    if (window.downloadBox) {
      download.onclick = () => window.downloadBox(download)
      return
    }
    download.onclick = async () => {
      download.disabled = true
      download.textContent = '正在打包…'
      try {
        const addon = await import('../work/connect.js')
        addon.download()
        download.textContent = '重新下载同步助手'
      } catch {
        download.textContent = '下载失败，点击重试'
      } finally {
        download.disabled = false
      }
    }
  }
  async function updateBox(local = false) {
    if (readyToSync) return
    const reopenWish = pop.open && pop.classList.contains('wishDialog')
    readyToSync = true
    $('.syncBtn')?.classList.add('syncing')
    try {
      const fingerprint = () => JSON.stringify([S.box, S.info ? { ...S.info, tick: 0, stoneReport: null, stoneSample: null, wishReport: null } : null]),
        old = fingerprint()
      if (Site.publicPage && !local?.delivery) return connectBox()
      if (Site.publicPage ? await Site.syncGame(await local.delivery) : await B.sync(local)) {
        if (Site.publicPage) {
          readMineState()
          window.personalCaves?.forget()
        }
        extra.candy = {}
        if (old !== fingerprint()) refresh()
        else {
          // The time left today can change even with identical teams and caves.
          for (const j of jobs.values()) if (j.opt.comparison) B.stop(j.key)
          render(true, true)
        }
        if (reopenWish) showWishModal(wishModalRank)
        flash('同步完成 · ' + S.members.length + ' 只')
        return true
      }
    } catch (e) {
      modal(
        '同步未完成',
        '<p>' +
          esc(e.message) +
          '</p>' +
          (Site.publicPage
            ? '<div class="setupAlt">' +
              gameLink +
              b('重新同步', 'sync', 'primary') +
              b('导入 JSON', 'file', 'chip') +
              '</div>'
            : b('导入 JSON', 'file', 'primary')),
        'connectBox',
      )
    } finally {
      readyToSync = false
      $('.syncBtn')?.classList.remove('syncing')
    }
  }
  async function clearSnapshot() {
    if (readyToSync) return
    try {
      const r = Site.publicPage
        ? Site.forget()
        : await fetch('/snapshot-clear', {
            method: 'POST',
            cache: 'no-store',
            headers: { 'X-Tide': 'snapshot' },
          })
      if (!r.ok) throw Error()
      localStorage.removeItem('tide.live')
      localStorage.removeItem(Engine.boxKey)
      localStorage.removeItem('tide.auto')
      MinePlans.clear()
      Trips.clear()
      B.clearScans()
      B.readBox()
      readMineState()
      window.personalCaves?.forget()
      refresh()
      flash('已清除本机存档副本')
    } catch {
      flash('未能清除，请检查本机服务')
    }
  }
  async function importData({ save: main, friends, day, box }) {
    let data
    if (main) {
      if (!(await window.syncNotice.allowImport())) return false
      if (Site.publicPage) data = Live.projectFull(main, friends, day)
      else {
        const response = await fetch('/snapshot-import', {
          method: 'POST',
          cache: 'no-store',
          headers: { 'X-Tide': 'manual-box', 'X-Min-Tick': String(S.info?.tick || 0) },
          body: JSON.stringify({ save: main, friendsCache: friends, dayfile: day }),
        })
        data = await response.json()
        if (!data.info) throw Error(data.error || '无法读取完整存档')
      }
    } else data = { box: Engine.parseBox(JSON.stringify(box)) }
    if (!B.commit(data, main ? '本机存档' : '手动导入')) return false
    if (Site.publicPage) Site.accept(main, friends, day)
    lastError = ''
    readMineState()
    window.personalCaves?.forget()
    refresh()
    flash('已导入 ' + S.members.length + ' 只' + (box ? ' · 仅精简 Box' : ''))
    return true
  }
  function file() {
    const fields = [
      ['主存档', 'gachamon-save-v1', '支持 JSON 或 TXT。导入手册只用于分析，不覆盖游戏。游戏内恢复请到设置 › 账号，导入前的进度在原浏览器保留 14 天。'],
      ['好友卡', 'pokecatch-cloud-friends', '留空只用存档里已有的借员。'],
      ['活动日历', 'pokecatch.dayfile', '留空可能缺糖果属性、方块首领和每日或周二团战名单。'],
    ]
    modal('导入存档', '<div class="saveFields">' + fields.map(([title, key, hint], i) =>
      `<section><div><label for="json${i}">${title}</label><small>${i ? '选填' : '必填'}</small>
      <button type="button" class="bare">选择文件</button></div>
      <textarea rows="1" id="json${i}" spellcheck="false" autocorrect="off" autocomplete="off" autocapitalize="off" aria-describedby="hint${i}" placeholder="粘贴 ${key}"></textarea>
      <small id="hint${i}">${hint}</small></section>`).join('') +
      '<footer><small role="status">仅在本机计算</small><button type="button" class="primary" disabled>确认导入</button></footer></div>', 'importBox')
    const form = pop.querySelector('.saveFields')
    const submit = form.querySelector('footer button')
    const status = form.querySelector('[role=status]')
    const slots = [...form.querySelectorAll('textarea')]
    const values = ['', '', '']
    const update = (message = '') => {
      status.textContent = message || '仅在本机计算'
      status.classList.toggle('bad', !!message)
      submit.disabled = !values[0]
    }
    slots.forEach((input, i) => {
      const choose = input.previousElementSibling.querySelector('button')
      function set(raw, filename) {
        values[i] = raw.trim()
        const filled = !!values[i]
        if (filename || !raw) input.value = ''
        input.placeholder = filename || '粘贴 ' + fields[i][1]
        input.classList.toggle('filled', filled)
        choose.textContent = filled ? '清空' : '选择文件'
        update()
      }
      input.oninput = () => set(input.value)
      input.onpaste = e => {
        const raw = e.clipboardData?.getData('text/plain')
        if (!raw) return
        e.preventDefault()
        set(raw, raw.trim() ? '已粘贴 · ' + fields[i][1] : '')
      }
      choose.onclick = () => {
        if (values[i]) return set('')
        const picker = document.createElement('input')
        picker.type = 'file'
        picker.accept = '.json,.txt'
        picker.onchange = async () => {
          const f = picker.files[0]
          if (!f) return
          if (f.size > 30e6) return update('文件过大')
          try { set(await f.text(), f.name) } catch { update('无法打开文件') }
        }
        picker.click()
      }
    })
    pop.addEventListener('close', () => {
      values.fill('')
      form.remove()
    }, { once: true })
    submit.onclick = async () => {
      submit.disabled = true
      try {
        if (values.join('').length > 30e6) throw Error('文件过大')
        if (await importData(Site.readImport(values))) pop.close()
        else update()
      } catch (e) {
        update(e.message)
      }
    }
  }
  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S.box)], { type: 'application/json' }))
    a.download = 'PokeCatch-Box.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  async function copy(s) {
    try {
      await navigator.clipboard.writeText(s)
      flash('已复制')
    } catch {
      modal('选择并复制', '<textarea readonly>' + esc(s) + '</textarea>')
      $('textarea').select()
    }
  }

  function state() {
    return {
      mode,
      panel,
      id,
      tier,
      term,
      filter,
      train,
      scope,
      phoneSheet,
      member,
      shade,
      gemType,
      order,
      rankId,
      nurseryEgg,
      area,
      dexFilter,
      routeMode, routeArea, routeChapter, routeFocus,
      caveTab,
      caveRankMode,
      caveRankLoan,
      dexPlanState: { ...dexPlanState },
      sy: $('.library')?.scrollTop || 0,
      py: $('.page')?.scrollTop || 0,
    }
  }
  function restore(o) {
    ;({
      mode,
      panel,
      id,
      tier,
      term,
      filter,
      train,
      scope,
      phoneSheet,
      member,
      shade,
      gemType = '',
      order = 0,
      rankId = 0,
      nurseryEgg = 0,
      area = '',
      dexFilter = 'all',
      routeMode = 'shiny', routeArea = '', routeChapter = 0, routeFocus = 0,
      caveTab = 'dispatch',
      caveRankMode = 'box',
      caveRankLoan = 'ready',
      dexPlanState = { region: '', method: 'all', view: 'shiny', limit: 20 },
    } = o)
    gemOpen = false
    render()
    if ($('.library')) $('.library').scrollTop = o.sy
    if ($('.page')) $('.page').scrollTop = o.py
  }
  function navigate(action, a, v, skip = false) {
    const before = state()
    if (action === 'nav') {
      mode = a
      term = ''
      phoneSheet = false
      panel = {
        map: 'day',
        catch: 'ledger',
        ranks: 'ranks',
        swap: 'swap',
        dex: 'dexPlan',
        grow: 'grow',
        kit: 'day',
      }[mode]
      if (mode === 'ranks' || mode === 'grow') {
        rankId = +v || 0
        member = null
      }
      if (mode === 'catch') {
        filter = S.box && S.targets.some((t) => !t.reg) ? 'missing' : 'all'
        id = 0
        tier = 6
        gemType = ''
        order = 0
        train = false
      }
    } else {
      phoneSheet = true
      if (action === 'go') {
        if (a === 'tower') {
          panel = 'weekly'
          Weekly.change(S, 'kind', 'tower')
        } else if (a === 'caveRanks') {
          panel = 'caves'
          caveTab = 'ranks'
        } else if (a === 'review') {
          panel = 'caves'
          caveTab = 'review'
        } else {
          panel = a
          if (a === 'caves' && v && ['dispatch', 'supreme', 'ranks', 'review'].includes(v)) caveTab = v
        }
        if (panel === 'nursery') nurseryEgg = +v || 0
        if (panel === 'weekly' && v) Weekly.change(S, 'kind', v)
        if (panel === 'route' && (v === 'custom' || before.panel === 'dexPlan' || mode !== 'dex' || v === 'start')) {
          routeMode = v === 'custom' ? 'custom' : 'shiny'
          routeArea = area = term = ''
          routeChapter = 0
          dexFilter = DexGuide.progress().coverage.known ? 'shiny' : 'all'
          wideView = save('readerWidedex', false)
        }
        if (panel === 'route' && Number.isInteger(v) && get(v)) {
          routeMode = 'track'
          routeFocus = v
          if (!D.field.some((rows, i) => (!routeChapter || routeChapter === i + 1) &&
            (!routeArea || D.chapters[i].regionZh === region[routeArea]) && rows.some(([n]) => n === v))) {
            routeChapter = 0
            routeArea = ''
          }
        }
        if (!['route', 'mon', 'budget'].includes(a)) mode = 'map'
        if (panel === 'day' || (panel === 'route' && mode !== 'dex')) {
          mode = panel === 'day' ? 'map' : 'dex'
          term = ''
          phoneSheet = panel !== 'day'
        }
      }
      if (action === 'mon') {
        if (mode !== 'dex') mode = 'map'
        panel = 'mon'
        id = +a
        shade = mode === 'dex' && (v ? v === 'shiny' : dexFilter === 'shiny')
      }
      if (action === 'budget') {
        mode = panel = 'grow'
        phoneSheet = false
        rankId = +a
        member = v != null ? +v : null
      }
    }
    if (!skip) {
      history.replaceState({ view: before, depth: history.state?.depth || 0 }, '')
      const frag =
        action === 'nav' && a === 'map'
          ? 'home'
          : action === 'budget'
            ? 'budget/' + rankId
            : panel === 'mon'
              ? panel + '/' + id
              : action === 'nav'
                ? mode
                : panel
      history.pushState({ view: state(), depth: (history.state?.depth || 0) + 1 }, '', '#' + frag)
    }
    render(before.mode === mode && action !== 'nav')
    if (panel === 'day' && mode === 'map') radarScan()
  }
  function route() {
    const [key, a, t] = location.hash.slice(1).split('/')
    if (['chapter', 'manual', 'chapterBook'].includes(key)) {
      history.replaceState(null, '', location.pathname + location.search)
      navigate('nav', 'map', null, true)
    } else if (!key || ['today', 'home'].includes(key)) navigate('nav', 'map', null, true)
    else if (key === 'caves' && a) navigate('go', 'caves', a, true)
    else if (key === 'weekly' && a) navigate('go', 'weekly', a, true)
    else if (Object.hasOwn(keys, key)) navigate('nav', key, null, true)
    else if (['scorer', 'rankings', 'scores'].includes(key)) navigate('nav', 'ranks', a, true)
    else if (['swap', 'exchange', 'trade'].includes(key)) navigate('nav', 'swap', null, true)
    else if (key === 'grow') navigate('nav', 'grow', null, true)
    else if (key === 'hunt' && !a) navigate('nav', 'catch', null, true)
    else if (key === 'hunt' && B.ids.includes(+a)) {
      openDuel(+a, +t || 6, true)
    } else if (['budget', 'mon'].includes(key) && get(+a)) {
      mode = key === 'budget' ? 'grow' : 'dex'
      navigate(key, a, null, true)
    } else if (key === 'route') {
      navigate('go', 'route', 'start', true)
    } else if (
      !a &&
      (Object.hasOwn(legacy, key) ||
        (Object.hasOwn(panels, key) && !['target', 'budget', 'mon'].includes(key)))
    )
      navigate('go', legacy[key] || key, null, true)
    else if (['earn', 'eliteguide', 'legendary-challenges'].includes(key))
      navigate('nav', 'catch', null, true)
    else if (['train', 'scorer', 'growth-route'].includes(key)) navigate('nav', 'grow', null, true)
    else navigate('nav', 'kit', null, true)
    history.replaceState({ view: state(), depth: 0 }, '', key === 'eggs' ? '#nursery' : location.href)
  }
  function updateRoute() {
    save('routeSet', chosen)
    routeDone = save(
      'routeDone',
      routeDone.filter((n) => chosen.includes(n)),
    )
    render(true, true)
  }
  function act(code) {
    const [k, a, v] = code.split(':'),
      n = +a
    const keepWishModal =
      pop.open && pop.classList.contains('wishDialog') && (k === 'sync' || k === 'localSync')
    if (keepWishModal) {
      const btn = pop.querySelector('.wishEmpty button')
      if (btn) {
        btn.disabled = true
        btn.textContent = '同步中…'
      }
    } else if (pop.open && k !== 'wishModalRank' && k !== 'file') {
      // Reuse the sync dialog for imports. Closing first would queue a
      // close event and erase the new form as soon as it opens.
      pop.close()
    }
    if (k === 'festivalInfo') return festivalDetails()
    if (k === 'help42' && helpText[panel]) return modal(esc(roles[panel] || '玩法') + ' · 使用指南',
      '<div class="guide42"><p>' + helpText[panel] + '</p><small>游戏规则 0.6.42 · 手册模拟结果仅供参考</small></div>')
    if (k === 'mon' && panel === 'dexPlan') {
      const { coverage } = DexGuide.progress()
      dexFilter =
        dexPlanState.view === 'normal'
          ? coverage.normalKnown
            ? 'normal'
            : 'all'
          : coverage.known
            ? 'shiny'
            : 'all'
      area = get(n)?.region === dexPlanState.region ? dexPlanState.region : ''
      term = ''
      wideView = save('readerWidedex', false)
    }
    if (k === 'duelChoice') return DuelPlans.choose($('[data-expanded] .dgCompare'), a)
    if (k === 'ar') {
      Arena.act(
        code,
        S,
        {
          ...uiApi,
          b,
          flash,
          register: (...args) => clickRows.push(teamSet(...args)) - 1,
        },
        plans,
      )
      return
    }
    if (k === 'tryTeam') {
      const picked = clickRows[n]
      if (!picked) return
      Arena.importLineup(picked, S)
      return navigate('go', 'arena')
    }
    if (k === 'arenaBoss') {
      const tierNum = +v >= 1 && +v <= 7 ? +v : 6
      Arena.importLineup(
        {
          title:
            name(+a) +
            ' · ' +
            (tierNum === 6 ? '异色挑战' : tierNum === 7 ? '普通捕获' : '精英 ' + stage[tierNum]),
          sim: { scene: 'hunt', target: +a || 382, tier: tierNum },
        },
        S,
      )
      return navigate('go', 'arena')
    }
    if (k === 'fight') return openDuel(+a, +v)
    if (k === 'wk' && panel === 'weekly') {
      Weekly.change(S, a, v)
      return sheet(true)
    }
    if (k === 'score') return navigate('nav', 'ranks', +a)
    if (k === 'go' && a === 'wish') return showWishModal()
    if (k === 'wishModalRank') return showWishModal(n)
    if (k === 'wishMonRank') {
      wishRankPick = n
      return sheet(true)
    }
    if (k === 'go' && ['swap', 'ranks', 'ledger'].includes(a))
      return navigate('nav', a === 'ledger' ? 'catch' : a)
    if (['nav', 'go', 'mon', 'budget'].includes(k)) return navigate(k, a, v)
    switch (k) {
      case 'fg': {
        if (panel !== 'candy') return
        const job = B.daily('candy', extra.candy)
        if (!job?.result?.growth?.path?.routes?.[n]) return
        job.pick = n
        return sheet(true)
      }
      case 'dexEgg':
        return navigate('go', 'nursery', n)
      case 'dexTrade':
        Swaps.want(n)
        return navigate('nav', 'swap')
      case 'dexMap':
      case 'dexBrowse': {
        if (!get(n)) return navigate('go', 'route', 'start')
        dexFilter = 'all'
        area = term = ''
        wideView = save('readerWidedex', false)
        const before = state()
        mode = 'dex'
        panel = 'mon'
        id = n
        shade = false
        phoneSheet = true
        history.replaceState({ view: before, depth: history.state?.depth || 0 }, '')
        history.pushState({ view: state(), depth: (history.state?.depth || 0) + 1 }, '', '#mon/' + id)
        render()
        return
      }
      case 'dexLibrary':
        phoneSheet = false
        render()
        return
      case 'dexOrigin':
        return dexPicker('精灵所属地区', 'dexArea', area, [['', '全部地区'], ...Object.entries(region)])
      case 'dexCustom':
        customShiny = save('dexCustomShiny', !customShiny)
        return sheet()
      case 'dexMaps':
        return dexPicker('选择地图', 'routeMap', routeChapter,
          [[0, '全部地图'], ...routeData().maps.map(m => [m.ch, mapTitle(m), m.items.length])])
      case 'routeMap':
        routeChapter = n
        return sheet()
      case 'routeArea':
        routeArea = a
        routeChapter = 0
        return sheet()
      case 'wildPicker':
        return wildPicker()
      case 'wildTarget':
        return navigate('go', 'route', n)
      case 'routeKind': {
        if (a === 'track') return wildPicker()
        routeMode = a
        const { coverage } = DexGuide.progress()
        if (a !== 'custom' && ['shiny', 'normal'].includes(dexFilter) &&
          (a === 'shiny' ? coverage.known : coverage.normalKnown)) {
          dexFilter = a
          return render()
        }
        return sheet()
      }
      case 'pickMap':
        customShiny = save('dexCustomShiny', routeMode === 'shiny')
        chosen = [...new Set([...chosen, ...a.split(',').map(Number)])]
        updateRoute()
        flash('已加入自选 · 共 ' + chosen.length + ' 只')
        return
      case 'dexArea':
        area = a
        syncDexSelection()
        render(true, true)
        if ($('.library')) $('.library').scrollTop = 0
        return
      case 'places':
        return showMap()
      case 'raidDraft':
        return raidDraft(n)
      case 'reader':
        return toggleReader()
      case 'need':
        customShiny = save('dexCustomShiny', true)
        chosen = [...new Set([...chosen, ...a.split(',').map(Number)])]
        save('routeSet', chosen)
        return navigate('go', 'route', 'custom')
      case 'close':
        return
      case 'back':
        if (history.state?.depth) return history.back()
        if (phoneSheet && mode !== 'map' && mobile()) {
          phoneSheet = false
          render(true)
          return
        }
        return navigate('nav', 'map')
      case 'clearSnapshot':
        return modal(
          '清除手册中的 Box？',
          '<p>删除本机存档副本和当前 Box。保留队伍夹，游戏进度不变。</p><div class="inline">' +
            b('取消', 'close', 'chip') +
            b('清除 Box', 'confirmClear', 'primary') +
            '</div>',
        )
      case 'confirmClear':
        return clearSnapshot()
      case 'getUpdate':
        return connectBox()
      case 'localSync':
        return syncNow('local')
      case 'sync':
        return syncNow()
      case 'file':
        return file()
      case 'download':
        return download()
      case 'search':
        return search()
      case 'store':
        stash(clickRows[n])
        return
      case 'copy':
        return copy(teamText(clickRows[n]))
      case 'remove':
        plans.splice(n, 1)
        save('lineups', plans)
        render(true, true)
        return
      case 'star':
        pinned = save('trainWatch', toggle(pinned, n))
        flash(pinned.includes(n) ? '已关注' : '已取消关注')
        render(true, true)
        return
      case 'radar':
        radarStart += 7
        if (radarStart >= (S.fresh.length || S.elites.length)) radarStart = 0
        $('#radar').innerHTML = radar()
        return
      case 'switchRaid':
        focusSlot = (focusSlot + 1) % B.times()[0].raids.length
        return sheet(true)
      case 'fgFilter':
        if (panel !== 'candy') return
        extra.candy.filter = a || 'all'
        return sheet(true)
      case 'leagueRegion':
      case 'leagueTier':
      case 'leagueScope':
      case 'leagueStart':
      case 'leagueTrain': {
        if (panel !== 'league') return
        const state = extra.league
        state.train = k === 'leagueTrain'
        if (k === 'leagueRegion') Object.assign(state, { region: a, tier: 0 })
        if (k === 'leagueTier') state.tier = n
        if (k === 'leagueScope') state.scope = a
        if (k === 'leagueStart' || state.train)
          B.league(state.region, state.tier, state.scope, true, state.train)
        return sheet(true)
      }
      case 'dailyScope':
        if (!['candy', 'bloc'].includes(panel)) return
        extra[panel].nowOnly = a === 'ready'
        return sheet(true)
      case 'candyStart':
        if (panel !== 'candy') return
        B.daily('candy', { ...extra.candy, start: true })
        return sheet(true)
      case 'candyType': {
        const curType = extra.candy.type || S.candy
        if (panel !== 'candy' || !Live.dailyMeta.types.includes(a) || curType === a) return
        const byType = { ...extra.candy.byType }
        if (curType) byType[curType] = extra.candy.stage || 0
        extra.candy = { nowOnly: extra.candy.nowOnly, type: a, stage: byType[a] || 0, byType }
        sheet(true)
        return document.querySelector('[data-do="' + code + '"]')?.focus({ preventScroll: true })
      }
      case 'candyStage': {
        if (panel !== 'candy') return
        const curType = extra.candy.type || S.candy
        const nextStage = n > 0 ? Math.max(5, Math.min(1000, Math.round(n / 5) * 5)) : 0
        extra.candy.stage = nextStage
        if (curType) (extra.candy.byType ??= {})[curType] = nextStage
        extra.candy.stageOpen = false
        return sheet(true)
      }
      case 'candyStep': {
        if (panel !== 'candy') return
        const curType = extra.candy.type || S.candy,
          baseInfo = curType && B.candyInfo ? B.candyInfo(curType, extra.candy.nowOnly) : null,
          j = B.daily('candy', extra.candy),
          r = j?.result,
          cur =
            extra.candy.stage ||
            r?.checkpoint?.stage ||
            baseInfo?.autoStage ||
            (baseInfo?.steady ? Math.min(1000, baseInfo.steady + 5) : 50),
          nextStage = Math.max(5, Math.min(1000, Math.round((cur + n) / 5) * 5))
        extra.candy.stage = nextStage
        if (curType) (extra.candy.byType ??= {})[curType] = nextStage
        return sheet(true)
      }
      case 'candyDrawer':
        if (panel !== 'candy') return
        extra.candy.stageOpen = !extra.candy.stageOpen
        return sheet(true)
      case 'candyRange':
        if (panel !== 'candy') return
        extra.candy.stageRange = n
        extra.candy.stageOpen = true
        return sheet(true)
      case 'blocRestore':
        if (panel === 'bloc' && B.restoreBloc()) sheet(true)
        return
      case 'blocReload':
        if (panel !== 'bloc') return
        readCalendar(true)
        return sheet(true)
      case 'blocBoss':
      case 'blocTaste':
        if (panel !== 'bloc') return
        B.pickBloc(k === 'blocBoss' ? 'boss' : 'flavor', k === 'blocBoss' ? n : a)
        sheet(true)
        return document.querySelector('[data-do="' + code + '"]')?.focus({ preventScroll: true })
      case 'blocStart':
        if (panel !== 'bloc') return
        B.daily('bloc', { ...extra.bloc, start: true })
        return sheet(true)
      case 'batch': {
        const personal = hasLocalRoute()
        if (personal) resumeRoute()
        const tasks = ['caves', 'candy', 'bloc'].filter((k) => S.left[k] !== 0)
        if (queueBatch) {
          const done = tasks
            .filter((k) => k !== 'caves' || !personal)
            .map((k) => B.daily(k, extra[k], 1))
            .filter((j) => j?.result)
          if (done.length || (personal && tasks.includes('caves'))) {
            modal(
              '今日队伍',
              tasks
                .map((k) =>
                  b(
                    roles[k] +
                      pill(
                        k === 'caves' && personal
                          ? window.personalCaves.summary(S.info)?.state === 'done'
                            ? '查看今日路线'
                            : '查看推演'
                          : k === 'bloc' && !(S.boss && S.flavor)
                            ? '选择首领和口味'
                            : k === 'candy' && !(extra.candy.type || S.candy)
                              ? '选择今日属性'
                              : done.find((j) => j.opt.mode === k)
                                ? '查看阵容'
                                : '查看进度',
                      ) +
                      ic('next'),
                    'go:' + k,
                    'row',
                  ),
                )
                .join(''),
            )
            return
          }
        }
        tasks
          .filter((k) => k !== 'caves' || !personal)
          .forEach((k) =>
            B.daily(
              k,
              k === 'bloc' ? { ...extra.bloc, start: true } : k === 'candy' ? { ...extra.candy, start: true } : extra[k],
              1,
            ),
          )
        queueBatch = true
        sheet(true)
        flash(
          tasks.includes('bloc') && !(S.boss && S.flavor)
            ? '已跳过方块首领，请先选择首领和口味'
            : tasks.includes('candy') && !(extra.candy.type || S.candy)
              ? '已跳过糖果工厂，请先选择今日属性'
              : '已开始配队，可继续查攻略',
        )
        return
      }
      case 'retryDownload': {
        const retry = $('.sheet [data-do="retry"], #caveRankStatus [data-do="caveRankRerun"], #personalMine [data-pm="force"]')
        if (retry) return retry.click()
        return downloads.retry()
      }
      case 'retry':
        B.stop(seenJob)
        if (panel === 'league') {
          const state = extra.league
          B.league(state.region, state.tier, state.scope, true, state.train)
        }
        if (panel === 'bloc') B.daily('bloc', { ...extra.bloc, start: true })
        if (panel === 'candy') B.daily('candy', { ...extra.candy, start: true })
        break
      case 'cancel':
        B.stop(seenJob)
        if (panel === 'league') {
          extra.league.train = false
          return sheet(true)
        }
        if (panel === 'candy' || panel === 'bloc') {
          seenJob = null
          return sheet(true)
        }
        if (panel === 'ledger') {
          if (train) {
            train = false
            return renderBoard(true)
          }
          id = 0
          seenJob = null
          history.replaceState({ view: state(), depth: history.state?.depth || 0 }, '', '#catch')
          return renderBoard(true)
        }
        return navigate('nav', 'map')
      case 'gemToggle':
        gemOpen = !gemOpen
        refreshDuControls()
        return
      case 'gemPick': {
        const next = a || ''
        gemOpen = false
        if (gemType === next) {
          refreshDuControls()
          return
        }
        gemType = next
        order = id = 0
        term = ''
        train = false
        filter = 'all'
        return sheet()
      }
      case 'sortTier':
        gemOpen = false
        if (gemType) {
          gemType = ''
          order = n
          return sheet()
        }
        order = n === 0 ? 0 : order === n ? -n : n
        refreshDuControls()
        return renderBoard(false, false, true)
      case 'filter':
        filter = a
        term = ''
        id = 0
        train = false
        gemType = ''
        order = 0
        history.replaceState({ view: state(), depth: history.state?.depth || 0 }, '', '#catch')
        return sheet()
      case 'scope':
        if (scope === a) return
        scope = a
        train = false
        B.clearBossScope?.(scope)
        break
      case 'deep':
        train = !train
        clickRows = []
        seenJob = null
        return renderBoard(true)
      case 'grade':
      case 'variant': {
        const job = jobs.get(B.bossKey(id, tier, scope, true))
        if (!job?.result) return
        job.picked = k === 'grade' ? { grade: n, choice: 0 } : { ...job.picked, choice: n }
        const top = $('.dgGrowth')?.getBoundingClientRect().top
        clickRows = []
        renderBoard(true)
        if (top != null && $('.dgGrowth'))
          $('.duPage').scrollTop += $('.dgGrowth').getBoundingClientRect().top - top
        $('.duDetail [data-do="' + code + '"]')?.focus({ preventScroll: true })
        return
      }
      case 'chooseMine':
        return changeMine(a)
      case 'mineAgain':
        return changeMine(MinePlans.get(S.info)?.key, true)
      case 'caveTab':
        if (!['dispatch', 'supreme', 'ranks', 'review'].includes(a) || caveTab === a) return
        caveTab = a
        history.replaceState(
          { view: state(), depth: history.state?.depth || 0 },
          '',
          a === 'dispatch' ? '#caves' : '#caves/' + a,
        )
        return sheet()
      case 'cavePreviewReset':
        extra.caves.previewReset = !extra.caves.previewReset
        caveTab = 'dispatch'
        return sheet(true)
      case 'caveQuickRef':
        caveRankMode = 'dex'
        caveTab = 'ranks'
        return sheet()
      case 'caveRankMode':
        if (!['box', 'dex'].includes(a) || caveRankMode === a) return
        caveRankMode = a
        return drawCaveRanks()
      case 'caveRankLoan':
        if (!['ready', 'own'].includes(a) || caveRankLoan === a) return
        caveRankLoan = a
        return drawCaveRanks()
      case 'caveRankRerun':
        if (caveRankMode === 'box' && !S.box) return
        clickRows = []
        startCaveRankSession(true)
        return drawCaveRanks()
      case 'caveRankStop':
        return stopCaveRankSession()
      case 'mineTimeSave': {
        extra.caves.timeSave = !extra.caves.timeSave
        const pick = MinePlans.get(S.info)
        if (pick) MinePlans.set(S.info, pick.key, extra.caves.loan, null, extra.caves.timeSave)
        sheet(true)
        flash(extra.caves.timeSave ? '已开启省时间模式' : '已切回奖励最大化（默认）')
        return
      }
      case 'loan': {
        if (extra.caves.loan === a) return
        const pick = MinePlans.get(S.info)
        const curJob = B.daily('caves', extra.caves)
        if (curJob) B.stop(curJob.key)
        extra.caves.loan = a
        if (pick) MinePlans.set(S.info, pick.key, a, null, extra.caves.timeSave)
        return sheet(true)
      }
      case 'weekBoss':
        weekFilter = n && weekFilter !== n ? n : 0
        break
      case 'shade':
        shade = !shade
        break
      case 'dexFilter':
        dexFilter = a
        syncDexSelection()
        render(true, true)
        if ($('.library')) $('.library').scrollTop = 0
        return
      case 'add': {
        const added = !chosen.includes(n)
        chosen = toggle(chosen, n)
        updateRoute()
        if (panel !== 'route' || routeMode !== 'custom') flash(added ? '已加入自选 · 共 ' + chosen.length + ' 只' : '已移出自选')
        return
      }
      case 'clear': {
        const old = chosen,
          done = routeDone
        chosen = []
        updateRoute()
        modal('已清空自选', b('撤销清空', 'undo', 'primary') + b('完成', 'close', 'chip'))
        searchStack = [old, done]
        return
      }
      case 'undo':
        ;[chosen, routeDone] = searchStack
        updateRoute()
        return
      case 'check':
        routeDone = save('routeDone', toggle(routeDone, n))
        break
      case 'copyroute': {
        const { plans, shiny, known, forecast, buffs, track } = routeData()
        const hit = track?.earlier || track?.pick || track?.first
        return copy([
          (known ? '' : '示例 · ') + (shiny ? '异色' : '普通') + '补全计划 · ' + (forecast?.rows ? '当前队伍离线挂机' : '基础轮数，未计队速与树果') + ' · 刷齐概率 50%',
          ...(hit ? [name(routeFocus) + '追闪 · 第 ' + hit.count + ' 次野遇 · ' + mapTitle(hit.map) + ' · ' + routeSlots[hit.slots],
            (hit.passes || hit.boost ? wildSteps(hit) + wildCondition(hit) : '当前捕获判定未通过') + '，按常驻池推演，进化阶段和天气可能影响结果。',
            ...(track.earlier ? [wildAlternative(track)] : [])] : []),
          ...plans.map((m, i) =>
            (i + 1) + '. ' + mapTitle(m) + '（第 ' + m.ch + ' 章） · ' + m.items.length + ' 种 · 约 ' + routeEstimate(m) + ' · ' + fieldOdds(m, buffs, !!forecast?.buffs) +
            '\n' + m.items.map(t => name(t.id) + (t.slots === 7 ? '' : '（' + routeSlots[t.slots] + '）')).join('、')),
        ].join('\n'))
      }
      default:
        return
    }
    sheet(true)
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-do]')
    if (gemOpen && !e.target.closest('#duControls')) {
      gemOpen = false
      refreshDuControls()
    }
    if (el) act(el.dataset.do)
    else if (e.target === pop) {
      const r = pop.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) pop.close()
    }
  })
  document.addEventListener('input', ({ target: t }) => {
    if (panel === 'arena' && Arena.handleInput(t, S)) return
    if (t.id === 'duSearch') {
      term = t.value
      id = 0
      train = false
      renderBoard(false, false, true)
      return
    }
    if (t.id === 'term') {
      term = t.value
      tiles()
    }
    if (t.id === 'boxQuery') {
      boxQuery = t.value
      $('#boxRows').innerHTML = boxRows()
    }
    if (t.id === 'query') $('#results').innerHTML = searchHTML(normalize(t.value))
  })
  document.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    if (e.target.id === 'query' && e.key === 'Enter') {
      e.preventDefault()
      $('#results :is(button,a)')?.click()
      return
    }
    if (e.target.matches('input,textarea')) return
    if (e.key === 'Escape' && gemOpen) {
      gemOpen = false
      refreshDuControls()
      return
    }
    if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key === 'k')) {
      e.preventDefault()
      search()
    }
    if (e.key === 'Escape' && panel === 'ledger' && id && !pop.open) openDuel(id, tier)
    else if (e.key === 'Escape' && !pop.open && phoneSheet) act('back')
  })
  window.islandBridge = {
    esc,
    typeGlyph,
    sprite,
    duration: spanTime,
    open: (n) => navigate('mon', n),
    go: (k) => Object.hasOwn(panels, k) && navigate('go', k),
    update: updateBox,
    updateCaves,
    premiumDay() {
      return MinePlans.get(S.info)?.key === 'premium' && S.left.caves > 0
    },
    refreshMine(enabled) {
      if (enabled) MinePlans.set(S.info, 'premium', extra.caves.loan)
      else if (MinePlans.get(S.info)?.key === 'premium') MinePlans.clear()
      sheet(true)
    },
    compareCaves() {
      caveTab = 'dispatch'
      sheet()
    },
  }
  // Another handbook tab replaced or cleared the cached projection. Never
  // request a new game save in response to a browser storage event.
  window.addEventListener('storage', (e) => {
    if (e.key === 'tide.mine-route14') {
      if (!S.info?.trips?.user) return
      let before, after
      try {
        before = JSON.parse(e.oldValue)
        after = JSON.parse(e.newValue)
      } catch {
        return
      }
      if (
        before?.key === after?.key &&
        before?.loan === after?.loan &&
        !!before?.timeSave === !!after?.timeSave &&
        before?.day === after?.day
      )
        return
      if (before?.owner !== S.info.trips.user && after?.owner !== S.info.trips.user) return
      extra.caves.loan = MinePlans.get(S.info)?.loan || 'ready'
      extra.caves.timeSave = !!MinePlans.get(S.info)?.timeSave
      if (MinePlans.get(S.info)?.key !== 'premium') window.personalCaves?.forget()
      for (const j of jobs.values()) if (j.opt.comparison) B.stop(j.key)
      if (panel === 'caves') sheet(true)
      else updateCaves()
      return
    }
    if (e.key !== null && e.key !== 'tide.live' && e.key !== Engine.boxKey) return
    if (pop.open) pop.close()
    B.readBox()
    readMineState()
    window.personalCaves?.forget()
    refresh()
  })
  window.addEventListener('popstate', (e) => {
    if (pop.open) pop.close()
    if (e.state?.view && Object.hasOwn(panels, e.state.view.panel)) restore(e.state.view)
    else route()
  })
  document.addEventListener(
    'pointerdown',
    () => {
      pointerDown = true
      clearTimeout(pointerReset)
      pointerReset = setTimeout(() => {
        pointerDown = false
      }, 800)
    },
    { passive: true },
  )
  const releasePointer = () => {
    pointerDown = false
    clearTimeout(pointerReset)
  }
  document.addEventListener('pointerup', releasePointer, { passive: true })
  document.addEventListener('pointercancel', releasePointer, { passive: true })
  B.onUpdate((j) => {
    const end = j.state === 'done' || j.state === 'failed'
    if (j.opt.comparison && seenJob === j.key && !end && $('#mrGrid') && j.plans) {
      const n = Object.keys(j.plans).length
      if (j.shown !== n && !j.previous) {
        j.shown = n
        const wanted = activeMineKey(j.plans)
        $('#mrGrid').innerHTML = MinePlans.grid(j.plans, wanted, false, !!extra.caves.timeSave)
        const chosen = j.plans[wanted]
        const parties = $('#mrParties')
        if (chosen?.schedule?.followMode === 'continued' && parties && !parties.childElementCount) {
          parties.innerHTML = ordinaryTeams(chosen, wanted)
          if (MinePlans.get(S.info)?.key === wanted)
            MinePlans.set(S.info, wanted, extra.caves.loan, chosen.schedule.follow, extra.caves.timeSave)
        }
      }
    }
    if (seenJob === j.key) {
      if (end && panel === 'weekly' && j.opt.planGoals && $('[data-wk-progress]')) {
        const slot = $('[data-wk-progress]')
        seenJob = null
        slot.innerHTML = Weekly.goalPanel(j, Number(slot.dataset.wkProgress), {
          ...uiApi,
          b,
          loadView,
          register: (...args) => clickRows.push(teamSet(...args)) - 1,
        })
        return
      }
      if (panel === 'ledger' && end) {
        clickRows = []
        return renderBoard(true)
      }
      if (
        end &&
        j.opt.comparison &&
        panel === 'caves' &&
        caveTab === 'dispatch' &&
        $('#mrGrid') &&
        j.result &&
        Object.values(j.result.plans).some((p) => p.rows?.length)
      ) {
        const key = activeMineKey(j.result.plans)
        const chosen = j.result.plans[key]
        $('#mrGrid').innerHTML = MinePlans.grid(j.result.plans, key, true, !!extra.caves.timeSave)
        $('#mineChoices [data-running]')?.remove()
        if (chosen) {
          if (MinePlans.get(S.info)?.key === key && chosen.schedule?.follow)
            MinePlans.set(S.info, key, extra.caves.loan, chosen.schedule.follow, extra.caves.timeSave)
          const parties = $('#mrParties')
          if (!parties.childElementCount || j.previous) parties.innerHTML = ordinaryTeams(chosen, key)
        }
        j.previous = null
        seenJob = null
      } else if (end) sheet(true)
      else if (j.preview?.team && !$('.preview') && panel === 'bloc') sheet(true)
      else if ($('[data-running]')) {
        if (j.opt.comparison && $('#mrGrid')) $('#mrGrid').hidden = false
        $('[data-running] progress').hidden = false
        $('[data-running] progress').value = j.progress || 0
        $('[data-running] strong').textContent = j.opt.comparison
          ? '正在计算派遣路线 · ' + (j.progress || 0) + '%'
          : j.opt.mode === 'tower'
            ? '正在核算培养用料'
            : j.opt.mode === 'candy'
              ? (j.progress || 0) >= 48
                ? '正在核算提升思路'
                : '正在计算推荐配队'
              : j.opt.personalGrowth || j.opt.planGoals
                ? '正在复测培养方案'
                : '正在配队'
        $('[data-running] small').textContent = (j.label || '正在模拟') + ' · 可切到其他地点'
      }
    }
    if (j.key.startsWith('boss-')) {
      if (end && ($('#homeBosses') || $('#radar'))) scheduleHomeUpdate()
      if (end && mode === 'catch' && !delay) {
        const flushBoard = () => {
          delay = null
          if (pointerDown) {
            delay = setTimeout(flushBoard, 120)
            return
          }
          if (panel === 'ledger') renderBoard()
        }
        delay = setTimeout(flushBoard, 150)
      }
    } else if (panel === 'day' && (end || Date.now() - renderAt > 600)) {
      renderAt = Date.now()
      patchTodayProgress()
    }
  })
  if (!S.box) {
    filter = 'all'
  }
  route()
  if (Site.publicPage) {
    // Earlier assistants still fire this event when a user accepts an update.
    window.addEventListener('handbook-update', connectBox)
    window.handbookReader?.attach(delivery => {
      if (pop.open && !pop.classList.contains('wishDialog')) pop.close()
      syncNow({ delivery })
    })
  }
  if (!Site.publicPage) {
    async function monitor() {
      if (
        document.hidden ||
        !read('checkUpstream', true) ||
        Date.now() - (read('upstream', null)?.checked || 0) < 21600000
      )
        return
      try {
        const r = await fetch('/upstream', { method: 'POST', headers: { 'X-Tide': 'updates' } })
        if (!r.ok) return
        const info = await r.json()
        if (info.changed) flash('参考攻略有更新，可在工具箱里核验')
        save('upstream', { checked: info.checked, changed: info.changed })
      } catch {}
    }
    monitor()
    document.addEventListener('visibilitychange', monitor)
  }
  if (panel === 'day' && mode === 'map') resumeRoute()
  radarScan()
  setInterval(() => {
    const before = S.clock.day,
      night = S.clock.night
    B.conditions()
    if (before !== S.clock.day || night !== S.clock.night) refresh()
    else if (mode === 'map' && panel === 'day' && !document.hidden && !pop.open) {
      const y = $('.desk').scrollTop
      render(true, true)
      $('.desk').scrollTop = y
    }
  }, 60000)
})()
