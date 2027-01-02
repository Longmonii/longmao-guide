'use strict'
;(() => {
  const modes = {
    overall: '综合',
    bosses: '神兽',
    biomes: '地下',
    tower: '对战塔',
    league: '联盟',
    candy: '工厂',
    power: '现有能力',
  }
  const scopes = { all: '全图鉴', owned: '我的 Box', training: '待培养', maxed: '已满练', missing: '未持有' }
  const rarities = { '': '全部', common: '普通', uncommon: '少见', rare: '稀有', legendary: '传说', supreme: '至尊', unique: '唯一' }
  const defaultForms = { rarity: '', form: 'all', megaMode: 'all' }
  const paths = {
    normal: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    fire: 'M13 2q1 6-3 9L7 7Q-2 20 12 22Q26 19 13 2zM11 21q-2-3 2-7 4 4 1 7',
    water: 'M12 2Q4 11 4 14a8 8 0 0 0 16 0Q20 11 12 2zM8 14q0 3 3 4',
    grass: 'M4 20 16 8M5 19Q0 6 21 3q-1 20-16 16z',
    electric: 'M14 2 4 14h7l-1 8 10-12h-7z',
    ice: 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4',
    fighting:
      'M4 12V7a2 2 0 0 1 4 0v3-5a2 2 0 0 1 4 0v5-6a2 2 0 0 1 4 0v6-4a2 2 0 0 1 4 0v10l-4 5H8L3 15v-3h9l-2 4',
    poison: 'M7 16a7 7 0 1 1 10 0v4H7zM8 11h2m4 0h2M10 18v2m4-2v2',
    ground: 'm2 19 7-14 4 8 3-6 6 12H2M7 19l3-6',
    flying: 'M3 19Q4 5 21 4l-3 5H11h6l-3 5H9h4l-3 5z',
    psychic: 'M20 17C26 3 5-3 3 11s18 14 14 2q-3-6-7-2-2 4 2 4',
    bug: 'M6 9h12v6a6 6 0 0 1-12 0zM8 9V5h8v4M6 2l3 3m9-3-3 3m-3 4v12M3 8l3 4m15-4-3 4M3 17l3-2m15 2-3-2',
    rock: 'M3 17 5 7l10-4 6 7-2 9-11 2zM5 7l7 5 9-2M12 12l-4 9',
    ghost: 'M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 10v2m6-2v2',
    dragon: 'M3 12 11 3v4l9-4-3 8 4 6-7 4-8-3 7-1 2-4-6-2-4 4zM11 8h1',
    dark: 'M19 5a9 9 0 1 0 2 11A9 9 0 0 1 19 5z',
    steel: 'M7 3h10l5 9-5 9H7l-5-9zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    fairy: 'm12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3zM4 3v4M2 5h4',
  }
  const glyph = (k) =>
    `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[k]}"/></svg>`

  const ratings = window.HandbookRatings
  const flavors = { atk: '辣', def: '酸', spa: '涩', spd: '苦', spe: '甜' }
  const weights = '神兽 35%　地下 30%　塔 20%　工厂 15%'
  const split = ratings?.scoreSources?.split
  const gain = (j) => (Number.isFinite(split?.[j]) ? '+' + split[j] + '%' : '约 +10%')
  // Only the unfiltered potential ranking is stable. Always read the current
  // synchronized members for the player's own roster and current power.
  let index, megaByBase
  let pending
  const tested = new WeakMap()
  // One dynamic measurement per individual and synchronized roster. Never
  // substitute its full-training score while measurements are pending.
  let running
  const measured = new Map()
  function measureBox(roster, members, notify) {
    if (running) running.terminate()
    running = null
    const inputs = members.filter((m) => !m.eliteGuest && m.source !== 'recruit' && ratings.formScore(m.id))
    // Only battle inputs define a score. A second identical copy or a new
    // sync may reuse it even if the ordering of the Box has changed.
    const key = (m) => JSON.stringify([m.id, m.rank, m.level, !!m.shiny, m.h, m.up, m.ban])
    const result = new Map(),
      copies = new Map(),
      batch = []
    for (const m of inputs) {
      const signature = key(m)
      const cached = measured.get(signature)
      if (cached) {
        result.set(m.i, { ...cached, i: m.i })
        continue
      }
      if (!copies.has(signature)) {
        copies.set(signature, [])
        batch.push(m)
      }
      copies.get(signature).push(m.i)
    }
    if (!batch.length) return notify({ result })
    const expected = new Map(batch.map((m) => [m.i, m]))
    const pool = []
    const size = Math.min(
      3,
      Math.max(1, Math.floor((globalThis.navigator?.hardwareConcurrency || 4) / 2)),
      Math.ceil(batch.length / 40),
    )
    let remaining = size
    const handle = (running = {
      terminate() {
        for (const worker of pool) worker.terminate()
        if (running === handle) running = null
      },
    })
    function fail() {
      if (running !== handle) return
      handle.terminate()
      notify({ error: true })
    }
    try {
      for (let k = 0; k < size; k++) {
        const worker = new Worker('src/memberratings.js')
        pool.push(worker)
        worker.onerror = worker.onmessageerror = fail
        worker.onmessage = ({ data }) => {
          if (handle !== running) return
          if (Book.S.members !== roster) return handle.terminate()
          if (!Array.isArray(data?.rows)) return fail()
          for (const row of data.rows) {
            const m = expected.get(row.i)
            if (!m || row.id !== m.id || !Number.isFinite(row.scores?.overall)) return fail()
            const signature = key(m)
            measured.set(signature, row)
            if (measured.size > 1600) measured.delete(measured.keys().next().value)
            for (const i of copies.get(signature)) result.set(i, { ...row, i })
          }
          if (!data.done || --remaining > 0) return notify({ completed: result.size, total: inputs.length })
          if (result.size !== inputs.length) return fail()
          handle.terminate()
          notify({ result })
        }
        worker.postMessage({ batch: batch.filter((m, i) => i % size === k) })
      }
    } catch {
      fail()
    }
  }
  function score(id) {
    if (!ratings) return null
    if (!index) {
      const rows = ratings.scoreRoster()
      megaByBase = new Map()
      for (const r of rows) {
        if (!r.mega || r.legendary) continue
        const base = Book.get(r.id)?.num,
          baseMon = Number.isInteger(base) && base !== r.id ? Book.get(base) : null
        if (baseMon && !baseMon.legendary && !baseMon.mythical) {
          if (!megaByBase.has(base)) megaByBase.set(base, [])
          megaByBase.get(base).push(r.id)
        }
      }
      index = new Map(
        rows.map((r, i) => [
          r.id,
          Object.freeze({
            id: r.id,
            score: r.value,
            rank: i + 1,
            total: rows.length,
            scores: Object.freeze({ ...r.scores }),
            taste: r.tastes.overall ? Object.freeze([...r.tastes.overall]) : null,
            boost: r.boosts?.overall ?? null,
            mega: r.mega,
          }),
        ]),
      )
    }
    return index.get(+id) || null
  }
  function raidScore(id) {
    const requestedId = +id
    const own = score(requestedId)
    let best = null
    const consider = (form) => {
      const candidate = score(form)
      if (candidate && (!best || candidate.rank < best.rank)) best = candidate
    }
    const seen = new Set()
    const visit = (form) => {
      if (!Number.isInteger(form) || seen.has(form)) return
      seen.add(form)
      for (const megaId of megaByBase?.get(form) || []) consider(megaId)
      const children = (Book.get(form)?.evoTo || []).filter((m) => !score(m.id)?.mega)
      if (children.length) {
        for (const child of children) visit(child.id)
        return
      }
      consider(form)
    }
    if (!own?.mega) visit(requestedId)
    best ||= own
    return best && { ...best, requestedId, evolved: best.id !== requestedId }
  }

  const normalize = (x) =>
    String(x || '')
      .normalize('NFKC')
      .trim()
      .toLowerCase()
  const matches = (m, q) => {
    if (!q) return true
    if (/^#\d+$/.test(q)) return +q.slice(1) === m.id
    return [m.nameZh, m.nameEn, m.id, ...m.typesZh].some((x) => normalize(x).includes(q))
  }
  const scene = (mode, j, name) => {
    const k = ratings.scoreKeys[mode]?.[j]
    if (k == null) return '全部均分'
    if (mode === 'bosses') return name(k)
    if (mode === 'biomes') return Live.caveNames?.[k] ? Book.caveName(k) : k
    if (mode === 'tower') return k === 'tower' ? '对战塔' : '第 ' + k + ' 层'
    if (mode === 'league')
      return (Book.region[k[0]] || k[0]) + ' · ' + (k[2] ? '冠军' : Book.type(k[1]) + '系')
    return Book.type(k) + '系工厂'
  }

  function mount(root, api, options = {}) {
    if (!ratings) {
      root.innerHTML = '<p class="rkEmpty">评分数据未加载，请刷新手册。</p>'
      return
    }
    const { esc, name, sprite, ic } = api
    const elements = Object.values(D.meta.types).filter((t) => paths[t.key])
    const members = Book.S.members.map((m, i) => ({ ...m, i })).filter((m) => m.source !== 'loan' && !m.lent)
    const grow = !!options.grow
    const hasBox = !!Book.S.box
    const roster = Book.S.members
    const isBox = () => !grow && state.board === 'box'
    const isDex = () => !grow && state.board === 'dex'
    let snapshot = null
    const modesWithTarget = { bosses: '神兽', biomes: '洞窟', league: '道馆', candy: '工厂属性' }
    const modeIcon = {
      overall: 'medal',
      bosses: 'catch',
      biomes: 'gem',
      tower: 'tower',
      league: 'flag',
      candy: 'bolt',
      power: 'box',
    }
    const activeTypes = (key) => elements.some((t) => t.key === key)
    const mode =
      Object.hasOwn(modes, options.mode) && (hasBox || options.mode !== 'power') ? options.mode : 'overall'
    const state = {
      mode,
      board: options.board === 'box' || mode === 'power' ? 'box' : 'dex',
      scenes: false,
      col: mode !== 'tower' && ratings.scoreKeys[mode]?.[options.col] != null ? +options.col : -1,
      scope:
        hasBox && Object.hasOwn(scopes, options.scope) ? options.scope : mode === 'power' ? 'owned' : 'all',
      ...defaultForms,
      types: activeTypes(options.type) ? [options.type] : [],
      unit: options.member ?? null,
      watch: false,
      open: +options.id || null,
      query: '',
      limit: 50,
      view: options.id || options.type || options.view === 'list' ? 'list' : 'grid',
    }
    const button = (attr, key, text, pressed, cls = '') =>
      `<button type="button" class="${cls}" data-rank-${attr}="${esc(key)}"${pressed == null ? '' : ' aria-pressed="' + pressed + '"'}>${text}</button>`
    const fixed = (n) => (Number.isFinite(n) ? n.toFixed(1) : '—')
    const grade = (n, k = state.mode, col = -1) => ratings.grade?.(n, k, col) ?? n
    const scaled = (row) => grade(row.value, state.mode, state.col)
    const maxScaled = (row) => grade(ratings.scoreValue?.(row, state.mode, state.col) ?? row.scores?.[state.mode], state.mode, state.col)
    const value = (row) => (state.mode === 'power' ? String(row.value) : fixed(scaled(row)))
    const canShiny = (r) => !(r?.noShiny || Book.get(r?.id ?? r)?.noShiny)
    const isPerfected = (m, r) =>
      !!(
        m &&
        (m.perfected ??
          (!(m.rank < 5) &&
            !(m.level < 100) &&
            (!!m.shiny || !canShiny(r)) &&
            !m.needsTaste &&
            !m.ban?.length))
      )
    const levelClass = (row, m) =>
      isBox() && isPerfected(m, row)
        ? 'rkMaxed'
        : state.mode === 'power'
          ? ''
          : scaled(row) >= 90
            ? 'rkTop'
            : scaled(row) >= 60
              ? 'rkPass'
              : 'rkBelow'
    const own = (r) =>
      isDex()
        ? null
        : (state.open === r.id && r.members.find((m) => m.i === state.unit)) ||
          (grow && state.mode !== 'power' && r.members.find((m) => !m.maxed)) ||
          r.members[0]
    const picture = (r, n) => sprite(r.id, n, isDex() ? canShiny(r) : !!own(r)?.shiny)
    const shade = (t) => `style="--rank-t:${t.color}"`
    const watched = (id) => !!api.watched?.(id)
    const hideQuery = () => {
      state.query = ''
      host.querySelector('[data-rank-query]').value = ''
    }
    root.innerHTML = `<div class="rankScene ${grow ? 'rkGrow' : 'rkRanks'}" data-rank-host>
      ${grow ? '<div class="rkCounts" data-rank-counters></div>' : ''}
      <div class="rkToolbar">
        <div class="rkTopBar">
         <div class="rkBoards" data-rank-boards></div>
         <div class="rkSwitch" data-rank-switch></div>
         <label class="rkFind">${ic('find', 16)}<input type="search" data-rank-query placeholder="搜索精灵或编号" aria-label="搜索精灵"></label>
        </div>
        <div class="rkBar" data-rank-bar></div>
        <div class="rkControls">
          <div class="rkForms">
            <div class="rkRarity" role="group" aria-label="稀有度">${Object.entries(rarities)
              .map(([key, label]) => button('rarity', key, label, false))
              .join('')}</div>
            <div class="rkRules">
              <div role="group" aria-label="传说与至尊"><span>传说与至尊</span>
                ${button('form', 'legendary', '只看', false)}${button('form', 'ordinary', '隐藏', false)}
              </div>
              <div role="group" aria-label="Mega" title="含原始回归"><span>Mega</span>
                ${button('mega', 'only', '只看', false)}${button('mega', 'hide', '隐藏', false)}
              </div>
              <button type="button" data-rank-clear-forms aria-label="重置稀有度和形态" hidden>重置</button>
            </div>
          </div>
          <small data-rank-legend></small>
        </div>
        <div data-rank-target></div>
      </div>
      <div data-rank-main></div>
      <details class="rkSource"><summary>评分怎么算</summary>
        <div>全图鉴满养按异色（+20%）、5 阶、100 级、推荐口味、默认招式评分。我的 Box 按当前练度计算；同种既有普通又有异色时仅展示异色。</div>
        <div>神兽看削血，其他玩法还看击败和用时。综合分权重为 ${weights}。禁上塔的形态该项按零计。联盟单列。</div>
        <div>满养口味比较中性、20 种单项和 30 种双项口味。细分目标沿用该玩法的推荐。分数按各榜全图鉴定标，最高 100 分，与胜率无关。</div>
      </details>
    </div>`
    const host = root.querySelector('[data-rank-host]')
    const main = host.querySelector('[data-rank-main]')
    const formButtons = host.querySelectorAll('.rkForms [aria-pressed]')
    const hasFormFilter = () => state.rarity || state.form !== 'all' || state.megaMode !== 'all'
    let rows = []

    function filters() {
      const power = state.mode === 'power'
      host.querySelector('[data-rank-boards]').innerHTML = grow
        ? ''
        : button('board', 'dex', ic('dex', 18) + '全图鉴 · 满养', isDex()) +
          button('board', 'box', ic('box', 18) + '我的 Box · 当前', isBox())
      const target = modesWithTarget[state.mode]
      const list = target ? ratings.scoreKeys[state.mode] : null
      const sceneLabel = state.col < 0 ? '全部' + target : scene(state.mode, state.col, name)
      const legend = power
        ? '能力值按种族、阶数与异色加成计算'
        : (isBox() ? '当前分 / 满养分' : '异色 +20% · 5 阶 100 级') + ' · 60 分居中，90 分约前 10%'
      host.querySelector('[data-rank-bar]').innerHTML =
        `<div class="rkTabs">${Object.entries(modes)
          .filter(([k]) => k !== 'power' || (hasBox && !isDex()))
          .map(([k, label]) => button('mode', k, ic(modeIcon[k], 15) + label, k === state.mode))
          .join('')}</div>` +
        (list?.length
          ? `<button type="button" data-rank-scenes aria-expanded="${state.scenes}">${state.col < 0 ? '选' + target : esc(sceneLabel)}${ic('down', 14)}</button>`
          : '')
      for (const btn of formButtons) {
        const { rankRarity, rankForm, rankMega } = btn.dataset
        btn.setAttribute('aria-pressed', (state.form === 'all' && state.rarity === rankRarity) ||
          state.form === rankForm || state.megaMode === rankMega)
      }
      host.querySelector('[data-rank-clear-forms]').hidden = !hasFormFilter()
      host.querySelector('[data-rank-legend]').textContent = legend
      host.querySelector('[data-rank-target]').innerHTML =
        !state.scenes || !list?.length
          ? ''
          : `<section class="rkTargets"><div><b>选择${target}</b>${button('col', '-1', '全部均分', state.col === -1)}
      ${state.mode === 'bosses' ? '<input type="search" data-rank-findscene aria-label="搜索神兽" placeholder="搜索神兽">' : ''}</div><div class="rkScenes">${list
        .map((key, j) => {
          const image = state.mode === 'bosses' ? sprite(key, 30) : state.mode === 'candy' ? glyph(key) : ''
          return button('col', String(j), image + esc(scene(state.mode, j, name)), state.col === j)
        })
        .join('')}</div></section>`
      const grid = state.view === 'grid' && !normalize(state.query)
      host.querySelector('[data-rank-switch]').innerHTML =
        button('view', 'grid', ic('dex', 15) + '18 系概览', grid) +
        button('view', 'list', ic('list', 15) + '完整榜', !grid)
    }
    const status = (kind, html) => {
      host.setAttribute?.('data-status', kind)
      main.innerHTML = html
    }
    function refreshBox() {
      if (!hasBox) {
        status(
          'empty',
          '<div class="rkEmpty">同步后可查看自己的实战评分。<button data-do="sync" type="button">同步 Box</button></div>',
        )
        return
      }
      if (snapshot?.error) {
        status(
          'error',
          '<div class="rkEmpty">本次评分没有完成。' + button('retry', '', '重新评分') + '</div>',
        )
        return
      }
      const progress = snapshot?.completed || 0,
        total = snapshot?.total || members.length
      status(
        'running',
        `<div class="rkProgress" role="status">正在计算当前实力 <b>${progress} / ${total}</b><progress max="${total || 1}" value="${progress}"></progress></div>`,
      )
      if (snapshot) return
      snapshot = {}
      measureBox(roster, members, (data) => {
        if (host.isConnected === false || Book.S.members !== roster) return
        snapshot = data
        if (!isBox() || state.mode === 'power') return
        if (!data.result) return refreshBox()
        refresh()
        if (state.open) reveal()
      })
    }
    let loadingMode
    function refresh() {
      const mode = state.mode
      if (state.col >= 0 && window.handbookChunks?.needs(mode)) {
        filters()
        rows = []
        main.innerHTML = '<p role="status">正在读取场景评分…</p>'
        if (loadingMode === mode) return
        loadingMode = mode
        const current = () => {
          if (loadingMode !== mode) return false
          loadingMode = null
          return host.isConnected && state.mode === mode && state.col >= 0
        }
        window.handbookChunks.scores(mode).then(() => {
          if (current()) refresh()
        }, () => {
          if (current()) main.innerHTML = '<button type="button" class="rkSync" data-rank-retry>重新加载场景评分</button>'
        })
        return
      }
      const q = normalize(state.query)
      const opts = {
        ...state,
        typeMatch: 'all',
        powerOf: Live.powerOf,
        filter: (r) => (state.megaMode !== 'hide' || !r.mega) && matches(Book.get(r.id), q),
        mega: state.megaMode === 'only',
      }
      if (isDex()) opts.scope = 'all'
      const pool = isDex() ? [] : members
      if (isBox() && (!hasBox || (state.mode !== 'power' && !snapshot?.result))) {
        filters()
        return refreshBox()
      }
      const data = isBox()
        ? { rows: ratings.currentBoard(members, opts, snapshot?.result) }
        : ratings.scoreBoard
          ? ratings.scoreBoard(pool, opts)
          : { rows: ratings.scoreRoster(pool, opts) }
      rows = data.rows
      if (grow) {
        const { counts, individuals } = data
        const counters = host.querySelector('[data-rank-counters]')
        if (!hasBox) counters.innerHTML = '<span class="rkPrompt">同步 Box 后查看持有情况和培养材料</span>'
        else {
          const tabs = {
            all: '全部形态',
            owned: '已持有',
            training: '待培养',
            maxed: '已满练',
            missing: '未持有',
          }
          const watchCount = rows.filter((r) => watched(r.id)).length
          counters.innerHTML =
            Object.entries(tabs)
              .filter(([k]) => state.mode !== 'power' || !['all', 'missing'].includes(k))
              .map(([k, v]) =>
                button('filter', k, `<span>${v}</span><strong>${counts[k]}</strong>`, state.scope === k),
              )
              .join('') +
            button('watch', '', `<span>★ 关注</span><strong>${watchCount}</strong>`, state.watch) +
            (individuals.owned > counts.owned
              ? `<small>${counts.owned} 种 · ${individuals.owned} 只　待培养 ${individuals.training} 只 · 已满练 ${individuals.maxed} 只</small>`
              : '')
          if (state.watch) rows = rows.filter((r) => watched(r.id))
        }
      }
      filters()
      draw()
    }

    function board() {
      if (!rows.length && hasFormFilter())
        return '<div class="rkEmpty">没有符合条件的精灵。' + button('clear-forms', '', '重置稀有度和形态') + '</div>'
      return `<div class="rkTiles">${elements
        .map((t) => {
          const list = rows.filter((r) => r.types?.includes(t.key) || Book.get(r.id).typesZh.includes(t.zh))
          const numHeld = list.filter((r) => r.members.length).length
          if (grow && hasBox && state.scope === 'all') {
            const order = (r) => (r.counts.training ? 0 : r.counts.owned ? 1 : 2)
            list.sort((a, b) => order(a) - order(b))
          }
          return `<button type="button" class="rkTile" ${shade(t)} data-rank-type="${t.key}" aria-label="${t.zh}系完整榜 · ${list.length} 个形态">
          <span class="rkCap">${glyph(t.key)}<b>${t.zh}</b><small>${grow && hasBox && state.scope === 'all' ? '有 ' + numHeld + ' / ' : ''}${list.length}</small>${ic('next', 13)}</span>
          ${
            list
              .slice(0, 3)
              .map((r, i) => {
                const label = name(r.id)
                const short = label.replace('（' + t.zh + '）', '')
                const held = grow && hasBox && own(r)
                const boxMax = isBox() && isPerfected(own(r), r)
                return `<span class="rkPodium${held ? ' rkHeld' : ''}${boxMax ? ' rkPodiumMax' : ''}" title="${esc(held ? label + ' · ' + training(held) : label)}"><i>${i + 1}</i>${picture(r, 32)}<span>${esc(short)}</span><b>${grow && hasBox ? (held ? (held.maxed ? '满练' : (held.rank || 0) + '阶') : '未持有') : value(r)}</b></span>`
              })
              .join('') || '<span class="rkVacant">暂无入榜</span>'
          }
        </button>`
        })
        .join('')}</div>`
    }
    const tasteMode = () => (state.mode === 'power' ? 'overall' : state.mode)
    const flavor = (pair) => {
      if (!pair) return pair === null ? '中性口味' : '—'
      const [up, down, second] = pair
      const plus = !second
        ? Book.prop[up] + ' +20%'
        : split
          ? Book.prop[up] + ' ' + gain(0) + '　' + Book.prop[second] + ' ' + gain(1)
          : Book.prop[up] + '、' + Book.prop[second] + ' 各约 +10%'
      return `<span class="rkUp">${plus}</span> <span class="rkDown">${Book.prop[down]} −20%</span>`
    }
    function flavorDetail(pair) {
      if (!pair) return '<span class="rkNeutral">' + (pair === null ? '中性口味' : '—') + '</span>'
      const [up, down, second] = pair
      const row = (stat, amount, cls) =>
        `<span class="rkTasteRow ${cls}"><i>${flavors[stat]}</i>${Book.prop[stat]}<b>${amount}</b></span>`
      return (
        row(up, second ? gain(0) : '+20%', 'rkUp') +
        (second ? row(second, gain(1), 'rkUp') : '') +
        row(down, '−20%', 'rkDown')
      )
    }
    const training = (m, r) =>
      m
        ? `${(isBox() ? isPerfected(m, r) : m.maxed) ? '已满练 · ' : ''}${m.shiny ? '异色 · ' : ''}${m.rank || 0} 阶 · Lv.${m.level}`
        : hasBox
          ? '未持有'
          : ''
    const boxStatusHtml = (m, r) => {
      if (!m) return ''
      const done = isPerfected(m, r)
      const extra = r.members?.length > 1 ? ' · ' + r.members.length + ' 只' : ''
      return `${done ? '<i class="rkTagMax">已满练</i>' : ''}${m.shiny ? '异色 · ' : ''}${m.rank || 0} 阶 · Lv.${m.level}${extra}`
    }
    const foodTip = (member, pair) => {
      if (!pair) return '重置为中性口味'
      const [up, down, second] = pair
      const prepare = member.h === down ? '' : '定' + Book.prop[down] + ' −20% · '
      const food = second
        ? '先喂' + flavors[up] + '味，再喂' + flavors[second] + '味'
        : '喂' + flavors[up] + '味'
      return prepare + food
    }
    function compareTaste() {
      pending?.terminate()
      pending = null
      const target = main.querySelector('.rkPersonal')
      if (!target) return
      const i = Number(target.dataset.compareIndex),
        mode = target.dataset.compareMode
      const member = Book.S.members[i]
      if (!member || member.source === 'loan' || member.lent || member.id !== state.open) return
      const boxMode = isBox()
      const col = boxMode && state.mode !== 'power' ? state.col : -1
      const entry = ratings.formScore?.(member.id)
      const recPair = entry?.tastes?.[mode] ?? null
      const row = rows.find((x) => x.id === member.id) || entry || { id: member.id }
      const ownRow = row.members?.find((x) => x.i === i) || member
      const signature = () =>
        JSON.stringify([
          boxMode ? 'up' : 'cmp',
          mode,
          col,
          member.id,
          member.rank,
          member.level,
          !!member.shiny,
          member.h,
          member.up,
          member.ban,
        ])
      const key = signature()
      const title = boxMode
        ? ''
        : `<span class="rkCurrentHead"><b>我的${esc(name(member.id))} · ${modes[mode]}</b><small>按当前等级、阶数和禁招复测</small></span>`
      function renderUpgrade(r) {
        if (!r || !Number.isFinite(r.current) || !Array.isArray(r.steps)) {
          target.innerHTML = '<span class="rkGapMuted">暂时无法计算提升项</span>'
          return
        }
        const done = isPerfected(ownRow, row)
        const stepGain = (s) => Math.max(0, grade(s.to, mode, col) - grade(s.from, mode, col))
        if (done) {
          const tasteStep = r.steps.find((s) => s.key === 'taste')
          const diff = tasteStep ? stepGain(tasteStep) : 0
          const matched = (ownRow.tasteModes || []).map((k) => modes[k]).filter(Boolean)
          const note =
            !r.modeTasteMatched && diff >= 0.05
              ? `<small>${matched.length ? '当前为' + matched.join('/') + '口味 · ' : ''}改${modes[mode]}口味（${flavor(r.pair)}）可 +${fixed(diff)} 分</small>`
              : matched.length && !r.modeTasteMatched
                ? `<small>已配${matched.join('/')}推荐口味</small>`
                : '<small>等级、阶数、异色与推荐口味均已满</small>'
          target.innerHTML = `<div class="rkMaxBanner"><b>✦ 已满练</b>${note}</div>`
        } else {
          const items = []
          let tasteNote = ''
          for (const s of r.steps) {
            const delta = stepGain(s)
            if (s.key === 'level')
              items.push({ tag: '等级', desc: `Lv.${member.level} → Lv.100`, delta })
            else if (s.key === 'rank')
              items.push({ tag: '阶数', desc: `${member.rank || 0} 阶 → 5 阶`, delta })
            else if (s.key === 'shiny')
              items.push({ tag: '异色', desc: '普通 → 异色', delta })
            else if (s.key === 'moves' && delta >= 0.05)
              items.push({ tag: '招式', desc: '解除禁招', delta })
            else if (s.key === 'taste') {
              if (!ownRow.needsTaste) {
                if (delta >= 0.05) {
                  const matched = (ownRow.tasteModes || []).map((k) => modes[k]).filter(Boolean)
                  tasteNote = `<small class="rkGapNote">口味已配${matched.join('/') || '推荐'}（改${modes[mode]}口味可 +${fixed(delta)} 分）</small>`
                }
                continue
              }
              items.push({
                tag: '口味',
                desc: `${flavor(r.pair)} <em>${esc(foodTip(member, r.pair))}</em>`,
                delta,
              })
            }
          }
          target.innerHTML = items.length
            ? `<div class="rkGapList">${items
                .map(
                  (it) =>
                    `<div class="rkGapRow"><span class="rkGapTag">${it.tag}</span><span class="rkGapDesc">${it.desc}</span><b class="rkGapGain">+${fixed(it.delta)} 分</b></div>`,
                )
                .join('')}${tasteNote}</div>`
            : `<div class="rkMaxBanner"><b>✦ 已满练</b><small>各项均已到位</small></div>`
        }
        let cache = tested.get(member)
        if (!cache) tested.set(member, (cache = new Map()))
        cache.set(key, r)
      }
      function render(r) {
        if (boxMode) return renderUpgrade(r)
        const pair = r?.pair
        if (
          !Number.isFinite(r?.current) ||
          !Number.isFinite(r?.best) ||
          (pair != null &&
            (!Array.isArray(pair) ||
              ![2, 3].includes(pair.length) ||
              pair.some((k) => !Object.hasOwn(flavors, k))))
        ) {
          target.innerHTML = title + '<span>暂时无法复测</span>'
          return
        }
        const keep = !pair || r.best <= r.current
        const value = keep ? r.current : r.best
        const gain = grade(value, mode) - grade(r.current, mode)
        const delta = keep ? '保留当前口味' : gain < 0.05 ? '原始表现更好' : '+' + fixed(gain) + ' 分'
        const score = `<span class="rkCurrentScore"><span>${fixed(grade(r.current, mode))}</span> → <strong>${fixed(grade(value, mode))}</strong><b>${delta}</b></span>`
        let advice = ''
        if (!keep) {
          const [up, down, second] = pair
          const prepare = member.h === down ? '' : '先定' + Book.prop[down] + ' −20% · '
          const food = second
            ? '先喂' + flavors[up] + '味，再喂' + flavors[second] + '味'
            : '喂' + flavors[up] + '味'
          advice = `<span class="rkCurrentFood"><b>${prepare}${food}</b>${flavor(pair)}</span>`
        }
        target.innerHTML = title + score + advice
        let cache = tested.get(member)
        if (!cache) tested.set(member, (cache = new Map()))
        cache.set(key, r)
      }
      const result = tested.get(member)?.get(key)
      if (result) return render(result)
      target.innerHTML = boxMode ? '<span class="rkGapMuted">正在计算差距…</span>' : title + '<span>正在对比口味…</span>'
      let worker
      function finish(data) {
        if (worker !== pending) return
        worker.terminate()
        pending = null
        if (
          target.isConnected &&
          Book.S.members[i] === member &&
          signature() === key &&
          main.querySelector('.rkPersonal') === target
        )
          render(data)
      }
      try {
        worker = pending = new Worker('src/memberratings.js')
        worker.onmessage = ({ data }) => finish(data)
        worker.onerror = worker.onmessageerror = () => finish(null)
        worker.postMessage(boxMode ? { upgrade: true, member, mode, col, pair: recPair } : { member, mode })
      } catch {
        if (worker) finish(null)
        else render(null)
      }
    }
    function budget(r, member) {
      const info = Book.S.info
      const hint =
        '<div class="rkBudget rkPrompt">同步 Box 后查看各阶材料 ' + button('mon', r.id, '查看来源') + '</div>'
      if (!info?.seq || info.split) return hint
      const pick =
        r.members.length > 1
          ? '<div class="rkChoose">' +
            r.members
              .map((m, i) => button('unit', m.i, i + 1 + ' · ' + training(m), member.i === m.i))
              .join('') +
            '</div>'
          : ''
      const candidate = member || {
        i: -r.id - 2,
        id: r.id,
        rank: 0,
        level: 5,
        shiny: false,
        source: 'recruit',
      }
      const q = Live.goalPrices(candidate, info)
      const yes = q.filter((v) => v.affordable).at(-1)
      const label = member?.maxed
        ? '已满练，无需再投入'
        : yes
          ? '现有材料可到 ' + yes.rank + ' 阶 · Lv.100'
          : '还需补充材料'
      const bill = (values) => esc(Book.cost(values) || '无需材料')
      return (
        pick +
        `<section class="rkBudget">
        <header><b>${member ? '培养到 Lv.100' : '获得后培养 · 按 0 阶 Lv.5 起算'}</b><em>${label}</em></header>
        ${q
          .map(
            (
              v,
            ) => `<div class="rkPrice"><strong>${v.rank} 阶</strong><span>${bill(v.used)}<small>总经验 ${api.fmt(v.totalXP, 0)}</small></span>
          ${v.affordable ? '<b>材料充足</b>' : '<em>缺 ' + bill(v.missing) + '</em>'}
          ${DuelPlans.feeding(v, [{ i: candidate.i, id: r.id }], api)}</div>`,
          )
          .join('')}</section>`
      )
    }
    function detail(r) {
      const member = own(r),
        global = score(r.id)
      if (isBox() && member) {
        const pick =
          r.members.length > 1
            ? '<div class="rkChoose">' +
              r.members
                .map((m, idx) => button('unit', m.i, idx + 1 + ' · ' + training(m, r), member.i === m.i))
                .join('') +
              '</div>'
            : ''
        return `<div class="rkDetail rkOwn">
        <div class="rkDetailHead"><strong>${esc(name(r.id))}</strong><small>${training(member, r)}</small><div>${button('mon', r.id, '图鉴')}${button('budget', r.id, '培养预算')}</div></div>
        ${pick}
        <div class="rkPersonal" data-compare-index="${member.i}" data-compare-mode="${tasteMode()}" aria-live="polite"></div></div>`
      }
      const all = Object.entries(modes).filter(([k]) => k !== 'power')
      return `<div class="rkDetail">
        <div class="rkDetailHead"><strong>${esc(name(r.id))}</strong>
          ${global ? `<small>综合 #${global.rank} / ${global.total}</small>` : '<small>暂无满练评分</small>'}
          <div>${button('mon', r.id, member ? '图鉴' : '查看来源')}${grow ? button('pin', r.id, watched(r.id) ? '★ 已关注' : '☆ 关注', watched(r.id)) : ''}</div></div>
        ${grow ? budget(r, member) : ''}
        ${
          member
            ? `<div class="rkMember">${training(member, r)} · 能力 ${Live.powerOf(member)} · ${esc(Book.taste(member) || '中性口味')}</div>
        <div class="rkPersonal" data-compare-index="${member.i}" data-compare-mode="${tasteMode()}" aria-live="polite"></div>`
            : ''
        }
        ${grow ? '<details class="rkMoreScore"><summary>各玩法评分与口味</summary>' : ''}
        ${
          global
            ? `<div class="rkBreakdown">${all
                .map(
                  ([k, label]) =>
                    `<div class="rkScoreCard${k === tasteMode() ? ' rkChosen' : ''}" data-rating="${k}">
                     <div class="rkScoreHead"><span>${label}${k === state.mode && state.col >= 0 ? '均分' : ''}</span><b>${fixed(grade(r.scores[k], k))}</b></div>
                     <div class="rkConfig">${k === 'tower' && r.scores[k] === null ? '<span class="rkNeutral">不可上塔</span>' : flavorDetail(r.tastes[k])}</div>
                    </div>`,
                )
                .join('')}</div>`
            : ''
        }
        ${grow ? '</details>' : ''}
      </div>`
    }
    function line(r, i) {
      const m = own(r),
        open = state.open === r.id,
        done = isBox() && isPerfected(m, r),
        points =
          isBox() && state.mode !== 'power'
            ? `${value(r)}<em> / ${fixed(maxScaled(r))}</em>`
            : value(r)
      return `<button type="button" class="rkLine${done ? ' rkLineMax' : ''}" data-rank-id="${r.id}" aria-expanded="${open}">
        <span class="rkPlace">${i + 1}</span>
        <span class="rkIdentity">${picture(r, 44)}<span><b>${esc(name(r.id))}${grow && watched(r.id) ? ' ★' : ''}</b>${isDex() ? '' : `<small>${isBox() ? boxStatusHtml(m, r) : esc(training(m, r)) + (r.counts?.owned > 1 ? ' · 共 ' + r.counts.owned + ' 只' : '')}</small>`}</span></span>
        <span class="rkTyping">${api.types(r.id)}</span>
        <strong class="rkPoints ${levelClass(r, m)}" title="${state.mode === 'power' ? '当前能力值' : isBox() ? (done ? '已满练' : '当前分 / 满养分') : '满养评分'}">${points}</strong>
        <span class="rkFlavor">${isBox() ? esc(Book.taste(m) || '中性口味') : flavor(r.tastes?.[tasteMode()])}</span>
        ${ic('down', 15)}
      </button>${open ? detail(r) : ''}`
    }
    function table() {
      const selected = state.types.map((k) => D.meta.types[k].zh).join(' + ')
      const q = normalize(state.query)
      const list = rows
      const heading = state.col >= 0 ? scene(state.mode, state.col, name) : modes[state.mode]
      const limit =
        selected || q ? list.length : Math.max(state.limit, list.findIndex((r) => r.id === state.open) + 1)
      return `<div class="rkTypes">${button('type', '', '全部', !selected)}${elements
        .map(
          (t) =>
            `<button type="button" ${shade(t)} data-rank-type="${t.key}" aria-pressed="${state.types.includes(t.key)}">${t.zh}</button>`,
        )
        .join('')}</div>
        <div class="rkCaption"><b>${selected || '全部'} · ${esc(heading)}</b><small>${state.types.length === 1 ? '再选一系看双属性 · ' : ''}${list.length} 个形态</small></div>
        ${
          list.length
            ? `<div class="rkTable">
          <div class="rkLine rkLegend"><span>#</span><span>${isDex() ? '精灵' : '精灵 / 当前练度'}</span><span class="rkTyping">属性</span>
            <span class="rkPoints">${state.mode === 'power' ? '能力值' : isBox() ? '当前 / 满养' : '满养分'} ↓</span><span class="rkFlavor">${isBox() ? '当前口味' : modes[tasteMode()] + '推荐口味'}</span></div>
          ${list.slice(0, limit).map(line).join('')}
          ${list.length > limit ? button('more', '', '再看 50 个 · 剩余 ' + (list.length - limit), null, 'rkMore') : ''}
        </div>`
            : '<div class="rkEmpty">没有符合条件的精灵。' + button('reset', '', '清除筛选') + '</div>'
        }`
    }
    function draw() {
      const grid = state.view === 'grid' && !normalize(state.query)
      host.setAttribute?.('data-status', 'ready')
      main.innerHTML = grid ? board() : table()
      compareTaste()
    }
    const resetLimit = () => {
      state.open = null
      state.unit = null
      state.limit = 50
    }
    function reveal() {
      const open = main.querySelector('[aria-expanded="true"]')
      if (!open?.getBoundingClientRect) return
      const area = open.closest('.afterPage')?.getBoundingClientRect() || {
        top: 0,
        bottom: window.innerHeight,
      }
      const top = open.getBoundingClientRect().top
      const bottom = open.nextElementSibling.getBoundingClientRect().bottom
      if (top < area.top || bottom > area.bottom) {
        open.scrollIntoView({ block: 'start' })
      }
    }
    host.addEventListener('click', (event) => {
      const btn = event.target.closest('button')
      if (!btn) return
      const d = btn.dataset
      if ('rankRetry' in d) {
        snapshot = null
        return refresh()
      }
      if ('rankScenes' in d) {
        state.scenes = !state.scenes
        filters()
        return
      }
      if (d.rankBoard) {
        if (d.rankBoard === state.board) return
        state.board = d.rankBoard
        state.scenes = false
        if (isDex() && state.mode === 'power') state.mode = 'overall'
        state.scope = isBox() ? 'owned' : 'all'
        state.unit = null
        return refresh()
      }
      if (d.do) return
      if (d.rankMon) return api.mon(+d.rankMon)
      if (d.rankBudget) return api.budget(+d.rankBudget)
      if (d.rankPin) {
        api.toggleWatch?.(+d.rankPin)
        if (state.watch) resetLimit()
        refresh()
        return
      }
      if ('rankUnit' in d) {
        state.unit = +d.rankUnit
        draw()
        main.querySelector('[data-rank-unit="' + state.unit + '"]')?.focus?.({ preventScroll: true })
        return
      }
      if (d.rankId) {
        state.unit = null
        const id = +d.rankId
        state.open = state.open === id ? null : id
        draw()
        main.querySelector('[data-rank-id="' + id + '"]')?.focus?.({ preventScroll: true })
        if (state.open) reveal()
        return
      }
      if ('rankMore' in d) {
        state.limit += 50
        draw()
        return
      }
      state.scenes = false
      resetLimit()
      if ('rankCol' in d) {
        state.col = +d.rankCol
        refresh()
      } else if ('rankRarity' in d || d.rankForm) {
        // An exact tier and the broader legend group are alternatives.
        state.form = d.rankForm && d.rankForm !== state.form ? d.rankForm : 'all'
        state.rarity = d.rankRarity || ''
        refresh()
      } else if (d.rankMega) {
        state.megaMode = state.megaMode === d.rankMega ? 'all' : d.rankMega
        refresh()
      } else if ('rankClearForms' in d) {
        Object.assign(state, defaultForms)
        refresh()
        formButtons[0]?.focus({ preventScroll: true })
      } else if (d.rankFilter) {
        state.scope = d.rankFilter
        refresh()
      } else if ('rankWatch' in d) {
        state.watch = !state.watch
        refresh()
      } else if (d.rankMode) {
        if (d.rankMode === 'power' && state.mode !== 'power') {
          state.priorScope = state.scope
          if (['all', 'missing'].includes(state.scope)) state.scope = 'owned'
        }
        if (state.mode === 'power' && d.rankMode !== 'power' && state.scope === 'owned')
          state.scope = state.priorScope || 'all'
        state.mode = d.rankMode
        state.col = -1
        refresh()
      } else if ('rankType' in d) {
        const k = d.rankType
        state.types = !k
          ? []
          : state.types.includes(k)
            ? state.types.filter((t) => t !== k)
            : [...state.types.slice(0, 1), k]
        state.view = 'list'
        refresh()
      } else if (d.rankView) {
        state.view = d.rankView
        if (state.view === 'grid') {
          state.types = []
          hideQuery()
        }
        refresh()
      } else if ('rankReset' in d) {
        hideQuery()
        Object.assign(state, { scope: 'all', types: [], watch: false, ...defaultForms, mode: 'overall', col: -1 })
        refresh()
      }
    })
    host.addEventListener('input', (event) => {
      if ('rankFindscene' in event.target.dataset) {
        const query = normalize(event.target.value)
        for (const el of host.querySelectorAll('.rkScenes [data-rank-col]')) {
          const id = ratings.scoreKeys[state.mode][+el.dataset.rankCol]
          el.hidden = !matches(Book.get(id), query)
        }
        return
      }
      if (!('rankQuery' in event.target.dataset)) return
      state.query = event.target.value
      resetLimit()
      refresh()
    })
    refresh()
    if (state.open) reveal()
  }
  window.Rankings = Object.freeze({ score, raidScore, mount })
})()
