const Site = (() => {
  const publicPage = !(location.protocol === 'http:' && location.hostname === '127.0.0.1' &&
    ['18762', '18763'].includes(location.port)) && document.querySelector('meta[name=edition]')?.content !== 'local'
  const companion = location.protocol === 'chrome-extension:' && !!globalThis.chrome?.runtime?.id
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
  let rules = null,
    mine = null
  async function chooseRules() {
    if (rules) return true
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.js'
    const file = await new Promise((resolve) => {
      input.onchange = () => resolve(input.files[0])
      input.oncancel = () => resolve(null)
      input.click()
    })
    if (!file) return false
    const wrong = () => {
      alert('请选择 PokeCatch 0.6.401 版的 app.js 文件。文件仅用于当前标签页。')
      return false
    }
    return (await verify(file)) || wrong()
  }
  async function verify(file) {
    if (file.size > 6e6) return false
    const sum = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
    if (
      Array.from(new Uint8Array(sum), (b) => b.toString(16).padStart(2, '0')).join('') !==
      '95b6422fe049dd5f13948a18e9efe90ca6c09f76d7edf0008c0235b67ff78336'
    )
      return false
    rules = file
    return true
  }
  async function syncGame() {
    if (!companion) throw Error('请先安装同步助手')
    const tabs = await chrome.tabs.query({ url: 'https://pokecatch-online.app/*', currentWindow: true })
    const games = tabs.length ? tabs : await chrome.tabs.query({ url: 'https://pokecatch-online.app/*' })
    if (!games.length) throw Error('先在同一浏览器打开游戏，进入存档后回来点同步。')
    if (games.length !== 1) throw Error('打开了多个游戏页，请只保留要同步的那一页。')
    const [frame] = await chrome.scripting.executeScript({
      target: { tabId: games[0].id, frameIds: [0] },
      files: ['read-game.js'],
      world: 'ISOLATED',
    })
    const data = frame?.result
    if (!data?.save) throw Error('请先进入游戏并等待进度保存，再同步。')
    const view = Live.projectFull(data.save, data.friends, data.day)
    if (data.rules && !rules) await verify(new File([data.rules], 'app.js'))
    if (!Book.commit(view, '本机存档')) return false
    accept(data.save, data.friends, data.day)
    return true
  }
  function localTool(tool, options, tick, progress) {
    if (!current || tick !== current.save.lastTick) throw Error('请重新导入完整存档。')
    const extra = ['eggs', 'rest'].includes(tool)
    if (extra && !rules) throw Error('请先选择 0.6.401 版 app.js。')
    return new Promise((resolve, reject) => {
      const worker = extra ? new Worker('work/rules.js', { type: 'module' }) : new Worker('work/tools.js')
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
      worker.postMessage({ save: current.save, tool, options, file: extra ? rules : null })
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
    worker.onerror = () => stop(mineError('计算失败，请重新同步。'))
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
      worker.postMessage({ ...current, tool: 'mine', file: rules })
    } catch {
      stop(mineError())
    }
    return { id, status, adjust, cancel: () => stop() }
  }
  function mineJob(action, headers) {
    if (action === 'start') {
      if (!current || !rules || +headers['X-Snapshot'] !== current.save.lastTick)
        return mineError('请导入完整存档和本地游戏文件。')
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
    companion,
    syncGame,
    forget,
    accept,
    localTool,
    mineJob,
    chooseRules,
    hasRules: () => !!rules,
    ready: () => !!current,
  }
})()
// Both editions and the bundled assistant share the same form IDs.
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
