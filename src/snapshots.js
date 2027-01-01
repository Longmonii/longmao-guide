'use strict'
// All panels share one manually selected local snapshot. No game API or storage access.
;(() => {
  const entries = {
    idle: ['idle', '挂机推荐', '当前队伍刷经验、金币与异色', 'mango'],
    taste: ['blocks', '宝可方块', '口味与加减属性', 'mango'],
    casino: ['casino', '游戏城', '五线代币路线', 'rose'],
    eggs: ['eggs', '孵蛋预览', '槽位与后续批次', 'mint'],
    rest: ['rest', '神兽捕获预测', '还要投几球，多久能抓到？', 'sky'],
    stones: ['stones', '超级石', '下一颗颜色、次数与用时', 'lilac'],
    offers: ['offers', '已挂订单', '预计匹配时间', 'aqua'],
  }
  // Same 24-unit grid and rounded strokes as the navigation icons.
  const itemArt = {
    caves: ['#946135', 'M4 16v-2a8 8 0 0 1 5-7.4M15 6.6a8 8 0 0 1 5 7.4v2M9 8V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M12 7a3 3 0 1 0 0 6 3 3 0 1 0 0-6M4 16h16a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4Z'],
    bloc: ['#b65083', 'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5m-9 5v10'],
    candy: ['#506ec4', 'M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12ZM6.3 14 2 15l2 2-1 4 4-1 2 2 1-4.3M14 6.3 15 2l2 2 4-1-1 4 2 2-4.3 1M9.5 12a2.5 2.5 0 0 1 2.5-2.5'],
    tower: ['#326ea4', 'M6 2h12a2 2 0 0 1 2 2v13l-5 5H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2ZM8 6h8v6H8zM8 17h3m-1.5-1.5v3M16 16h.1'],
    nursery: ['#278268', 'M20 14a8 8 0 0 1-16 0C4 9 8.4 2 12 2s8 7 8 12ZM8 5a4 4 0 0 0 5-2M4.5 13a4 4 0 0 1 4 7M15 11a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z'],
    idle: ['#ac7019', 'M20.5 14.2A9.5 9.5 0 1 1 9.8 3.5a8 8 0 0 0 10.7 10.7ZM18 2v6m-3-3h6M13 9h.1'],
    taste: ['#b06b21', 'm12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10M7.5 9.5l9-5M3 12l9 5 9-5'],
    casino: ['#b94e64', 'M3 13V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M2 13h20l-2 6a2 2 0 0 1-2 1H6a2 2 0 0 1-2-1l-2-6ZM9 13a3.6 3.6 0 1 1 6 0M10 16.5h4'],
    rest: ['#3a71ad', 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0ZM3 12h6m6 0h6m-12 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7.5 8 9 6.8'],
    stones: ['#7856b0', 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM14 2.3C6 5 8 9 13 12s5 7-2 9.8M6 4q-3 6 3 10t0 7'],
    offers: ['#217d8a', 'M3 7h6v5H3zM15 7h6v5h-6zM4.5 7V3m3 4V3m9 4V3m3 4V3M6 12v5a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4v-5'],
    raid: ['#237f94', 'M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM12 7l2.3 5.2L20 14l-5.7 2.3L12 22l-2.3-5.7L4 14l5.7-1.8L12 7ZM20 4v4m-2-2h4'],
  }
  const art = (id, size) => {
    if (!Object.hasOwn(itemArt, id)) return ''
    const [color, path] = itemArt[id]
    return `<svg class="itemArt" data-item="${id}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
  }
  const handlers = new Map()
  const introductions = new Map()
  const previews = {
    blocks: '预读后续口味变化',
    casino: '预读后续代币奖励',
    eggs: '预读后续孵蛋结果',
    rest: '预读未来投球机会',
    stones: '预读后续掉落',
    offers: '预读挂单匹配结果',
  }
  const previewNote = key => previews[key] ? '<small>' + previews[key] + '</small>' : ''
  const registered = (k) => Object.hasOwn(entries, k) && handlers.has(entries[k][0])
  function register(key, fn, introduction) {
    handlers.set(key, fn)
    if (introduction) introductions.set(key, introduction)
  }
  const list = () => Object.entries(entries).filter(([k]) => k !== 'eggs' && registered(k))
  const local = () => ['Chrome 本机', '本机存档'].includes(Book.read('live', null)?.source)
  const time = () => {
    const ts = Book.S.info?.tick
    return ts
      ? new Date(ts).toLocaleString('zh-CN', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      : ''
  }
  const ready = () => (!Site.publicPage || Site.ready()) && local() && Book.S.info?.seq?.length > 0
  const action = (text, code, style = 'primary') =>
    `<button type="button" class="${style}" data-do="${code}"${style === 'selected' ? ' aria-current="page"' : ''}>${text}</button>`
  function panel(k) {
    const [key, , desc, tone] = entries[k]
    const src = Book.read('live', null)?.source
    const report = key === 'stones' && Book.S.info?.stoneReport
    const ok = report || ready()
    const stamp = ok
      ? (key === 'rest' ? '存档时间 ' : '存档 · ') + time()
      : src === '标签页直连'
        ? '直连仅同步 Box，请选用完整存档。'
        : '需要完整存档'
    const next =
      Site.publicPage && !ok
          ? action('同步 Box', 'sync') + action('导入存档','file','chip')
          : ok
            ? '<button class="primary" type="button" data-run-snapshot>用这份存档计算</button>'
            : action(
                document.documentElement.dataset.tideBridge ? '同步 Chrome 默认用户' : '同步 Box',
                'localSync',
              ) + action('导入存档', 'file', 'chip')
    return `<div class="page snapPage" data-snap="${k}">
       <nav class="snapNav" aria-label="更多玩法">${action('培育屋', 'go:nursery', '')}${list()
         .map(([name, [, t]]) => action(t, 'go:' + name, name === k ? 'selected' : ''))
         .join('')}</nav>
       <div class="snapRoot" data-tool-root>
         ${report ? '' : `<div class="snapStart ${tone}">
           <div class="snapArt">${art(k === 'eggs' ? 'nursery' : k, 116)}</div>
           <div><small>${stamp}</small><h3>${desc}</h3>
           ${previews[key] ? '<p>' + previews[key] + (key === 'rest' ? '，每类最多 8 次。' : '') + '</p>' : ''}
           <div class="snapActions">${next}</div></div>
         </div>`}
         ${introductions.get(key)?.(islandBridge) ?? ''}
       </div></div>`
  }
  async function compute(key, options, onProgress) {
    if (!ready()) throw Error('请重新选择存档')
    const info = Book.S.info
    const roster = [Book.S.box.mons.length, info.seq[0].tag, info.seq.at(-1).tag].join('.')
    if (Site.publicPage) return Site.localTool(key, options, info.tick, onProgress)
    const res = await fetch('/snapshot-tool', {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'X-Tide': 'snapshot',
        'X-Snapshot': String(info.tick),
        'X-Roster': roster,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tool: key, options }),
      signal: AbortSignal.timeout(65000),
    })
    const data = await res.json()
    if (Book.S.info !== info) throw Error('存档已更新')
    if (!res.ok) throw Error(data.error || '请重新同步本机 Box。')
    return data
  }
  function field() {
    return compute('idle', { field: true })
  }
  function mount(close) {
    const root = document.querySelector('[data-tool-root]')
    if (!root) return
    const k = root.parentElement.dataset.snap
    const [key] = entries[k],
      { esc, sprite } = islandBridge
    const info = Book.S.info
    const report = key === 'stones' && info?.stoneReport
    const active = () => root.isConnected && Book.S.info === info
    async function run(options = {}, onProgress) {
      if (report && active()) return report
      if (!active() || !ready()) throw Error('请重新选择存档')
      return compute(key, options, onProgress)
    }
    async function start() {
      if (!active() || (!report && !ready())) return
      root.innerHTML = report
        ? `<div class="snapStamp">同步于 ${time()}${previewNote(key)}</div><div data-snap-body></div>`
        : `<div class="snapStamp">${key === 'rest' ? '从存档时间 ' + time() + ' 起算' : '存档 · ' + time()}${previewNote(key)}<button type="button" class="bare" ${close ? 'data-close-preview' : 'data-do="go:' + k + '"'}>收起</button></div><div data-snap-body><div class="snapWait" role="status">正在用这份存档计算…</div></div>`
      if (close && !report) root.querySelector('[data-close-preview]').onclick = close
      const child = root.querySelector('[data-snap-body]')
      try {
        await handlers.get(key)(child, {
          run,
          preview: () => (Site.publicPage && key === 'rest' ? Site.previewRest?.(info.tick) : null),
          esc,
          sprite,
          active,
          name: Book.name,
          fmt: Book.fmt,
          go: (target) => islandBridge.go(target === 'blocks' ? 'taste' : target),
        })
      } catch (e) {
        if (!active()) return
        child.innerHTML = `<div class="snapWait" role="status">${esc(e.message || '本次计算未完成')}<div class="snapActions">${action(document.documentElement.dataset.tideBridge ? '同步 Chrome 默认用户' : '同步 Box', 'localSync')}${action('导入存档', 'file', 'chip')}<button class="bare" type="button" data-retry>重试</button></div></div>`
        child.querySelector('[data-retry]').onclick = start
      }
    }
    if (report) return start()
    const btn = root.querySelector('[data-run-snapshot]')
    if (btn) btn.onclick = () => start()
  }
  window.SnapshotTools = { art, list, registered, register, panel, mount, ready, field }
})()
