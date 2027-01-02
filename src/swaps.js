;(() => {
  'use strict'
  // Keep the chosen target when a manual sync redraws this page.
  const memory = { id: 0, shiny: false, query: '', scope: 'all', region: '', page: 0, collapsed: false }
  const count = 12
  const button = (label, cmd, value = '', props = '') =>
    `<button type="button" data-sw="${cmd}" data-value="${value}" ${props}>${label}</button>`
  const pressed = (v) => `aria-pressed="${!!v}"`
  const notes = (xs) => [...new Set(xs.flat().filter(Boolean))]
  function mount(root, api) {
    const { esc, sprite, types, ic, pct, fmt } = api
    const name = (id) => esc(api.name(id))
    const meta = (id) => Book.get(id) || {}
    const haveBox = !!Book.S.box
    const $ = (s) => root.querySelector(s)
    let catalog,
      visible,
      plan,
      route = 0,
      chosen,
      sort = 'default',
      shown = 4,
      pageOpen = false
    const regionOf = (m) => m.region || meta(m.id).region
    const known = (m) => m.registered ?? m.owned
    const normalize = (s) =>
      String(s)
        .toLowerCase()
        .trim()
        .replace(/^(?:闪光|异色|#)\s*/, '')
        .replace(/^0+(?=\d)/, '')
    const rate = (v) =>
      Number.isFinite(v)
        ? v === 0
          ? '0%'
          : v < 0.0005
            ? '&lt;0.1%'
            : v > 0.9995 && v < 1
              ? '>99.9%'
              : pct(v)
        : '—'
    const wait = (n) => (!Number.isFinite(n) ? '—' : n > 0 && n < 1 ? '不到 1 分钟' : fmt(n, 1) + ' 分钟')
    const fee = (n) => (Number.isFinite(n) ? fmt(n, 0) : '—')
    const badge = (text, css = '') => `<span class="sw-badge ${css}">${esc(text)}</span>`
    const sync = () =>
      '<button type="button" data-do="sync" class="primary">' + ic('sync', 16) + ' 同步 Box</button>'
    root.innerHTML = `<div class="swaps"><div class="sw-layout">
    <section class="sw-picker sw-card">
      <div class="sw-head"><h3>我想换</h3>
      <div class="sw-shade">${button('普通', 'shade', '0')}${button(ic('shine', 15) + '异色', 'shade', '1')}</div></div>
      <label class="sw-search">${ic('find', 17)}<input aria-label="查找想换的精灵" type="search" autocomplete="off" placeholder="名称、图鉴号或属性" value="${esc(memory.query)}"></label>
      <div class="sw-scopes" role="group" aria-label="筛选收集状态"></div>
      <div class="sw-regions" role="group" aria-label="筛选地区"></div>
      <div class="sw-grid" role="group" aria-label="换入目标"></div>
      <div class="sw-page-wrap"><div class="sw-page"></div></div>
    </section>
    <div class="sw-results" aria-live="polite"></div>
  </div></div>`
    const layout = $('.sw-layout'),
      search = $('.sw-search input'),
      scopesEl = $('.sw-scopes'),
      regionsEl = $('.sw-regions')
    const grid = $('.sw-grid'),
      pagerWrap = $('.sw-page-wrap'),
      pager = $('.sw-page'),
      result = $('.sw-results')
    const picture = (id, n) => sprite(id, n, memory.shiny)
    function filterList() {
      const q = normalize(memory.query)
      const match = (m) => {
        if (memory.region && regionOf(m) !== memory.region) return false
        if (
          (memory.scope === 'missing' && known(m)) ||
          (memory.scope === 'absent' && m.owned) ||
          (memory.scope === 'eligible' && !m.eligible)
        )
          return false
        const p = meta(m.id)
        if (!q) return true
        if (/^\d+$/.test(q)) return [m.id, p.num].some((i) => String(i) === q)
        return [api.name(m.id), p.nameEn, ...(p.typesZh || [])].some((s) => s && s.toLowerCase().includes(q))
      }
      visible = catalog.filter(match)
      if (q)
        visible.sort(
          (a, b) => Number(normalize(api.name(b.id)) === q) - Number(normalize(api.name(a.id)) === q),
        )
      const pages = Math.ceil(visible.length / count)
      memory.page = Math.max(0, Math.min(memory.page, pages - 1))
      const start = memory.page * count
      grid.innerHTML =
        visible
          .slice(start, start + count)
          .map((m) => {
            const marked = haveBox && known(m)
            const hint = marked ? '已收集' : m.eligible ? '' : '无法交换'
            const label = (memory.shiny ? '异色' : '') + api.name(m.id) + (hint ? ' · ' + hint : '')
            return button(
              `<small>#${meta(m.id).num || m.id}</small>${picture(m.id, 58)}<b>${name(m.id)}</b>${marked ? ic('tick', 14) : !m.eligible ? '<i>×</i>' : ''}`,
              'target',
              m.id,
              `${pressed(memory.id === m.id)} aria-label="${esc(label)}"`,
            )
          })
          .join('') || `<div class="sw-none">没有匹配的精灵 ${button('清空筛选', 'reset')}</div>`
      if (pages <= 1) pageOpen = false
      const pop =
        pageOpen && pages > 1
          ? `<div class="sw-page-pop" role="group" aria-label="快捷跳页">
              ${button('首页', 'pageJump', '0', memory.page === 0 ? 'disabled' : '')}
              ${button('-10', 'pageJump', String(Math.max(0, memory.page - 10)), memory.page === 0 ? 'disabled' : '')}
              <form class="sw-page-form"><input type="number" min="1" max="${pages}" value="${memory.page + 1}" aria-label="输入页码"><button type="submit">跳转</button></form>
              ${button('+10', 'pageJump', String(Math.min(pages - 1, memory.page + 10)), memory.page + 1 >= pages ? 'disabled' : '')}
              ${button('末页', 'pageJump', String(pages - 1), memory.page + 1 >= pages ? 'disabled' : '')}
            </div>`
          : ''
      const oldPop = pagerWrap.querySelector('.sw-page-pop')
      if (oldPop) oldPop.remove()
      if (pop) pager.insertAdjacentHTML('beforebegin', pop)
      pager.innerHTML = pages
        ? `<small>${visible.length} 种精灵</small><div>${button(ic('back', 15), 'prev', '', 'aria-label="上一页" ' + (memory.page ? '' : 'disabled'))}${
            pages > 1
              ? button(
                  `${memory.page + 1} / ${pages} 页`,
                  'pageToggle',
                  '',
                  `class="sw-page-jump" aria-expanded="${pageOpen}" aria-label="跳到第几页"`,
                )
              : `<span class="sw-page-single">1 / 1 页</span>`
          }${button(ic('next', 15), 'next', '', 'aria-label="下一页" ' + (memory.page + 1 >= pages ? 'disabled' : ''))}</div>`
        : ''
    }
    function drawFilterControls() {
      const scopeRows = [
        ['all', '全部'],
        ...(haveBox
          ? [
              ['missing', '未收集 ' + catalog.filter((m) => !known(m)).length],
              ['absent', '未持有 ' + catalog.filter((m) => !m.owned).length],
            ]
          : []),
        ['eligible', haveBox ? '可换' : '可交换'],
      ]
      if (!scopeRows.some(([k]) => k === memory.scope)) memory.scope = 'all'
      scopesEl.innerHTML = scopeRows
        .map(([k, label]) => button(esc(label), 'scope', esc(k), pressed(memory.scope === k)))
        .join('')
      const regions = new Set(catalog.map(regionOf))
      const regionRows = [['', '全部'], ...Object.entries(Book.region).filter(([r]) => regions.has(r))]
      if (!regionRows.some(([k]) => k === memory.region)) memory.region = ''
      regionsEl.innerHTML = regionRows
        .map(([k, label]) => button(esc(label), 'region', esc(k), pressed(memory.region === k)))
        .join('')
    }
    function filters() {
      for (const b of root.querySelectorAll('[data-sw="shade"]'))
        b.setAttribute('aria-pressed', String(!!+b.dataset.value === memory.shiny))
      drawFilterControls()
      filterList()
    }
    function select(id) {
      const target = catalog.find((t) => t.id === id)
      memory.id = target?.id || 0
      route = 0
      chosen = null
      sort = 'default'
      shown = 4
      plan = target ? SwapMath.plan(target.id, memory.shiny) : null
      layout.classList.toggle('sw-chosen', memory.collapsed && !!plan)
      for (const b of grid.querySelectorAll('button[data-sw=target]'))
        b.setAttribute('aria-pressed', String(+b.dataset.value === memory.id))
      render()
    }
    function load() {
      catalog = SwapMath.targets(memory.shiny)
      filters()
      const first =
        visible.find((m) => m.eligible && !known(m)) ||
        visible.find((m) => m.eligible) ||
        visible[0] ||
        catalog[0]
      const initial = catalog.some((m) => m.id === memory.id) ? memory.id : first?.id
      if (!memory.id || visible.some((m) => m.id === initial)) {
        memory.page = Math.max(0, Math.floor(visible.findIndex((m) => m.id === initial) / count))
        filterList()
      }
      select(initial)
    }
    function pathUI(path, row) {
      if (!path || path.path.length < 2) return ''
      const cost = row?.evoCost === undefined ? path.evoCost : row.evoCost
      const extra = []
      const stages = path.path
        .map((id, i) => {
          if (!i) return `<span>${picture(id, 40)}${name(id)}</span>`
          const label = row?.conditions?.[i - 1] || path.conditions?.[i - 1] || meta(id).evoFrom?.cond || ''
          let cond = label.replace(api.name(id) + ' · ', '')
          if (cond.length > 7) {
            extra.push(label)
            cond = cond.includes('自动进化') ? '自动进化' : cond.split('（')[0]
            if (cond.length > 7) cond = '进化'
          }
          return `<span class="sw-arrow">${esc(cond)}${ic('arrow', 15)}</span><span>${picture(id, 40)}${name(id)}</span>`
        })
        .join('')
      if (cost > 0 && Number.isFinite(row?.total)) extra.push('合计 ' + fee(row.total) + ' 金币')
      const description = extra.length ? '<small>' + extra.map(esc).join(' · ') + '</small>' : ''
      return `<div class="sw-path"><b>进化路线</b><div>${stages}</div>${description}</div>`
    }
    function brief(messages, style = '') {
      return messages.length
        ? `<div class="sw-notes ${style}">${messages.map((v) => `<span>${esc(v)}</span>`).join('')}</div>`
        : ''
    }
    function paths() {
      if (plan.routes.length < 2) return ''
      return `<div class="sw-route">${button('全部路线', 'route', 0, pressed(!route))}${plan.routes.map((p) => button((p.id === plan.id ? '直接换' : '先换') + name(p.id), 'route', p.id, pressed(route === p.id))).join('')}</div>`
    }
    function targetHeader(t) {
      return `<div class="sw-head">
    <div class="sw-label">${picture(t.id, 52)}<div><small>${memory.shiny ? '✦ 异色' : '普通'} · #${meta(t.id).num || t.id}${haveBox ? ' · ' + (known(t) ? '已收集' : '未收集') : ''}</small>
    <h3>${name(t.id)} <span>${meta(t.id).typesZh ? types(t.id) : ''}</span></h3></div></div>
    ${button(memory.collapsed ? '改选' : '收起', 'pick', '', 'class="sw-mobile"')}
   </div>`
    }
    const rowLabel = (r) => `Lv.${r.level} · ${r.rank}阶`
    function matchNote(row) {
      if (row.chance == null) return '同步完整 Box 后可估算匹配率。'
      if (!memory.shiny) return '普通挂单有效 1 小时，按首次等待时间上下浮动 20% 估算。'
      if (row.demand === 3 && !row.approx) return '最高需求，120 分钟内保底匹配。平均等待按四档市场速度估算。'
      return '异色挂单有效 3 小时，按四档市场速度的出现比例估算。'
    }
    function sideLabel(row) {
      return row.side ? (row.switchSide ? '切到' : '当前在') + (Book.region[row.side] || '原地区') + '侧' : ''
    }
    function quotaLabel(q) {
      return q ? `该档异色今日可挂 ${q.left}/${q.cap} · 已成交 ${q.done} · 挂单占用 ${q.held}` : ''
    }
    function hero(row, first, maximum) {
      const p = plan.routes.find((p) => p.id === row.want)
      const messages = notes([
        row.protected && !row.warnings?.length ? '请先确认是否愿意送出' : null,
        row.warnings,
      ])
      return `<div class="sw-pair">
    <div class="sw-give">
     <small>${row.protected ? '谨慎送出' : first && row.chance > 0 ? '建议送出' : '选择送出'}</small>
     ${picture(row.give, 84)}<b>${name(row.give)}</b>
     <small>${rowLabel(row)}${Number.isInteger(row.index) ? ' · Box #' + (row.index + 1) : ''}</small>
    </div>
    <span class="sw-arrows">${ic('arrow', 22)}${ic('arrow', 22)}</span>
    <div class="sw-want">
     <small>${p?.path.length > 1 ? '先换入' : '想换入'}</small>${picture(row.want, 84)}<b>${name(row.want)}</b>
     <small>${memory.shiny ? '异色' : '普通'} · ${esc(Book.region[meta(row.want).region] || '')} </small>
    </div>
   </div>
   ${brief(notes([row.side && sideLabel(row) + '，使用该侧金币和道具', quotaLabel(row.quota)]))}
   ${pathUI(p, row)}
   <div class="sw-metrics">
    <div><small>${maximum > 0 && row.chance === maximum ? '最高系统匹配率' : '系统匹配率'}</small><b>${rate(row.chance)}</b></div>
    <div><small>成功时平均等待</small><b>${wait(row.minutes)}</b></div>
    <div><small>挂单费 · 金币</small><b>${fee(row.fee)}</b></div>
   </div>
   <small class="sw-meaning">${matchNote(row)}</small>
   ${brief(messages, 'sw-warn')}`
    }
    function rowsUI(rows) {
      return `<section class="sw-card sw-rank">
    <div class="sw-head"><h3>送出备选 <small>${rows.length} 组</small></h3>
     <div class="sw-orders" role="group" aria-label="备选排序">
      ${[
        ['default', '推荐'],
        ['chance', '匹配率'],
        ['minutes', '等待短'],
        ['total', '总价低'],
      ]
        .map(([k, v]) => button(v, 'order', k, pressed(sort === k)))
        .join('')}
     </div>
    </div>
    <div class="sw-columns"><small>送出</small><small>换入</small><small>匹配率</small><small>平均等待</small></div>
    ${rows
      .slice(0, shown)
      .map((row, i) =>
        button(
          `<span>${picture(row.give, 42)}<span><b>${name(row.give)}${row.protected ? badge('慎选', 'sw-care') : ''}</b><small>${rowLabel(row)}${row.side ? ' · ' + esc(sideLabel(row)) : ''}${Number.isInteger(row.index) ? ' · #' + (row.index + 1) : ''}</small></span></span>
      <span>${picture(row.want, 37)}<span>${name(row.want)}</span></span>
      <strong>${rate(row.chance)}</strong><span>${wait(row.minutes)}</span>`,
          'row',
          i,
          `class="sw-columns" ${pressed(row === chosen)}`,
        ),
      )
      .join('')}
    ${shown < rows.length ? button('再看 ' + Math.min(6, rows.length - shown) + ' 组 ' + ic('down', 15), 'more', '', 'class="sw-more"') : ''}
   </section>`
    }
    function candidates() {
      const rows = plan.rows.filter((r) => !route || r.want === route)
      const allowed = rows.filter((r) => !r.blocked?.length)
      const banned = rows.filter((r) => r.blocked?.length)
      const cost = (r) => (r.total === undefined ? r.fee : r.total)
      allowed.sort((a, b) => {
        if (sort === 'chance') return (b.chance ?? -1) - (a.chance ?? -1)
        if (sort === 'total') return (cost(a) ?? Infinity) - (cost(b) ?? Infinity)
        if (sort === 'minutes') return (a.minutes ?? Infinity) - (b.minutes ?? Infinity)
        return Number(b.chance > 0) - Number(a.chance > 0) || Number(!!a.protected) - Number(!!b.protected)
      })
      return { allowed, banned }
    }
    function blockedUI(rows) {
      if (!rows.length) return ''
      const reasons = notes(rows.map((r) => r.blocked))
      return `<details class="sw-card sw-blocked"><summary>暂不可用 · ${rows.length} 组</summary>
     ${brief(reasons, 'sw-warn')}
     ${rows
       .slice(0, 6)
       .map(
         (r) =>
           `<div>${picture(r.give, 36)}<b>${name(r.give)}</b>${ic('arrow', 13)}${name(r.want)}<small>${esc(notes([sideLabel(r), r.blocked, quotaLabel(r.quota)]).join(' · '))}</small></div>`,
       )
       .join('')}
   </details>`
    }
    function render() {
      if (!plan) {
        result.innerHTML = '<div class="sw-card">请先选择想换的精灵。</div>'
        return
      }
      const target = catalog.find((t) => t.id === plan.id)
      const { allowed, banned } = candidates()
      if (!allowed.includes(chosen)) chosen = allowed[0]
      const selectedPath = plan.routes.find((p) => p.id === route) || plan.routes[0]
      let main
      if (!haveBox) {
        main = `${pathUI(selectedPath)}<div class="sw-empty"><b>${esc(target.reason || '同步后，看看送谁更合适')}</b>${brief(notes([selectedPath?.blocked, selectedPath?.warnings]))}${sync()}</div>`
      } else if (chosen) {
        const best = allowed.reduce((a, b) => ((b.chance ?? -1) > (a.chance ?? -1) ? b : a))
        const alt = best.chance != null && best.chance > (chosen.chance ?? -1)
        const lead = alt
          ? button(
              `<span>最高匹配率 <b>${rate(best.chance)}</b>　${name(best.give)} → ${name(best.want)}${best.protected ? ' · 慎选' : ''}</span><span>看方案 ›</span>`,
              'best',
              '',
              'class="sw-max"',
            )
          : ''
        main = lead + hero(chosen, chosen === allowed[0] && sort === 'default', best.chance)
      } else {
        const why = notes([target.reason, selectedPath?.blocked, selectedPath?.warnings, banned[0]?.blocked, quotaLabel(banned[0]?.quota)])
        main = `${pathUI(selectedPath)}<div class="sw-empty"><b>${target.eligible ? '暂无可送出的精灵' : '暂时无法交换'}</b>${brief(why.length ? why : ['换个目标或试试其他路线'])}</div>`
      }
      result.innerHTML = `<section class="sw-card sw-plan">${targetHeader(target)}${paths()}${main}${brief(notes([plan.notices]))}</section>${allowed.length > 1 ? rowsUI(allowed) : ''}${blockedUI(banned)}`
    }
    function filter() {
      memory.query = search.value
      memory.page = 0
      pageOpen = false
      drawFilterControls()
      filterList()
    }
    function pick(id) {
      memory.collapsed = true
      pageOpen = false
      select(id)
      if (!grid.getClientRects().length) layout.scrollIntoView({ block: 'start' })
    }
    search.addEventListener('input', filter)
    search.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && visible.length) {
        e.preventDefault()
        pick(visible[0].id)
        search.blur()
      }
    })
    pagerWrap.addEventListener('submit', (e) => {
      if (!e.target.matches('.sw-page-form')) return
      e.preventDefault()
      const pages = Math.max(1, Math.ceil(visible.length / count))
      const raw = Number(e.target.querySelector('input')?.value)
      if (Number.isFinite(raw)) {
        memory.page = Math.max(0, Math.min(pages - 1, Math.round(raw) - 1))
      }
      pageOpen = false
      filterList()
    })
    layout.addEventListener('click', (e) => {
      if (pageOpen && !e.target.closest('.sw-page-wrap')) {
        pageOpen = false
        filterList()
      }
      const b = e.target.closest('button[data-sw]')
      if (!b || b.disabled) return
      const k = b.dataset.sw,
        raw = b.dataset.value ?? '',
        v = +raw
      if (k === 'shade') {
        if (memory.shiny === !!v) return
        memory.shiny = !!v
        pageOpen = false
        load()
      } else if (k === 'scope') {
        if (memory.scope === raw) return
        memory.scope = raw || 'all'
        filter()
      } else if (k === 'region') {
        memory.region = memory.region === raw ? '' : raw
        filter()
      } else if (k === 'reset') {
        search.value = ''
        memory.scope = 'all'
        memory.region = ''
        filter()
      } else if (k === 'prev' || k === 'next') {
        pageOpen = false
        memory.page += k === 'prev' ? -1 : 1
        filterList()
      } else if (k === 'pageToggle') {
        pageOpen = !pageOpen
        filterList()
        if (pageOpen) pagerWrap.querySelector('.sw-page-form input')?.select()
      } else if (k === 'pageJump') {
        memory.page = v
        pageOpen = false
        filterList()
      } else if (k === 'order') {
        if (sort === raw) return
        sort = raw
        shown = 4
        chosen = null
        render()
      } else if (k === 'target') pick(v)
      else if (k === 'pick') {
        memory.collapsed = !memory.collapsed
        layout.classList.toggle('sw-chosen', memory.collapsed)
        render()
        if (!memory.collapsed) {
          layout.scrollIntoView({ block: 'start' })
          search.focus({ preventScroll: true })
        }
      } else if (k === 'route') {
        route = v
        chosen = null
        shown = 4
        render()
      } else if (k === 'best') {
        sort = 'chance'
        chosen = null
        shown = 4
        render()
      } else if (k === 'row') {
        chosen = candidates().allowed[v]
        render()
      } else if (k === 'more') {
        shown += 6
        render()
      }
    })
    load()
  }
  function want(id) {
    Object.assign(memory, {
      id: +id,
      shiny: true,
      query: '',
      scope: 'all',
      region: '',
      page: 0,
      collapsed: false,
    })
  }
  window.Swaps = { mount, want }
})()
