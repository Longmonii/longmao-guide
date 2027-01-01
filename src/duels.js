'use strict'
;(() => {
  function extract(result, tier) {
    if (tier === 6 || tier === 7) return result
    const r = result?.data?.[0]
    return r?.stages?.find((s) => s.tier === tier) ?? (r?.tier === tier ? r : undefined)
  }
  function rate(value) {
    if (!Number.isFinite(value)) return '—'
    if (value > 0 && value < 0.0005) return '<0.1%'
    if (value < 1 && value >= 0.9995) return '>99.9%'
    return Math.round(value * 1000 + 1e-10) / 10 + '%'
  }
  // Keep three steps evenly spaced when possible. Work in thousandths so
  // near-certain wins never produce two indistinguishable target buttons.
  function milestones(value) {
    if (!Number.isFinite(value) || value < 0 || value >= 1) return []
    const start = Math.round(1000 * value),
      unit = start <= 750 ? 50 : start <= 970 ? 10 : 1
    const goals = [1, 2].map((i) => Math.round((start + ((1000 - start) * i) / 3) / unit) * unit)
    return [...new Set([...goals.filter((x) => x > start && x < 1000).map((x) => x / 1000), 1])]
  }
  // A failed run costs time too. The simulation has already included retries
  // and applied the ×3 timing estimate. Do not divide by the win rate a second time.
  function pace(team) {
    return Number.isFinite(team?.value) &&
      team.value > 0 &&
      team.value <= 1 &&
      Number.isFinite(team.paceSeconds) &&
      team.paceSeconds > 0
      ? team.paceSeconds
      : null
  }
  function duration(seconds, compact = false) {
    if (!Number.isFinite(seconds) || seconds <= 0) return '—'
    const tenths = Math.max(1, Math.round(seconds * 10)) / 10
    if (tenths < 60) return tenths + '秒'
    if (compact) {
      if (seconds < 99.5) return Math.round(seconds) + '秒'
      if (seconds < 3600) return Number((seconds / 60).toFixed(1)) + '分'
      if (seconds < 86400) return Number((seconds / 3600).toFixed(1)) + '时'
      return Number((seconds / 86400).toFixed(1)) + '天'
    }
    if (tenths < 600) {
      const minutes = Math.floor(tenths / 60)
      const rest = Math.round((tenths - minutes * 60) * 10) / 10
      return minutes + '分' + (rest ? rest + '秒' : '')
    }
    const whole = Math.round(seconds)
    const h = Math.floor(whole / 3600),
      m = Math.floor(whole / 60) % 60,
      s = whole % 60
    return (h ? h + '时' : '') + (m ? m + '分' : '') + (s ? s + '秒' : '')
  }
  const paceLabel = (tier) => (tier === 6 || tier === 7 ? '平均投一球' : '平均过关')
  const champion = (result) => result?.baseline || result
  function recommended(result) {
    const fast = result?.fastest,
      base = champion(result)
    if (!fast?.team?.length || pace(fast) == null) return base
    if (pace(base) == null) return fast
    const diff = pace(fast) - pace(base)
    return diff < -1e-7 || (Math.abs(diff) <= 1e-7 && fast.value >= base.value) ? fast : base
  }
  const hasCatch = (team) =>
    pace(team) != null && Number.isFinite(team.captureSeconds) && team.captureSeconds > 0
  const goalTime = (team) => (hasCatch(team) ? team.captureSeconds : pace(team))
  function decision(result, tier) {
    const team = recommended(result),
      base = champion(result)
    const capture =
      (tier === 6 || tier === 7) && hasCatch(team) && (team === base || hasCatch(base) || !pace(base))
    const label = capture ? '平均抓到' : paceLabel(tier)
    const timeOf = capture ? goalTime : pace
    const time = timeOf(team)
    const lead = time && timeOf(base) ? timeOf(base) - time : 0
    const against = base?.team?.length && lead > 1e-7 ? base : null
    const tested = result?.testedTeams || 0
    const peak = tested > 1 && result?.peakRate === team?.value
    // Within 1% flag a close comparison. This only affects the label, never the order.
    const title = !time
      ? team?.value === 0
        ? '本轮模拟未获胜'
        : '暂无耗时估计'
      : tested === 1
        ? '仅复测 1 队'
        : tested > 1
          ? peak
            ? '预计最快 · 胜率也最高'
            : against && lead / timeOf(base) < 0.01
              ? '用时接近'
              : '预计最快'
          : '省时推荐'
    const gap = against ? 100 * (base.value - team.value) : 0
    const points = Math.abs(gap) < 0.05 ? '不到 0.1' : Math.round(Math.abs(gap) * 10 + 1e-10) / 10
    const cost = !against
      ? ''
      : gap === 0
        ? '胜率相同'
        : '胜率' + (gap > 0 ? '低 ' : '高 ') + points + ' 个百分点'
    const saved = !against ? '' : lead < 0.05 ? '不到 0.1 秒' : duration(lead)
    return { team, against, time, label, saved, cost, tested, title, capture }
  }
  function detail(overview, output, tier) {
    const original = extract(overview, tier)
    return {
      original,
      current: recommended(original),
      base: champion(original),
      training: extract(output, tier)?.training,
    }
  }
  function compare(a, b, direction = 1) {
    const x = goalTime(a),
      y = goalTime(b)
    if ((x == null) !== (y == null)) return x == null ? 1 : -1
    if (x != null) return direction * (x - y) || b.value - a.value
    return (
      Number(!Number.isFinite(a?.value)) - Number(!Number.isFinite(b?.value)) ||
      direction * ((b?.value ?? -1) - (a?.value ?? -1))
    )
  }
  function select(rows, filter, pinned, get, order = 0) {
    const primaryTier = (t) =>
      filter === 'normal'
        ? 7
        : filter === 'elite' || (!t.open && t.elite)
          ? t.next
          : !t.open && !t.elite && t.normalReady
            ? 7
            : 6
    const team = (t) => get(t, Math.abs(order) || primaryTier(t))
    const group = (t) =>
      order || filter === 'elite'
        ? 0
        : filter === 'normal'
          ? t.normalReady
            ? 0
            : 1
          : t.reg
            ? 3
            : t.open
              ? 0
              : t.elite || t.normalReady
                ? 1
                : 2
    return rows
      .filter((t) =>
        filter === 'fresh'
          ? t.open && !t.reg
          : filter === 'missing'
            ? !t.reg
            : filter === 'elite'
              ? t.elite
              : filter === 'normal'
                ? !t.normalDone && !t.roam
                : filter === 'caught'
                  ? t.reg
                  : filter === 'star'
                    ? pinned.includes(t.id)
                    : true,
      )
      .sort((a, b) => group(a) - group(b) || compare(team(a), team(b), order < 0 ? -1 : 1) || a.id - b.id)
  }
  function table(config) {
    const {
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
      filter,
      pinned,
      order,
      scope,
      term,
      chosen,
      tier,
      mini,
    } = config
    const gems = new Map()
    const info = (t, n) => Book.jobs.get(Book.bossKey(t.id, n, scope))
    const data = (t, n) => extract(info(t, n)?.result, n)
    const read = (t, n) => recommended(data(t, n))
    const view = select(S.targets, filter, pinned, read, order)
    const q = Book.normalize(term || '')
    let rows = q ? view.filter((t) => Book.match(get(t.id), q)) : view
    if (config.gemType) {
      const byZone = new Map(Live.earnRows(S.box, S.clock, config.gemType).map((r) => [r.id, r]))
      for (const t of rows) {
        const r = byZone.get(t.row?.id)
        if (!r?.targetTier) continue
        let seconds = 0
        if (!r.pending)
          for (let n = r.nextTier; n <= r.targetTier; n++) seconds += pace(read(t, n)) ?? Infinity
        const prize = r.rewards.find((x) => x.tier === r.targetTier)
        const priority = r.pending ? 0 : r.open === true ? 1 : 2
        const note = r.pending
          ? '可领取'
          : priority === 2
            ? r.reason
            : Number.isFinite(seconds)
              ? '约' + duration(seconds, true)
              : r.reason || '待复测'
        gems.set(t.id, {
          seconds,
          priority,
          tier: r.targetTier,
          label: stage[r.targetTier] + ' · ' + prize.grade + '级 · ' + note,
        })
      }
      rows = rows
        .filter((t) => gems.has(t.id))
        .sort((a, b) => {
          const x = gems.get(a.id),
            y = gems.get(b.id)
          return x.priority - y.priority || x.seconds - y.seconds || x.tier - y.tier
        })
      // Alternate forms share a single first-clear reward.
      const seen = new Set()
      rows = rows.filter((t) => !seen.has(t.row.id) && seen.add(t.row.id))
    }
    if (mini) rows = rows.slice(0, 6)
    const TIERS = [7, 1, 2, 3, 4, 5, 6]
    const stageLabel = (n) => stage[n] || (n === 7 ? '普通' : n === 6 ? '异色' : '')
    const tiersOf = (t) => (t.hasNormal ? [7, 1, 6] : [1, 6])
    const next = (t) =>
      gems.get(t.id)?.tier ??
      (filter === 'normal'
        ? 7
        : filter === 'elite' || (!t.open && t.elite)
          ? t.next
          : !t.open && !t.elite && t.normalReady
            ? 7
            : 6)
    const primaryDone = rows.filter((t) => info(t, next(t))?.state === 'done').length
    const progress = rows.filter((t) => tiersOf(t).every((n) => info(t, n)?.state === 'done')).length
    const valid = rows
      .filter(
        (t) =>
          ((t.open && !t.reg) || t.elite || t.normalReady || filter === 'normal') &&
          Number.isFinite(read(t, next(t))?.value),
      )
      .sort((a, b) => compare(read(a, next(a)), read(b, next(b))))
    const best = valid[0]
    const status = () => {
      if (!S.box) return '同步 Box 后自动配队'
      if (!rows.length) return config.gemType ? '没有匹配的剩余奖励' : ''
      if (config.gemType) return '剩余 ' + rows.length + ' 项 · 可领取优先，再按过关总用时排序'
      if (best && read(best, next(best)).value === 0)
        return primaryDone === rows.length ? '当前阵容暂无模拟胜场' : '正在计算推荐阵容…'
      if (best)
        return (
          '建议先打 ' +
          name(best.id) +
          ' · ' +
          (next(best) === 6 ? '异色' : next(best) === 7 ? '普通捕获' : '精英 ' + stageLabel(next(best))) +
          ' ' +
          (pace(read(best, next(best)))
            ? decision(data(best, next(best)), next(best)).label +
              ' ' +
              duration(goalTime(read(best, next(best))), true) +
              ' · '
            : '') +
          rate(read(best, next(best)).value)
        )
      return primaryDone === rows.length ? '本组暂无已开放目标' : '正在计算推荐阵容…'
    }
    const score = (t, n) => {
      if (n === 7 && t.roam) {
        const done = !!t.normalDone
        const desc = [
          name(t.id),
          '普通捕获',
          done ? '已完成 · 道路游走捕获' : '野外道路游走遭遇捕获 · 抓到后解锁精英与异色',
        ].join(' · ')
        return `<button type="button" data-do="fight:${t.id}:7" aria-expanded="${t.id === chosen && tier === 7}" class="duRate ${done ? 'passed' : 'pending'} ${t.id === chosen && tier === 7 ? 'picked' : ''}" aria-label="${esc(desc)}" title="${esc(desc)}"><i>${stageLabel(7)}</i><span>${done ? '<em>✓</em>' : ''}游走</span></button>`
      }
      const current = n === 6 ? t.open && !t.reg : n === 7 ? !!t.normalReady : t.next === n && t.elite
      const done = n === 6 ? t.reg : n === 7 ? !!t.normalDone : t.row?.best >= n
      const team = read(t, n),
        value = team?.value,
        job = info(t, n)
      const color = done
        ? 'passed'
        : !Number.isFinite(value)
          ? 'pending'
          : value >= 0.8
            ? 'likely'
            : value >= 0.3
              ? 'maybe'
              : value > 0
                ? 'low'
                : 'none'
      const label = Number.isFinite(value)
        ? rate(value)
        : !S.box
          ? '—'
          : job?.error
            ? '重试'
            : job?.result
              ? '无队'
              : job?.worker
                ? '配队中'
                : '···'
      const mode = n === 6 ? '异色' : n === 7 ? '普通捕获' : '精英 ' + stageLabel(n)
      const d = decision(data(t, n), n)
      const seconds = d.time
      const time = Number.isFinite(value) ? `<small class="duPace">${duration(seconds, true)}</small>` : ''
      const description = [
        name(t.id),
        mode,
        done ? '已完成' : '',
        seconds ? d.title + ' · ' + d.label + ' ' + duration(seconds) : '',
        d.against ? '比胜率优先队省' + d.saved + ' · ' + d.cost : '',
        Number.isFinite(value) ? '胜率 ' + label : label,
      ]
        .filter(Boolean)
        .join(' · ')
      return `<button type="button" data-do="fight:${t.id}:${n}" aria-expanded="${t.id === chosen && tier === n}" class="duRate ${d.against ? 'duSaving' : ''} ${color} ${current ? 'current' : ''} ${t.id === chosen && tier === n ? 'picked' : ''}" aria-label="${esc(description)}" title="${esc(description)}"><i>${stageLabel(n)}</i>${time}<span>${done ? '<em>✓</em>' : ''}${esc(label)}</span></button>`
    }
    const row = (t) => {
      const n = t.id === chosen ? tier : next(t),
        team = read(t, n)?.team,
        loan = team?.find((m) => m.source === 'loan')
      const state = !S.box
        ? '待同步'
        : t.reg
          ? '异色已收集'
          : t.open
            ? '可打异色'
            : t.elite
              ? '下一关 ' + stageLabel(t.next)
              : t.normalReady
                ? '可抓普通'
                : t.roam && t.normalDone === false
                  ? '游走待抓'
                  : (!t.normalDone && t.normalReason) || t.reason || '未开放'
      const brief = loan
        ? '借 ' + name(loan.id)
        : team?.length
          ? '自有队'
          : !S.box
            ? '看条件'
            : t.reg || (!t.open && !t.elite && !t.normalReady)
              ? '看配队'
              : '待配队'
      return `<section data-duel-id="${t.id}" data-pending="${tiersOf(t).some((k) => info(t, k)?.state !== 'done')}" class="duBox ${chosen === t.id ? 'opened' : ''}"><div class="duGrid">
     <button class="duName" data-do="fight:${t.id}:${n}">${sprite(t.id, 51, true)}<span><strong>${esc(name(t.id))}${pinned.includes(t.id) ? ' ★' : ''}</strong><span>${types(t.id)}</span></span></button>
     <span class="duState ${(!t.reg && t.open) || t.normalReady ? 'go' : ''}">${esc(gems.get(t.id)?.label || state)}</span>
     ${TIERS.map((k) => score(t, k)).join('')}
     <button class="duBorrow" data-do="fight:${t.id}:${n}">${loan ? sprite(loan.id, 30, loan.shiny) : ''}<span>${esc(brief)}${loan ? '<small>' + esc(DuelPlans.lender(loan, S.info?.loans)) + '</small>' : ''}</span>${ic(chosen === t.id ? 'down' : 'next', 15)}</button>
    </div>${t.id === chosen ? '<div class="duDetail" data-expanded></div>' : ''}</section>`
    }
    function content() {
      if (!rows.length)
        return (
          '<div class="duEmpty">' +
          (q
            ? '没有匹配的神兽'
            : filter === 'missing'
              ? '异色神兽已集齐'
              : filter === 'normal'
                ? '定点与团战普通神兽已集齐'
                : '没有符合条件的目标') +
          b('查看全部', 'filter:all', 'bare') +
          '</div>'
        )
      return `<div class="duTable"><div class="duGrid duHead"><span>神兽 · 属性</span><span>挑战进度</span>${TIERS.map((n) => b((n === 6 ? '✦ 异色' : n === 7 ? '普通' : '精英 ' + stageLabel(n)) + (Math.abs(order) === n ? (order > 0 ? ' ↑' : ' ↓') : ''), mini ? 'nav:catch' : 'sortTier:' + n, Math.abs(order) === n ? 'sorted' : '')).join('')}<span>省时推荐</span></div><div class="duRows">${rows.map(row).join('')}</div></div>`
    }
    const progressText =
      !S.box || !rows.length
        ? ''
        : primaryDone < rows.length
          ? `<span class="duBusy">主推档计算中 ${primaryDone} / ${rows.length}</span>`
          : progress < rows.length
            ? `<span class="duBusy">主推已齐 · 七档补全 ${progress} / ${rows.length}</span>`
            : `<span>已算 ${progress} / ${rows.length}</span>`
    const summary = `<div class="duSummary"><b>${esc(status())}</b>${progressText}</div>`
    return { summary, content, rows, progress, row }
  }
  globalThis.Duels = {
    extract,
    recommended,
    decision,
    goalTime,
    select,
    table,
    detail,
    rate,
    milestones,
    pace,
    paceLabel,
    duration,
  }
})()
