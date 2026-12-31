'use strict'
// Data layer for the island. Read-only projection of the selected roster.
const Book = (() => {
  Live.patchDex401(D.dex)
  const $ = (s) => document.querySelector(s)
  const table = new Map(D.dex.map((m) => [m.id, m]))
  const get = (id) => table.get(+id),
    name = (id) => get(id)?.nameZh || '#' + id
  const type = (k) => D.meta.types[k]?.zh || k
  const region = Object.fromEntries(D.grid.regions.map((r) => [r.key, r.nameZh]))
  const day = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(new Date())
  const hm = (t) => new Date(t).toTimeString().slice(0, 5)
  const pct = (x, n = 1) => (Number.isFinite(x) ? Number((x * 100).toFixed(n)) + '%' : '—')
  const fmt = (x, n = 1) =>
    Number.isFinite(x) ? x.toLocaleString('zh-CN', { maximumFractionDigits: n }) : '—'
  const zone = (id) =>
    [38601, 38602, 38603].includes(id) ? 386 : [64901, 64902, 64903, 64904].includes(id) ? 649 : id
  const stage = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', '异色']
  const ids = Live.captures.map((row) => row.id).sort((a, b) => a - b)
  const caps = new Map(Live.captures.map((x) => [x.id, x]))
  const read = (k, d) => {
    try {
      return JSON.parse(localStorage.getItem('tide.' + k)) ?? d
    } catch {
      return d
    }
  }
  const save = (k, v) => {
    localStorage.setItem('tide.' + k, JSON.stringify(v))
    return v
  }
  function caveName(key) {
    const meta = Live.caveMeta[key]
    return meta?.icon ? meta.icon + ' ' + Live.caveNames[key] : '待刷新'
  }
  function caveTags(key) {
    const types = Live.caveMeta[key]?.types
    if (!types) return ''
    return (
      '<span class="caveTypes">' +
      types
        .map(
          (t) =>
            '<i class="type" style="--t:' + (D.meta.types[t]?.color || '#5890a6') + '">' + type(t) + '</i>',
        )
        .join('') +
      '</span>'
    )
  }
  const session = {
    box: null,
    info: null,
    members: [],
    normal: new Set(),
    shiny: new Set(),
    targets: [],
    last: 0,
  }
  const S = session
  // One calendar attempt per Box sync, shared between the home and boss views.
  let attemptedDay = '', loadingDay = ''
  const readBox = () => {
    let raw = localStorage.getItem(Engine.boxKey),
      record = read('live', null)
    try {
      S.box = raw ? Engine.parseBox(raw) : null
    } catch {
      S.box = null
    }
    S.info =
      S.box &&
      record?.raw === JSON.stringify(S.box) &&
      record.info?.syncVersion === 2 &&
      record.info.seq?.length === S.box.mons.length
        ? record.info
        : null
    S.members = S.box ? Engine.boxMembers(S.box) : []
    S.last = S.info ? record.checked : 0
    window.Trips?.load(S.info?.trips, S.box?.shinyDex)
    S.shiny = new Set(
      S.box
        ? [
            ...(S.info?.caughtShinyTargets || []),
            ...(S.box.shinyDex || []),
            ...(S.box.dexDisplay?.shiny?.caught || []),
          ]
        : read('shiny', []),
    )
    S.normal = new Set(S.box ? S.info?.atlas?.dex || [] : read('owned', []))
    for (const m of S.members)
      if (m.source !== 'loan') {
        S.normal.add(m.id)
        if (m.shiny) S.shiny.add(m.id)
      }
    for (const id of S.shiny) S.normal.add(id)
    S.blocDay = null
    attemptedDay = ''
    conditions()
  }
  function readPair(x, d) {
    const boss = typeof x?.boss === 'string' && /^\d{1,5}$/.test(x.boss) ? Number(x.boss) : x?.boss
    if (x?.day !== d || !Live.dailyMeta.bosses.includes(boss) || !Live.dailyMeta.flavors.includes(x.taste))
      return null
    return { day: d, boss, taste: x.taste }
  }
  function setToday(pair, source) {
    S.blocToday = pair ? { ...pair, source } : null
    S.boss = pair?.boss || 0
    S.flavor = pair?.taste || ''
    S.blocFrom = pair ? source : ''
  }
  function restoreBloc() {
    if (S.blocDay !== day()) conditions()
    const today = S.blocToday
    if (!today || today.day !== S.blocDay) return false
    clearBlocJobs()
    setToday(today, today.source)
    return true
  }
  // Public calendar only. Avoid sending even the page URL or browser credentials.
  async function loadBloc(retry = false) {
    const d = day()
    if (S.blocDay !== d) conditions()
    if (S.blocFrom || S.blocLoading || (attemptedDay === d && !retry)) return false
    attemptedDay = loadingDay = d
    S.blocLoading = true
    try {
      const res = await fetch(
        'https://qglircqqrtgdvxawisoz.supabase.co/storage/v1/object/public/day/' + d + '.json',
        {
          credentials: 'omit',
          cache: 'no-store',
          referrerPolicy: 'no-referrer',
          redirect: 'error',
          signal: AbortSignal.timeout(7500),
        },
      )
      if (!res.ok) return false
      const file = await res.json()
      const pair = readPair(file?.bloc, d)
      if (file?.v !== 1 || file.day !== d || !pair || day() !== d || S.blocDay !== d || S.blocFrom)
        return false
      setToday(pair, '官方日历')
      try {
        save('blocCalendar', pair)
      } catch {}
      return true
    } catch {
      return false
    } finally {
      if (loadingDay === d) loadingDay = ''
      if (S.blocDay === d) S.blocLoading = false
    }
  }
  function conditions() {
    const now = new Date(),
      c = (S.clock = { day: day(), ...Live.captureCalendar(now), form: Live.deoxysForm(now) })
    const byId = new Map(Live.earnRows(S.box, c).map((r) => [r.id, r]))
    const locked = {
      v: '先过精英 Ⅴ',
      under: '未解锁地下通道',
      held: '缺本体',
      base: '缺本体',
      dex: '图鉴未齐',
      forms: '形态未齐',
      week: '本周未开放',
      region: '地区未通关',
      capture: '缺超级形态',
      kalos: '先通关卡洛斯',
    }
    S.targets = ids.map((id) => {
      const row = byId.get(zone(id)),
        next = row?.nextTier || 6
      const reg = S.shiny.has(id)
      const p = S.box && caps.has(id) ? Live.captureProgress(caps.get(id), S.box, c.form) : null
      const fail = p?.checks.find(([, ok]) => ok != null && !ok),
        wrong = p && Live.inWindow(p.window, c)
      const reason = !p
        ? '待同步'
        : S.info?.caughtShinyTargets?.includes(id)
          ? '已捕获'
          : fail
            ? locked[fail[0]] || '前置未完成'
            : wrong === false
              ? {
                  day: '白天开放',
                  night: '夜间开放',
                  full: '满月夜开放',
                  new: '新月夜开放',
                  raid: '等超级团战',
                }[p.window] || '时段未开放'
              : wrong !== true || p.checks.some(([, ok]) => ok == null)
                ? '开放待确认'
                : ''
      return { id, row, next, reg, reason, open: !reason, elite: next <= 5 && row?.open === true }
    })
    S.fresh = S.targets.filter((t) => t.open && !t.reg)
    S.elites = S.targets.filter((t) => t.elite)
    const l = S.info,
      d = c.day
    S.draw = l?.atlas?.raids?.day === d ? l.atlas.raids : {}
    S.raid = { ...S.draw.bosses }
    S.candy = (l?.atlas?.raids?.day === d && l.atlas.candyType) || (l?.candyDate === d && l.candy) || ''
    if (S.blocDay !== d) {
      clearBlocJobs()
      S.blocLoading = loadingDay === d
      S.blocDay = d
      const file = readPair(l?.atlas?.bloc, d)
      const last = readPair({ day: l?.bossDate, boss: l?.boss, taste: l?.bossFlavor }, d)
      setToday(file || last || readPair(read('blocCalendar', null), d),
        file ? '今日同步' : last ? '今日挑战记录' : '官方日历')
    }
    S.max = 1 + Number(!!S.box?.eliteProgress?.access?.regions?.includes('kalos'))
    const rest = (k) => (l ? Math.max(0, S.max - (l[k + 'Played'] === d ? l[k + 'Runs'] || 1 : 0)) : null)
    S.capacity = Math.min(10, 8 + (S.box?.underground?.extra || 0))
    S.left = {
      candy: rest('candy'),
      bloc: rest('bloc'),
      caves: l ? Math.max(0, S.capacity - (l.day === d ? l.sent || 0 : 0)) : null,
    }
  }
  async function sync(local = false) {
    let payload,
      source = 'Chrome 本机'
    if (!local && ['1.5.0', '1.6.0'].includes(document.documentElement.dataset.tideBridge)) {
      const request = crypto.randomUUID()
      payload = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => done(), 9000)
        function done(v) {
          clearTimeout(timer)
          removeEventListener('message', receive)
          v ? resolve(v) : reject(Error('未连接到游戏标签页'))
        }
        function receive(e) {
          if (
            e.source === window &&
            e.origin === location.origin &&
            e.data?.type === 'tide-reply' &&
            e.data.request === request
          )
            done(e.data.payload)
        }
        addEventListener('message', receive)
        window.postMessage({ type: 'tide-sync', request }, location.origin)
      })
      source = '标签页直连'
    } else {
      const res = await fetch('/sync', {
        method: 'POST',
        headers: { 'X-Tide': 'manual-box', 'X-Min-Tick': String(S.info?.tick || 0) },
        cache: 'no-store',
      })
      payload = await res.json()
    }
    if (!payload?.info) throw Error(payload?.error || '未找到已保存的游戏进度')
    return commit(payload, source)
  }
  function commit({ box, info }, source) {
    const parsed = Engine.parseBox(JSON.stringify(box)),
      raw = JSON.stringify(parsed)
    if (
      info &&
      (info.syncVersion !== 2 ||
        !info.atlas ||
        !Number.isSafeInteger(info.tick) ||
        info.tick <= 0 ||
        info.seq?.length !== parsed.mons.length)
    )
      throw Error('资料不完整，已保留上一次进度')
    const prev = localStorage.getItem('tide.live')
    if (info && info.tick < Math.max(S.info?.tick || 0, read('live', null)?.info?.tick || 0))
      throw Error('存档时间较早，已保留当前进度')
    if (!info && S.info && !confirm('用精简 Box 替换手册进度？日程和材料将暂时不可用。')) return false
    try {
      if (info) save('live', { source, info, raw, checked: Date.now() })
      else localStorage.removeItem('tide.live')
      localStorage.setItem(Engine.boxKey, raw)
    } catch (e) {
      if (prev) localStorage.setItem('tide.live', prev)
      else localStorage.removeItem('tide.live')
      throw e
    }
    readBox()
    return true
  }
  const match = (m, q) => {
    if (!q) return ''
    if ([m.nameZh, m.nameEn?.toLowerCase(), String(m.id)].includes(q)) return 'exact'
    if ([m.nameZh, m.nameEn?.toLowerCase(), String(m.id), ...m.typesZh].some((v) => v?.includes(q)))
      return 'name'
    const atk = (m.learn401 || m.topMoves || []).find((a) => a.nameZh?.includes(q) || a.key?.includes(q))
    if (atk) return atk.nameZh + ' · Lv.' + atk.lv
    return [...m.habitats, m.legendInfo?.place, m.legendInfo?.cond].find((t) => t?.toLowerCase().includes(q))
  }
  const normalize = (q) =>
    q
      .toLowerCase()
      .trim()
      .replace(/^(?:闪光|异色|#)\s*/, '')
      .replace(/^0+(?=\d)/, '')
  const sources = new Map(D.chapters.map((c) => [+c.chapterNo, c]))
  const habitats = new Map(
    D.dex.map((m) => [
      m.id,
      m.habitats.flatMap((t) => {
        const a = /Ch\.(\d+)\s*(.*)/i.exec(t)
        return a ? [{ ch: +a[1], where: a[2], id: m.id }] : []
      }),
    ]),
  )
  function itinerary(list, reg = '', commonOnly = false) {
    const regions = new Set(
      D.chapters.filter((c) => !reg || c.regionZh === region[reg]).map((c) => +c.chapterNo),
    )
    const byChapter = new Map()
    for (const id of list)
      for (const r of habitats.get(id) || []) {
        if (reg && !regions.has(r.ch)) continue
        // A daily rotation is a list of possibilities, never a single stop.
        if (
          commonOnly &&
          ((S.info?.chapter > 0 && r.ch > S.info.chapter) ||
            /每日轮换|朋友狩猎|赠|剧情|定点|初始|化石|复活|领取|兑换|研究所|NPC|交换|拾取|三选一|二选一|的蛋|仅一次|隐藏初/.test(
              r.where,
            ))
        )
          continue
        // For a saved route, prefer any regular habitat over an unknown
        // day's rotation. Show rotating-only species with their condition.
        if (/每日轮换|朋友狩猎/.test(r.where)) continue
        if (!byChapter.has(r.ch)) byChapter.set(r.ch, new Map())
        const m = byChapter.get(r.ch)
        m.set(id, [...(m.get(id) || []), r.where])
      }
    // Greedy set cover. Prefer the earlier chapter on ties, assign each target only once.
    const plans = [],
      left = new Set(list)
    while (left.size) {
      let best = 0,
        items = []
      for (const [ch, rows] of byChapter) {
        const add = [...rows].filter(([id]) => left.has(id))
        if (add.length > items.length || (add.length === items.length && ch < best)) {
          best = ch
          items = add
        }
      }
      if (!items.length) break
      plans.push({ ch: best, items })
      items.forEach(([id]) => left.delete(id))
      byChapter.delete(best)
    }
    return { plans, other: [...left] }
  }
  const times = () => TideClock.week().filter((x) => x.at + 3600000 > Date.now())
  const fee = {
    'rare-candy': '神奇糖果',
    'mystery-candy': '彩虹方块',
    'exp-candy-big': '经验糖果 BIG',
    'exp-candy-xl': '经验糖果 XL',
    'exp-candy-m': '经验糖果 M',
    'exp-candy-s': '经验糖果 S',
    xp: '经验',
    'taste-spicy': '红方块',
    'taste-dry': '蓝方块',
    'taste-sour': '黄方块',
    'taste-bitter': '绿方块',
    'taste-sweet': '粉方块',
  }
  function cost(o) {
    return Object.entries(o || {})
      .filter(([, v]) => v > 0)
      .map(([k, v]) => {
        const [t, i] = k.split(':')
        return (
          (fee[k] || (i ? type(t) + '系' + ['普通', '少见', '稀有', '传说', '至尊'][+i] + '宝石' : k)) +
          ' × ' +
          fmt(v, 0)
        )
      })
      .join('、')
  }
  const prop = { atk: '物攻', spa: '特攻', def: '物防', spd: '特防', spe: '速度', hp: '体力' }
  function taste(m) {
    return [
      ...Object.entries(m.up || {})
        .filter(([k, v]) => prop[k] && v > 0)
        .map(([k, v]) => prop[k] + '+' + pct(Live.bonus(v))),
      ...(m.h && prop[m.h] ? [prop[m.h] + '−20%'] : []),
    ].join('  ')
  }
  function moves(m) {
    const a = S.box?.mons[m.i],
      r = Live.battleMoves(m, a?.id === m.id ? a : null)
    const names = (v) => v.map((k) => Live.moveNameZh(k, type)).join('、')
    return [
      r?.disabled.length ? '禁 ' + names(r.disabled) : '',
      r?.restore.length ? '恢复 ' + names(r.restore) : '',
    ]
      .filter(Boolean)
      .join(' · ')
  }
  const jobs = new Map()
  const bossKey = (id, tier, scope = 'ready', train = false) =>
    'boss-' + [tier === 6 ? id : zone(id), train || tier === 6 ? tier : 'elite', scope, train].join('-')
  // Only reuse screening runs for the identical roster, loans, restrictions
  // and calendar. Never store a game save, game identifiers or raw credentials.
  const cachePrefix = 'ch-guide16/'
  let version = ''
  function versionOf() {
    if (version) return version
    const source = JSON.stringify([
      'duels-time-4',
      globalThis.document?.querySelector?.('meta[name="handbook-engine"]')?.content,
      S.box,
      S.info?.seq?.map((x) => [x.tag, x.used]),
      S.info?.loans,
      S.info?.loanSource,
      S.info?.chapter,
      S.info?.split,
      S.info?.from,
      read('research', {}).blocked,
      S.clock,
    ])
    let a = 0,
      b = 937
    for (let i = 0; i < source.length; i++) {
      a = (Math.imul(31, a) + source.charCodeAt(i)) | 0
      b = Math.imul(16777619, b ^ source.charCodeAt(i))
    }
    return (version = source.length + '-' + a + '-' + b)
  }
  function clearScans() {
    try {
      for (const k of Object.keys(sessionStorage)) if (k.startsWith(cachePrefix)) sessionStorage.removeItem(k)
    } catch {}
    version = ''
  }
  function hydrate(j) {
    if (!j.opt.overview) return
    try {
      const item = JSON.parse(sessionStorage.getItem(cachePrefix + j.key))
      if (item?.version === versionOf() && item?.result) {
        j.state = 'done'
        j.result = item.result
      }
    } catch {}
  }
  function persist(j) {
    if (!j.opt.overview || !j.result || j.error) return
    try {
      sessionStorage.setItem(cachePrefix + j.key, JSON.stringify({ version: versionOf(), result: j.result }))
    } catch {}
  }
  let onUpdate = () => {}
  function invalidate() {
    for (const j of jobs.values()) j.worker?.terminate()
    jobs.clear()
    version = ''
  }
  function pump() {
    const waiting = [...jobs.values()]
      .filter((j) => j.state === 'waiting')
      .sort((a, b) => b.priority - a.priority)
    // Leave room for a foreground calculation when longer daily jobs are busy.
    const active = [...jobs.values()].filter((j) => j.worker)
    let available = (waiting[0]?.priority >= 2 ? 3 : 2) - active.length
    while (waiting.length && available-- > 0) {
      const j = waiting.shift(),
        w = (j.worker = new Worker(j.opt.comparison ? 'src/caveroutes.js' : 'work/planner.js'))
      j.state = 'running'
      function end(result, error) {
        if (j.worker !== w) return
        w.terminate()
        j.worker = null
        j.result = result
        j.error = error
        j.state = error ? 'failed' : 'done'
        persist(j)
        pump()
        onUpdate(j)
      }
      w.onmessage = ({ data }) => {
        if (j.worker !== w) return
        if (data.error || data.result) return end(data.result, data.error)
        j.label = data.label
        j.progress = data.value
        j.preview = data.preview || j.preview
        if (j.opt.comparison && data.goal && data.plan) (j.plans ??= {})[data.goal] = data.plan
        onUpdate(j)
      }
      w.onerror = () => end(null, '计算中断，可重新计算')
      w.postMessage({ box: S.box, info: S.info, opt: j.opt })
    }
  }
  function request(key, opt, priority = 1) {
    if (!S.box) return null
    const old = jobs.get(key)
    if (old) {
      if (old.state === 'waiting' && old.priority < priority) {
        old.priority = priority
        pump()
      }
      return old
    }
    const j = { key, opt: { ...opt, day: day(), deep: true }, priority, state: 'waiting' }
    hydrate(j)
    jobs.set(key, j)
    if (!j.result) pump()
    return j
  }
  function stop(key) {
    const j = jobs.get(key)
    j?.worker?.terminate()
    if (j) j.worker = null
    jobs.delete(key)
    pump()
  }
  let growthRatings
  const ratingsForGrowth = () =>
    (growthRatings ??= Object.fromEntries(
      HandbookRatings.scoreRoster().map(({ id, scores: { overall, bosses, candy } }) => [
        id,
        { overall, bosses, candy },
      ]),
    ))
  function boss(id, tier = 6, scope = 'ready', train = false, priority = 2) {
    const row = S.targets.find((t) => t.id === id)
    if (!row) return null
    const own = scope === 'own',
      full = scope === 'all',
      core = D.core.targets.find((t) => t.id === id)
    const opt = {
      nowOnly: !full,
      useLoans: !own,
      fullLoans: full,
      blockedFriends: read('research', {}).blocked || [],
      overview: !train,
      training: train,
    }
    if (tier === 6)
      Object.assign(opt, {
        mode: 'hunt',
        target: id,
        maximize: true,
        night: Live.huntNight(id),
        presets: [core?.low?.ids, core?.high?.ids].filter(Boolean),
      })
    else
      Object.assign(opt, {
        mode: 'earn',
        entries: [{ id: zone(id), tier }],
        practice: true,
        preview: true,
        compare: false,
        ladders: false,
        night: S.clock.night,
      })
    const key = bossKey(id, tier, scope, train)
    if (train) {
      if (jobs.has(key)) return request(key, opt, priority)
      const current = boss(id, tier, scope, false, 3)
      const { base } = Duels.detail(current?.result, null, tier)
      const goals = Duels.milestones(base?.value)
      if (!base?.team?.length || !goals.length) return null
      opt.training = goals
      opt.personalGrowth = { base, ratings: ratingsForGrowth() }
    }
    return request(key, opt, priority)
  }
  function clearBlocJobs() {
    for (const job of jobs.values()) if (job.opt.mode === 'bloc') stop(job.key)
  }
  function pickBloc(field, value) {
    if (S.blocDay !== day()) conditions()
    if (
      field === 'boss'
        ? !Live.dailyMeta.bosses.includes(value)
        : field !== 'flavor' || !Live.dailyMeta.flavors.includes(value)
    )
      return
    if (S[field] === value) return
    clearBlocJobs()
    S[field] = value
    S.blocFrom = '手动选择'
  }
  function daily(k, o = {}, priority = 2) {
    if (k === 'bloc') {
      if (S.blocDay !== day()) conditions()
      if (!Live.dailyMeta.bosses.includes(S.boss) || !Live.dailyMeta.flavors.includes(S.flavor)) return null
      const key = ['bloc', S.blocDay, S.boss, S.flavor].join('-')
      if (o.start !== true) return jobs.get(key) || null
      return request(key, { mode: 'bloc', boss: S.boss, flavor: S.flavor, checkpoint: 0 }, priority)
    }
    const opts = {
      caves: {
        mode: 'caves',
        kind: 'day',
        comparison: true,
        noUpgrades: true,
        loanAlternates: 0,
        reset: S.left.caves === 0,
        useLoans: o.loan !== 'own',
        fullLoans: o.loan === 'all',
        blockedFriends: read('research', {}).blocked || [],
        exclude: [],
        blockedLoans: [],
      },
      candy: {
        mode: 'candy',
        type: o.type || S.candy,
        boss: S.boss,
        flavor: S.flavor,
        checkpoint: o.stage || 0,
      },
      tower: {
        mode: 'tower',
        nextReward: true,
        route: 'current',
        expand: true,
        date: new Date().toISOString().slice(0, 10),
      },
    }[k]
    if (!opts || (k === 'candy' && !opts.type) || (!S.info && k === 'caves')) return null
    const key = k + '-' + JSON.stringify(opts)
    if (k === 'candy') opts.personalGrowth = { ratings: ratingsForGrowth(), planWithoutInventory: true }
    if (k === 'caves') Object.assign(opts, MinePlans.options(S.info, o.loan || 'ready'))
    return request(key, opts, priority)
  }
  readBox()
  return {
    S,
    get,
    name,
    ids,
    type,
    day,
    hm,
    region,
    stage,
    fmt,
    pct,
    read,
    save,
    readBox,
    commit,
    sync,
    conditions,
    loadBloc,
    caveName,
    caveTags,
    match,
    normalize,
    habitats,
    sources,
    itinerary,
    times,
    cost,
    taste,
    moves,
    prop,
    jobs,
    invalidate,
    stop,
    boss,
    bossKey,
    clearScans,
    weekly(opt) {
      const settings = { ...opt, mode: 'weekly', night: S.clock.night }
      const { goalBase, ...key } = settings
      if (goalBase) {
        const { n, wins, team } = goalBase
        settings.goalBase = {
          n,
          wins,
          team: team.map(({ key, id, rank, level }) => ({ key, id, rank, level })),
        }
      }
      if (settings.planGoals) settings.ratings = ratingsForGrowth()
      return request('weekly-' + JSON.stringify(key), settings, settings.planGoals ? 1 : 3)
    },
    daily,
    pickBloc,
    restoreBloc,
    onUpdate(f) {
      onUpdate = f
    },
  }
})()
