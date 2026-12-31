'use strict'
;(() => {
  const marks = {
    kanto: [1, '#237a65', '#e2f5ed'],
    johto: [155, '#ac5730', '#ffeae0'],
    hoenn: [258, '#3677a2', '#e4f2ff'],
    sinnoh: [393, '#5857b1', '#eceaff'],
    unova: [495, '#657c24', '#ecf4d7'],
    kalos: [653, '#a54d7c', '#fce9f2'],
  }
  const methods = {
    all: '全部',
    evolve: '进化',
    trade: '交换',
    egg: '孵蛋',
    map: '地图',
    raid: '团体战',
    legend: '神兽',
    special: '特殊',
    unknown: '待确认',
  }
  const views = { shiny: '异色加成', extra: '额外收藏', normal: '普通图鉴' }
  let cache
  function progress() {
    const { box, info } = Book.S
    if (!cache || cache.box !== box || cache.info !== info) {
      const coverage = DexProgress.coverage({ box, info, dex: D.dex })
      const missing = new Set(coverage.regions.flatMap((r) => r.missing))
      const normal = new Set(coverage.regions.flatMap((r) => r.normalMissing))
      cache = { box, info, coverage, missing, normal }
    }
    return cache
  }
  const label = (key) => Book.region[key] || key
  function mount(root, ui, memory) {
    const { esc, ic, sprite, name, b } = ui
    const S = Book.S
    const { coverage } = progress()
    if (!coverage.known) {
      root.innerHTML = `<section class="dxNoData">${sprite(175, 88, true)}<h3>查看六个地区的异色加成</h3><p>同步后会列出下一档差几只、能先进化谁。</p><div>${b('同步 Box', 'sync', 'primary')}${b('导入存档', 'file', 'chip')}</div></section>`
      return
    }
    const result = DexRoutes.plan({
      box: S.box,
      info: S.info,
      dex: D.dex,
      coverage,
      chapters: D.chapters,
      raid: S.raid,
      draw: S.draw,
      targets: S.targets,
    })
    const data = coverage.regions.map((r) => {
      const { steps: stepsPlan, ...plan } = result.regions.find((q) => q.key === r.key)
      return { ...r, ...plan, stepsPlan }
    })
    const next = data
      .filter((r) => r.need > 0 && r.open !== false)
      .sort((a, b) => a.remaining - b.remaining || a.need - b.need || b.benefit - a.benefit)[0]
    let active = data.find((r) => r.key === memory.region) || next || data[0]
    let query = ''
    const tab = (attr, key, text, pressed, cls = '') =>
      `<button type="button" class="${cls}" data-dex-${attr}="${key}" aria-pressed="${pressed}">${text}</button>`
    const btn = (text, code, css = 'dxAct') => b(text, code, css)
    const pet = (n) => esc(name(n))
    function regionCard(r) {
      const [id, ink, bg] = marks[r.key]
      return `<button class="dxRegion" type="button" data-dex-region="${r.key}" aria-pressed="${active.key === r.key}" style="--dx-ink:${ink};--dx-bg:${bg}">
       <span><strong>${esc(label(r.key))}</strong>${sprite(id, 43, true)}</span>
       <span><b>+${r.bonus}%</b><small>${r.got.length} / ${r.pool.length}</small></span>
       <span class="dxTicks">${Array.from({ length: r.steps }, (_, i) => `<i style="--fill:${Math.min(100, Math.max(0, ((r.got.length * r.steps) / r.pool.length - i) * 100))}%"></i>`).join('')}</span>
       <span class="dxRemaining">${r.need ? '还差 ' + r.need + ' 只 → +' + r.next + '%' : '已满档'}${r.open === false ? '<em>未开放</em>' : ''}</span></button>`
    }
    function command(m, id) {
      if (m.kind === 'special' && m.text.includes('游戏城')) return btn('去游戏城', 'go:casino')
      if (m.kind === 'trade') return btn('去交换', 'dexTrade:' + (m.want || id))
      if (m.kind === 'legend' && Book.ids.includes(m.from || id))
        return btn('看胜率', 'fight:' + (m.from || id) + ':6')
      if (m.kind === 'raid') return btn('看团战', 'go:raid')
      if (m.kind === 'egg') return btn('去孵蛋', 'dexEgg:' + (m.from || id))
      if (m.kind === 'map' && m.ch) return btn('加入路线', 'need:' + (m.from || id))
      return btn('看图鉴', 'mon:' + id)
    }
    function line(row, method) {
      const m = method === 'all' ? row : row.methods.find((a) => a.kind === method)
      const rest = row.methods.filter((o) => o.kind !== m.kind || o.text !== m.text)
      const target = row.id
      return `<article data-dex-row="${target}" class="dxRow">
       <div class="dxLine">
         ${btn(sprite(target, 46, true) + '<span><strong>' + pet(target) + '</strong><small>' + ui.types(target) + '</small></span>', 'mon:' + target, 'dxMon')}
         <div class="dxWhy"><span class="dxKind ${m.ready ? 'dxNow' : ''}">${esc(methods[m.kind] || '其他')}</span>${esc(m.text)}</div>
         ${command(m, target)}
       </div>
       ${rest.length ? `<details><summary>其他方法 · ${[...new Set(rest.map((a) => methods[a.kind]))].join(' / ')}</summary>${rest.map((o) => `<div class="dxOther"><span>${esc(o.text)}</span>${command(o, target)}</div>`).join('')}</details>` : ''}
       </article>`
    }
    function step(item, i) {
      const ids = item.gains?.length ? item.gains : [item.id]
      return `<div class="dxStep"><b>${i + 1}</b><div><strong>${ids.map(pet).join(' → ')}</strong><span>${esc(item.text)}</span></div><div class="dxStack">${ids
        .slice(0, 3)
        .map((n) => sprite(n, 38, true))
        .join('')}</div>${command(item, item.id)}</div>`
    }
    function recommendation(r) {
      const heading =
        esc(label(r.key)) + ' · ' + (r.need ? '再补 ' + r.need + ' 只升至 +' + r.next + '%' : '异色加成已满')
      const items = r.stepsPlan || []
      return `<div class="dxGoal">
       <div class="dxIntro"><h3>${ic('shine', 19)} ${heading}</h3><small>${r.open === false ? '该地区尚未开放' : r.need ? (r.ready ? '能直接进化补 ' + r.ready + ' 只' : '先看下方获取条件') + (r.ready && r.remaining ? ' · 之后还差 ' + r.remaining + ' 只' : '') : ''}</small></div>
       ${
         r.need && items.length
           ? `<div class="dxSteps">${items.slice(0, 3).map(step).join('')}</div>${
               items.length > 3
                 ? `<details class="dxFold"><summary>展开其余 ${items.length - 3} 步</summary>${items
                     .slice(3)
                     .map((m, i) => step(m, i + 3))
                     .join('')}</details>`
                 : ''
             }`
           : ''
       }</div>`
    }
    function normal(r) {
      const { normalGot, normalPool, normalMissing } = r
      if (!coverage.normalKnown)
        return `<div class="dxNoData">${b('同步完整存档查看普通图鉴', 'sync', 'primary')}</div>`
      const count = normalMissing.length
      return `<div class="dxGoal"><div class="dxIntro"><h3>${label(r.key)}普通图鉴 · ${normalGot.length} / ${normalPool.length}</h3>
       <small>${count ? '还差 ' + count + ' 只' : '已集齐'} · 集齐后该地区野外异色率翻倍</small></div></div>
       <div class="dxNormals">${normalMissing.map((id) => btn(sprite(id, 47) + pet(id), 'mon:' + id, 'dxNormal')).join('')}</div>`
    }
    function drawRows() {
      const method = memory.method
      const list = memory.view === 'extra' ? active.extras : active.rows
      const shown = list.filter(
        (r) =>
          (method === 'all' || r.methods.some((m) => m.kind === method)) &&
          (!query || Book.match(Book.get(r.id), Book.normalize(query))),
      )
      const more = shown.length - memory.limit
      root.querySelector('.dxRows').innerHTML =
        shown
          .slice(0, memory.limit)
          .map((r) => line(r, method))
          .join('') +
        (more > 0
          ? tab('more', '', '再看 ' + Math.min(more, 20) + ' 只 · 还剩 ' + more, false, 'dxMore')
          : '') +
        (!shown.length
          ? '<p class="dxNothing">' + (list.length ? '没有匹配的目标' : '本区该类图鉴已集齐') + '</p>'
          : '')
    }
    function draw() {
      const r = active
      const list = memory.view === 'extra' ? r.extras : r.rows
      if (memory.method !== 'all' && !list.some((r) => r.methods.some((m) => m.kind === memory.method)))
        memory.method = 'all'
      const filters = Object.entries(methods)
        .map(([kind, title]) => {
          const count =
            kind === 'all'
              ? list.length
              : list.filter((row) => row.methods.some((m) => m.kind === kind)).length
          return count || kind === 'all'
            ? tab('method', kind, `${title} <small>${count}</small>`, memory.method === kind)
            : ''
        })
        .join('')
      root.innerHTML = `<div class="dxTitle"><h3>地区异色加成</h3><small>已登记 ${coverage.shiny.length} / ${coverage.pool.length} · 每档 +2%</small></div>
     <div class="dxCards">${data.map(regionCard).join('')}</div>
     <div class="dxViews">${Object.entries(views)
       .map(([v, title]) => tab('view', v, title, memory.view === v))
       .join('')}</div>
     ${
       memory.view === 'normal'
         ? normal(r)
         : `
       ${memory.view === 'extra' ? `<div class="dxGoal"><div class="dxIntro"><h3>${label(r.key)} · 额外异色收藏</h3><small>神兽和部分任务精灵不计入地区加成</small></div></div>` : recommendation(r)}
       <div class="dxTools"><div>${filters}</div><label>${ic('find', 16)}<input data-dex-query type="search" placeholder="在本区找精灵" aria-label="在本区找精灵" value="${esc(query)}"></label></div>
       <div class="dxRows"></div>`
     }
     <details class="dxNotes"><summary>哪些形态计入进度</summary><p>地区异色加成看历史登记。同一基础种的计分形态共用一格。活动装扮只在全部图鉴展示。交换、孵蛋和地图遇敌都要看实际结果。</p></details>`
      if (memory.view !== 'normal') drawRows()
    }
    root.onclick = (e) => {
      const d = e.target.closest('button')?.dataset
      if (!d) return
      if ('dexMore' in d) {
        memory.limit += 20
        return drawRows()
      }
      if (d.dexRegion) {
        active = data.find((r) => r.key === d.dexRegion)
        memory.region = active.key
      } else if (d.dexView) memory.view = d.dexView
      else if (!d.dexMethod) return
      query = ''
      memory.method = d.dexMethod || 'all'
      memory.limit = 20
      draw()
    }
    root.oninput = (e) => {
      if ('dexQuery' in e.target.dataset) {
        query = e.target.value
        memory.limit = 20
        drawRows()
      }
    }
    draw()
  }
  window.DexGuide = { mount, progress }
})()
