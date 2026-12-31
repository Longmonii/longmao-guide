'use strict'
;(() => {
  const mounted = new WeakMap()
  const size = 12
  const normalize = (text) =>
    String(text ?? '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '')
  const scopes = [
    ['todo', '未完成'],
    ['done', '已完成'],
    ['all', '全部'],
  ]
  const check =
    '<svg width="15" height="15" fill="none" viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10 4 4 8-9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

  // Indexes are good only for this report. Persist marks with the same
  // projected member tokens used by the Box, scoped to this trainer.
  function completion(members, ownerTag) {
    const state = Book.S
    const info = state.info
    const owner = ownerTag || info?.trips?.user
    const scope =
      /^~D[0-9a-f]{16}$/.test(owner) && (!info?.trips?.user || info.trips.user === owner)
        ? 'taste.done.v1.' + owner
        : ''
    const tokens = new Map()
    const counts = new Map()
    for (const m of members) {
      const tag = info?.seq?.[m.index]?.tag
      const mon = state.box?.mons?.[m.index]
      if (!scope || !/^~M[0-9a-f]{16}$/.test(tag) || (mon && (mon.id !== m.id || !!mon.shiny !== !!m.shiny)))
        continue
      counts.set(tag, (counts.get(tag) || 0) + 1)
      tokens.set(m.index, tag)
    }
    for (const [index, tag] of tokens) if (counts.get(tag) !== 1) tokens.delete(index)
    const auto = new Set(members.filter((m) => m.done === true).map((m) => m.index))
    const session = new Set()
    let failed = false
    function load() {
      try {
        const saved = scope && Book.read(scope, [])
        return new Set(Array.isArray(saved) ? saved.filter((x) => /^~M[0-9a-f]{16}$/.test(x)) : [])
      } catch {
        failed = true
        return new Set()
      }
    }
    let marks = load()
    const manual = (i) => !auto.has(i) && (tokens.has(i) ? marks.has(tokens.get(i)) : session.has(i))
    const done = (i) => auto.has(i) || manual(i)
    function toggle(i) {
      if (auto.has(i)) return true
      const tag = tokens.get(i)
      const next = !manual(i)
      if (tag && !failed) {
        const latest = load()
        if (!failed) marks = latest
      }
      const set = tag ? marks : session
      if (next) set.add(tag || i)
      else set.delete(tag || i)
      if (tag && !failed) {
        try {
          Book.save(scope, [...marks])
        } catch {
          failed = true
        }
      }
      return next
    }
    return { done, manual, toggle, temporary: () => failed || session.size > 0 }
  }

  function mount(root, { members, api, initial, ownerTag, onSelect, onToggle }) {
    mounted.get(root)?.dispose()
    const { esc, name, sprite } = api
    const marks = completion(members, ownerTag)
    const rows = members.slice().sort((a, b) => b.power - a.power || b.level - a.level || a.index - b.index)
    const lookup = new Map(rows.map((m) => [m.index, m]))
    const metadata = new Map()
    const colors = new Map(
      Object.values(typeof D === 'undefined' ? {} : D.meta?.types || {}).map((v) => [v.zh, v.color]),
    )
    const typeKeys = new Map(
      Object.values(typeof D === 'undefined' ? {} : D.meta?.types || {}).map((v) => [v.zh, v.key]),
    )
    const colorOf = (t) => {
      const value = colors.get(t)
      return /^#[a-f\d]{6}$/i.test(value) ? value : '#8468a1'
    }
    const glyphOf = (t) => {
      const k = typeKeys.get(t)
      return (
        (k && globalThis.islandBridge?.typeGlyph?.(k, 13)) ||
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="7"/></svg>'
      )
    }
    const downSvg =
      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>'
    for (const m of rows) {
      if (metadata.has(m.id)) continue
      const data = Book.get(m.id) || {}
      const text = name(m.id)
      metadata.set(m.id, {
        text,
        names: [normalize(text), normalize(data.nameEn)],
        num: data.num ?? m.id,
        types: data.typesZh || [],
      })
    }
    const types = Array.from(new Set([...metadata.values()].flatMap((v) => v.types)))
    let selected = initial?.index ?? initial
    let mode = 'todo',
      hit = false,
      typeFilter = '',
      typeOpen = false,
      page = 0,
      visible = [],
      disposed = false
    const indexOf = (index) => visible.findIndex((m) => m.index === index)
    root.innerHTML = `<div class="tasteList">
      <div class="tlScope" role="group" aria-label="完成状态">
        ${scopes.map(([key, label]) => `<button type="button" data-tl-scope="${key}">${label}<b></b></button>`).join('')}
      </div>
      <div class="tlFields">
        <input type="search" aria-label="搜索精灵" class="ls-search" placeholder="名称、图鉴号、#编号" autocomplete="off">
        <div class="tlTypeTrigger" data-tl-type-wrap></div>
      </div>
      <div class="tlTypeMenu" data-tl-menu hidden></div>
      <div class="tlFilters"><button type="button" data-tl-hit>下一块命中 <b></b></button><small>能力值 ↓</small></div>
      <div class="tlItems" role="group" aria-label="盒内精灵"></div>
      <div class="tlPages">
        <button type="button" data-tl-prev aria-label="上一页">‹</button>
        <span role="status"></span>
        <button type="button" data-tl-next aria-label="下一页">›</button>
      </div>
      <small class="tlLocal" hidden>当前标记只在本次页面有效</small>
    </div>`
    const $ = (s) => root.querySelector(s)
    const query = $('.ls-search'),
      typeWrap = $('[data-tl-type-wrap]'),
      typeMenu = $('[data-tl-menu]'),
      items = $('.tlItems')
    function renderTypeControl() {
      typeWrap.innerHTML = typeFilter
        ? `<span class="tlTypeActive" style="--tl-type:${colorOf(typeFilter)}"><button type="button" data-tl-type-open aria-expanded="${typeOpen}" aria-label="筛选属性：${esc(typeFilter)}">${glyphOf(typeFilter)}<span>${esc(typeFilter)}</span></button><button type="button" data-tl-type-pick="" aria-label="清除属性筛选" title="清除属性筛选">✕</button></span>`
        : `<button type="button" class="tlTypeBtn" data-tl-type-open aria-expanded="${typeOpen}" aria-label="筛选属性"><span>属性</span>${downSvg}</button>`
      typeMenu.hidden = !typeOpen
      typeMenu.innerHTML = typeOpen
        ? `<div class="tlTypeHead"><b>筛选属性</b><button type="button" data-tl-type-pick="" aria-pressed="${!typeFilter}">全部</button></div><div class="tlTypeGrid">${types
            .map(
              (t) =>
                `<button type="button" data-tl-type-pick="${esc(t)}" style="--tl-type:${colorOf(t)}" aria-pressed="${typeFilter === t}">${glyphOf(t)}<span>${esc(t)}</span></button>`,
            )
            .join('')}</div>`
        : ''
    }
    function renderMember(m) {
      const { text, types } = metadata.get(m.id)
      const complete = marks.done(m.index)
      const label = m.done ? '已按推荐完成' : complete ? '取消完成标记' : '标记完成'
      const badges = types
        .map((t) => `<i style="--tl-type:${colorOf(t)}">${esc(t)}</i>`)
        .join('')
      const title = (m.shiny ? '异色' : '') + text + ' #' + (m.index + 1)
      return `<div class="tlMember">
        <button type="button" data-ls-index="${m.index}" aria-pressed="${m.index === selected}" title="${esc(title)}">
          <span class="tlSprite">${sprite(m.id, 40, m.shiny)}${m.shiny ? '<em aria-label="异色">✦</em>' : ''}</span>
          <span class="tlWord"><b>${esc(text)}</b><small>Lv.${m.level} · ${m.rank}阶 · #${m.index + 1}</small></span>
          <span class="tlPower"><strong>${m.one ? '<em title="下一块命中" aria-label="下一块命中">✦</em>' : ''}${m.power}</strong><span>${badges}</span></span>
        </button>
        <button type="button" data-tl-toggle="${m.index}" aria-pressed="${complete}" ${m.done ? 'disabled' : ''}
          aria-label="${esc(label + ' ' + title)}" title="${label}"><i>${complete ? check : ''}</i></button>
      </div>`
    }
    function renderPage(keepScroll = false) {
      const pages = Math.ceil(visible.length / size)
      page = Math.max(0, Math.min(page, pages - 1))
      const y = keepScroll ? items.scrollTop : 0
      items.innerHTML =
        visible
          .slice(page * size, (page + 1) * size)
          .map(renderMember)
          .join('') ||
        `<div class="tlEmpty">${!hit && !query.value && !typeFilter && mode === 'todo' ? '没有待完成的精灵' : '没有匹配的精灵'}
        <button type="button" data-tl-clear>查看全部</button></div>`
      items.scrollTop = y
      $('[data-tl-prev]').disabled = page === 0
      $('[data-tl-next]').disabled = page + 1 >= pages
      $('.tlPages span').textContent = visible.length
        ? page + 1 + ' / ' + pages + ' 页 · ' + visible.length + ' 只'
        : '0 只'
      $('.tlLocal').hidden = !marks.temporary()
    }
    function filter({ reset = true, reveal = false } = {}) {
      const text = normalize(query.value)
      const shiny = /^(异色|闪光)/.test(text)
      const q = text.replace(/^(异色|闪光)/, '')
      const filtered = rows.filter((m) => {
        if (shiny && !m.shiny) return false
        const meta = metadata.get(m.id)
        if (typeFilter && !meta.types.includes(typeFilter)) return false
        if (!q) return true
        if (/^#\d+$/.test(q)) return Number(q.slice(1)) === m.index + 1
        if (/^\d+$/.test(q)) return Number(q) === m.id || Number(q) === meta.num
        return meta.names.some((n) => n.includes(q))
      })
      const eligible = hit ? filtered.filter((m) => m.one) : filtered
      const total = eligible.length,
        done = eligible.filter((m) => marks.done(m.index)).length
      const counts = { todo: total - done, done, all: total }
      for (const [key] of scopes) {
        const btn = $('[data-tl-scope="' + key + '"]')
        btn.setAttribute('aria-pressed', String(mode === key))
        btn.querySelector('b').textContent = counts[key]
      }
      const accepts = (m) => mode === 'all' || marks.done(m.index) === (mode === 'done')
      visible = eligible.filter(accepts)
      $('[data-tl-hit]').setAttribute('aria-pressed', String(hit))
      $('[data-tl-hit] b').textContent = filtered.filter((m) => m.one && accepts(m)).length
      if (reset) page = 0
      const at = reveal ? indexOf(selected) : -1
      if (at >= 0) page = Math.floor(at / size)
      renderPage(!reset)
    }
    function select(index) {
      if (disposed || !lookup.has(index)) return
      selected = index
      const at = indexOf(index)
      if (at >= 0 && Math.floor(at / size) !== page) {
        page = Math.floor(at / size)
        renderPage()
      } else
        for (const row of items.querySelectorAll('[data-ls-index]'))
          row.setAttribute('aria-pressed', String(Number(row.dataset.lsIndex) === index))
    }
    function toggle(index) {
      if (disposed || !lookup.has(index) || lookup.get(index).done) return marks.done(index)
      const value = marks.toggle(index)
      filter({ reset: false })
      onToggle?.(index, value)
      return value
    }
    function click(e) {
      if (typeOpen && !e.target.closest('[data-tl-type-wrap], [data-tl-menu]')) {
        typeOpen = false
        renderTypeControl()
      }
      const btn = e.target.closest('button')
      if (!btn || !root.contains(btn) || btn.disabled) return
      const key = btn.dataset
      if (key.lsIndex != null) {
        const i = Number(key.lsIndex)
        select(i)
        onSelect?.(i)
      } else if (key.tlToggle != null) toggle(Number(key.tlToggle))
      else if (key.tlNext != null || key.tlPrev != null) {
        page += key.tlNext != null ? 1 : -1
        renderPage()
      } else if (key.tlTypeOpen != null) {
        typeOpen = !typeOpen
        renderTypeControl()
      } else if (key.tlTypePick != null) {
        typeFilter = key.tlTypePick || ''
        typeOpen = false
        renderTypeControl()
        filter()
      } else {
        if (key.tlScope) mode = key.tlScope
        else if (key.tlHit != null) hit = !hit
        else if (key.tlClear != null) {
          mode = 'all'
          hit = false
          query.value = ''
          typeFilter = ''
          typeOpen = false
          renderTypeControl()
        } else return
        filter()
      }
    }
    const change = () => filter()
    root.addEventListener('click', click)
    query.addEventListener('input', change)
    function dispose() {
      if (disposed) return
      disposed = true
      root.removeEventListener('click', click)
      query.removeEventListener('input', change)
      mounted.delete(root)
    }
    renderTypeControl()
    filter({ reveal: true })
    const instance = {
      select,
      toggle,
      done: marks.done,
      manual: marks.manual,
      first: () => visible[0]?.index,
      dispose,
    }
    mounted.set(root, instance)
    return instance
  }
  window.TasteList = { mount }
})()
