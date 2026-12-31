'use strict'
;(() => {
  const storage = 'tide.trips-v1'
  const key = (r) => r.group + '-' + r.start + '-' + r.bay
  function merge(previous, data) {
    const past = previous?.user && previous.user === data.user ? previous.history : []
    const now = new Map(data.active.map((r) => [key(r), { ...r, active: true }]))
    for (const r of past || []) {
      const same = now.get(key(r))
      if (!same) now.set(key(r), { ...r, active: false })
      else {
        // Record the party at first observation. Dex bonuses can change during the journey.
        same.team = r.team
        same.actual ??= r.actual
      }
    }
    const history = [...now.values()].sort((a, b) => b.start - a.start).slice(0, 60)
    for (const r of history) {
      const record = data.records.find((x) => x.group === r.group)
      r.best = record?.best ?? null
    }
    return { user: data.user, history, records: data.records }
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
      const state = stats
        ? '游戏纪录'
        : r.recalled
          ? '已召回'
          : !r.active
            ? '已收队'
            : done
              ? '待领取'
              : '在途'
      const score = v && !v.error ? v.mean : null
      const value = stats ? r.best : r.actual
      const diff = value != null && score != null && !stats && !r.recalled ? value - score : null
      const sub = stats
        ? '同队最佳'
        : done
          ? '已结算'
          : r.active && r.end
            ? '预计 ' + Book.hm(r.end) + ' 返回'
            : '未留结算'
      const diffText =
        diff === null ? '' : diff === 0 ? '与预估一致' : (diff > 0 ? '高 ' : '低 ') + Math.abs(diff) + ' 层'
      return `<article class="trRow"><div class="trPlace"><span class="${done ? 'trDone' : stats ? 'trBack' : ''}">${state}</span> <b>${esc(Book.caveName(r.theme))}</b>${Book.caveTags(r.theme)}
     <small>${stats ? '更新 ' : '出发 '}${date(r.start || r.at)} · ${r.from} 层起</small></div>
     <div class="trTeam">${r.team.map((m, i) => `<button type="button" data-do="mon:${m.id}">${sprite(m.id, 45, m.shiny)}<div><b>${m.source === 'loan' ? '借 · ' : ''}${esc(name(m.id))}</b><small>${m.level ? 'Lv.' + m.level + ' · ' + m.rank + '阶' : '无当时练度'}</small>${m.level ? '<small>' + esc(Book.taste(m) || '无口味') + '</small>' : ''}${DuelPlans.damageBar(shares?.[i])}</div></button>`).join('')}</div>
     <div class="trNum"><small>${stats ? '现队预估通关' : '预估通关'}</small><strong>${score == null ? (can && !v ? '计算中' : '—') : score + ' 层'}</strong><small>${score != null ? v.lo + '–' + v.hi + ' 层' : v?.error ? '无法复算' : can ? '' : '资料不足'}</small></div>
     <div class="trNum real"><small>${stats ? '保留最高' : '实际通关'}</small><strong>${value == null ? '—' : value + ' 层'}</strong><small>${diffText || (!stats && !done && !r.active && r.best != null ? '纪录 ' + r.best + ' 层' : sub)}</small></div></article>`
    }
    root.innerHTML = `<div class="trTabs"><button data-tr="recent" aria-pressed="${!stats}">已派队伍 ${recent.length}</button><button data-tr="records" aria-pressed="${stats}">洞窟纪录 ${records.length}</button></div>
    <small class="trNote">${stats ? '同队仅留最高通关层，非上次实绩。阵容完整时按现练度复算。' : '按首次同步的阵容模拟 100 次，显示平均层数和中间 80% 的范围。归队后、领取前同步可留实绩。'}</small>
    ${!stats && n > 1 ? `<div class="trStats"><span>已对照<b>${n} 趟</b></span><span>平均相差<b>${error} 层</b></span><span>落在范围内<b>${within} / ${n}</b></span></div>` : ''}
    <div data-tr-main>${rows.map((r) => card(r, stats)).join('') || '<p>这份存档没有对应的记录。</p>'}</div>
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
