const Site = (() => {
  const publicPage = !(location.protocol === 'http:' && location.hostname === '127.0.0.1' &&
    ['18762', '18763'].includes(location.port))
  let current = null
  const active = new Map()
  function forget() {
    current = null
    mine?.cancel()
    mine = null
    for (const cancel of [...active.values()]) cancel(Error('进度已更新'))
    return { ok: true }
  }
  function accept(save, friendsCache, dayfile) {
    forget()
    current = save ? { save, friendsCache, dayfile } : null
  }
  // Read a raw storage value, a JSON string exported by DevTools, or one
  // complete three-key export. Blank optional fields never reuse old data.
  function readImport([main, cards, calendar]) {
    const parse = (v, label) => {
      try {
        for (let i = 0; i < 2 && typeof v === 'string'; i++) v = JSON.parse(v.trim() || 'null')
        return v ?? null
      } catch {
        throw Error(label + '的 JSON 不完整')
      }
    }
    const raw = parse(main, '主存档')
    const save = parse(raw?.['gachamon-save-v1'] ?? raw?.save ?? raw?.data ?? raw, '主存档')
    if (save?.fmt != null && save.fmt !== 2) throw Error('主存档压缩版本暂不支持，请保留原文件。')
    const wrapped = raw !== save
    const friends = parse(cards?.trim() || (wrapped ? raw.friendsCache ?? raw.friends ?? raw['pokecatch-cloud-friends'] : null), '好友卡')
    const day = parse(calendar?.trim() || (wrapped ? raw.dayfile ?? raw.day ?? raw['pokecatch.dayfile'] : null), '活动日历')
    if (!save?.adv && save?.lastTick == null && save?.mons?.length) {
      if (friends || day) throw Error('搭配好友卡或日历需要完整存档')
      return { box: save }
    }
    if (!save?.adv || typeof save.adv !== 'object' || !Number.isSafeInteger(save.lastTick) || save.lastTick <= 0)
      throw Error('请检查主存档')
    if (friends != null && (!Array.isArray(friends.friends) || !Number.isSafeInteger(friends.at) || friends.at <= 0))
      throw Error('请检查好友卡，或留空')
    if (day != null && ((day.v != null && day.v !== 1) ||
      ![day.bloc, day.candy, day.raids, day.mega, day.megaNext].some(x => x && typeof x === 'object')))
      throw Error('请检查活动日历，或留空')
    return { save, friends, day }
  }
  let mine = null
  // Only the projected Box is persisted. Raw data stays in this tab for
  // calculations which need it and is released on replacement or clear.
  async function syncGame(result) {
    if (!publicPage) throw Error('请用本机同步')
    const data = result?.data
    if (!data?.save?.adv || !data.save.lastTick)
      throw Error(result?.error || '未读到完整进度，请先打开游戏。')
    const view = Live.projectFull(data.save, data.friends, data.day)
    if (!Book.commit(view, '本机存档')) return false
    accept(data.save, data.friends, data.day)
    return true
  }
  function previewRest(tick) {
    if (!current || tick !== current.save.lastTick) return null
    return typeof restPreview === 'function' ? restPreview(current.save) : null
  }
  function localTool(tool, options, tick, progress) {
    if (!current || tick !== current.save.lastTick) throw Error('请重新导入完整存档。')
    const extra = ['eggs', 'rest'].includes(tool)
    return new Promise((resolve, reject) => {
      const worker = tool === 'idle' ? new Worker('work/idle.js')
        : extra ? new Worker('work/rules.js', { type: 'module' }) : new Worker('work/tools.js')
      function stop(e, value) {
        active.delete(worker)
        clearTimeout(timer)
        worker.terminate()
        if (e) reject(e)
        else resolve(value)
      }
      const timer = setTimeout(
        () => stop(Error('计算超时，请减少计算量重试。')),
        tool === 'rest' ? 180000 : 70000,
      )
      active.set(worker, stop)
      worker.onmessage = ({ data }) => {
        if (data.progress) return progress?.(data.progress)
        stop(data.error ? Error(data.error) : null, data.value)
      }
      worker.onerror = () => stop(Error('计算失败，请刷新重试。'))
      worker.postMessage({ save: current.save, tool, options })
    })
  }
  const mineError = (label = '派遣进度已变化，请重新同步。') => ({ state: 'error', label })
  function startMine() {
    const id = crypto.randomUUID(),
      tick = current.save.lastTick
    const worker = new Worker('work/rules.js', { type: 'module' })
    let view = { id, tick, state: 'running', percent: 0, label: '核对当前进度' }
    let timer,
      expires,
      pending,
      seq = 0,
      closed = false
    const now = Date.now()
    const returnAt = Math.min(
      ...(current.save.under?.slots || []).filter((s) => !s.recalled && s.end > now).map((s) => s.end),
      Infinity,
    )
    function stop(error) {
      if (closed) return
      closed = true
      clearTimeout(timer)
      worker.terminate()
      if (error) view = { id, tick, ...error }
      if (pending) {
        clearTimeout(pending.timer)
        pending.resolve(error || mineError())
        pending = null
      }
    }
    function limit(until, reason) {
      clearTimeout(timer)
      expires = Math.min(returnAt, until)
      timer = setTimeout(() => stop(expires === returnAt ? mineError() : reason), expires - Date.now())
    }
    function status() {
      if (!closed && Date.now() >= expires) stop(mineError())
      return view
    }
    limit(now + 900000, mineError('计算超时，请重新规划。'))
    if (worker.loading) view.downloading = true
    worker.onready = () => {
      if (!closed) view = { ...view, downloading: false }
    }
    worker.onerror = (e) => stop(mineError(e?.download ? '计算程序下载失败，请检查网络后重试。' : '计算失败，请重新同步。'))
    worker.onmessage = ({ data }) => {
      status()
      if (closed) return
      if (data.state === 'adjusted') {
        if (!pending || pending.seq !== data.seq) return
        if (data.code === 'CAVE_EXPIRED') return stop(mineError())
        clearTimeout(pending.timer)
        pending.resolve(
          data.result
            ? { state: 'done', id, tick, result: data.result }
            : mineError(
                data.code === 'CAVE_DEADLINE'
                  ? '该起层会让后续队伍赶不上日切，请换一档。'
                  : '调整失败，请重新规划。',
              ),
        )
        pending = null
        return
      }
      if (view.state !== 'running') return
      if (data.error) return stop(mineError(data.error))
      if (data.progress) {
        view = { ...view, ...data.progress }
        return
      }
      view = { id, tick, state: 'done', percent: 100, result: data.value, adjustable: !!data.adjustable }
      if (!data.adjustable) return stop()
      const reset = data.value.resetAt || Infinity
      const left = reset - Date.now()
      const ttl = (left <= 3600000 ? 1 : left <= 14400000 ? 5 : 30) * 60000
      limit(Math.min(reset, Date.now() + ttl), mineError())
    }
    function adjust(headers) {
      if (status().state !== 'done' || closed || +headers['X-Snapshot'] !== tick) return mineError()
      if (pending) return mineError('正在核对起层，请稍后再试。')
      const invalid = () => mineError('请检查派遣趟次和已解锁的起层。')
      const input = headers['X-Starts']
      let starts
      try {
        if (typeof input !== 'string' || input.length > 256) return invalid()
        starts = JSON.parse(input)
      } catch {
        return invalid()
      }
      if (!starts || typeof starts !== 'object' || Array.isArray(starts)) return invalid()
      for (const [trip, floor] of Object.entries(starts)) {
        if (
          !/^(?:[1-9]|10)$/.test(trip) ||
          !view.result.rows.some((r) => r.trip === +trip && r.starts?.some((s) => s.start === floor))
        )
          return invalid()
      }
      if (!Object.keys(starts).length && !(Date.now() >= view.result.recheckAt)) return view
      return new Promise((resolve) => {
        const timer = setTimeout(() => stop(mineError('调整超时，请重新规划。')), 75000)
        pending = { seq: ++seq, resolve, timer }
        try {
          worker.postMessage({ action: 'adjust', seq, starts })
        } catch {
          stop(mineError())
        }
      })
    }
    try {
      worker.postMessage({ ...current, tool: 'mine' })
    } catch {
      stop(mineError())
    }
    return { id, status, adjust, cancel: () => stop() }
  }
  function mineJob(action, headers) {
    if (action === 'start') {
      if (!current || +headers['X-Snapshot'] !== current.save.lastTick)
        return mineError('请重新导入完整存档。')
      mine?.cancel()
      mine = null
      try {
        mine = startMine()
      } catch {
        return mineError('无法启动地下计算，请刷新重试。')
      }
    } else if (!mine || headers['X-Job'] !== mine.id) {
      return action === 'adjust' ? mineError() : { state: 'idle' }
    } else if (action === 'stop') {
      mine.cancel()
      mine = null
      return { state: 'idle' }
    } else if (action === 'adjust') return mine.adjust(headers)
    return mine.status()
  }
  return {
    publicPage,
    syncGame,
    readImport,
    forget,
    accept,
    localTool,
    previewRest,
    mineJob,
    ready: () => !!current,
  }
})()
// Web and local editions share the same form IDs.
const Stamps = (() => {
  document.addEventListener(
    'error',
    (event) => {
      const image = event.target
      if (!image.matches?.('img.mon[data-sprite]')) return
      if (!image.dataset.retried) {
        image.dataset.retried = '1'
        setTimeout(() => {
          if (image.isConnected) image.src = 'sprites/' + image.dataset.sprite + '?retry=1'
        }, 650)
        return
      }
      const name = document.createElement('span')
      name.className = 'spriteText'
      name.textContent = image.alt
      image.replaceWith(name)
    },
    true,
  )
  const custom = new Set(Site.publicPage ? [] : D.localImages)
  function draw(m, size, shiny) {
    const path = (shiny ? 'shiny/' : '') + m.id + '.png'
    const base = custom.has(path) ? 'art/' : 'sprites/'
    const label = (shiny ? '异色 · ' : '') + m.nameZh
    return `<img class="mon" width="${size}" height="${size}" alt="${label}" loading="lazy" decoding="async" data-sprite="${path}" src="${base + path}">`
  }
  return { draw }
})()
