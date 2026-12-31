const Site = (() => {
  const publicPage = document.querySelector('meta[name=edition]')?.content !== 'local'
  const companion = location.protocol === 'chrome-extension:' && !!globalThis.chrome?.runtime?.id
  let current = null
  const active = new Map()
  function forget() {
    current = null
    mine = null
    for (const cancel of [...active.values()]) cancel(Error('进度已更新'))
    return { ok: true }
  }
  function accept(save) {
    forget()
    current = save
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
    accept(data.save)
    return true
  }
  function localTool(tool, options, tick, progress) {
    if (!current || tick !== current.lastTick) throw Error('请重新导入完整存档。')
    const extra = ['mine', 'eggs', 'rest'].includes(tool)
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
        tool === 'mine' ? 900000 : tool === 'rest' ? 180000 : 70000,
      )
      active.set(worker, stop)
      if (tool === 'mine' && mine) mine.cancel = stop
      worker.onmessage = ({ data }) => {
        if (data.progress) return progress?.(data.progress)
        stop(data.error ? Error(data.error) : null, data.value)
      }
      worker.onerror = () => stop(Error('计算失败，请刷新重试。'))
      worker.postMessage({ save: current, tool, options, file: extra ? rules : null })
    })
  }
  function mineJob(action, headers) {
    if (action === 'start') {
      if (!current || !rules || +headers['X-Snapshot'] !== current.lastTick)
        return { state: 'error', label: '请导入完整存档和本地游戏文件。' }
      mine?.cancel?.(Error('停止'))
      const job = (mine = {
        id: crypto.randomUUID(),
        tick: current.lastTick,
        state: 'running',
        percent: 0,
        label: '核对当前进度',
      })
      localTool('mine', {}, job.tick, (p) => Object.assign(job, p)).then(
        (result) => Object.assign(job, { result, state: 'done' }),
        (e) => Object.assign(job, { state: 'error', label: e.message }),
      )
    } else if (!mine || headers['X-Job'] !== mine.id) return { state: 'idle' }
    else if (action === 'stop') {
      mine.cancel?.(Error('停止'))
      mine = null
      return { state: 'idle' }
    }
    const { cancel, ...view } = mine
    return view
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
    return `<img class="mon" width="${size}" height="${size}" alt="${label}" loading="lazy" decoding="async" data-sprite="${path}" src="${window.handbookIcons?.[path] || base + path}">`
  }
  return { draw }
})()
