'use strict'
;(() => {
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
    mini: 'M3 4h18v16H3zM12 11h9v9h-9z',
    pin: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0zm-11 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    gem: 'M2 9l5-6h10l5 6-10 12zM2 9h20m-14 0 4-6 4 6-4 12z',
    tower: 'M4 21h16M7 21 9 9H6V3h3v2h6V3h3v6h-3l2 12M8 14h8M8 9h8',
    medal: 'M7 3h10v6a5 5 0 1 1-10 0zM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5M12 14v6m-5 1h10',
    bolt: 'm14 2-10 12h7l-1 8L20 9h-7z',
    link: 'M13 3h8v8m0-8L10 14M9 5H4v15h15v-5',
    flag: 'M5 22V3q4-2 8 0t7 0v10q-4 2-7 0t-8 0',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
    moon: 'M20 15A8 8 0 0 1 9 4a9 9 0 1 0 11 11z',
    save: 'M5 3h14v18l-7-5-7 5z',
  }
  const ic = (k, n = 18) =>
    `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k] || paths.map}"/></svg>`
  const logo = '<span class="emblem chLogo" aria-hidden="true"></span>'
  const sprite = (id, size = 52, shiny = false) => {
    const m = get(id)
    if (!m) return ''
    return Stamps.draw(m, size, shiny)
  }
  const b = (label, action, c = '', title = '') =>
    `<button type="button" class="${c}" data-do="${esc(action)}" ${title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : ''}>${label}</button>`
  const pill = (s, active = false) => `<span class="pill ${active ? 'positive' : ''}">${s}</span>`
  const types = (id) =>
    get(id)
      .typesZh.map(
        (t) =>
          `<i class="type" style="--t:${Object.values(D.meta.types).find((x) => x.zh === t)?.color || '#5890a6'}">${t}</i>`,
      )
      .join('')
  const buttons = (entries, v, act, extra = '') =>
    `<div class="tabs ${extra}">${entries.map(([id, text]) => b(text, act + ':' + id, String(v) === String(id) ? 'on' : '')).join('')}</div>`
  const option = (label, list, v, act) =>
    `<label class="selector">${label}<select data-change="${act}" aria-label="${label}">${list.map(([k, s]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>`
  const keys = {
    map: '攻略首页',
    manual: '章节攻略',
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
    chapterBook: '章节攻略',
    ...Object.fromEntries(SnapshotTools.list().map(([k, [, t]]) => [k, t])),
    candy: '糖果工厂',
    bloc: '方块首领',
    caves: '地下通道',
    tower: '对战塔',
    nursery: '培育屋',
    raid: '团体战',
    day: '今日攻略',
    ledger: '神兽胜率',
    ranks: '精灵评分',
    grow: '培养计划',
    swap: '交换推荐',
    review: '已派队伍',
    target: '挑战配队',
    mon: '图鉴',
    route: '补图路线',
    budget: '培养预算',
    box: '我的 Box',
    saved: '已存队伍',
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
    box: 'box',
  }
  let mode = 'map',
    panel = 'day',
    id = 382,
    tier = 6,
    scope = 'ready',
    filter = 'fresh',
    term = '',
    dexFilter = 'all',
    area = '',
    member = null,
    train = false,
    queueBatch = false,
    focusSlot = 0,
    weekFilter = 0,
    missingStone = false,
    sorted = false
  let extra = { caves: { loan: MinePlans.get(S.info)?.loan || 'ready' }, candy: {}, bloc: {}, tower: {} }
  let radarStart = 0,
    chosen = read('routeSet', []).filter((n) => get(n)),
    pinned = read('trainWatch', []).filter((n) => get(n))
  let routeDone = read('routeDone', []),
    plans = read('lineups', []),
    helper = 'xp',
    eggParent = true,
    berry = 0,
    readyToSync = false
  let clickRows = [],
    seenJob = null,
    delay,
    phoneSheet = false,
    searchStack = [],
    renderAt = 0,
    boxQuery = '',
    shade = false
  const mobile = () => matchMedia('(max-width:850px)').matches
  const isMini = new URLSearchParams(location.search).has('mini')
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

  let chapterNo = 0,
    bookTeam = 0,
    chapterOrder = 'owned',
    chapterLeader = '',
    wideView = read('readerWide' + mode, false)
  const activeChapter = () =>
    B.sources.get(chapterNo) ||
    B.sources.get(+S.info?.chapter) ||
    B.sources.get(read('lastRead', 1)) ||
    D.chapters[0]
  const listChapters = () =>
    D.chapters.map((c) => [c.chapterNo, '第 ' + c.chapterNo + ' 章 · ' + c.regionZh + ' · ' + c.nameZh])
  function chapterLink() {
    const c = activeChapter()
    return b(
      `<span><small>${ic('dex', 16)} 章节攻略　·　${c.regionZh}</small><strong>第 ${c.chapterNo} 章　${esc(c.nameZh)}</strong><small>${esc(c.routeSummaryZh)}</small></span>${ic('next', 20)}`,
      'read:' + c.chapterNo,
      'chapterLink',
    )
  }
  let waitingForChapter = null
  const failedPacks = new Set()
  function completeChapter(c) {
    const pack = c.pack
    if (waitingForChapter === pack || failedPacks.has(pack)) return
    waitingForChapter = pack
    window.handbookChunks.chapter(c).catch(() => failedPacks.add(pack)).finally(() => {
      if (waitingForChapter !== pack) return
      waitingForChapter = null
      if (panel === 'chapterBook' && (activeChapter() === c || !activeChapter().pack || activeChapter().pack === pack))
        sheet(true)
    })
  }
  function chapterView() {
    const c = activeChapter(),
      num = +c.chapterNo
    if (c.pack) completeChapter(c)
    const selection = c.branches.find((b) => b.leader === chapterLeader) || c.branches[0]
    chapterLeader = selection.leader
    const sameFight = (b) => b.starter === selection.starter && !!b.night === !!selection.night
    const main = c.branches.filter((b) => b.leader.endsWith(' · 精选'))
    const group = main.find(sameFight)
    const opponent = group.leader.slice(0, -5)
    const categories = c.branches.filter(sameFight)
    const switching =
      main.length > 1
        ? option(
            '对手',
            main.map((b) => [b.leader, b.leader.slice(0, -5)]),
            group.leader,
            'opponent',
          )
        : ''
    const status = c.pack && (failedPacks.has(c.pack)
      ? b('重试加载其他队伍', 'retryTeams', 'chip')
      : '<small role="status">正在读取其他队伍…</small>')
    const scenario = c.pack ? '' : option(
      '条件',
      categories.map((b) => [b.leader, b.leader.slice(opponent.length + 3)]),
      chapterLeader,
      'leader',
    )
    const allOwned = S.box && chapterOrder === 'owned' && selection === group
    const roster = new Map()
    for (const m of S.members)
      if (m.source !== 'loan' && (!roster.has(m.id) || roster.get(m.id).level < m.level)) roster.set(m.id, m)
    const variants = new Map()
    for (const branch of c.branches) {
      if (allOwned ? !sameFight(branch) : selection !== branch) continue
      for (const t of branch.teams) {
        const k = JSON.stringify([t.ids, t.levels || t.level, t.restrictedTags, t.winRate])
        if (!variants.has(k))
          variants.set(k, {
            ...t,
            have: t.ids.filter((n) => roster.has(n)).length,
            ready: t.ids.filter((n, i) => roster.get(n)?.level >= (t.levels?.[i] ?? t.level)).length,
          })
      }
    }
    const hasRoute = [...variants.values()].some((t) => t.approachRuns)
    const order =
      (chapterOrder === 'owned' && !S.box) || (chapterOrder === 'route' && !hasRoute)
        ? hasRoute
          ? 'route'
          : 'rate'
        : chapterOrder
    const teams = [...variants.values()].sort(
      (a, b) =>
        (order === 'route' ? (b.approachRate ?? -1) - (a.approachRate ?? -1) : 0) ||
        (order === 'owned' && S.box
          ? Number(b.have === b.ids.length) - Number(a.have === a.ids.length) ||
            a.ids.length - a.have - (b.ids.length - b.have) ||
            a.ids.length - a.ready - (b.ids.length - b.ready) ||
            Number(b.runs >= 1024) - Number(a.runs >= 1024)
          : 0) ||
        (order === 'cost' ? Number(b.winRate >= 90) - Number(a.winRate >= 90) : 0) ||
        (chapterOrder === 'cost' ? a.totalXp - b.totalXp : 0) ||
        b.winRate - a.winRate ||
        b.runs - a.runs ||
        a.totalXp - b.totalXp,
    )
    const t = teams[bookTeam] || teams[0]
    const change = (key, s) => b(s, 'read:' + key, 'chip')
    const prev = B.sources.has(num - 1) ? change(num - 1, '上一章') : '',
      next = B.sources.has(num + 1) ? change(num + 1, '下一章') : ''
    const level = (team, i) => team.levels?.[i] ?? team.level
    const intro =
      header('章节攻略', '', 'dex') +
      `<div class="page chapterPage"><div class="bookPick">${prev}${option('章节', listChapters(), num, 'read')}${next}${S.info?.chapter && B.sources.has(+S.info.chapter) && +S.info.chapter !== num ? change(+S.info.chapter, '回到存档章节') : ''}</div>
 <div class="chapterHero"><div><small>${c.regionZh}　 /　 第 ${num} 章</small><h1>${esc(c.nameZh)}</h1><b>${esc(c.routeSummaryZh)}</b></div><div>${ic('medal', 56)}<div><small>对手</small><h2>${esc(opponent.split(' · ')[0])}</h2><strong>等级上限　Lv.${c.chapterCap}</strong></div></div></div>`
    if (!t) return intro + (status || '本章没有参考阵容') + '</div>'
    const sortOpts = [
      ...(S.box ? [['owned', '已有成员多']] : []),
      ...(hasRoute ? [['route', '含途中']] : []),
      ['rate', '首领胜率'],
      ['cost', '经验少'],
    ]
    const controls = `<div class="secTitle"><h3>推图配队</h3><div class="chapterFilters">${switching}${scenario}</div>${status || buttons(sortOpts, order, 'chapterOrder')}</div>`
    const units = t.ids.map((n, i) => ({
      id: n,
      shiny: false,
      label: 'Lv.' + level(t, i),
      extra: S.box ? (roster.has(n) ? '自有 Lv.' + roster.get(n).level : '未持有此形态') : '',
    }))
    const data = {
      chapter: true,
      title: '第 ' + num + ' 章 · ' + opponent,
      subtitle:
        t.role +
        ' · 首领战 ' +
        t.wins +
        '/' +
        t.runs +
        ' 胜 · ' +
        t.winRate +
        '%　·　总经验 ' +
        fmt(t.totalXp, 0) +
        (S.box ? '　·　已持有 ' + t.have + '/' + t.ids.length + '　·　等级达标 ' + t.ready + ' 只' : ''),
      units,
      time: Date.now(),
      stamp: S.info?.tick,
    }
    const missing = t.ids.filter((n) => !roster.has(n))
    const hints = t.restrictedTags?.length
      ? '<p class="limits">' + ic('timer', 17) + esc(t.restrictedTags.join('　')) + '</p>'
      : ''
    const sources = t.ids
      .map((n, i) => {
        const m = get(n),
          o = roster.get(n)
        const path = t.sources?.[i]
        const where = path
          ? '第 ' + path[0] + ' 章 · ' + name(path[1]) + (path[1] === n ? '' : ' → ' + name(n))
          : m?.habitats?.find((s) => /^Ch\.(\d+)/i.test(s) && parseInt(s.slice(3)) <= num) ||
            (m?.evoFrom && name(m.evoFrom.id) + ' · ' + m.evoFrom.cond) ||
            m?.legendInfo?.place ||
            m?.habitats[0] ||
            '查获取条件'
        return b(
          sprite(n, 54) +
            '<span class="rowWords"><strong>' +
            name(n) +
            ' · Lv.' +
            level(t, i) +
            '</strong><small>' +
            esc(where) +
            '</small></span>' +
            (S.box
              ? pill(
                  o
                    ? o.level < level(t, i)
                      ? '还差 ' + (level(t, i) - o.level) + ' 级'
                      : '已有 Lv.' + o.level
                    : '未持有',
                  o?.level >= level(t, i),
                )
              : '') +
            ic('next', 14),
          'mon:' + n,
          'row',
        )
      })
      .join('')
    const more = teams
      .map((s, i) =>
        b(
          `<b>${i + 1}</b><span class="teamStrip">${s.ids.map((n, j) => '<span>' + sprite(n, 48) + '<small>Lv.' + level(s, j) + '</small></span>').join('')}</span><span>${S.box ? s.have + ' / ' + s.ids.length + ' 持有' : s.approachRuns ? '途中 ' + s.approachRate + '%' : s.role}</span><span>${fmt(s.totalXp, 0)} 经验</span><b>${s.winRate}%<small> · ${s.runs}局</small></b>${ic('next', 15)}`,
          'pickTeam:' + i,
          'teamOption ' + (t === s ? 'picked' : ''),
        ),
      )
      .join('')
    return (
      intro +
      controls +
      '<div class="enemyLine">首领阵容　' +
      (c.branches.find((b) => b.leader === chapterLeader)?.foes || [])
        .map(([id, lv]) => name(id) + ' Lv.' + lv)
        .join(' · ') +
      '</div>' +
      teamCard(data) +
      (t.approachRuns
        ? '<small class="trial">从最后一次治疗出发　' +
          t.approachWins +
          '/' +
          t.approachRuns +
          ' 胜 · ' +
          t.approachRate +
          '%</small>'
        : '') +
      '<small class="trial">首领战按满血开局，普通形态、无升阶和口味。经验从 1 级累计。</small>' +
      hints +
      brief(
        '成员与获取方式',
        S.box && missing.length
          ? b(ic('plus', 16) + ' 缺的加入补图路线', 'need:' + missing.join(','), 'chip')
          : '',
      ) +
      '<div class="howGet">' +
      sources +
      '</div>' +
      (c.pack ? '' : brief('其他参考队伍', pill(teams.length + ' 组')) +
      '<div class="variants">' +
      more +
      '</div><small>队伍以独立模拟结果排序，样本全胜仍有失败可能。</small>') + '</div>'
    )
  }
  let order = 0,
    rankId = 0
  const uiApi = {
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
    const sorted = [...rows].sort(
      (a, b) => Number(b.open && !b.reg) - Number(a.open && !a.reg) || Number(b.elite) - Number(a.elite),
    )
    if (!mini && id) enqueue({ id }, tier, 3)
    for (const t of sorted) {
      const n = mini ? 6 : Math.abs(order) || (filter === 'elite' ? t.next : 6)
      enqueue(t, n, t.open && !t.reg ? 1 : 0)
      if (t.elite && n === 6) enqueue(t, t.next, t.open ? 0 : 1)
    }
    for (const t of sorted) {
      enqueue(t, 6, -1)
      enqueue(t, Math.min(t.next || 5, 5), -1)
    }
  }
  function homeBosses() {
    const board = duelBoard(true)
    return `<div class="guideHeading duTitle"><h2>${ic('shine', 21)} ${S.box && S.targets.some((t) => !t.reg) ? '未收集的异色' : '神兽胜率'}</h2>${S.box ? board.summary : ''}${b('查看全部 ' + ic('next', 14), 'nav:catch', 'bare')}</div>${board.content()}`
  }
  function catchMain() {
    const options = S.box
      ? [
          ['missing', '未收集 ' + S.targets.filter((t) => !t.reg).length],
          ['fresh', '可打异色 ' + S.fresh.length],
          ['elite', '精英首通 ' + S.elites.length],
          ['caught', '已收集 ' + S.targets.filter((t) => t.reg).length],
        ]
      : []
    options.push(['all', '全部 ' + S.targets.length], ['star', '关注'])
    return (
      header('神兽胜率', b('队伍夹', 'go:saved', 'bare')) +
      `<div class="page duPage">
       <div class="duBar">${buttons(options, filter, 'filter', 'duTabs')}
       <label class="duSearch">${ic('find', 16)}<input id="duSearch" type="search" value="${esc(term)}" placeholder="搜名字、属性、编号"></label></div>
       ${!S.box ? '<div class="duIntro">同步后自动计算六档胜率' + b('同步 Box', 'sync', 'primary') + '</div>' : ''}
       <div class="duBar duSub" ${S.box ? '' : 'hidden'}><div id="duSummary"></div>
       ${
         S.box
           ? buttons(
               [
                 ['ready', '当前可借'],
                 ['own', '仅自有'],
                 ['all', '全名单预演'],
               ],
               scope,
               'scope',
               'duScope',
             )
           : ''
       }</div>
       <div class="duKey">${S.box ? '✓ 已完成　·　框选可打档　·　点胜率看队伍' : '点档位看挑战条件'}${S.box ? option('排序', [[0, '可打优先'], [6, '异色胜率'], ...[1, 2, 3, 4, 5].map((n) => [n, '精英 ' + stage[n]])], Math.abs(order), 'sortTier') : ''}</div>
       <div id="duList"></div></div>`
    )
  }
  function renderBoard(replaceDetail = false, scroll = false, enqueue = false) {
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
    t = Number.isInteger(t) && t >= 1 && t <= 6 ? t : 6
    const same = panel === 'ledger' && id === n && tier === t
    if (panel !== 'ledger') {
      const old = state()
      if (!skip) history.replaceState({ view: old, depth: history.state?.depth || 0 }, '')
      mode = 'catch'
      panel = 'ledger'
      term = ''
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
  const readerButton = () => ic(wideView ? 'list' : 'mini', 16) + (wideView ? '显示列表' : '全宽阅读')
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
       ic(
         { map: 'flag', manual: 'dex', ranks: 'medal', swap: 'sync', dex: 'catch', catch: 'shine' }[key] ||
           key,
         19,
       ) + s,
       'nav:' + key,
       (mode === 'grow' ? 'ranks' : mode) === key ? 'active' : '',
     ),
   )
   .join('')}</nav>
 ${b(ic('find', 19) + '<span>搜章节、精灵、招式</span><kbd>/</kbd>', 'search', 'findBar', '搜索')}
 <div class="userBar">${b(ic('box', 18) + '<span>Box' + (S.box ? ' <strong>' + S.members.length + '</strong>' : '') + '</span>', 'go:box', 'boxBtn', '我的 Box')}
 ${b(ic('sync', 18) + '<span>同步<span class="syncWord"> Box</span></span>', 'sync', 'syncBtn', readyToSync ? '正在同步' : '同步 Box')}</div></header>`
  }
  function header(title, side = '', icon = '', kicker = '') {
    const back = phoneSheet && mode === 'dex' ? b(ic('back', 18), 'back', 'round compactBack', '回列表') : ''
    return `<header class="sheetTitle">${back}${icon ? '<i>' + ic(icon, 21) + '</i>' : ''}<div>${kicker ? '<small>' + kicker + '</small>' : ''}<h2>${title}</h2></div>${side}${mode === 'dex' ? b(readerButton(), 'reader', 'chip viewSwitch') : ''}</header>`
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
            ? S.info.tower.top + ' 层'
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
        const r = Duels.extract(j?.result, stage),
          p = r?.baseline || r
        return b(
          sprite(t.id, 58, stage === 6) + '<span>' + (p?.team ? pct(p.value) : name(t.id)) + '</span>',
          'fight:' + t.id + ':' + stage,
          '',
          name(t.id),
        )
      })
      .join(
        '',
      )}</div>${list.length > 7 ? b(ic('next'), 'radar', 'round', '下一组') : ''}${b('全部' + ic('next', 13), 'nav:catch', 'bare')}</div>`
  }
  function attainable(r) {
    return r.growth ? r.growth.current : r.checkpoints.filter((c) => c.prob >= 0.8).at(-1)
  }
  function dailyLine(k, label, desc, power, ico, tone = 'green', done = false) {
    return b(
      `<span class="taskIcon ${tone}">${ico}</span><span class="rowWords"><strong>${label}</strong><small>${desc}</small></span><span class="rowValue">${power}</span>${ic('next', 16)}`,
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
    return pick ? '今日路线 · ' + MinePlans.names[pick.key] : '比较收益，选今日路线'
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
      roll = S.draw.reg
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
        minis('gem'),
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
        minis('candy'),
        'rose',
        S.left.candy === 0,
      ],
      [
        'bloc',
        '方块首领',
        name(S.boss) + ' · ' + flavor[S.flavor] + '味',
        remainingLabel('bloc'),
        sprite(S.boss, 56),
        'amber',
        S.left.bloc === 0,
      ],
      [
        'raid',
        '每日异色团战',
        S.raid[roll] ? region[roll] + ' · ' + name(S.raid[roll]) : raid ? raid + ' 区轮换' : '等游戏更新',
        S.draw.done?.[roll] ? '✓ 已完成' : roll ? '已抽取' : '看六区',
        minis('ball'),
        'cyan',
        !!S.draw.done?.[roll],
      ],
      [
        'tower',
        '对战塔',
        l ? '历史最高 ' + l.tower.top + ' 层' : '轮换与培养',
        l ? fmt(l.tower.bp) + ' BP' : '看奖励',
        minis('tower'),
        'blue',
        false,
      ],
      [
        'nursery',
        '培育屋',
        l?.nursery
          ? l.nursery.trainees.length + ' 只寄放 · ' + l.nursery.active.length + ' 只辅助'
          : '练级与孵蛋',
        available('nursery'),
        minis('egg'),
        'green',
        false,
      ],
    ].sort((a, b) => Number(a[6]) - Number(b[6]))
    const pick = rows
      .map(([k, label, description, v, ico, tone, done]) => {
        const j = jobsList.filter((j) => j.opt.mode === k).at(-1)
        const res = j?.result
        if (j?.error) v = '重试'
        if (j?.worker || j?.state === 'waiting') v = j.worker ? (j.progress || 1) + '%' : '排队中'
        if (res && k !== 'caves')
          description =
            k === 'tower'
              ? '冲 ' + res.checkpoint.floor + ' 层 · ' + pct(res.checkpoint.prob)
              : (attainable(res)?.label || res.checkpoint.label) +
                ' · ' +
                pct(attainable(res)?.prob ?? res.baseline.prob)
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
    ${b(ic('grow', 16) + ' 培养', 'nav:grow', 'chip')}
    ${b(ic('save', 16) + ' 队伍夹' + (plans.length ? ' ' + plans.length : ''), 'go:saved', 'chip')}
    ${l ? b(ic('bolt', 17) + (doing ? '计算中 · ' + doing : queueBatch ? '查看配队' : '一键配队'), 'batch', 'accent', '一键计算日常队伍') : b('同步 Box', 'sync', 'bare')}</div></div>
     ${!l ? `<div class="connect">${ic('sync', 20)}<div><strong>${S.box ? '更新日常进度' : '同步我的 Box'}</strong><small>${S.box ? '当前仅有精简 Box' : Site.publicPage ? '存档留在当前浏览器' : '仅在点击时读取已保存的进度'}</small></div>${b('同步', 'sync', 'primary')}</div>` : ''}
    <div class="guideTop"><div id="activityList">${pick}</div><div class="eventStack">
     ${r ? `<div class="feature"><div class="fringe"></div><div class="featureText"><small><i></i>${current ? '章节团战 · 进行中' : '下场团战 · ' + hm(s.at)}</small><h2>${r.nameZh}</h2><div>第 ${r.chapter} 章 · ${raidRating(r.megaId) ? fmt(HandbookRatings.grade(raidRating(r.megaId).score), 1) + ' 分 · ' : ''}${current ? '剩 ' + minutes(s.at + 3600000) : minutes(s.at) + '后'}</div><div class="featureBtns"><button class="raidLink" data-do="raidDraft:${r.megaId}">配队 ${ic('next', 13)}</button>${b('时间表 ' + ic('next', 13), 'go:raid', 'bare')}</div></div>${b(sprite(r.megaId, 140), 'mon:' + r.megaId, 'featureBoss')}${s.raids.length > 1 ? b('切换 ' + (s.raids.indexOf(r) + 1) + '/' + s.raids.length, 'switchRaid', 'switchRaid') : ''}</div>` : ''}
    ${raidHome()}</div></div>
    <div class="manualLink">${chapterLink()}</div><div id="homeBosses">${homeBosses()}</div>
    <div class="snapHeading"><h2>${ic('timer', 20)} 更多玩法</h2>${b('<small>' + (l ? new Date(l.tick).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }) + ' ' + hm(l.tick) + ' · 手动同步' : '未同步') + '</small>' + ic('next', 14), 'go:box', 'bare')}</div>
    ${quickTools()}
     </div>`
  }
  function quickTools() {
    return (
      '<section class="quickTools" aria-label="更多玩法">' +
      SnapshotTools.list()
        .map(([k, [, title, desc, id, tone]]) =>
          b(
            '<div class="quickPic">' +
              sprite(id, 62) +
              '</div><div><strong>' +
              title +
              '</strong><small>' +
              desc +
              '</small></div>' +
              ic('next', 15),
            'go:' + k,
            'quickItem ' + tone,
          ),
        )
        .join('') +
      '</section>'
    )
  }
  function minis(k) {
    const a = {
      gem: '<path d="m4 16 7-10h18l7 10-16 19Z" fill="#9578eb"/><path d="m4 16 9 1 7 18 7-18h9m-23 0 7-11 7 11Z" fill="#d2bcff"/><path d="m11 6 2 11M29 6l-2 11" fill="none"/><path d="m7 8 2-5 1 4 4 1-4 1-1 4-2-4-4-1Z" stroke="none" fill="white"/>',
      candy:
        '<path d="M13 24 3 23l1 13 13-2-3-9m9-10L23 5l13-2-1 13-9-1" fill="#ef5577"/><circle cx="20" cy="20" r="11" fill="#fff6da"/><path d="M11 25q-2-12 15-14M15 29q1-13 14-14" fill="none" stroke="#f07189" stroke-width="4"/>',
      tower:
        '<path d="M8 35h24l-4-5-3-15 5-4-5-3-5-5-5 5-5 3 5 4-3 15Z" fill="#f5fbff"/><path d="M13 15h14M12 21h16M11 27h18M6 35h28" stroke="#468bce" stroke-width="3"/><path d="M20 4V1m-5 7h10"/>',
      egg: '<path d="M34 24c0 16-28 16-28 0C6 14 15 4 20 4s14 10 14 20Z" fill="#fffce6"/><path d="M13 12c5 1 6 9 1 10s-7-3-1-10m17 3c-6-3-10 3-6 7s8 2 6-7M16 34c-5-10 9-11 10 0" fill="#5ace8f" stroke="none"/>',
      ball: '<circle cx="20" cy="20" r="15" fill="#fff"/><path d="M5 20a15 15 0 0 1 30 0Z" fill="#ff7055"/><circle cx="20" cy="20" r="5" fill="#fff"/><path d="M12 14q2-4 7-5" stroke="#fff"/>',
    }
    return `<svg width="36" height="36" viewBox="0 0 40 40" stroke="#23475a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${a[k]}</svg>`
  }

  function loadView(j) {
    if (!j) return emptyBox()
    seenJob = j.key
    if (j.error) return `<div class="empty">${esc(j.error)}${b('重试', 'retry', 'primary')}</div>`
    return `<div class="waiting" data-running><div class="inline"><strong>${j.worker ? '正在配队' : '等待前一项计算'}</strong>${b('停止', 'cancel', 'bare')}</div><progress max="100" value="${j.progress || 1}"></progress><small>${esc(j.label || '正在读取队伍')} · 可切到其他地点</small></div>`
  }
  function emptyBox() {
    return `<section class="empty"><span class="chBook" aria-hidden="true"></span><h3>${S.box ? '需要完整的游戏进度' : '用你的精灵配队'}</h3>${b('同步 Box', 'sync', 'primary')}${b('导入本地存档', 'file', 'bare')}</section>`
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
  function lineup(team, label, sub = '', detail = false, report) {
    if (!team?.length) return '<div class="note">没有合适的出场成员</div>'
    return teamCard(teamSet(team, label, sub, report), detail)
  }
  function teamSet(team, label, sub, report) {
    const shares = report && DuelPlans.damageShares({ ...report, team })
    const rest = shares ? Math.round((100 - shares.reduce((v, x) => v + x, 0)) * 10) / 10 : 0
    if (rest > 0) sub = (sub ? sub + ' · ' : '') + '轮换其他队员伤害 ' + rest + '%'
    return {
      title: label,
      subtitle: sub,
      units: team.map((m, i) => ({
        id: m.id,
        shiny: !!m.shiny,
        label: lineStats(m),
        share: shares?.[i],
        extra: [taste(m) || '口味未定', moves(m), shares ? '伤害 ' + shares[i] + '%' : '']
          .filter(Boolean)
          .join(' · '),
      })),
      stamp: S.info?.tick,
      time: Date.now(),
    }
  }
  function teamCard(set, open = false) {
    const index = clickRows.push(set) - 1
    return `<div class="squad"><div class="inline"><h3>${esc(set.title)}</h3>${b(ic('save', 16), 'store:' + index, 'round', '存入队伍夹')}${b(ic('copy', 16), 'copy:' + index, 'round', '复制阵容')}${b(ic('mini', 16), 'mini:' + index, 'round', '打开跟队小窗')}</div>
 ${set.subtitle ? '<small>' + esc(set.subtitle) + '</small>' : ''}
 <div class="units ${set.units.length > 6 ? 'many' : ''}">${set.units.map((m, i) => b(`<i>${i + 1}</i>${sprite(m.id, 65, m.shiny)}<b>${m.shiny ? '✦' : ''}${name(m.id)}</b><small>${m.label.startsWith('借') ? esc(m.label.split(' · ')[0]) + ' · ' : m.label.startsWith('需') ? '需获得 · ' : ''}${m.label.match(/R\d+/)?.[0] || ''} ${m.label.match(/Lv\.\d+/)?.[0] || ''}</small>${DuelPlans.damageBar(m.share)}`, 'mon:' + m.id, m.label.startsWith('借') ? 'guest' : '')).join('')}</div>
 <details ${open ? 'open' : ''}><summary>${set.chapter ? '核对出场顺序与等级' : '按顺序核对 · 口味与禁招'}</summary>${set.units.map((m, i) => `<label class="step"><input type="checkbox"><div><b>${i + 1}. ${m.shiny ? '✦' : ''}${name(m.id)}</b> · ${esc(m.label)}<small>${esc(m.extra || (set.chapter ? '参考等级' : '无需额外设置'))}</small></div></label>`).join('')}</details></div>`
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
    plans = [set, ...plans.filter((x) => teamText(x) !== teamText(set))].slice(0, 20)
    save('lineups', plans)
    flash('已存入队伍夹')
  }
  function showMini(set) {
    const code = Date.now().toString(36)
    save('floating' + code, set)
    const w = window.open('./index.html?mini=' + code, 'squad' + code, 'popup,width=384,height=675,resizable=yes')
    if (!w) {
      localStorage.removeItem('tide.floating' + code)
      stash(set)
      flash('小窗被拦截，已保存到队伍夹')
    }
  }
  function renderMini() {
    const code = new URLSearchParams(location.search).get('mini')
    let set = read('floating' + code, null)
    if (set) {
      sessionStorage.setItem('squad', JSON.stringify(set))
      localStorage.removeItem('tide.floating' + code)
    } else set = JSON.parse(sessionStorage.getItem('squad') || 'null')
    document.title = '跟队 · 龙猫来了'
    document.body.className = 'miniPage'
    if (!set) {
      root.innerHTML = '请从队伍中打开小窗'
      return
    }
    clickRows = [set]
    root.innerHTML = `<header class="miniHead">${logo}<h2>${esc(set.title)}</h2>${b(ic('copy'), 'copy:0', 'round', '复制')}</header><div class="miniInfo">${esc(set.subtitle)}</div>${set.units.map((m, i) => `<label class="miniUnit"><input type="checkbox">${sprite(m.id, 62, m.shiny)}<div><b>${i + 1}. ${name(m.id)}</b><small>${esc(m.label)}</small><small>${esc(m.extra)}</small></div></label>`).join('')}<button class="bare" data-do="resetMini">重新核对</button>`
  }
  function saved() {
    return (
      header('队伍夹', pill(plans.length + ' / 20')) +
      '<div class="page">' +
      (plans
        .map(
          (set, i) =>
            `<div class="inline markTime"><small>${new Date(set.time).toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}${set.stamp !== S.info?.tick ? ' · 旧进度' : ''}</small>${b('移除', 'remove:' + i, 'bare')}</div>${teamCard(set)}`,
        )
        .join('') ||
        `<div class="empty"><span class="chBook" aria-hidden="true"></span><h3>还没保存过队伍</h3><p>配好队点 ${ic('save')}，下次直接照着上。</p>${b('去选目标', 'nav:catch', 'primary')}</div>`) +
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
          ? `<div class="miniChange">${sprite(a.id, 44, a.shiny)}<span>${name(a.id)}<small>R${a.rank} Lv.${a.level} → R${o.rank} Lv.${o.level}</small></span></div>`
          : ''
      })
      .join(
        '',
      )}${x.bill ? '<p>消耗　' + (cost(x.bill.used) || '无') + '</p>' + (x.bill.affordable ? '' : '<p class="warn">还缺　' + (cost(x.bill.missing) || '库存待确认') + '</p>') : ''}${DuelPlans.feeding(x.bill, x.changes, uiApi)}${x.team || x.best?.team ? lineup(x.team || x.best.team, label, '', false, x.team ? x : x.best) : ''}</details>`
  }
  function target() {
    const t = S.targets.find((t) => t.id === id)
    if (!t) return header('神兽对战') + emptyBox()
    const z = tier === 6
    const mark = z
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
    const title = name(id) + ' · ' + (z ? '异色挑战' : '精英 ' + stage[tier])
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
    if (!S.box) {
      const d = D.core.targets.find((t) => t.id === id),
        sample = d?.low || d?.high
      const ref =
        z && sample
          ? brief('异色满练样本 · 区域加成 20%', pill(sample.wins + '/' + sample.n + ' 胜')) +
            '<div class="units">' +
            sample.ids.map((i) => b(sprite(i, 60, true) + '<b>' + name(i) + '</b>', 'mon:' + i)).join('') +
            '</div>'
          : ''
      return first + ref + emptyBox() + '</div>'
    }
    const screen = B.boss(id, tier, scope, false, 3)
    if (!screen?.result) return first + loadView(screen) + '</div>'
    const job = train ? B.boss(id, tier, scope, true, 3) : null
    const { current: v, original, training } = Duels.detail(screen.result, job?.result, tier)
    if (!v?.team?.length) return first + '<p>' + esc(v?.reason || '本档没有可用队伍') + '</p></div>'
    const view = DuelPlans.view(partyUI(title))
    let html = first + view.original(v, original)
    const goals = Duels.milestones(v.value)
    if (goals.length) {
      if (!job) {
        html += b(
          ic('grow', 17) + ' 提升胜率 <span>' + goals.map((x) => Duels.rate(x)).join('　') + '</span>',
          'deep',
          'dgStart',
        )
      } else if (!job.result) {
        html += loadView(job)
      } else {
        html += view.growth(v, training, job.picked)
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
      title,
    }
  }
  function compactDaily(k) {
    const candy = k === 'candy',
      tower = k === 'tower',
      o = extra[k],
      meta = Live.dailyMeta
    const j = B.daily(k, o),
      r = j?.result
    const title = roles[k],
      hint = tower ? '本周进度' : remainingLabel(k)
    let html = header(title, b('队伍夹', 'go:saved', 'bare'), '', hint) + '<div class="page">'
    if (!tower) {
      const fl = o.flavor || S.flavor
      html +=
        '<div class="inline controls">' +
        (candy
          ? option(
              '属性',
              [['', '选择属性'], ...meta.types.map((k) => [k, type(k)])],
              o.type || S.candy,
              'type',
            )
          : option(
              '首领',
              meta.bosses.map((i) => [i, name(i)]),
              o.boss || S.boss,
              'boss',
            ) +
            option(
              '口味',
              meta.flavors.map((k) => [k, flavor[k]]),
              fl,
              'flavor',
            ))
      const arr = candy ? meta.candy : fl === 'all' ? meta.weekend : meta.bloc
      html +=
        option(
          '目标',
          [[0, candy ? '下一档奖励' : '自动'], ...arr.map((t) => [t.stage, t.label])],
          o.stage || 0,
          'stage',
        ) + '</div>'
    }
    if (S.box && candy && !o.type && !S.candy)
      return html + '<p class="note">选今天的工厂属性，就能开始计算。</p></div>'
    if (!r)
      return (
        html +
        loadView(j) +
        (j?.preview?.team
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
    if (candy && r.growth)
      return (
        html +
        FactoryPlans.show(r, j.pick || 0, {
          ...partyUI(type(o.type || S.candy) + '系工厂 · ' + r.checkpoint.label),
          manual: !!o.stage,
        }) +
        '</div>'
      )
    const base = r.baseline,
      c = r.checkpoint
    const goal = (!tower && !o.stage && attainable(r)) || c
    const label = tower ? c.floor + ' 层' : goal.label,
      prob = tower ? c.prob : goal !== c ? goal.prob : base.prob
    html += band(pct(prob), label + ' 到达率', esc(goal.reward || ''), pill(base.n + ' 场'))
    if (goal !== c && c.label !== goal.label)
      html += '<small>下一目标 ' + c.label + ' · 到达率 ' + pct(base.prob) + '</small>'
    html += lineup(
      base.team,
      title + ' · ' + label,
      tower ? '开局队 · 平均 ' + fmt(base.mean) + ' 层' : esc(base.rewards || ''),
      false,
      base,
    )
    if (tower && base.waves?.length)
      html += `<details class="details"><summary>逐层换队样本</summary>${base.waves
        .slice(1)
        .map((x) => lineup(x.team, '第 ' + x.floor + ' 层'))
        .join('')}</details>`
    const upgradesList = tower ? r.bundles : r.options
    if (upgradesList?.length)
      html +=
        brief('培养备选 · ' + (tower ? label : c.label)) +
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
            `<div class="rewardRow"><b>${tower ? t.floor + ' 层' : t.label}</b><span>${esc(t.reward)}</span><strong>${t.claimed ? '已领' : pct(t.prob)}</strong></div>`,
        )
        .join('')
    return html + '</div>'
  }
  const caveNames = {
    flooded: '水淹洞窟',
    volcanic: '火山洞窟',
    crystal: '水晶洞窟',
    dark: '幽暗洞窟',
    ancient: '远古洞窟',
    galleries: '普通坑道',
    lush: '繁茂洞窟',
    industrial: '工业洞窟',
    frozen: '冰冻洞窟',
    ossuary: '骸骨洞窟',
    hideout: '秘密基地',
    meteor: '陨石洞窟',
  }
  function caveView() {
    const heading = header(
      '地下通道',
      b(ic('timer', 16) + ' 已派队伍', 'go:review', 'chip trLink'),
      '',
      remainingLabel('caves'),
    )
    if (!S.info) return heading + '<div class="page">' + emptyBox() + '</div>'
    const l = S.info,
      pick = MinePlans.get(l)
    const bays =
      '<div class="bayGrid">' +
      (l.caves || [])
        .map(
          (a, i) =>
            `<div><small>${i + 1} 号 · ${a.busy ? (l.caveEnds[i] > Date.now() ? hm(l.caveEnds[i]) + ' 返' : '待领取') : '空闲'}</small><b>${caveNames[a.theme] || '待刷新'}</b></div>`,
        )
        .join('') +
      '</div>'
    if (S.left.caves === 0)
      return (
        heading +
        '<div class="page">' +
        bays +
        '<div class="empty"><h3>今天的派遣已用完</h3>' +
        b('查看已派队伍', 'go:review', 'chip') +
        '</div></div>'
      )
    const j = B.daily('caves', extra.caves)
    const plans = j?.result?.plans || j?.previous || j?.plans
    const key = pick?.key,
      plan = plans?.[key]
    if (j?.result && plan?.schedule?.follow) MinePlans.set(l, key, extra.caves.loan, plan.schedule.follow)
    const title = key ? '今天走「' + MinePlans.names[key] + '」' : '今天想多拿什么？'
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
    const full =
      ['Chrome 本机', '本机存档'].includes(read('live', null)?.source) &&
      l.tick > 0 &&
      l.seq?.length === S.box?.mons?.length
    const preview = '<div id="mrProjection">' + MinePlans.report(window.personalCaves?.report(l)) + '</div>'
    const top = `<div class="mrHeading"><h3>${title}</h3><small>${key ? '同步后继续这条路线' : '选定后沿用到今日重置'}</small></div>`
    const warning = full
      ? ''
      : '<div class="mrMissing">至尊优先 · 存档推演需要完整存档' +
        b(Site.publicPage ? '同步 Box' : '同步本机 Box', 'localSync', 'chip') +
        '</div>'
    const loading = j?.result ? '' : loadView(j)
    if (j?.previous && !j.result && !j.error) j.label = '正在按新路线复核'

    const none = j?.result && !Object.values(plans).some((p) => p.rows?.length)
    const table = `<section id="mineChoices">
      <div class="mrBar"><b>剩余 ${S.left.caves} 趟 · 平均收益</b>${loan}</div>
      <div id="mrGrid">${MinePlans.grid(plans, key, !!j?.result)}</div>
      ${loading}${none ? '<p>' + esc(Object.values(plans)[0]?.notes?.[0] || '没有可派的队伍，收队后再同步。') + '</p>' : ''}
      <small class="mrHint">完整奖池均值 · 折价已含直接碎片 · 用时按并发计算</small>
    </section>`
    const teams =
      plan && (j?.result || j?.previous || plan.schedule?.followMode === 'continued')
        ? ordinaryTeams(plan, key)
        : ''
    return (
      heading +
      `<div class="page" id="app"><div id="mineStudy">${top}${warning}<div id="mrOptIn"></div>${preview}${table}
    <section class="passages">${bays}<div id="mrParties">${teams}</div></section></div></div>`
    )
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
      '至尊 ' +
      fmt(x.geodes?.[4], 3) +
      ' · 传说 ' +
      fmt(x.geodes?.[3], 2) +
      ' · 糖果 ' +
      fmt(x.candy, 1) +
      ' · 碎片 ' +
      fmt(x.shards, 0)
    let html =
      brief(title, b('重新排队', 'mineAgain', 'chip')) +
      (status ? '<small class="mrHint">' + status + '</small>' : '') +
      '<div class="mrSub">' +
      MinePlans.names[key] +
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
        .map((x) =>
          lineup(
            x.team,
            x.bay +
              1 +
              ' 号 · ' +
              (caveNames[x.theme] || '洞窟') +
              ' · ' +
              x.floor +
              ' 层出发 → 预计通过 ' +
              fmt(x.mean, 0) +
              ' 层',
            caveTime(s, x.startMin + x.minutes) + ' 预计返回 · ' + teamLoot(x),
            false,
            x,
          ),
        )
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
                .map((y) => (caveNames[y.theme] || '待刷新') + ' ' + pct(y.p, 0))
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
    const next = j?.result?.plans?.[key]
    if (!replan && !next?.rows?.length) return
    window.personalCaves?.forget()
    MinePlans.set(S.info, key, extra.caves.loan, replan ? null : next?.schedule?.follow)
    // All six plans have just been independently re-scored. When switching
    // release the old trios and start a fresh comparison with the new goal first.
    if (old || replan) {
      B.stop(j.key)
      const fresh = B.daily('caves', extra.caves)
      if (!replan) fresh.previous = j.result.plans
    }
    sheet(true)
    if (!replan) $('#app .passages')?.scrollIntoView({ block: 'start' })
    flash('今日路线 · ' + MinePlans.names[key])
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
        units: x.team.map((m) => ({
          id: m.id,
          shiny: m.shiny,
          label: 'Lv.' + m.level + ' · ' + m.rank + '阶',
          extra: m.i != null ? '#' + (m.i + 1) : '',
        })),
      }
      finish('<p>' + esc(r.placeZh) + '</p>' + teamCard(set) + b('本章路线', 'read:' + r.chapter, 'chip'))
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
        sprite(175, 62) +
        '<div><b>今日对手待同步</b><small>在游戏里打开团战后同步 Box</small></div>' +
        b('同步', 'sync', 'chip') +
        '</div>'
      )
    return `<div class="raGrid ${compact ? 'raSmall' : ''}">${all
      .map((x) => {
        const { k, n, score } = x,
          done = S.draw.done?.[k],
          got = S.shiny.has(n),
          picked = S.draw.reg === k
        if (!get(n)) return '<div class="raEntry raWait"><small>' + esc(region[k]) + '</small>待公布</div>'
        const value = score ? fmt(HandbookRatings.grade(score.score), 1) : '暂无评分',
          title = score?.id && score.id !== n ? name(score.id) + ' ' + value : value
        return b(
          `<div class="raArea">${esc(region[k])} <em>${done ? '已完成' : picked ? '已抽取' : got ? '已收集' : x === best ? '最高分' : ''}</em></div>${sprite(n, compact ? 46 : 73, true)}<div class="raText"><strong>${esc(name(n))}</strong>${compact ? '' : types(n)}<div class="raScore">${esc(title)}${compact || !score ? '' : '<small>第 ' + score.rank + ' 名</small>'}</div>${compact ? '' : '<small>' + (got ? '✓ 异色已收集' : '异色未收集') + '</small>'}</div>`,
          score ? 'score:' + score.id : 'mon:' + n,
          'raEntry ' + (picked ? 'drawn' : done ? 'complete' : best === x ? 'highest' : ''),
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
      b('综合评分 ' + ic('next', 14), 'go:raid', 'bare') +
      '</div>' +
      dailyOpponents(true) +
      '</section>'
    )
  }

  function raids() {
    const slots = B.times(),
      list = slots.flatMap((s) => s.raids.map((r) => ({ ...r, at: s.at })))
    const bosses = [...new Map(list.map((r) => [r.megaId, r.nameZh]))]
    const picked = list.filter(
      (r) =>
        (!weekFilter || weekFilter === r.megaId) && (!missingStone || !S.info?.atlas.stones?.[r.key]?.normal),
    )
    let prev = ''
    return (
      header('每日团战', b('精灵评分', 'nav:ranks', 'chip')) +
      '<div class="page">' +
      brief('今日异色', pill(S.draw.reg ? region[S.draw.reg] + '已抽取' : '每日轮换')) +
      dailyOpponents() +
      '<small class="raHint">幼体按常规进化后的最高分显示</small>' +
      brief('章节团战', pill('本地时间 · 还需满足天气')) +
      '<div class="inline controls">' +
      option('首领', [[0, '全部'], ...bosses], weekFilter, 'week') +
      (S.info ? b('缺普通石', 'stone', 'chip ' + (missingStone ? 'on' : '')) : '') +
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
    const p = S.info?.nursery
    let h = header('培育屋', b('孵蛋预览', 'go:eggs', 'chip')) + '<div class="page">'
    if (!p) return h + emptyBox() + '</div>'
    h += buttons(
      [
        ['xp', '寄放练级'],
        ['eggs', '孵蛋试算'],
      ],
      helper,
      'helper',
      'stretch',
    )
    // Keep the trainee slots fixed. Copies in the PC are distinct candidates.
    // Old projections without Box positions still identify the active helpers.
    const mine = [
      ...p.active,
      ...S.members.flatMap((m, i) => {
        const flags = S.info.seq?.[i]
        if (m.source !== 'box' || (flags?.otherSide ?? m.away) || flags?.team || flags?.deployed) return []
        return [{ ...m, i }]
      }),
    ]
    if (helper === 'xp') {
      const t = p.trainees.map((m) =>
        get(m.id).typesZh.map((zh) => Object.keys(D.meta.types).find((k) => type(k) === zh)),
      )
      const buffs = t.map((types) => Live.nurseryBoost(p.active, types))
      const best = t.length && Live.nurseryPairs(mine, t, p.support)[0],
        avg = buffs.reduce((s, x) => s + x, 0) / (t.length || 1)
      h +=
        brief('寄放 ' + t.length + ' / ' + p.slots, pill('Lv.' + p.level)) +
        p.trainees
          .map((m, i) =>
            entry(
              m.id,
              lineStats(m),
              '×' + fmt((m.shiny ? 5 : 1) * (1 + buffs[i] / 100), 2),
              undefined,
              m.shiny,
            ),
          )
          .join('')
      h +=
        brief('当前辅助', pill('平均 +' + fmt(avg) + '%')) +
        p.active
          .map((m) =>
            entry(
              m.id,
              lineStats(m),
              m.until > Date.now() ? hm(m.until) + ' 解锁' : '可更换',
              undefined,
              m.shiny,
            ),
          )
          .join('')
      if (best && best.average > avg)
        h +=
          brief('推荐组合', pill('平均 +' + fmt(best.average) + '%', true)) +
          best.helpers.map((m) => entry(m.id, lineStats(m), '', undefined, m.shiny)).join('') +
          '<small>按寄放位等权计算，未计取回等待。</small>'
      else
        h +=
          '<p>' +
          (best
            ? '当前加成已是候选组合中最高。'
            : t.length
              ? '暂时没有可另派的经验辅助。'
              : '寄放后同步可比较辅助加成。') +
          '</p>'
    } else {
      const parent = mine
        .filter((m) => m.id === 132)
        .sort((a, b) => Number(b.shiny) - Number(a.shiny) || b.rank - a.rank)[0]
      if (!parent) return h + '<p>产蛋需要一只可上岗的百变怪。放进辅助位后再同步 Box。</p></div>'
      const second =
        p.support >= 2
          ? mine.filter((m) => [113, 440, 242].includes(m.id)).sort((a, b) => b.rank - a.rank)[0]
          : null
      const ditto = parent.shiny ? parent.rank : -1,
        nurse = second?.rank ?? -1,
        a = Live.nurseryEggs({ shiny: eggParent, ditto, nurse, berries: berry, victini: false })
      h +=
        brief('亲本与树果') +
        buttons(
          [
            [1, '异色亲本'],
            [0, '普通亲本'],
          ],
          +eggParent,
          'parent',
          'stretch',
        ) +
        option(
          '靛莓果 · 库存 ' + p.berries[3],
          [0, 1, 2].map((n) => [n, n + ' 份']),
          berry,
          'berry',
        ) +
        band(
          pct(a.prob, 3),
          '首颗异色概率',
          spanTime(a.min) +
            '孵化 · 双蛋 ' +
            a.twins +
            '%' +
            (a.twins ? ' · 第二颗异色 ' + pct(a.second, 3) : ''),
        ) +
        brief('辅助组合', pill('已开 ' + p.support + ' 位')) +
        entry(132, lineStats(parent), parent.shiny ? '异色概率加成' : '可产蛋', undefined, parent.shiny) +
        (second
          ? entry(second.id, lineStats(second), '加速孵化 · 双蛋', undefined, second.shiny)
          : p.support < 2
            ? '<p>达到 2,500 积分后，才能同时派护士。</p>'
            : '') +
        (berry > p.berries[3] ? '<p>库存不足，以上按补齐靛莓果试算。</p>' : '') +
        '<small>仅适用于可产异色蛋的亲本，不含比克提尼。</small>'
    }
    return h + '</div>'
  }
  function libraryHead(title, icon, extra = '') {
    return `<div class="libHead"><h1>${ic(icon, 25)}${title}</h1>${extra}</div><label class="lookup">${ic('find', 20)}<input type="search" id="term" autocomplete="off" placeholder="${mode === 'kit' ? '找工具' : '搜名字、编号、属性、地点或招式'}" value="${esc(term)}"></label>`
  }
  const toggle = (arr, k) => (arr.includes(k) ? arr.filter((n) => n !== k) : [...arr, k])
  const addBtn = (n) =>
    b(
      chosen.includes(n) ? '✓' : '＋',
      'add:' + n,
      'plus ' + (chosen.includes(n) ? 'on' : ''),
      (chosen.includes(n) ? '移出路线 ' : '加入路线 ') + name(n),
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
  function dexTiles() {
    const list = searchRows(
      normalize(term),
      (m) =>
        (!area || area === m.region) &&
        (dexFilter === 'normal'
          ? !S.normal.has(m.id)
          : dexFilter === 'shiny'
            ? !S.shiny.has(m.id)
            : dexFilter === 'star'
              ? pinned.includes(m.id)
              : true),
    )
    return (
      list
        .map(
          ({ m, hit, p }) =>
            `<div class="tile dexTile ${id === m.id && panel === 'mon' ? 'selected' : ''}">${b(`<span class="tileTop"><span>#${m.num}</span>${S.shiny.has(m.id) ? '✦' : S.normal.has(m.id) ? '✓' : ''}</span>${sprite(m.id, 78, dexFilter === 'shiny')}<strong>${name(m.id)}</strong><small>${p === 2 ? esc(hit) : types(m.id)}</small>`, 'mon:' + m.id, 'species')}${addBtn(m.id)}</div>`,
        )
        .join('') || '<p>没有匹配的精灵</p>'
    )
  }
  function dexMain() {
    return (
      libraryHead('图鉴补全', 'dex', b(ic('map') + ' 路线 ' + chosen.length, 'go:route', 'primary')) +
      '<div class="filters">' +
      buttons(
        [
          ['all', '全部'],
          ['normal', '缺普通'],
          ['shiny', '缺异色'],
          ['star', '关注'],
        ],
        dexFilter,
        'dexFilter',
      ) +
      option('地区', [['', '全部'], ...Object.entries(region)], area, 'area') +
      '</div><div class="tiles" id="tiles">' +
      dexTiles() +
      '</div>'
    )
  }
  const places = (where) => [...new Set(where)].join('、') || '本章'
  function routeView() {
    const remaining = chosen.filter((i) => !routeDone.includes(i)),
      a = B.itinerary(remaining)
    let h =
      header('补图路线', chosen.length ? b(ic('copy') + ' 复制', 'copyroute', 'bare') : '') +
      '<div class="page">'
    if (!chosen.length) {
      const pool = D.dex
        .filter(
          (m) => (!area || area === m.region) && !(dexFilter === 'shiny' ? S.shiny : S.normal).has(m.id),
        )
        .map((m) => m.id)
      const best = B.itinerary(pool).plans.slice(0, 4)
      h +=
        '<div class="routeIntro">' +
        sprite(25, 82) +
        '<div><h3>这趟想抓谁？</h3><small>点 ＋ 加入，自动合并同一章的地点。</small></div></div>' +
        brief((S.info ? '缺得最多的章节' : '同章可收集') + (dexFilter === 'shiny' ? ' · 异色' : '')) +
        best
          .map(({ ch, items }) =>
            b(
              '<div class="rowWords"><strong>第 ' +
                ch +
                ' 章 · ' +
                esc(B.sources.get(ch)?.nameZh || '') +
                '</strong><span class="stack">' +
                items
                  .slice(0, 5)
                  .map(([n]) => sprite(n, 47))
                  .join('') +
                '</span></div>' +
                pill('＋ ' + items.length + ' 只', true),
              'chapter:' + items.map((i) => i[0]).join(','),
              'row',
            ),
          )
          .join('')
    } else {
      h += band(
        a.plans.length + ' 站',
        '按章节合并',
        '剩余 ' + remaining.length + ' / ' + chosen.length + ' 只',
        b('清空', 'clear', 'bare'),
      )
      const item = (n, s) =>
        '<div class="stop">' +
        b(
          routeDone.includes(n) ? '✓' : '',
          'check:' + n,
          'tick ' + (routeDone.includes(n) ? 'on' : ''),
          '勾选 ' + name(n),
        ) +
        entry(n, s) +
        b(ic('close', 14), 'add:' + n, 'bare', '移出 ' + name(n)) +
        '</div>'
      h += a.plans
        .map(
          ({ ch, items }, i) =>
            brief('第 ' + ch + ' 章 · ' + esc(B.sources.get(ch)?.nameZh || ''), pill(items.length + ' 只')) +
            items.map(([n, w]) => item(n, places(w))).join(''),
        )
        .join('')
      if (a.other.length)
        h +=
          brief('其他获取方式') +
          a.other
            .map((n) => item(n, get(n).legendInfo?.place || get(n).evoFrom?.cond || '查获取条件'))
            .join('')
      if (routeDone.length)
        h += brief('已勾选', pill('仅记录在本机')) + routeDone.map((n) => item(n, '已完成')).join('')
    }
    return h + '</div>'
  }
  function profile() {
    const m = get(id),
      t = S.targets.find((t) => t.id === id),
      l = m.legendInfo
    if (!m) return header('图鉴') + '<p>暂无资料</p>'
    const link = (o, before) =>
      entry(o.id, (before ? '由此进化 · ' : '进化为 · ') + o.cond) +
      (o.itemSource?.first?.zh
        ? '<details class="details"><summary>道具在哪拿</summary><p>' +
          esc(o.itemSource.first.zh) +
          '</p></details>'
        : '')
    return (
      header(name(id), star(id), '', '#' + m.num + ' · ' + (region[m.region] || '')) +
      '<div class="page">' +
      `<div class="focus">${b(sprite(id, 110, shade), 'shade', '', '切换普通和异色')}<div><b>${types(id)}</b><small>${m.nameEn}</small>${pill(S.normal.has(id) ? '已登记' : '未登记', S.normal.has(id))}${pill(S.shiny.has(id) ? '✦ 异色' : '缺异色', S.shiny.has(id))}</div>${b(shade ? '看普通' : '看异色', 'shade', 'bare')}</div>
 <div class="inline profileBtns">${t ? b('挑战配队', 'fight:' + id + ':' + (t.elite ? t.next : 6), 'primary') : ''}${b(chosen.includes(id) ? '查看路线' : '＋ 补图路线', chosen.includes(id) ? 'go:route' : 'add:' + id, 'chip')}${b('算培养', 'budget:' + id, 'chip')}</div>` +
      ratingHint(id) +
      (l
        ? brief('获取条件') + '<b>' + esc(l.place) + '</b> ' + esc(l.env) + '<p>' + esc(l.cond) + '</p>'
        : '') +
      (m.habitats.length
        ? brief('出没地点') +
          m.habitats.map((t) => '<p class="spotNote">' + ic('pin', 16) + esc(t) + '</p>').join('')
        : '') +
      (m.evoFrom || m.evoTo.length
        ? brief('进化') +
          (m.evoFrom ? link(m.evoFrom, true) : '') +
          m.evoTo.map((o) => link(o, false)).join('')
        : '') +
      brief('种族值', pill('合计 ' + m.bst)) +
      Object.entries(m.stats)
        .map(
          ([k, v]) =>
            `<div class="stat"><span>${prop[k]}</span><progress value="${v}" max="255"></progress><b>${v}</b></div>`,
        )
        .join('') +
      brief('升级招式', pill('威力 / 命中')) +
      (m.learn401 || m.topMoves || [])
        .map(
          (x) =>
            `<div class="rewardRow"><span>Lv.${x.lv}　${x.nameZh}</span><small>${x.typeZh || ''}</small><b>${x.power || '—'} / ${x.acc || '—'}</b></div>`,
        )
        .join('') +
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
      b('看评分', 'score:' + n, 'bare') +
      '</div>'
    )
  }
  const toolsList = [
    ['nav:ranks', '精灵评分', 'medal', '属性榜 潜力 排行榜 scorer'],
    ['nav:swap', '交换推荐', 'sync', '我想换 交换 异色 换入 进化链'],
    ['go:day', '今日清单', 'flag', '每日 日常'],
    ['go:saved', '队伍夹', 'save', '保存 阵容'],
    ['go:box', '我的 Box', 'box', '存档 导入 同步'],
    ['nav:catch', '神兽对战', 'catch', '精英 异色 闪光 胜率'],
    ['nav:dex', '图鉴补全', 'dex', '路线 进化 招式'],
    ['nav:grow', '培养计划', 'grow', '评分 预算 宝石'],
    ['go:caves', '地下通道', 'gem', '挖矿 晶洞'],
    ['go:review', '已派队伍', 'timer', '地下通道 通关层数 历史 记录 派遣 复盘'],
    ['go:bloc', '方块首领', 'medal', '口味'],
    ['go:candy', '糖果工厂', 'bolt', '属性'],
    ['go:tower', '对战塔', 'tower', '爬塔'],
    ['go:nursery', '培育屋', 'grow', '孵蛋 离线 经验'],
    ['go:raid', '每日团战', 'cal', '超级 章节 每日'],
    ...SnapshotTools.list().map(([k, [, title, desc]]) => [
      'go:' + k,
      title,
      'star',
      desc +
        ' ' +
        ({ taste: '口味 方块', rest: '离线 神兽 盖欧卡', eggs: '培育屋 蛋', casino: '游戏厅 转轴' }[k] || ''),
    ]),
  ]
  function toolGrid(q) {
    const rows = toolsList.filter(([, t, , hint]) => (t + hint).toLowerCase().includes(q))
    return rows.map(([k, t, i]) => b(ic(i, 19) + t, k, 'tool')).join('') || '<p>未找到工具</p>'
  }
  function kitGrid(q) {
    if (q) return '<div class="toolGrid">' + toolGrid(q) + '</div>'
    const group = (label, rows) =>
      brief(label) +
      '<div class="toolGrid">' +
      rows
        .map(([k, t, i, desc]) =>
          b('<i>' + ic(i, 21) + '</i><strong>' + t + '</strong>' + ic('next', 16), k, 'tool'),
        )
        .join('') +
      '</div>'
    return (
      group('每日配队', toolsList.slice(8, 14)) +
      brief('更多玩法') +
      quickTools() +
      group('图鉴与队伍', toolsList.slice(0, 8))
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
      header('我的 Box', b('导入存档', 'file', 'bare')) +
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
    const hits = q
      ? D.chapters
          .filter(
            (c) =>
              [String(c.chapterNo), '第' + c.chapterNo + '章', 'ch.' + c.chapterNo].includes(q) ||
              [c.nameZh, c.routeSummaryZh, ...c.branches.map((b) => b.leader)].some((x) => x?.includes(q)),
          )
          .slice(0, 8)
          .map((c) =>
            b(
              '<span class="rowWords"><strong>第 ' +
                c.chapterNo +
                ' 章 · ' +
                esc(c.nameZh) +
                '</strong><small>' +
                esc(c.routeSummaryZh) +
                '</small></span>' +
                ic('next'),
              'read:' + c.chapterNo,
              'row',
            ),
          )
          .join('')
      : ''

    const tools = toolGrid(q),
      results = q ? searchRows(q).slice(0, 45) : []
    return (
      (tools.startsWith('<p>') ? '' : '<div class="toolGrid">' + tools + '</div>') +
      hits +
      (q
        ? results
            .map(({ m, p, hit }) =>
              entry(
                m.id,
                p === 2 ? hit : '#' + m.num + ' · ' + (m.habitats[0] || m.legendInfo?.place || m.nameEn),
                types(m.id),
              ),
            )
            .join('') || (!hits && tools.startsWith('<p>') ? '<p>换个关键词试试</p>' : '')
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
  const panels = {
    ...Object.fromEntries(
      SnapshotTools.list().map(([k, [, t]]) => [
        k,
        () => header(t, b('工具箱', 'nav:kit', 'bare')) + SnapshotTools.panel(k),
      ]),
    ),
    chapterBook: chapterView,
    ledger: catchMain,
    ranks: () => toolPage('精灵评分', b('培养计划', 'nav:grow', 'chip')),
    swap: () => toolPage('交换推荐', b('已挂订单', 'go:offers', 'chip')),
    review: () => toolPage('已派队伍', b('地下通道', 'go:caves', 'chip')),

    day: today,
    raid: raids,
    nursery,
    mon: profile,
    grow: () => toolPage('培养计划', b('精灵评分', 'nav:ranks', 'chip')),
    route: routeView,
    saved,
    caves: caveView,
    box: boxPanel,
    candy: () => compactDaily('candy'),
    bloc: () => compactDaily('bloc'),
    tower: () => compactDaily('tower'),
  }
  function sheet(keep = false) {
    const y = keep ? $('.page')?.scrollTop : 0
    clickRows = []
    seenJob = null
    if (mode === 'kit' && panel === 'day') {
      mountMine(false)
      return
    }
    $('.sheet').innerHTML = panels[panel]()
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
    if (panel === 'review') {
      if (!S.info?.trips)
        $('#afterPage').innerHTML =
          '<div class="duIntro">' +
          (S.info
            ? '这份 Box 缺少派遣记录。可以重新加载个人扩展并同步，或读取本机默认用户。'
            : '同步一次 Box，就能查看已派队伍。') +
          b(S.info ? '同步本机 Box' : '同步 Box', S.info ? 'localSync' : 'sync', 'primary') +
          '</div>'
      else Trips.mount($('#afterPage'), uiApi)
    }
    mountMine(panel === 'caves')
    if (SnapshotTools.registered(panel)) SnapshotTools.mount()
    if (y && $('.page')) $('.page').scrollTop = y
  }
  function render(keep = false, right = false) {
    const y = keep ? $('.library')?.scrollTop : 0,
      x = keep ? $('.page')?.scrollTop : 0
    const split = mode === 'dex'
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
    extra.caves.loan = MinePlans.get(S.info)?.loan || 'ready'
    if (MinePlans.get(S.info)?.key !== 'premium' || S.left.caves === 0) window.personalCaves?.forget()
    queueBatch = false
    radarStart = 0
    if (!S.box) filter = 'all'
    else if (panel === 'ledger' && !id) filter = S.targets.some((t) => !t.reg) ? 'missing' : 'all'
    extra.candy = {}
    render(true)
    radarScan()
  }
  function radarScan() {
    if (S.box && mode === 'map' && panel === 'day') {
      const list = S.targets.filter((t) => !t.reg)
      queueDuels(list.length ? list : S.targets.slice(0, 6), true)
      if ($('#homeBosses')) $('#homeBosses').innerHTML = homeBosses()
    }
  }
  const gameLink = '<a href="https://pokecatch-online.app/" target="_blank" rel="noopener noreferrer">打开游戏</a>'
  function connectBox() {
    const phone = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints>1 && /Macintosh/.test(navigator.userAgent))
    const edge = navigator.userAgent.includes('Edg/')
    const address = edge ? 'edge://extensions' : 'chrome://extensions'
    const importButton = b('导入存档 JSON', 'file', phone ? 'primary' : 'chip')
    if (phone) return modal('添加我的 Box','<p>在手机上选择存档文件，或在电脑上用 Chrome / Edge 同步游戏。</p>'+importButton,'connectBox')
    modal('同步我的 Box', `<div class="setupCard">
      <strong>电脑首次使用 · Chrome / Edge</strong>
      <p>存档留在本机。装好后，点同步即可配队。</p>
      <button class="primary" id="getCompanion">下载同步助手</button>
      </div><ol><li>解压下载的 ZIP，保留文件夹。</li>
      <li>在地址栏打开 <code>${address}</code> <button class="chip" id="copyAddress">复制</button>，开启「开发者模式」，选择「加载已解压的扩展程序」，选中刚解压的文件夹。</li>
      <li>在同一浏览器${gameLink}，刷新本页，再点「同步 Box」。</li></ol>
      <div class="setupAlt">已有存档文件？${importButton}</div>`, 'connectBox')
    const download = $('#getCompanion'), copyButton = $('#copyAddress')
    copyButton.onclick = async () => {
      try { await navigator.clipboard.writeText(address); copyButton.textContent='已复制' }
      catch { copyButton.textContent='请手动复制' }
    }
    download.onclick = async () => {
      download.disabled = true
      download.textContent = '正在打包…'
      try {
        const addon = await import('../work/connect.js')
        addon.download()
        download.textContent = '重新下载同步助手'
      } catch { download.textContent = '下载失败，点击重试' }
      finally { download.disabled = false }
    }
  }
  async function updateBox(local = false) {
    if (readyToSync) return
    readyToSync = true
    $('.syncBtn')?.classList.add('syncing')
    try {
      const fingerprint = () => JSON.stringify([S.box, S.info ? { ...S.info, tick: 0 } : null]),
        old = fingerprint()
      if (Site.publicPage && !Site.companion) return connectBox()
      if (Site.companion ? await Site.syncGame() : await B.sync(local)) {
        if (Site.companion) {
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
        flash('同步完成 · ' + S.members.length + ' 只')
        return true
      }
    } catch (e) {
      modal('同步未完成', '<p>' + esc(e.message) + '</p>' + (Site.companion ?
        '<div class="setupAlt">' + gameLink + b('重新同步','sync','primary') + b('导入 JSON','file','chip') + '</div>' :
        b('导入 JSON', 'file', 'primary')), 'connectBox')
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
  async function importFile(f) {
    if (!f) return
    try {
      if (f.size > 30e6) throw Error('文件过大')
      const raw = await f.text(),
        v = JSON.parse(raw)
      const full = !!(v.adv && v.lastTick)
      let data
      if (full) {
        if (Site.publicPage) data = Live.projectFull(v)
        else {
          const response = await fetch('/snapshot-import', {
            method: 'POST',
            cache: 'no-store',
            headers: { 'X-Tide': 'manual-box', 'X-Min-Tick': String(S.info?.tick || 0) },
            body: raw,
          })
          data = await response.json()
          if (!data.info) throw Error(data.error || '无法读取完整存档')
        }
      } else data = { box: Engine.parseBox(raw) }
      if (B.commit(data, full ? '本机存档' : '手动导入')) {
        if (Site.publicPage) Site.accept(full ? v : null)
        readMineState()
        window.personalCaves?.forget()
        refresh()
        flash('已导入 ' + S.members.length + ' 只')
      }
    } catch (e) {
      flash('导入失败 · ' + e.message)
    }
  }
  function file() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = () => importFile(input.files[0])
    input.click()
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
      order,
      rankId,
      chapterNo,
      bookTeam,
      chapterLeader,
      chapterOrder,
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
      order = 0,
      rankId = 0,
      chapterNo = 0,
      bookTeam = 0,
      chapterLeader = '',
      chapterOrder = 'owned',
    } = o)
    render()
    if ($('.library')) $('.library').scrollTop = o.sy
    if ($('.page')) $('.page').scrollTop = o.py
  }
  function navigate(action, a, v, skip = false) {
    const before = state()
    if (action === 'read') {
      mode = 'manual'
      panel = 'chapterBook'
      phoneSheet = true
      chapterNo = save('lastRead', B.sources.has(+a) ? +a : activeChapter().chapterNo)
      bookTeam = 0
      chapterLeader = document.getElementById('quickBook')?.dataset.opponent || ''
    } else if (action === 'nav') {
      mode = a
      term = ''
      phoneSheet = false
      panel = {
        map: 'day',
        manual: 'chapterBook',
        catch: 'ledger',
        ranks: 'ranks',
        swap: 'swap',
        dex: 'route',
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
        order = 0
        train = false
      }
    } else {
      phoneSheet = true
      if (action === 'go') {
        panel = a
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
        shade = dexFilter === 'shiny'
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
        panel === 'chapterBook'
          ? 'chapter/' + activeChapter().chapterNo
          : action === 'nav' && a === 'map'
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
    if (key === 'chapter' || key === 'manual') navigate('read', a, null, true)
    else if (!key || ['today', 'home'].includes(key)) navigate('nav', 'map', null, true)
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
      mode = 'dex'
      navigate('go', 'route', null, true)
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
    history.replaceState({ view: state(), depth: 0 }, '')
  }
  function updateRoute() {
    save('routeSet', chosen)
    routeDone = save(
      'routeDone',
      routeDone.filter((n) => chosen.includes(n)),
    )
    if (panel === 'mon') return navigate('go', 'route')

    panel = 'route'
    render(true, true)
  }
  function act(code) {
    const [k, a, v] = code.split(':'),
      n = +a
    if (pop.open) pop.close()
    if (k === 'fight') return openDuel(+a, +v)
    if (k === 'score') return navigate('nav', 'ranks', +a)
    if (k === 'go' && ['swap', 'ranks', 'ledger'].includes(a))
      return navigate('nav', a === 'ledger' ? 'catch' : a)
    if (['nav', 'go', 'mon', 'budget'].includes(k)) return navigate(k, a, v)
    switch (k) {
      case 'fg': {
        if (panel !== 'candy') return
        const job = B.daily('candy', extra.candy)
        if (!job?.result?.growth?.options[n]) return
        job.pick = n
        return sheet(true)
      }
      case 'resetMini':
        return document.querySelectorAll('.miniUnit input').forEach((input) => {input.checked=false})
      case 'places':
        return showMap()
      case 'read':
        return navigate('read', n)
      case 'retryTeams':
        failedPacks.delete(activeChapter().pack)
        return sheet(true)
      case 'pickTeam':
        bookTeam = n
        return sheet()
      case 'chapterOrder':
        chapterOrder = a
        bookTeam = 0
        return sheet(true)
      case 'raidDraft':
        return raidDraft(n)
      case 'reader':
        return toggleReader()
      case 'need':
        chosen = [...new Set([...chosen, ...a.split(',').map(Number)])]
        save('routeSet', chosen)
        return navigate('go', 'route')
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
      case 'mini':
        return showMini(clickRows[n])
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
      case 'batch': {
        const personal = hasLocalRoute()
        if (personal) resumeRoute()
        const tasks = ['caves', 'candy', 'bloc', 'tower'].filter((k) => k === 'tower' || S.left[k] !== 0)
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
        tasks.filter((k) => k !== 'caves' || !personal).forEach((k) => B.daily(k, extra[k], 1))
        queueBatch = true
        sheet(true)
        flash('已开始配队，可继续查攻略')
        return
      }
      case 'retry':
        B.stop(seenJob)
        break
      case 'cancel':
        B.stop(seenJob)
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
      case 'sortTier':
        order = order === n ? -n : n
        return renderBoard(false, false, true)
      case 'filter':
        filter = a
        term = ''
        id = 0
        train = false
        order = 0
        history.replaceState({ view: state(), depth: history.state?.depth || 0 }, '', '#catch')
        return sheet()
      case 'scope':
        if (scope === a) return
        scope = a
        train = false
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
      case 'loan': {
        if (extra.caves.loan === a) return
        const pick = MinePlans.get(S.info)
        B.stop(B.daily('caves', extra.caves).key)
        extra.caves.loan = a
        if (pick) MinePlans.set(S.info, pick.key, a)
        return sheet(true)
      }
      case 'stone':
        missingStone = !missingStone
        break
      case 'helper':
        helper = a
        break
      case 'parent':
        eggParent = !!n
        break
      case 'shade':
        shade = !shade
        break
      case 'dexFilter':
        dexFilter = a
        render(true, true)
        if ($('.library')) $('.library').scrollTop = 0
        return
      case 'add':
        chosen = toggle(chosen, n)
        updateRoute()
        return
      case 'clear': {
        const old = chosen,
          done = routeDone
        chosen = []
        updateRoute()
        modal('已清空路线', b('撤销清空', 'undo', 'primary') + b('完成', 'close', 'chip'))
        searchStack = [old, done]
        return
      }
      case 'undo':
        ;[chosen, routeDone] = searchStack
        updateRoute()
        return
      case 'chapter':
        chosen = a.split(',').map(Number)
        updateRoute()
        return
      case 'check':
        routeDone = save('routeDone', toggle(routeDone, n))
        break
      case 'copyroute': {
        const r = B.itinerary(chosen.filter((i) => !routeDone.includes(i)))
        return copy(
          [
            ...r.plans.map(
              ({ ch, items }) =>
                '第 ' + ch + ' 章\n' + items.map(([n, w]) => name(n) + ' · ' + places(w)).join('\n'),
            ),
            ...r.other.map((n) => name(n) + ' · 其他获取'),
          ].join('\n'),
        )
      }
      default:
        return
    }
    sheet(true)
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-do]')
    if (el) act(el.dataset.do)
    else if (e.target === pop) {
      const r = pop.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) pop.close()
    }
  })
  document.addEventListener('change', (e) => {
    const k = e.target.dataset.change,
      v = e.target.value
    if (!k) return
    if (k === 'read') return navigate('read', +v)
    if (k === 'leader' || k === 'opponent') {
      chapterLeader = v
      bookTeam = 0
      return sheet(true)
    }
    if (k === 'sortTier') {
      order = +v
      return renderBoard(false, false, true)
    }
    if (k === 'area') {
      area = v
      tiles()
    } else if (k === 'week') weekFilter = +v
    else if (k === 'berry') berry = +v
    else {
      extra[panel][k] = ['boss', 'stage'].includes(k) ? +v : v
      if (k === 'flavor') extra.bloc.stage = 0
      if (panel === 'candy' && k === 'type') extra.candy.stage = 0
    }
    sheet(true)
  })
  document.addEventListener('input', ({ target: t }) => {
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
    if (isMini || e.target.matches('input,select,textarea')) return
    if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key === 'k')) {
      e.preventDefault()
      search()
    }
    if (e.key === 'Escape' && panel === 'ledger' && id && !pop.open) openDuel(id, tier)
    else if (e.key === 'Escape' && !pop.open && phoneSheet) act('back')
  })
  window.islandBridge = {
    esc,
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
      else MinePlans.clear()
      sheet(true)
    },
    compareCaves() {
      $('#mineChoices')?.scrollIntoView({ block: 'start' })
    },
  }
  if (isMini) {
    renderMini()
    return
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
      if (before?.key === after?.key && before?.loan === after?.loan && before?.day === after?.day) return
      if (before?.owner !== S.info.trips.user && after?.owner !== S.info.trips.user) return
      extra.caves.loan = MinePlans.get(S.info)?.loan || 'ready'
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
  B.onUpdate((j) => {
    const end = j.state === 'done' || j.state === 'failed'
    if (j.opt.comparison && seenJob === j.key && !end && $('#mrGrid') && j.plans) {
      const n = Object.keys(j.plans).length
      if (j.shown !== n && !j.previous) {
        j.shown = n
        const wanted = MinePlans.get(S.info)?.key
        $('#mrGrid').innerHTML = MinePlans.grid(j.plans, wanted, false)
        const chosen = j.plans[wanted]
        const parties = $('#mrParties')
        if (chosen?.schedule?.followMode === 'continued' && parties && !parties.childElementCount) {
          parties.innerHTML = ordinaryTeams(chosen, wanted)
          MinePlans.set(S.info, wanted, extra.caves.loan, chosen.schedule.follow)
        }
      }
    }
    if (seenJob === j.key) {
      if (panel === 'ledger' && end) {
        clickRows = []
        return renderBoard(true)
      }
      if (
        end &&
        j.opt.comparison &&
        panel === 'caves' &&
        $('#mrGrid') &&
        j.result &&
        Object.values(j.result.plans).some((p) => p.rows?.length)
      ) {
        const key = MinePlans.get(S.info)?.key
        const chosen = j.result.plans[key]
        $('#mrGrid').innerHTML = MinePlans.grid(j.result.plans, key, true)
        $('#mineChoices [data-running]')?.remove()
        if (chosen) {
          if (chosen.schedule?.follow) MinePlans.set(S.info, key, extra.caves.loan, chosen.schedule.follow)
          const parties = $('#mrParties')
          if (!parties.childElementCount || j.previous) parties.innerHTML = ordinaryTeams(chosen, key)
        }
        j.previous = null
        seenJob = null
      } else if (end) sheet(true)
      else if (j.preview?.team && !$('.preview') && ['tower', 'candy', 'bloc'].includes(panel)) sheet(true)
      else if ($('[data-running]')) {
        $('[data-running] progress').value = j.progress || 1
        $('[data-running] strong').textContent = j.opt.personalGrowth ? '正在复测培养方案' : '正在配队'
        $('[data-running] small').textContent = (j.label || '正在模拟') + ' · 可切到其他地点'
      }
    }
    if (j.key.startsWith('boss-')) {
      if (end && $('#homeBosses')) $('#homeBosses').innerHTML = homeBosses()
      if (end && $('#radar')) $('#radar').innerHTML = radar()
      if (end && mode === 'catch' && !delay) {
        delay = setTimeout(() => {
          delay = null
          if (panel === 'ledger') renderBoard()
        }, 130)
      }
    } else if (panel === 'day' && (end || Date.now() - renderAt > 600)) {
      renderAt = Date.now()
      const y = $('.desk').scrollTop
      sheet(true)
      $('.desk').scrollTop = y
    }
  })
  if (!S.box) {
    filter = 'all'
  }
  route()
  if (Site.companion && location.search === '?sync=1') {
    history.replaceState(history.state, '', location.pathname + location.hash)
    syncNow()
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
