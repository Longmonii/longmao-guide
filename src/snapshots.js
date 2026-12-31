'use strict'
// All panels share one manually selected local snapshot. No game API or storage access.
;(() => {
  const entries = {
    taste: ['blocks', '宝可方块', '口味与加减属性', 133, 'mango'],
    casino: ['casino', '游戏城', '五线代币路线', 52, 'rose'],
    eggs: ['eggs', '孵蛋预览', '槽位与后续批次', 175, 'mint'],
    rest: ['rest', '当前神兽挑战', '捕获序列、剩余球数与阵容用时', 382, 'sky'],
    stones: ['stones', '超级石', '下一颗颜色、次数与用时', 448, 'lilac'],
    offers: ['offers', '已挂订单', '预计匹配时间', 64, 'aqua'],
  }
  const handlers = new Map()
  const previews = {
    blocks: '预读后续口味变化',
    casino: '预读后续代币奖励',
    eggs: '预读后续孵蛋结果',
    rest: '预读后续捕获球位',
    stones: '预读后续掉落',
    offers: '预读挂单匹配结果',
  }
  const previewNote = key => previews[key] ? '<small>' + previews[key] + '</small>' : ''
  const registered = (k) => Object.hasOwn(entries, k) && handlers.has(entries[k][0])
  function register(key, fn) {
    handlers.set(key, fn)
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
    `<button type="button" class="${style}" data-do="${code}">${text}</button>`
  function panel(k) {
    const [key, title, desc, id, tone] = entries[k]
    const src = Book.read('live', null)?.source
    const report = key === 'stones' && Book.S.info?.stoneReport
    const ok = report || ready()
    const stamp = ok
      ? '存档 · ' + time()
      : src === '标签页直连'
        ? '直连仅同步 Box，请选用完整存档。'
        : '需要完整存档'
    const next =
      Site.publicPage && ok && ['eggs', 'rest'].includes(key) && !Site.hasRules()
        ? '<button class="primary" data-run-snapshot>选择 0.6.41 版 app.js 并计算</button>'
        : Site.publicPage && !ok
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
           <div class="snapArt">${islandBridge.sprite(id, 116)}</div>
           <div><small>${stamp}</small><h3>${desc}</h3>
           ${previews[key] ? '<p>' + previews[key] + '</p>' : ''}
           <div class="snapActions">${next}</div></div>
         </div>`}
       </div></div>`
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
      if (!active()) throw Error('存档已更新')
      if (!res.ok) throw Error(data.error || '请重新同步本机 Box。')
      return data
    }
    async function start() {
      if (!active() || (!report && !ready())) return
      root.innerHTML = report
        ? `<div class="snapStamp">同步于 ${time()}${previewNote(key)}</div><div data-snap-body></div>`
        : `<div class="snapStamp">存档 · ${time()}${previewNote(key)}<button type="button" class="bare" ${close ? 'data-close-preview' : 'data-do="go:' + k + '"'}>收起</button></div><div data-snap-body><div class="snapWait" role="status">正在用这份存档计算…</div></div>`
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
    if (btn)
      btn.onclick = async () => {
        if (Site.publicPage && ['eggs', 'rest'].includes(key)) {
          const fast = key === 'rest' ? Site.previewRest?.(info.tick) : null
          if ((!fast || fast.status === 'pending') && !(await Site.chooseRules())) return
        }
        start()
      }
  }
  window.SnapshotTools = { list, registered, register, panel, mount }
})()
