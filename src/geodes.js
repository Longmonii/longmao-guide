'use strict'
// Personal site only. Keep reports in this tab's memory, never in the shared
// Box cache, planner cache or shared exports.
;(() => {
  if (!Site.publicPage && (location.protocol !== 'http:' || location.hostname !== '127.0.0.1')) return
  const readBox = syncNow,
    renderCaves = cavesPage
  let current,
    pollTimer,
    expiryTimer,
    enabled = false
  const time = () => Date.now()
  const sourceOK = () =>
    (!Site.publicPage || Site.ready()) &&
    ['Chrome 本机', '本机存档'].includes(snap?.source) &&
    live?.tick > 0 &&
    live?.seq?.length &&
    live.seq.length === boxData?.mons?.length
  const roster = () => [boxData.mons.length, live.seq[0].tag, live.seq.at(-1).tag].join('.')
  const matches = (job) =>
    sourceOK() && job.source === snap.source && job.roster === roster() && job.tick === live.tick
  function inputKey() {
    return JSON.stringify([
      snap.source,
      boxData.mons,
      boxData.underground,
      boxData.shinyDex,
      boxData.eliteProgress?.access,
      boxData.autoSwitch,
      boxData.linkTo,
      boxData.factoryIndices,
      live.seq.map((m) => [m.tag, m.used]),
      live.sent,
      live.day,
      live.caves,
      live.caveEnds,
      live.loans,
      live.loanSource,
      live.chapter,
      live.split,
      live.from,
    ])
  }
  function reset() {
    clearTimeout(pollTimer)
    clearTimeout(expiryTimer)
    current = null
  }
  async function post(action, headers) {
    if (Site.publicPage) return Site.mineJob(action, headers)
    const response = await fetch('/personal-mine/' + action, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'X-Tide': 'personal-mine', ...headers },
      signal: AbortSignal.timeout(action === 'adjust' ? 90000 : 12000),
    })
    if (!response.ok) throw Error()
    return response.json()
  }
  function checkExpiry(job) {
    if (current !== job || !['running', 'done'].includes(job.view.state)) return
    clearTimeout(expiryTimer)
    const now = time(),
      result = job.view.result
    const untilReset = (result?.resetAt || Infinity) - now
    const ttl = (untilReset <= 3600000 ? 1 : untilReset <= 14400000 ? 5 : 30) * 60000
    const next = Math.min(
      job.returnAt,
      result?.resetAt || Infinity,
      job.view.state === 'done' ? (job.completed ?? now) + ttl : Infinity,
    )
    if (!matches(job) || job.day !== paris() || now >= next) {
      clearTimeout(pollTimer)
      job.view = {
        state: 'expired',
        label: now >= job.returnAt ? '已有队伍返程，收队后同步下一批。' : '计划已过期，请同步今天的进度。',
      }
      draw()
      return
    }
    expiryTimer = setTimeout(() => checkExpiry(job), Math.min(next - now, 60000))
  }
  async function request(job, action, force = false) {
    try {
      const query =
        action === 'start'
          ? { 'X-Snapshot': String(job.tick), 'X-Roster': job.roster, ...(force ? { 'X-Force': '1' } : {}) }
          : { 'X-Job': job.view.id }
      const state = await post(action, query)
      if (current !== job || job.view.state === 'expired') return
      if (!matches(job)) {
        reset()
        draw()
        return
      }
      // A simultaneous recomputation in another tab may have replaced
      // the job. Re-attach once, with the same server-side snapshot checks.
      if (action === 'status' && state.state === 'idle' && !job.reattached) {
        job.reattached = true
        return request(job, 'start')
      }
      if (state.state === 'error') {
        clearTimeout(expiryTimer)
        job.view = {
          state: 'error',
          label:
            window.islandBridge && /更新本机存档|不一致/.test(state.label)
              ? '本机未保留这份完整存档，请同步本机 Box 或重新导入。'
              : /不一致/.test(state.label)
                ? '当前 Box 与本机进度不一致，请等 Chrome 保存后再同步。'
                : state.label || '规划未完成，请重新同步。',
        }
      } else {
        if (
          !state.id ||
          !['running', 'done'].includes(state.state) ||
          (action === 'status' && state.id !== job.view.id) ||
          (state.tick !== job.tick && action === 'start')
        )
          throw Error()
        job.view = state
        if (state.state === 'running') {
          pollTimer = setTimeout(
            () => request(job, 'status'),
            document.hidden ? 3500 : page === 'mine' ? 900 : 2200,
          )
        } else {
          job.completed = time()
          if (state.adjustable) job.original = state
        }
        checkExpiry(job)
      }
    } catch {
      if (current !== job || job.view.state === 'expired') return
      clearTimeout(expiryTimer)
      job.view = { state: 'error', label: '本机规划已断开，请重新同步 Box。' }
    }
    draw()
  }
  function begin({ auto = false, force = false } = {}) {
    if (!enabled || !sourceOK()) {
      reset()
      draw()
      return
    }
    const key = inputKey(),
      previous = current
    if (!force && previous?.key === key && previous.day === paris()) {
      if (auto && previous.view.state === 'stopped') {
        previous.tick = live.tick
        draw()
        return
      }
      if (auto && matches(previous) && ['running', 'done'].includes(previous.view.state)) {
        checkExpiry(previous)
        if (previous.view.state !== 'expired') {
          draw()
          return
        }
      }
    }
    reset()
    const now = time()
    const reusable =
      previous?.key === key &&
      !previous?.overrides &&
      previous.day === paris() &&
      !force &&
      ['running', 'done'].includes(previous.view.state) &&
      previous.returnAt > now
    const job = (current = {
      day: paris(),
      key,
      source: snap.source,
      tick: live.tick,
      completed: reusable ? previous.completed : undefined,
      roster: roster(),
      returnAt: Math.min(...(live.caveEnds || []).filter((end) => end > now), Infinity),
      view: reusable ? previous.view : { state: 'running', percent: 0, label: '核对洞窟与可用队员' },
    })
    draw()
    request(job, 'start', force)
  }
  // The solver always starts from the original dispatches, never from a
  // half-edited response. Reverting all choices needs no new request.
  async function adjust(trip, start) {
    const job = current
    if (!enabled || checking || !job?.original || job.pending || job.view.state !== 'done') return
    checkExpiry(job)
    if (job.view.state !== 'done') return
    const before = job.view.result
    const overrides = trip ? { ...job.overrides } : {}
    if (trip) {
      const row = before.rows.find((x) => x.trip === trip)
      if (
        !row?.team?.length ||
        row.start === start ||
        !row.starts?.some((x) => x.start === start && validStart(x))
      )
        return
      if (row.recommendedStart === start) delete overrides[trip]
      else overrides[trip] = start
    }
    const changed = Object.keys(overrides).length > 0
    job.notice = null
    job.pending = trip || -1
    try {
      let state = job.original
      if (changed || time() >= job.original.result.recheckAt) {
        draw(trip)
        state = await post('adjust', {
          'X-Job': job.original.id,
          'X-Snapshot': String(job.tick),
          'X-Starts': JSON.stringify(overrides),
        })
        if (current !== job || job.view.state !== 'done' || checking) return
        checkExpiry(job)
        if (job.view.state !== 'done') return
        if (state.state === 'error') {
          job.notice = { trip, error: state.label || '调整失败，本次更改未应用。' }
          return
        }
        if (
          state.state !== 'done' ||
          state.id !== job.original.id ||
          state.tick !== job.tick ||
          !state.result?.rows?.length ||
          !Object.entries(overrides).every(([n, value]) =>
            state.result.rows.some((x) => x.trip === +n && x.start === value),
          )
        ) {
          job.notice = { trip, error: '进度与当前路线不一致，请重新同步。' }
          return
        }
      }
      job.view = state
      job.overrides = changed ? overrides : null
      job.notice = { trip, before }
      checkExpiry(job)
    } catch {
      job.notice = { trip, error: '本次未修改，连接超时或中断，请重试。' }
    } finally {
      job.pending = null
      if (current === job && job.view.state === 'done' && !checking) draw(trip)
    }
  }
  function stop() {
    if (current?.view.state !== 'running' || !current.view.id) return
    const job = current
    reset()
    current = { ...job, view: { state: 'stopped', label: '已停止本机规划' } }
    draw()
    post('stop', { 'X-Job': job.view.id }).catch(() => {})
  }
  // Hook the two entry points after the studio and navigation scripts load.
  // All other pages retain their normal sync behavior during this calculation.
  syncNow = async function (local = false) {
    if (checking) return
    await readBox(local)
    if (lastError) {
      reset()
      draw()
    } else if (!sourceOK()) {
      reset()
      $('#personalMine')?.remove()
    } else if (page === 'mine' && !$('#personalMine')) {
      cavesPage()
    } else if (enabled) begin()
  }
  cavesPage = function () {
    renderCaves()
    if (enabled && window.islandBridge && !islandBridge.premiumDay()) window.personalCaves.forget()
    if (!sourceOK()) {
      reset()
      return
    }
    if (current && (!matches(current) || current.key !== inputKey()) && !checking) reset()
    const old = $('#app .passages')
    if (!old || !$('#mineStudy')) return
    const host = document.createElement('section')
    host.id = 'personalMine'
    host.setAttribute('aria-label', '至尊晶洞派遣')
    host.onclick = async (event) => {
      const target = event.target.closest('button')
      const action = target?.dataset.pm
      if (action === 'adjust') return adjust(+target.closest('.pmTrip').dataset.trip, +target.dataset.start)
      if (action === 'restore') return adjust()
      if (action === 'enable') {
        if (Site.publicPage && !(await Site.chooseRules())) return
        enabled = true
        if (window.islandBridge) islandBridge.refreshMine(true)
        else begin()
      }
      if (action === 'disable') {
        enabled = false
        if (['running', 'done'].includes(current?.view?.state) && current.view.id)
          post('stop', { 'X-Job': current.view.id }).catch(() => {})
        reset()
        if (window.islandBridge) islandBridge.refreshMine()
        else draw()
      }
      if (action === 'sync') syncNow('local')
      if (action === 'force') begin({ force: true })
      if (action === 'stop') stop()
      if (action === 'average') {
        if (window.islandBridge?.compareCaves) window.islandBridge.compareCaves()
        else old.scrollIntoView({ block: 'start' })
      }
    }
    if (window.islandBridge && !enabled) $('#mrOptIn')?.append(host)
    else old.before(host)
    if (!window.islandBridge)
      old.insertAdjacentHTML(
        'afterbegin',
        '<h2 class="pmAverage">' + icon('grid', 17) + '长期平均收益模拟</h2>',
      )
    queueMicrotask(() => {
      const jump = $('#app .heading > button.link')
      if (host.isConnected && jump?.textContent.includes('派遣结果')) jump.textContent = '看模拟结果 ↓'
    })
    if (current) checkExpiry(current)
    if (enabled && !current && !checking && !lastError) begin({ auto: true })
    else draw()
  }
  addEventListener('pageshow', () => {
    if (current) checkExpiry(current)
  })
  document.addEventListener('visibilitychange', () => {
    if (current && !document.hidden) checkExpiry(current)
  })
  const esc = escapeText
  const button = (key, text, style = '') =>
    `<button class="pmAction ${style}" data-pm="${key}">${text}</button>`
  const gem = `<svg class="pmGem" aria-hidden="true" viewBox="0 0 32 32" width="31" height="31"><path fill="#47447d" d="M3 10 11 3h12l7 8-4 14-12 5L3 22Z"/><path fill="#a189eb" d="m4 11 8-7h10l7 7-5 13-10 4L4 21Z"/><path fill="#ffe09d" d="M6 12 12 6l9-1 6 7-4 11-9 3-7-6Z"/><path fill="#e77836" d="m8 14 7-6 8 2 2 7-7 7-10-4Z"/><path d="m10 15 6-6 5 4-3 9-6-3Z" fill="#fff4aa"/><path d="m16 9 5 4-3 9Z" fill="#ffc448"/><path d="m24 0 1.4 4.6L30 6l-4.6 1.4L24 12l-1.4-4.6L18 6l4.6-1.4Z" fill="#fff"/></svg>`
  function member(m) {
    const loan = m.source === 'loan' || !!m.ownerName
    const name = (m.shiny ? '✦ 异色' : '普通') + nameOf(m.id)
    const ban = m.ban?.length ? '禁用 ' + moveList(m.ban) : ''
    const stats = Object.entries(m.up || {}).filter(([k, v]) => Object.hasOwn(propNames, k) && v > 0)
    const taste =
      stats
        .map(([k, v]) => `<span>${colorNames[k]} · ${propNames[k]} +${pct(Live.bonus(v), 1)}</span>`)
        .join('') +
      (Object.hasOwn(propNames, m.h)
        ? `<span class="pmDown">${colorNames[m.h]} · ${propNames[m.h]} −20%</span>`
        : '')
    return `<button class="pmMember" data-do="mon:${Number(m.id)}" title="${esc([name, statsText(m), m.ownerName, ban].filter(Boolean).join(' · '))}">
      ${img(m.id, 47, m.shiny)}<span class="pmWho"><b>${esc(name)}</b><small>Lv.${fmt(m.level)} · ${fmt(m.rank || 0)} 阶</small>
      ${loan ? '<small class="pmLoan">借 · ' + esc(m.ownerName || '好友') + '</small>' : ''}
      <span class="pmTaste">${taste || '口味未定'}</span>${ban ? '<small class="pmBan">' + esc(ban) + '</small>' : ''}</span>
    </button>`
  }
  function hits(row) {
    if (!row.hits?.length && row.count > 0)
      return '<span class="pmHit">至尊 ×' + fmt(row.count) + ' · 见分支</span>'
    if (!row.hits?.length && row.options?.some((x) => x.hits?.length))
      return '<span class="pmHit">至尊视分支而定</span>'
    return row.hits?.length
      ? `<span class="pmHit">至尊掉落 · ${row.hits.map((x) => fmt(x)).join('、')} 层</span>`
      : '<span class="pmQuiet">无至尊</span>'
  }
  const validStart = (x) =>
    Number.isInteger(x.start) &&
    Number.isInteger(x.floor) &&
    Number.isFinite(x.minutes) &&
    Array.isArray(x.hits) &&
    x.hits.every((n) => n >= x.start && n <= x.floor)
  const rangeText = (a, b) => (b > a ? fmt(a) + '–' + fmt(b) : fmt(a))
  const totalText = (r) => rangeText(r.total, r.high)
  function wholeTime(r) {
    const minutes = Math.ceil(Math.max(...r.rows.map((x) => x.end ?? x.at + x.minutes)))
    return (minutes >= 60 ? Math.floor(minutes / 60) + '时' : '') + (minutes % 60) + '分'
  }
  function difference(before, after) {
    return `<span>全程至尊 ${totalText(before)} → ${totalText(after)} 颗</span><span>总用时 ${wholeTime(before)} → ${wholeTime(after)}</span>`
  }
  function feedback(row) {
    const { notice, pending, view } = current
    if (pending === row.trip) return '<div class="pmChange" role="status">正在重新核算整条路线…</div>'
    if (notice?.trip !== row.trip) return ''
    return notice.error
      ? `<div class="pmChange pmError" role="alert">${esc(notice.error)}</div>`
      : `<div class="pmChange" role="status">${difference(notice.before, view.result)}</div>`
  }
  function startButton(row, x, fastest, recommended) {
    const selected = x.start === row.start,
      original = x.start === recommended.start
    const tags = [original && '推荐', x.minutes === fastest && '最快'].filter(Boolean).join(' · ')
    const lost = recommended.hits.length - x.hits.length
    const status = selected ? '当前' : original ? '恢复推荐' : '选这层'
    const { min, max } = x.materials || {}
    const legend = min ? rangeText(min.geodes[3], max.geodes[3]) : fmt(x.legend)
    const candy = min ? rangeText(min.candy, max.candy) : fmt(x.candy)
    return `<button type="button" class="pmStart" data-pm="adjust" data-start="${x.start}" aria-pressed="${selected}" ${selected || current.pending ? 'disabled' : ''}>
      <span class="pmPickTop"><strong>${fmt(x.start)} 层出发</strong>${tags ? '<em>' + tags + '</em>' : ''}</span>
      <span class="pmReach">${x.floor < x.start ? '首层未过' : '预计通过 ' + fmt(x.floor) + ' 层'}<span>${passageDuration(x.minutes)}</span></span>
      <b>至尊 ×${fmt(x.hits.length)}${x.hits.length ? ' · ' + x.hits.map((n) => fmt(n)).join('、') + ' 层' : ''}</b>
      <span>${min ? '' : '基础 '}传说 ${legend} · 神奇糖果 ${candy}</span>
      <span class="pmPickFoot"><span class="${lost > 0 ? 'pmLoss' : ''}">${lost ? (lost > 0 ? '少 ' : '多 ') + fmt(Math.abs(lost)) + ' 颗至尊' : original ? '' : '至尊相同'}</span><strong>${status}</strong></span>
    </button>`
  }
  function choices(row) {
    const starts = row.starts || [],
      options = row.options || []
    if (row.team?.length) {
      if (!starts.length || current.view.state !== 'done') return ''
      const recommended = starts.find((x) => x.start === row.recommendedStart)
      if (!current.original || !recommended || !starts.every(validStart))
        return '<small class="pmNote">请点上方「重算」后对比起点。</small>'
      if (starts.length < 2) return ''
      const fastest = Math.min(...starts.map((x) => x.minutes))
      const label =
        row.start === recommended.start
          ? '同队换起点 · ' + starts.length + ' 档'
          : '已改为 ' + fmt(row.start) + ' 层 · 原推荐 ' + fmt(recommended.start) + ' 层'
      return `<details class="pmOptions pmChooser" data-detail="${row.trip}"><summary>${label}</summary>
        ${feedback(row)}<div class="pmStarts">${starts.map((x) => startButton(row, x, fastest, recommended)).join('')}</div></details>`
    }
    if (!options.length) return ''
    return `<details class="pmOptions" data-detail="${row.trip}"><summary>可能刷到的洞窟 · ${options.length}</summary><div>${options
      .map(
        (x) => `<div>
      ${x.theme ? esc(caveName(x.theme)) + '　' : ''}${fmt(x.start)} 层出发${x.floor ? ' → ' + fmt(x.floor) + ' 层' : ''}
      ${x.hits?.length ? '<b>至尊 ' + x.hits.map((n) => fmt(n)).join('、') + ' 层</b>' : '<small>无至尊</small>'}
    ${window.MinePlans ? '<small>' + MinePlans.shortLoot(x.materials) + '</small>' : ''}</div>`,
      )
      .join('')}</div></details>`
  }
  function rowView(row, r) {
    const team = row.team || [],
      pending = row.conditional || !team.length
    const fixed = !!team.length,
      hasRoute = row.floor > 0 || (fixed && row.floor === 0 && row.start > 0)
    const cave = row.theme ? caveName(row.theme) : '待刷新'
    const minutes = row.minutes > 0 ? (fixed ? '' : '最长 ') + passageDuration(row.minutes) : ''
    const depart =
      row.at > 0 && !pending
        ? caveTime({ startAt: r.now }, row.at) + ' 后派'
        : pending && fixed
          ? '同步后派'
          : ''
    const routeStart =
      row.start > 0 ? fmt(row.start) + ' <small>层出发</small>' : '<small>按洞窟选起点</small>'
    const routeEnd = fixed
      ? row.floor < row.start
        ? '<small>首层未过</small>'
        : '<small>预计通过</small> ' + fmt(row.floor) + ' <small>层</small>'
      : '<small>最低通过</small> ' + fmt(row.floor) + ' <small>层 · 参考</small>'
    return `<article class="pmTrip ${pending ? 'pmFuture' : ''}" data-trip="${row.trip}">
      <div class="pmPlace"><div class="pmTitle"><span>第 ${fmt(row.trip)} 趟</span>${row.bay ? fmt(row.bay) + ' 号坑 · ' : ''}${esc(cave)}</div>${Book.caveTags(row.theme)}
        ${hasRoute ? `<div class="pmFloor">${routeStart} → ${routeEnd}</div>` : ''}
        <small>${[depart, minutes].filter(Boolean).join(' · ')}</small>
      </div>
      ${team.length ? `<div class="pmTeam">${team.map(member).join('')}</div>` : '<div class="pmHint">收队并同步后选定阵容</div>'}
      <div class="pmLoot">${hasRoute || row.hits?.length || row.count > 0 ? hits(row) : ''}
      ${window.MinePlans && 'materials' in row ? '<small>' + MinePlans.shortLoot(row.materials) + '</small>' : hasRoute && Number.isFinite(row.legend) && Number.isFinite(row.candy) ? `<small>传说 ${fmt(row.legend)} · 糖果 ${fmt(row.candy, 1)}</small>` : ''}</div>
      ${row.note ? '<small class="pmNote">' + esc(row.note) + '</small>' : ''}${choices(row)}
    </article>`
  }
  function itinerary(r) {
    let last = ''
    const rows = (r.rows || [])
      .map((row) => {
        const kind = row.conditional || !row.team?.length ? 'maybe' : row.at > 0 ? 'wait' : 'now'
        const title = {
          now: [
            '首批出发',
            r.parallel > 1
              ? '按趟次依次点派遣，不用等上一队返程。'
              : '至尊优先，同样可并发时选能打得更深的组合。',
          ],
          wait: ['等坑位空出', '收队后同步，核对返程时间和洞窟。'],
          maybe: ['刷新后再定', '以下为条件方案，洞窟变化后重新同步。'],
        }[kind]
        const groupKey = kind + '-' + Math.ceil(row.at || 0)
        const simultaneous = r.rows.filter((x) => Math.abs(x.at - row.at) < 0.001).length
        if (kind === 'wait') {
          const waitFor = r.rows.filter(
            (x) => !x.conditional && x.team?.length && Math.abs(x.at - row.at) < 0.001,
          )
          const bays = [...new Set(waitFor.map((x) => x.bay).filter(Boolean))]
          if (bays.length) title[0] = '等 ' + bays.map((n) => fmt(n)).join('、') + ' 号坑空出'
          const ongoing = r.rows.filter(
            (x) => !x.conditional && x.at < row.at && x.end > row.at && x.bay !== row.bay,
          )
          if (ongoing.length)
            title[1] = '不用等第 ' + ongoing.map((x) => fmt(x.trip)).join('、') + ' 趟返程，收坑后按顺序派。'
        }
        if (kind === 'maybe' && row.at > 0) {
          title[0] =
            r.parallel > 0
              ? '首批后约 ' + passageDuration(row.at)
              : '预计 ' + caveTime({ startAt: r.now }, row.at)
          title[1] = (simultaneous > 1 ? simultaneous + ' 队可并发 · ' : '') + '刷新后再定，先同步核对。'
        }
        const group =
          groupKey !== last
            ? `<div class="pmBatch ${kind}"><b>${title[0]}</b><small>${title[1]}</small>${kind === 'now' ? '' : button('sync', '收队后同步')}</div>`
            : ''
        last = groupKey
        return group + rowView(row, r)
      })
      .join('')
    const { total, high, known, parallel, remaining, covered } = r
    const range = rangeText(total, high)
    const estimate =
      r.samples > 0
        ? r.exact
          ? '已核对 ' + fmt(r.samples) + ' 组候选洞窟'
          : '刷新抽样 ' + fmt(r.samples) + ' 次'
        : '已知洞窟'
    const label = '今日剩余预计至尊'
    const first = rows
      ? r.rows.filter((x) => !x.conditional && x.at === 0).reduce((n, x) => n + (x.count ?? x.hits.length), 0)
      : 0
    const metrics = rows
      ? `<div class="pmStats">
      <div><small>${label}</small><b>${range} 颗</b></div>
      <div><small>${parallel ? '首批预计至尊' : '已知路线至尊'}</small><b>${fmt(parallel ? first : known)} 颗</b></div>
      <div><small>首批可并发</small><b>${fmt(parallel)} 队</b></div>
      <div><small>已排 / 剩余</small><b>${fmt(covered)} / ${fmt(remaining)} 趟</b></div>
    </div>`
      : ''
    return (
      metrics +
      (current.notice?.error && !current.notice.trip
        ? `<div class="pmChange pmError" role="alert">${esc(current.notice.error)}</div>`
        : '') +
      (current.overrides
        ? `<div class="pmRestore"><strong>已改 ${Object.keys(current.overrides).length} 趟</strong>
        ${difference(current.original.result, r)}
        <button class="pmAction" data-pm="restore" ${current.pending ? 'disabled' : ''}>全部恢复推荐</button></div>`
        : '') +
      (window.MinePlans?.fullLoot(r.materials) || '') +
      (r.message ? '<div class="pmInfo">' + esc(r.message) + '</div>' : '') +
      rows +
      (rows
        ? `<footer>${estimate} · 借员 ${fmt(r.loans)} 只 · ${fmt(r.checked)} 场快算 ${r.verified ? ' · ' + fmt(r.verified) + ' 场复核' : ''} <span>按同步时的存档推算，实际结果以游戏为准。</span></footer>`
        : '')
    )
  }
  // The daily card and the planner use this same, snapshot-bound summary.
  // Never persist a forecast in localStorage or copy teams to a different tab.
  window.personalCaves = {
    enabled: () => enabled,
    report(info) {
      return this.summary(info)?.state === 'done' ? current.view.result : null
    },
    forget() {
      if (['running', 'done'].includes(current?.view?.state) && current.view.id)
        post('stop', { 'X-Job': current.view.id }).catch(() => {})
      enabled = false
      reset()
    },
    resume() {
      if (enabled && !checking && sourceOK() && (!current || !matches(current))) begin({ auto: true })
    },
    summary(info) {
      if (!current || !info || info !== live || !matches(current) || current.day !== paris()) return null
      const { state, percent, result: r } = current.view
      if (state !== 'done' || !r?.rows?.length) return { state, percent }
      return { state, total: r.total, high: r.high, parallel: r.parallel, remaining: r.remaining }
    },
  }
  function draw(trip) {
    const el = $('#personalMine')
    const anchor = () => trip && el?.querySelector('.pmChooser[data-detail="' + trip + '"]')
    const top = anchor()?.getBoundingClientRect().top
    window.islandBridge?.updateCaves?.()
    if (!el || page !== 'mine') return
    if (!enabled) {
      el.innerHTML =
        '<div class="pmHead pmClosed">' +
        gem +
        '<div><h2>' +
        (window.islandBridge
          ? islandBridge.premiumDay()
            ? '今日至尊 · 推演已暂停'
            : '今日至尊 · 存档推演'
          : '至尊晶洞优先') +
        '</h2><small>预读抽选结果违反游戏规则，可能被清档。</small></div><div class="pmButtons">' +
        button(
          'enable',
          Site.publicPage && !Site.hasRules()
            ? '选择 0.6.401 版 app.js 推演'
            : window.islandBridge
              ? islandBridge.premiumDay()
                ? '继续至尊路线'
                : '推演并选用'
              : '用存档推演',
          'pmRefresh',
        ) +
        '</div></div>'
      return
    }
    const view = current && matches(current) ? current.view : { state: 'idle', label: '请同步本机 Box。' }
    const active = view.state === 'running',
      result = view.result
    const body = `<div class="pmHead">
      ${gem}<div><h2>${window.islandBridge ? '今日至尊 · 存档推演' : '至尊晶洞优先'}</h2><small>${result?.now ? '计算于 ' + caveClock(result.now) + ' · ' : ''}同步后重算</small></div>
      <div class="pmButtons">${button('disable', '关闭推演')}${window.islandBridge ? '' : button('average', '长期均值 ↓')}
        ${
          active
            ? view.id
              ? button('stop', '停止')
              : ''
            : (view.state === 'done' || view.state === 'stopped'
                ? button('force', view.state === 'done' ? '重算' : '继续规划')
                : '') + button('sync', result ? '同步进度' : '同步并规划', 'pmRefresh')
        }</div></div>
      ${active ? `<div class="pmProgress" role="status"><progress max="100" value="${view.percent}"></progress><span>${esc(view.label)} · ${fmt(view.percent)}%</span></div>` : ''}
      ${result ? itinerary(result) : active ? '' : `<div class="pmInfo" role="status">${esc(view.label)}</div>`}`
    if (el.rendered === body) return
    const opened = [...el.querySelectorAll('details[open]')].map((d) => d.dataset.detail)
    const focus = el.contains(document.activeElement) ? document.activeElement.dataset.pm : null
    el.rendered = body
    el.innerHTML = body
    for (const d of el.querySelectorAll('details')) if (opened.includes(d.dataset.detail)) d.open = true
    if (focus === 'adjust') anchor()?.querySelector('summary')?.focus({ preventScroll: true })
    else if (focus) el.querySelector('[data-pm="' + focus + '"]')?.focus({ preventScroll: true })
    if (top !== undefined && anchor()) {
      let parent = el.parentElement
      while (parent && !/(auto|scroll)/.test(getComputedStyle(parent).overflowY))
        parent = parent.parentElement
      const box = parent || document.scrollingElement
      box.scrollTop += anchor().getBoundingClientRect().top - top
    }
  }
})()
