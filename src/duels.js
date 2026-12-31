'use strict'
;(() => {
  function extract(result, tier) {
    if (tier === 6) return result
    const r = result?.data?.[0]
    return r?.stages?.find((s) => s.tier === tier) ?? (r?.tier === tier ? r : undefined)
  }
  function rate(value) {
    if (!Number.isFinite(value)) return '—'
    if (value > 0 && value < 0.0005) return '<0.1%'
    if (value < 1 && value >= 0.9995) return '>99.9%'
    return Number((value * 100).toFixed(1)) + '%'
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
  function detail(overview, output, tier) {
    const original = extract(overview, tier)
    return { original, current: original?.baseline || original, training: extract(output, tier)?.training }
  }
  function select(rows, filter, pinned, get, order = 0) {
    const value = (t) =>
      get(t, Math.abs(order) || (filter === 'elite' || (!t.open && t.elite) ? t.next : 6))?.value
    const group = (t) => (order || filter === 'elite' ? 0 : t.reg ? 3 : t.open ? 0 : t.elite ? 1 : 2)
    return rows
      .filter((t) =>
        filter === 'fresh'
          ? t.open && !t.reg
          : filter === 'missing'
            ? !t.reg
            : filter === 'elite'
              ? t.elite
              : filter === 'caught'
                ? t.reg
                : filter === 'star'
                  ? pinned.includes(t.id)
                  : true,
      )
      .sort(
        (a, b) =>
          group(a) - group(b) ||
          Number(!Number.isFinite(value(a))) - Number(!Number.isFinite(value(b))) ||
          (order < 0 ? -1 : 1) * ((value(b) ?? -1) - (value(a) ?? -1)) ||
          a.id - b.id,
      )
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
    const info = (t, n) => Book.jobs.get(Book.bossKey(t.id, n, scope))
    const data = (t, n) => extract(info(t, n)?.result, n)
    const read = (t, n) => {
      const r = data(t, n)
      return r?.baseline || r
    }
    const view = select(S.targets, filter, pinned, read, order)
    const q = Book.normalize(term || '')
    let rows = q ? view.filter((t) => Book.match(get(t.id), q)) : view
    if (mini) rows = rows.slice(0, 6)
    const next = (t) => (filter === 'elite' || (!t.open && t.elite) ? t.next : 6)
    const progress = rows.filter((t) => [1, 6].every((n) => info(t, n)?.state === 'done')).length
    const valid = rows
      .filter((t) => ((t.open && !t.reg) || t.elite) && Number.isFinite(read(t, next(t))?.value))
      .sort((a, b) => read(b, next(b)).value - read(a, next(a)).value)
    const best = valid[0]
    const status = () => {
      if (!S.box) return '同步 Box 后自动配队'
      if (!rows.length) return ''
      if (best && read(best, next(best)).value === 0)
        return progress === rows.length ? '当前阵容暂无模拟胜场' : '计算中'
      if (best)
        return (
          '可先打 ' +
          name(best.id) +
          ' · ' +
          (next(best) === 6 ? '异色' : '精英 ' + stage[next(best)]) +
          ' ' +
          rate(read(best, next(best)).value)
        )
      return progress === rows.length ? '本组暂无已开放目标' : '计算中'
    }
    const score = (t, n) => {
      const current = n === 6 ? t.open && !t.reg : t.next === n && t.elite
      const done = n === 6 ? t.reg : t.row?.best >= n
      const value = read(t, n)?.value,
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
        ? esc(rate(value))
        : !S.box
          ? '—'
          : job?.error
            ? '重试'
            : job?.result
              ? '无队'
              : job?.worker
                ? '配队中'
                : '···'
      const mode = n === 6 ? '异色' : '精英 ' + stage[n]
      return `<button type="button" data-do="fight:${t.id}:${n}" aria-expanded="${t.id === chosen && tier === n}" class="duRate ${color} ${current ? 'current' : ''} ${t.id === chosen && tier === n ? 'picked' : ''}" aria-label="${esc(name(t.id) + ' ' + mode + ' ' + (done ? '已完成 ' : '') + label)}"><i>${stage[n]}</i><span>${done ? '<em>✓</em>' : ''}${label}</span></button>`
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
              ? '下一关 ' + stage[t.next]
              : t.reason || '未开放'
      const brief = loan
        ? '借 ' + name(loan.id)
        : team?.length
          ? '自有队'
          : !S.box
            ? '看条件'
            : t.reg || (!t.open && !t.elite)
              ? '看配队'
              : '待配队'
      return `<section data-duel-id="${t.id}" data-pending="${[1, 6].some((n) => info(t, n)?.state !== 'done')}" class="duBox ${chosen === t.id ? 'opened' : ''}"><div class="duGrid">
     <button class="duName" data-do="fight:${t.id}:${n}">${sprite(t.id, 51, true)}<span><strong>${esc(name(t.id))}${pinned.includes(t.id) ? ' ★' : ''}</strong><span>${types(t.id)}</span></span></button>
     <span class="duState ${!t.reg && t.open ? 'go' : ''}">${esc(state)}</span>
     ${[1, 2, 3, 4, 5, 6].map((tier) => score(t, tier)).join('')}
     <button class="duBorrow" data-do="fight:${t.id}:${n}">${loan ? sprite(loan.id, 30, loan.shiny) : ''}<span>${esc(brief)}${loan ? '<small>' + esc(DuelPlans.lender(loan, S.info?.loans)) + '</small>' : ''}</span>${ic(chosen === t.id ? 'down' : 'next', 15)}</button>
    </div>${t.id === chosen ? '<div class="duDetail" data-expanded></div>' : ''}</section>`
    }
    function content() {
      if (!rows.length)
        return (
          '<div class="duEmpty">' +
          (q ? '没有匹配的神兽' : filter === 'missing' ? '异色神兽已集齐' : '没有符合条件的目标') +
          b('查看全部', 'filter:all', 'bare') +
          '</div>'
        )
      return `<div class="duTable"><div class="duGrid duHead"><span>神兽 · 属性</span><span>挑战进度</span>${[1, 2, 3, 4, 5, 6].map((n) => b((n === 6 ? '✦ 异色' : '精英 ' + stage[n]) + (Math.abs(order) === n ? (order > 0 ? ' ↓' : ' ↑') : ''), mini ? 'nav:catch' : 'sortTier:' + n, Math.abs(order) === n ? 'sorted' : '')).join('')}<span>阵容</span></div><div class="duRows">${rows.map(row).join('')}</div></div>`
    }
    const summary = `<div class="duSummary"><b>${esc(status())}</b>${S.box && rows.length ? '<span>已算 ' + progress + ' / ' + rows.length + '</span>' : ''}</div>`
    return { summary, content, rows, progress, row }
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
    const whole = Math.round(seconds)
    const h = Math.floor(whole / 3600),
      m = Math.floor(whole / 60) % 60,
      s = whole % 60
    return (h ? h + '时' : '') + (m ? m + '分' : '') + (s ? s + '秒' : '')
  }
  globalThis.Duels = { duration, extract, select, table, detail, rate, milestones }
})()
