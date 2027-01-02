// 0.6.42 SOLO • public market statistics, manual Box projection only.
;(() => {
  'use strict'
  const market = new Map(Engine.TRADE_SPECIES.map((m) => [m.id, m]))
  const dex = new Map(D.dex.map((m) => [m.id, m]))
  const prev = new Map(),
    mega = new Map()
  const push = (map, key, v) => {
    if (!map.has(key)) map.set(key, [])
    map.get(key).push(v)
  }
  for (const m of D.dex) {
    if (m.cat === 'mega') push(mega, m.num, m.id)
    for (const e of m.evoTo || []) if (dex.has(e.id)) push(prev, e.id, m.id)
  }
  const next = (id) => dex.get(id)?.evoTo || []
  const edge = (id, to) => next(id).find((e) => e.id === to)
  const link = (id) => next(id).find((e) => e.itemSource?.id === 'link-cable')?.id
  const name = (id) => dex.get(id)?.nameZh || '#' + id
  const unique = (xs) => [...new Set(xs.filter(Boolean))]
  const prices = new Map()
  const tier = id => market.get(id)?.tier
  const french = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' })
  function normalPrice(id) {
    const key = market.get(id)?.baseId || id
    if (!prices.has(key)) {
      try {
        const p = Engine.getTradeDemand({ giveId: key, wantId: key, shiny: false, level: 50 })
        prices.set(key, p.giveScore)
      } catch {
        return null
      }
    }
    return prices.get(key)
  }
  // Integrate the uniform posting delay over intervals. Within an interval
  // the check probability and current speed are constant. On an hour change
  // branch by public speed frequencies, never by the actual market schedule.
  const speeds = [
    [0.6, 0.15],
    [1, 0.6],
    [1.6, 0.2],
    [2.5, 0.05],
  ]
  function chromaModel({ level, ratio }, time) {
    if (!level) return { demand: 0, chance: 0, minutes: null }
    const sure = level === 3
    const target = [0, 180, 90, 120][level]
    const tick = [0, 20, 8, 12][level]
    const first = [0, 0.06, 0.13, 0.8][level]
    const minimum = sure ? 0.12 : 0.009
    const firstWait = Math.max(1, 8 * (1.25 / ratio) ** 2.5) * (sure ? 12 : 3)
    const phase = (time % 3600000) / 60000
    let chance = 0,
      moment = 0
    function check(i, lo, hi, hour, speed, density) {
      if (sure && hi > target) {
        const atLimit = density * (hi - Math.max(target, lo))
        chance += atLimit
        moment += atLimit * target
      }
      const end = Math.min(hi, sure ? target : 175)
      const rate = Math.max(minimum, first * 0.82 ** i)
      while (lo < end) {
        const interval = Math.floor((lo + phase + 1e-9) / 60)
        const boundary = 60 * (interval + 1) - phase
        const cut = Math.min(end, boundary, lo < target ? target : Infinity)
        if (cut <= lo) break
        const p = rate * (lo >= target ? 0.25 : 1)
        const matched = density * (cut - lo) * p
        chance += matched
        moment += (matched * (lo + cut)) / 2
        const residual = density * (1 - p)
        if (interval === hour) {
          const delta = tick / speed
          check(i + 1, lo + delta, cut + delta, interval, speed, residual)
        } else
          for (const [v, w] of speeds) {
            const delta = tick / v
            check(i + 1, lo + delta, cut + delta, interval, v, residual * w)
          }
        lo = cut
      }
    }
    for (const [v, w] of speeds) {
      const dt = firstWait / v
      check(0, 0.8 * dt, 1.2 * dt, 0, v, w / (0.4 * dt))
    }
    return { demand: level, chance: sure ? 1 : Math.min(1, chance), minutes: chance ? moment / chance : null }
  }
  function estimate(m, want, flags, time, models) {
    const known = Number.isFinite(flags.quality),
      quality = known ? flags.quality : 0.5
    const unknown = { minutes: null, chance: null, approx: true, demand: null }
    if (m.shiny) {
      if (!time) return unknown
      const d = Live.demand(m.id, want, quality, time, m.level)
      if (!models.has(d.ratio)) models.set(d.ratio, chromaModel(d, time))
      return { ...models.get(d.ratio), approx: !known || d.level !== 3 }
    }
    const offered = normalPrice(m.id),
      requested = normalPrice(want)
    if (!(offered > 0 && requested > 0)) return unknown
    const level = 0.9 + (0.2 * Math.min(100, m.level || 1)) / 100
    const delay = Math.max(1, 8 * ((requested * level) / (offered * level * (0.9 + 0.2 * quality))) ** 2.5)
    // A delay over sixty is rejected before jitter. Otherwise the posting
    // delay is uniform from 80% to 120%, censored by the one-hour deadline.
    if (delay > 60) return { demand: 0, minutes: null, chance: 0, approx: !known }
    const chance = delay <= 50 ? 1 : (60 / delay - 0.8) / 0.4
    return {
      demand: delay <= 5 ? 3 : delay <= 20 ? 2 : 1,
      minutes: (0.8 * delay + Math.min(60, 1.2 * delay)) / 2,
      chance,
      approx: !known,
    }
  }
  function state(shiny) {
    const box = Book.S.box,
      info = Book.S.info || {}
    const swap = info.swap || {}
    const stock = (box?.mons || [])
      .map((m, index) => ({ ...m, index, away: info.seq?.[index]?.away ?? m.away }))
      .filter((m) => m.source !== 'loan' && !!m.shiny === shiny)
    const have = new Set(stock.map((m) => m.id))
    const registered = new Set(
      shiny ? box?.shinyDex : swap.plain || info.atlas?.dex || box?.dexDisplay?.caught,
    )
    const open = swap.open ? new Set(swap.open) : null
    const waiting = info.atlas?.offers || []
    const pending = swap.pending?.length >= waiting.length ? swap.pending : waiting
    const capacities = info.atlas?.trades
    const today = info.tick && french.format(info.tick)
    const quota = capacities?.caps?.map((cap, i) => {
      const done = today && capacities.day === today ? capacities.ns?.[i] || 0 : 0
      const held = pending.filter(p => p.shiny && p.today !== false && tier(p.id) === i).length
      return { cap, done, held, left: Math.max(0, cap - done - held) }
    })

    const pools = new Map()
    for (const m of [...stock, ...pending.filter((p) => !!p.shiny === shiny)]) {
      const side = !!info.split && !!m.away
      if (!pools.has(side)) pools.set(side, new Map())
      push(pools.get(side), m.id, m)
    }
    return {
      shiny,
      box,
      info,
      swap,
      stock,
      have,
      registered,
      open,
      pending,
      quota,
      pools,
      models: new Map(),
    }
  }
  function reason(id, ctx, request = true) {
    const meta = market.get(id),
      m = dex.get(id)
    if (!id) return '神秘交换无法指定目标'
    if (!meta || !m || tier(id) > 2 || id === 17201) return '不可交换'
    if (request && !meta.canRequest) return '不能直接指定此形态'
    if (ctx.shiny && !meta.shinyAllowed) return '该异色不可交换'
    if (request && ctx.open && !ctx.open.has(m.region)) return '目标地区未开放'
    if (meta.quest && !ctx.swap[ctx.shiny ? 'shiny' : 'normal']?.includes(id))
      return ctx.shiny ? '需普通登记或完成任务' : '需普通登记'
    return ''
  }
  // Follow real, directed evolution edges. Family membership alone does not
  // imply an evolution (notably the three Porygon species).
  function paths(id, tail = []) {
    const current = [id, ...tail]
    return [
      current,
      ...(prev.get(id) || []).filter((p) => !current.includes(p)).flatMap((p) => paths(p, current)),
    ]
  }
  function describe(id, ctx) {
    const auto = link(id)
    const forced =
      auto && (!ctx.have.has(auto) || (!ctx.info.split && overflow(auto, ctx, null, true) === false))
    const blockage = reason(id, ctx) || (forced ? '到手自动进化' : '')
    const direct = !blockage
    const eligible =
      direct ||
      paths(id)
        .slice(1)
        .some(
          (path) =>
            !reason(path[0], ctx) && (!ctx.open || path.every((i) => ctx.open.has(dex.get(i)?.region))),
        )
    const owned = ctx.have.has(id)
    return {
      id,
      owned,
      registered: owned || ctx.registered.has(id),
      eligible,
      direct,
      region: dex.get(id)?.region,
      reason: eligible ? '' : blockage,
    }
  }
  function targets(shiny = false) {
    const ctx = state(!!shiny)
    return [...market.keys()].filter((id) => dex.has(id)).map((id) => describe(id, ctx))
  }
  function route(path, ctx, other = false) {
    const id = path[0],
      conditions = [],
      warnings = [],
      blocked = [reason(id, ctx)]
    const inventory = { ...(other ? ctx.swap.otherItems : ctx.swap.items) }
    let evoCost = 0
    const auto = link(id)
    if (auto && path[1] !== auto) {
      if (!ctx.have.has(auto) || (!ctx.info.split && overflow(auto, ctx, null, true) === false))
        blocked.push('换入会自动进化为' + name(auto))
      else warnings.push('确认交换预览不会自动进化为' + name(auto))
    }
    for (let i = 1; i < path.length; i++) {
      const from = path[i - 1],
        to = path[i],
        e = edge(from, to),
        src = e.itemSource
      if (ctx.open && !ctx.open.has(dex.get(to)?.region)) blocked.push(name(to) + '所在地区未开放')
      if (i === 1 && src?.id === 'link-cable') {
        conditions.push('到手自动进化为' + name(to) + '，免连接线')
        if (!ctx.info.split && overflow(to, ctx, null, true) === true)
          blocked.push('同色进化型已满，无法自动进化')
        else if (ctx.have.has(to)) warnings.push('已有同色进化型，自动进化可能受限')
        continue
      }
      let cond = (e.cond || '按图鉴进化').replace(/^道具：/, '')
      if (src?.id) {
        if (inventory[src.id] > 0) {
          inventory[src.id]--
          cond += '（库存可用）'
        } else if (!ctx.swap.items) {
          cond += '（库存待核）'
          evoCost = null
        } else if (
          src.price &&
          (!src.requires || ctx.open?.has(src.requires) || ctx.swap.shop?.includes(src.id))
        ) {
          cond += '（补购 ' + src.price.toLocaleString('zh-CN') + '）'
          if (evoCost !== null) evoCost += src.price
        } else {
          cond += '（待取得）'
          evoCost = null
          warnings.push('缺少' + (e.cond || '进化道具').replace(/^道具：/, '').split(' · ')[0])
        }
      } else if (from === 665) warnings.push('花纹受所在区域限制，进化分支不确定')
      else if ([236, 265].includes(from)) cond += '（手动选择分支）'
      else if (from === 677) warnings.push('进化分支受性别影响，需核对形态')
      if (ctx.have.has(to)) warnings.push('已有同色' + name(to) + '，需确认进化空位')
      conditions.push(name(to) + ' · ' + cond)
    }
    return { id, path, conditions, blocked: unique(blocked), warnings: unique(warnings), evoCost }
  }
  // Spare descendant slots can hold a precursor, never a sister branch.
  function overflow(receive, ctx, give = null, evolving = false) {
    const pool = ctx.pools.get(!!ctx.info.split && !!give?.away)
    const count = (id) => (pool?.get(id)?.length || 0) - Number(give?.id === id)
    if (!count(receive)) return false
    if (!ctx.open) return null
    if (
      evolving &&
      pool.get(receive).every((x) => x.rank > 0) &&
      next(receive).some((e) => ctx.open.has(dex.get(e.id)?.region) && !count(e.id))
    )
      return false
    // Regional Vivillon patterns are substituted on evolution. Only the
    // base pattern occupies a slot in the Scatterbug family.
    const parent = (id) =>
      id > 66600 && id < 66700 ? null : { 233: 137, 474: 233 }[id] || dex.get(id)?.evoFrom?.id
    let head = receive
    while (parent(head)) head = parent(head)
    const children = (id) => [
      ...next(id)
        .map((m) => m.id)
        .filter((child) => parent(child) === id),
      ...({ 137: [233], 233: [474] }[id] || []),
    ]
    let spare = head
    while (!ctx.open.has(dex.get(spare)?.region) && children(spare).length === 1) spare = children(spare)[0]
    const reserve = ctx.shiny || head === 132 || ctx.swap.keep?.includes(head)
    function excess(incoming) {
      let over = 0
      function free(id) {
        const n = count(id) + Number(incoming && id === receive)
        const ordinary = ctx.open.has(dex.get(id)?.region) || n ? 1 : 0
        const extra = reserve && id === spare ? 1 : 0
        const megaRoom = ctx.open.has('kalos') ? (mega.get(id) || []).filter((x) => !count(x)).length : 0
        const balance = ordinary + extra + megaRoom + children(id).reduce((n, c) => n + free(c), 0) - n
        if (balance < 0) over -= balance
        return Math.max(0, balance)
      }
      free(head)
      if (reserve && !ctx.open.has(dex.get(spare)?.region) && !count(spare)) over = Math.max(0, over - 1)
      return over
    }
    return excess(true) > excess(false)
  }
  function family(id) {
    while (dex.get(id)?.evoFrom?.id) id = dex.get(id).evoFrom.id
    return id
  }
  function canGain(id, give, ctx) {
    const root = family(id)
    return ctx.box.mons.some((m, index) => {
      const f = ctx.info.seq?.[index]
      return index !== give.index && m.source !== 'loan' && !f?.capped && m.level < 100 &&
        (!ctx.info.split || !!(f?.away ?? m.away) === !!give.away) && family(m.id) === root
    })
  }
  function rowFor(m, r, ctx, copies) {
    const { info, swap } = ctx
    const flags = info.seq?.[m.index] || {}
    const t = tier(m.id)
    const fee = [15000, 60000, 225000][t] * (ctx.shiny ? 5 : 1)
    const blocked = [...r.blocked, reason(m.id, ctx, false)],
      warnings = [...r.warnings]
    const verdict = estimate(m, r.id, flags, info.tick, ctx.models)
    const last = copies === 1
    const trained = !!m.rank || !!flags.trained || !!m.h
    const protectedMember =
      last ||
      trained ||
      flags.reserved ||
      flags.team ||
      flags.favorite ||
      m.source === 'daycare' ||
      m.level >= 90
    if (last) warnings.push('同色最后一只')
    if (m.rank) warnings.push(m.rank + ' 阶')
    if (flags.trained || m.h) warnings.push('已有口味')
    if (m.level >= 90) warnings.push('高等级')
    if (flags.favorite) blocked.push('已收藏')
    if (flags.last) blocked.push('队伍最后一只可用成员')
    if (flags.deployed) warnings.push('正在出战')
    else if (flags.team) warnings.push('队伍成员')
    else if (flags.reserved && !flags.favorite) warnings.push('收藏或队伍成员')
    if (m.source === 'under') blocked.push('地下派遣中')
    if (m.source === 'daycare') {
      if (flags.held) blocked.push('培育屋支援锁定')
      else warnings.push(flags.support ? '取回后辅助效果停止，搜寻进度清零' : '取回后停止培育屋训练')
    }
    if (!Number.isFinite(flags.quality)) warnings.push('个体值按中位估算')
    if (ctx.pending.length >= 3) blocked.push('挂单已满')
    const quota = ctx.shiny && ctx.quota?.[t]
    if (quota && !quota.left)
      blocked.push(quota.done >= quota.cap ? '今日该档异色额度已用完' : '在途挂单已占用该档剩余异色额度')
    if (ctx.pending.some((x) => x.want === r.id && !!x.shiny === ctx.shiny)) warnings.push('已挂同一目标')
    const side = info.split && swap.to ? (m.away ? swap.to : swap.from) : null
    if (info.split) {
      const base = market.get(r.id)?.baseId || r.id
      if (!side || !swap.shared) warnings.push('分区资料不完整，请重新同步')
      else if (!swap.shared.includes(base) && (dex.get(base)?.region === swap.to) !== !!m.away)
        blocked.push('跨侧不可交换，本侧无法换入' + name(r.id))
    }
    const budget = flags.otherSide ? swap.otherMoney : info.money
    const total = r.evoCost === null ? null : r.evoCost + fee
    if (!Number.isFinite(budget)) warnings.push('余额待核')
    else if (fee > budget) blocked.push('挂单金币不足')
    else if (total > budget) warnings.push('补购进化道具后金币不足')
    if (verdict.chance === 0) blocked.push('系统无需求')
    const auto = link(r.id)
    const transforms = auto && overflow(auto, ctx, m, true) === false
    if (auto && transforms && r.path.length === 1) blocked.push('换入会自动进化为' + name(auto))
    if (auto && !transforms && r.path.length > 1 && ctx.open) blocked.push('同色进化型已满，无法自动进化')
    const dup = overflow(transforms ? auto : r.id, ctx, m)
    if (dup === true) blocked.push(canGain(transforms ? auto : r.id, m, ctx)
      ? '同色家族已满，换入会转为经验'
      : '同色家族已满，本侧家族已满级，无经验收益')
    else if (dup === null) warnings.push('需确认同色家族空位')
    return {
      side,
      switchSide: !!side && !!flags.otherSide,
      quota: quota || null,
      index: m.index,
      give: m.id,
      want: r.id,
      shiny: ctx.shiny,
      level: m.level,
      rank: m.rank || 0,
      fee,
      total,
      evoCost: r.evoCost,
      ...verdict,
      conditions: r.conditions,
      blocked: unique(blocked),
      warnings: unique(warnings),
      protected: !!protectedMember,
    }
  }
  function plan(id, shiny = false) {
    id = +id
    const ctx = state(!!shiny),
      routes = market.has(id) ? paths(id).map((path) => route(path, ctx)) : []
    const rows = [],
      notices = []
    const copies = new Map()
    for (const m of ctx.stock) copies.set(m.id, (copies.get(m.id) || 0) + 1)
    for (const r of routes) {
      const other = ctx.info.split ? route(r.path, ctx, true) : r
      for (const m of ctx.stock) {
        if ((m.id === r.id && !link(r.id)) || m.id === id || !market.has(m.id) || tier(m.id) !== tier(r.id))
          continue
        rows.push(rowFor(m, ctx.info.seq?.[m.index]?.otherSide ? other : r, ctx, copies.get(m.id)))
      }
    }
    rows.sort(
      (a, b) =>
        Number(!!a.blocked.length) - Number(!!b.blocked.length) ||
        Number(a.protected) - Number(b.protected) ||
        Number(a.total == null) - Number(b.total == null) ||
        (b.chance ?? -1) - (a.chance ?? -1) ||
        a.warnings.length - b.warnings.length ||
        (a.total ?? Infinity) - (b.total ?? Infinity) ||
        (a.minutes ?? Infinity) - (b.minutes ?? Infinity) ||
        a.rank - b.rank ||
        a.level - b.level ||
        a.index - b.index,
    )
    if (ctx.box && !ctx.swap.open) notices.push('部分保护项和库存未知，请核对游戏确认页')
    if (shiny && !ctx.quota) notices.push('请核对今日异色额度')
    if (ctx.pending.length) notices.push('在途挂单 ' + ctx.pending.length + ' / 3，结算后请重新同步')
    return { ...describe(id, ctx), shiny: !!shiny, routes, rows, notices }
  }
  globalThis.SwapMath = { targets, plan }
})()
