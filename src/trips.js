'use strict'
;(() => {
  const storage = 'tide.trips-v1'
  const parisDay = (t) => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Paris' }).format(t)
  const key = (r) => r.group + '-' + (r.start || r.at) + '-' + (r.bay ?? 'log')
  function merge(previous, data) {
    const past = previous?.user && previous.user === data.user ? previous.history : []
    const now = new Map(
      data.active.map((r) => {
        const prior = (data.records || []).find((x) => x.group === r.group && x.at < r.start)
        return [
          key(r),
          {
            ...r,
            active: true,
            hadPrior: !!prior,
            priorBest: prior?.best ?? null,
          },
        ]
      }),
    )
    for (const r of past || []) {
      const same = now.get(key(r))
      if (!same) now.set(key(r), { ...r, active: false })
      else {
        // Record the party at first observation. Dex bonuses can change during the journey.
        same.team = r.team
        same.actual ??= r.actual
        if (r.hadPrior !== undefined) {
          same.hadPrior = r.hadPrior
          same.priorBest = r.priorBest ?? null
        }
      }
    }
    // Backfill exact cleared floors from under.log when a tracked expedition
    // was collected after first observation and had no equal/higher older PB.
    for (const r of now.values()) {
      const record = (data.records || []).find((x) => x.group === r.group)
      if (
        r.actual == null &&
        !r.active &&
        !r.recalled &&
        record &&
        record.at >= r.start &&
        (r.hadPrior === false || (r.priorBest != null && record.best > r.priorBest))
      ) {
        r.actual = record.best
        r.fromLog = true
      }
      r.best = record?.best ?? null
    }
    // Also surface today's already-collected expeditions from under.log + under.used
    // when the user collected in game before clicking sync.
    if (data.day) {
      const groupsToday = new Set(
        [...now.values()]
          .filter((r) => Number.isFinite(r.start) && parisDay(r.start) === data.day)
          .map((r) => r.group),
      )
      for (const rec of data.records || []) {
        if (!rec.settledToday || groupsToday.has(rec.group)) continue
        groupsToday.add(rec.group)
        const entry = {
          bay: null,
          start: rec.at,
          end: rec.at,
          recalled: false,
          from: rec.from,
          theme: rec.theme,
          group: rec.group,
          actual: rec.exactToday ? rec.best : null,
          best: rec.best,
          settledToday: true,
          active: false,
          team: rec.team,
        }
        now.set(key(entry), entry)
      }
    }
    const history = [...now.values()].sort((a, b) => (b.start || b.at) - (a.start || a.at)).slice(0, 60)
    return {
      user: data.user,
      day: data.day || '',
      sent: data.sent || 0,
      history,
      records: data.records,
    }
  }
  let book,
    worker,
    work = [],
    active,
    root,
    api,
    tab = 'recent'
  const results = new Map()
  const signature = (r) => JSON.stringify([r.theme, r.from, r.team])
  function reset() {
    worker?.terminate()
    worker = null
    work = []
    active = null
    results.clear()
    book = null
    tab = 'recent'
  }
  function load(data, shinyDex = []) {
    if (!data) {
      reset()
      return
    }
    let past
    try {
      past = JSON.parse(localStorage.getItem(storage))
    } catch {}
    if (book?.user !== data.user) reset()
    // The underground engine uses the player's regional dex bonus even for a loan.
    const prepare = (r) => ({ ...r, team: Engine.boxMembers({ mons: r.team, shinyDex }) })
    book = merge(past, { ...data, active: data.active.map(prepare), records: data.records.map(prepare) })
    if (data.user)
      try {
        localStorage.setItem(storage, JSON.stringify({ user: data.user, history: book.history }))
      } catch {}
  }
  function clear() {
    reset()
    localStorage.removeItem(storage)
  }
  function pump() {
    if (active || !work.length || !root?.isConnected) return
    if (!worker) {
      worker = new Worker('work/review.js')
      worker.onmessage = ({ data }) => {
        if (active?.key !== data.key) return
        results.set(data.key, data)
        active = null
        if (root?.isConnected) draw()
        pump()
      }
      worker.onerror = () => {
        for (const job of [active, ...work]) if (job) results.set(job.key, { error: true })
        worker.terminate()
        worker = null
        active = null
        work = []
        if (root?.isConnected) draw()
      }
    }
    active = work.shift()
    worker.postMessage(active)
  }
  function schedule(rows) {
    const seen = new Set([active?.key])
    work = []
    for (const r of rows) {
      const k = signature(r)
      if (!r.team.every((m) => m.level) || seen.has(k) || results.has(k)) continue
      seen.add(k)
      work.push({ key: k, team: r.team, from: r.from, theme: r.theme })
    }
    pump()
  }
  const date = (t) =>
    new Date(t).toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  function metrics(rows, lookup) {
    let n = 0,
      error = 0,
      within = 0
    for (const row of rows) {
      if (row.actual == null || row.recalled) continue
      const sim = lookup(row)
      if (!Number.isFinite(sim?.mean)) continue
      n++
      error += Math.abs(row.actual - sim.mean)
      if (row.actual >= sim.lo && row.actual <= sim.hi) within++
    }
    return { n, error: n ? Math.round((10 * error) / n) / 10 : null, within }
  }
  function unseen(recent, records) {
    const known = new Set(recent.map((r) => r.group))
    return records.filter((r) => !known.has(r.group)).slice(0, 4)
  }
  function draw() {
    const { esc, sprite, name } = api,
      stats = tab === 'records'
    const recent = book?.history || [],
      records = book?.records || [],
      rows = stats ? records : recent
    const preview = stats || !recent.length ? [] : unseen(recent, records)
    const { n, error, within } = metrics(recent, (r) => results.get(signature(r)))
    const card = (r, stats) => {
      const v = results.get(signature(r))
      const shares = v && DuelPlans.damageShares({ ...v, team: r.team })
      const can = r.team.every((m) => m.level)
      const done = r.actual != null
      const logBest = !stats && !done && r.settledToday && r.best != null
      const state = stats
        ? '游戏纪录'
        : r.recalled
          ? '已召回'
          : logBest
            ? '今日已领'
            : !r.active
              ? '已收队'
              : done
                ? '待领取'
                : '在途'
      const score = v && !v.error ? v.mean : null
      const value = stats ? r.best : done ? r.actual : logBest ? r.best : null
      const diff = done && score != null && !stats && !r.recalled ? r.actual - score : null
      const sub = stats
        ? '同队最佳'
        : done
          ? r.fromLog
            ? '日志还原'
            : '已结算'
          : logBest
            ? '同队纪录（单洞留最高）'
            : r.active && r.end
              ? '预计 ' + Book.hm(r.end) + ' 返回 · 归队后显示'
              : '领取后槽位已清空'
      const diffText =
        diff === null ? '' : diff === 0 ? '与预估一致' : (diff > 0 ? '高 ' : '低 ') + Math.abs(diff) + ' 层'
      const timeLabel = stats ? '更新 ' : r.settledToday && r.bay == null ? '领取 ' : '出发 '
      return `<article class="trRow"><div class="trPlace"><span class="${done || logBest ? 'trDone' : stats ? 'trBack' : ''}">${state}</span> <b>${esc(Book.caveName(r.theme))}</b>${Book.caveTags(r.theme)}
     <small>${timeLabel}${date(r.start || r.at)} · ${r.from} 层起</small></div>
     <div class="trTeam">${r.team.map((m, i) => `<button type="button" data-do="mon:${m.id}">${sprite(m.id, 45, m.shiny)}<div><b>${m.source === 'loan' ? '借 · ' : ''}${esc(name(m.id))}</b><small>${m.level ? 'Lv.' + m.level + ' · ' + m.rank + '阶' : '无当时练度'}</small>${m.level ? '<small>' + esc(Book.taste(m) || '无口味') + '</small>' : ''}${DuelPlans.damageBar(shares?.[i])}</div></button>`).join('')}</div>
     <div class="trNum"><small>${stats ? '现队预估通关' : '预估通关'}</small><strong>${score == null ? (can && !v ? '计算中' : '—') : score + ' 层'}</strong><small>${score != null ? v.lo + '–' + v.hi + ' 层' : v?.error ? '无法复算' : can ? '' : '资料不足'}</small></div>
     <div class="trNum real"><small>${stats || logBest ? '保留最高' : '实际通关'}</small><strong>${value == null ? '—' : value + ' 层'}</strong><small>${diffText || (!stats && !done && !logBest && !r.active && r.best != null ? '同队最高 ' + r.best + ' 层' : sub)}</small></div></article>`
    }
    const todayCount = book?.day
      ? recent.filter((r) => Number.isFinite(r.start) && parisDay(r.start) === book.day).length
      : 0
    const missingToday = book?.sent > todayCount ? book.sent - todayCount : 0
    const todayBanner =
      !stats && book?.sent > 0
        ? `<div class="trStats"><span>今日已派<b>${book.sent} 趟</b></span><span>已识别记录<b>${todayCount} 趟</b></span>${missingToday ? `<span>未留明细<b>${missingToday} 趟</b></span>` : ''}</div>`
        : ''
    root.innerHTML = `<div class="trTabs"><button data-tr="recent" aria-pressed="${!stats}">已派队伍 ${recent.length}</button><button data-tr="records" aria-pressed="${stats}">洞窟纪录 ${records.length}</button></div>
    <small class="trNote">${stats ? '游戏存档每个洞窟最多保留 4 支不同三人组的最高通关层。阵容完整时按现练度复算。' : '在途队伍未到返程时间前不提前剧透未揭示层数；游戏点击「领取」后会清空槽位，手册会自动从洞窟日志还原今日新队实绩或同队最高层。'}</small>
    ${todayBanner}
    ${!stats && n > 1 ? `<div class="trStats"><span>精确对照<b>${n} 趟</b></span><span>平均相差<b>${error} 层</b></span><span>落在 80% 区间<b>${within} / ${n}</b></span></div>` : ''}
    <div data-tr-main>${rows.map((r) => card(r, stats)).join('') || '<p>这份存档暂无可还原的队伍记录。已领取超过同洞 4 队上限的旧趟次不会留在游戏存档 JSON 中。</p>'}</div>
    ${
      preview.length
        ? `<div class="trGroup"><strong>之前派过的其他队伍</strong><button data-tr="records">全部纪录 ›</button></div>
        <small class="trNote">同队只保留最高层，按现有练度复算。</small>
        ${preview.map((r) => card(r, true)).join('')}`
        : ''
    }`
  }
  function mount(el, tools) {
    root = el
    api = tools
    tab = !book?.history.length && book?.records.length ? 'records' : 'recent'
    const update = () => {
      draw()
      const rows = book?.history || [],
        records = book?.records || []
      schedule(tab === 'records' ? records : [...rows, ...(rows.length ? unseen(rows, records) : [])])
    }
    el.onclick = (e) => {
      const x = e.target.closest('[data-tr]')
      if (x) {
        tab = x.dataset.tr
        update()
      }
    }
    update()
  }
  globalThis.Trips = { merge, load, clear, mount, metrics, unseen }
})()
