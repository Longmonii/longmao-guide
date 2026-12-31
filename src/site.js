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
// Original element badges. Optional player-provided artwork stays on this device.
const Stamps = (() => {
  const labels = {
    normal: '普',
    fire: '炎',
    water: '水',
    grass: '草',
    electric: '电',
    ice: '冰',
    fighting: '斗',
    poison: '毒',
    ground: '地',
    flying: '飞',
    psychic: '念',
    bug: '虫',
    rock: '岩',
    ghost: '幽',
    dragon: '龙',
    dark: '恶',
    steel: '钢',
    fairy: '妖',
  }
  function draw(m, size, shiny) {
    const id = m.id
    const code = String(m.num).padStart(3, '0')
    const keys = m.types,
      primary = D.meta.types[keys[0]].color,
      other = D.meta.types[keys.at(-1)].color
    const accent = shiny ? '#f5ad30' : other
    const path = (shiny ? 'shiny/' : '') + id + '.png'
    if (!Site.publicPage && D.localImages?.includes(path))
      return `<img class="mon" width="${size}" height="${size}" alt="${m.nameZh}" loading="lazy" src="art/${path}">`
    const feature = id % 5,
      ears = [
        'M19 26Q5 -2 33 16M45 26Q59 -2 31 16',
        'M17 26L12 6L34 17M47 26L52 6L30 17',
        'M12 27Q-1 4 30 20M52 27Q65 4 34 20',
        'M19 22L23 4L35 18M44 24L45 7L31 18',
        'M9 31Q-1 14 26 18M55 31Q65 14 38 18',
      ][feature]
    const tag = size >= 42 ? code : labels[keys[0]]
    return `<svg role="img" aria-label="${m.nameZh}" class="mon elementBadge" viewBox="0 0 64 64" width="${size}" height="${size}"><g stroke="#443858" stroke-width="2.1" stroke-linejoin="round"><path d="${ears}" fill="${accent}"/><path fill="${primary}" d="M6 36Q6 14 32 14T58 36Q58 55 32 55T6 36Z"/><path fill="#fffff1" stroke="none" d="M11 36Q12 22 32 28Q52 22 53 36T32 51T11 36"/></g><g fill="#493750"><circle cx="21" cy="35" r="2.7"/><circle cx="43" cy="35" r="2.7"/><path d="M28 37Q32 42 36 37" stroke="#493750" stroke-width="2" fill="none"/><rect x="14" y="44" width="36" height="16" rx="8"/></g><g fill="#ff96a4"><ellipse cx="15" cy="40" rx="4" ry="2"/><ellipse cx="49" cy="40" rx="4" ry="2"/></g><text x="32" y="56.5" font-weight="800" font-size="13" text-anchor="middle" fill="white">${tag}</text>${shiny ? '<path fill="#ffe366" stroke="#b26828" d="M51 0L54 8L62 11L54 14L51 22L48 14L40 11L48 8Z"/>' : ''}</svg>`
  }
  return { draw }
})()
