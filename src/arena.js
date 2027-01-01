'use strict'
;(() => {
  const SCENES = [
    ['hunt', '神兽对战', 'shine', '七档 · 普通、精英与异色'],
    ['weekly', '每周备战', 'star', '超传 · 阿尔宙斯'],
    ['candy', '糖果工厂', 'bolt', '18 系 · 目标到达率'],
    ['bloc', '方块首领', 'medal', '4 人限时 · 五首领'],
    ['underground', '地下通道', 'gem', '3 人探险 · 12 洞窟'],
    ['raid', '章节团战', 'cal', '超级首领 · 击败率'],
  ]
  const WKINDS = [
    ['mega', '传说超级团战'],
    ['trio', '阿尔宙斯 · 三相'],
    ['worldCatch', '阿尔宙斯 · 初捕'],
    ['shield', '阿尔宙斯 · 首盾'],
    ['second', '阿尔宙斯 · 二盾'],
  ]
  const MEGAS = [71501, 71502, 77191, 73801, 73811, 73821, 73831, 73841]
  const FLAVORS = [['atk', '辣·物攻'], ['def', '酸·物防'], ['spa', '涩·特攻'], ['spd', '苦·特防'], ['spe', '甜·速度'], ['all', '全色']]
  const TASTES = [['', '原盒口味'], ['none', '无口味'], ['atk', '辣+20%'], ['spa', '涩+20%'], ['spe', '甜+20%'], ['def', '酸+20%'], ['spd', '苦+20%']]
  const DISLIKES = [['', '默认减项'], ['atk', '物攻−20%'], ['spa', '特攻−20%'], ['def', '物防−20%'], ['spd', '特防−20%'], ['spe', '速度−20%']]
  const STAT = { atk: '物攻', def: '物防', spa: '特攻', spd: '特防', spe: '速度', hp: '体力' }
  const STAGES = { 1: '精英 Ⅰ', 2: '精英 Ⅱ', 3: '精英 Ⅲ', 4: '精英 Ⅳ', 5: '精英 Ⅴ', 6: '✦ 异色', 7: '普通捕获' }
  const ROAM = new Set([243, 244, 245, 380, 381, 481, 641, 642])
  const STARTS = [1, 25, 50, 75, 100, 150]

  const B = () => (typeof Book !== 'undefined' ? Book : globalThis.Book)
  const L = () => (typeof Live !== 'undefined' ? Live : globalThis.Live)
  const DD = () => (typeof D !== 'undefined' ? D : globalThis.D)
  const isRoam = (id) => (L()?.isRoamTarget ? L().isRoamTarget(id) : ROAM.has(+id))
  const cp = (x) => JSON.parse(JSON.stringify(x))
  const bt = (txt, act, cls = '', extra = '') =>
    `<button type="button"${cls ? ` class="${cls}"` : ''} data-do="ar:${act}"${extra ? ' ' + extra : ''}>${txt}</button>`

  const state = {
    scene: 'hunt', target: 382, tier: 6, huntOpen: false, huntQ: '', huntFilter: 'all',
    weeklyKind: 'mega', weeklyTarget: 73821, weeklyTier: 6, weeklyTypes: ['fire', 'water', 'grass'],
    shieldBoost: 1, shieldType: 'fire', candyType: 'water', candyGoal: 50,
    blocBoss: 143, blocFlavor: 'atk', blocGoal: 0, caveTheme: 'flooded', fromFloor: 1, caveGoal: 50,
    raidTarget: 70181, raidShiny: false, team: [], activeSlot: -1, tuningSlot: -1,
    origin: null, baseline: null, result: null, running: false, progress: 0, progressLabel: '', error: '',
    runs: 1000, fixedSeed: true, seed: 713451, autoSwitch: true,
    pickerTab: 'box', pickerQuery: '', pickerType: '', pickerSort: 'power', pickerShiny: false, pickerLimit: 36,
    savedOpen: false, initialized: false,
  }
  let worker = null, lastUi = null

  const slotLimit = (sc = state.scene) => L()?.trialSlotLimit?.(sc) ?? (sc === 'underground' ? 3 : sc === 'bloc' ? 4 : 6)

  function cloneMember(m, S) {
    if (!m || !Number.isInteger(+m.id)) return null
    const id = +m.id, idx = Number.isInteger(m.i) && m.i >= 0 ? m.i : -1
    const ref = idx >= 0 && S?.members?.[idx]?.id === id ? S.members[idx] : null
    const up = {}
    for (const [k, v] of Object.entries(m.up || ref?.up || {})) if (STAT[k] && Number(v) > 0) up[k] = Number(v)
    const h = STAT[m.h || ref?.h] ? (m.h || ref?.h) : ''
    const loan = m.source === 'loan' || !!m.eliteGuest
    return {
      id, i: loan ? -1 : idx,
      level: Math.max(1, Math.min(100, Math.round(Number(m.level ?? ref?.level) || 100))),
      rank: Math.max(0, Math.min(5, Math.round(Number(m.rank ?? ref?.rank) || 0))),
      shiny: !!(m.shiny ?? ref?.shiny),
      shinyBonus: Number.isFinite(m.shinyBonus) ? m.shinyBonus : ref?.shinyBonus,
      godBonus: Number.isFinite(m.godBonus) ? m.godBonus : ref?.godBonus,
      source: loan ? 'loan' : m.source || ref?.source || (idx >= 0 ? 'box' : 'dex'),
      ownerName: loan ? String(m.ownerName || m.owner || '') : '',
      up, h,
      tastePreset: m.tastePreset || '',
      dislike: m.dislike || '',
      ban: Array.isArray(m.ban) ? m.ban.slice() : Array.isArray(ref?.ban) ? ref.ban.slice() : [],
      baseLevel: ref ? ref.level : null,
      baseRank: ref ? ref.rank : null,
      baseShiny: ref ? !!ref.shiny : null,
      baseBan: ref ? (ref.ban || []).slice() : null,
    }
  }

  function hydrateUnits(units, S) {
    if (!Array.isArray(units)) return []
    const used = new Set()
    return units.map((u) => {
      if (!u?.id) return null
      if (u.level != null && u.rank != null && (u.source || u.i != null)) return cloneMember(u, S)
      const lb = String(u.label || ''), loan = lb.startsWith('借')
      const rank = +(/R(\d)/.exec(lb)?.[1] ?? 5), level = +(/Lv\.(\d+)/.exec(lb)?.[1] ?? 100)
      const exact = +(/#(\d+)/.exec(lb)?.[1] ?? 0) - 1
      if (loan && S?.info?.loans?.length) {
        const hit = S.info.loans.find((x) => x.id === +u.id && x.rank === rank && x.level === level)
        if (hit) return cloneMember({ ...hit, source: 'loan' }, S)
      }
      if (!loan && S?.members?.length) {
        if (exact >= 0 && S.members[exact]?.id === +u.id && !used.has(exact)) {
          used.add(exact)
          return cloneMember({ ...S.members[exact], i: exact, rank, level, shiny: !!u.shiny }, S)
        }
        const mi = S.members.findIndex((m, i) => !used.has(i) && m.source !== 'loan' && m.id === +u.id && m.rank === rank && m.level === level)
        if (mi >= 0) {
          used.add(mi)
          return cloneMember({ ...S.members[mi], i: mi }, S)
        }
      }
      return cloneMember({ id: +u.id, level, rank, shiny: !!u.shiny, source: loan ? 'loan' : 'dex', up: u.up, h: u.h }, S)
    }).filter(Boolean)
  }

  function stop() {
    worker?.terminate()
    worker = null
    state.running = false
  }
  function clearRes() {
    stop()
    state.result = null
    state.error = ''
  }

  function simOpt(S) {
    const day = B()?.day?.() || new Date().toISOString().slice(0, 10)
    const night = !!S?.clock?.night, team = state.team.slice(0, slotLimit())
    const base = { mode: 'trial', scene: state.scene, night, autoSwitch: state.autoSwitch, runs: state.runs, seed: state.seed, team, day }
    if (state.scene === 'hunt') return { ...base, target: state.target, tier: state.tier }
    if (state.scene === 'weekly') return {
      ...base, weeklyKind: state.weeklyKind, target: state.weeklyKind === 'mega' ? state.weeklyTarget : 493,
      tier: state.weeklyTier, types: state.weeklyTypes.slice(0, 3), boost: state.shieldBoost, shieldType: state.shieldType,
    }
    if (state.scene === 'candy') return { ...base, candyType: state.candyType, goalStage: state.candyGoal }
    if (state.scene === 'bloc') return { ...base, blocBoss: state.blocBoss, blocFlavor: state.blocFlavor, goalStage: state.blocGoal }
    if (state.scene === 'underground') return { ...base, caveTheme: state.caveTheme, fromFloor: state.fromFloor, goalFloor: state.caveGoal, runs: Math.min(state.runs, 1000) }
    return { ...base, raidTarget: state.raidTarget, raidShiny: state.raidShiny }
  }

  const checkParty = (S) => {
    const opt = simOpt(S)
    return L()?.checkTrialParty ? L().checkTrialParty(state.scene, opt, opt.team, S?.box || null) : { ok: opt.team.length > 0, message: '请选人入阵' }
  }

  function sceneTitle(ui) {
    const nm = ui?.name || B()?.name || ((x) => '#' + x), tp = B()?.type || ((k) => DD()?.meta?.types?.[k]?.zh || k)
    if (state.scene === 'hunt') return `${nm(state.target)} · ${STAGES[state.tier]}`
    if (state.scene === 'weekly') {
      if (state.weeklyKind === 'mega') return `周二超传 · ${nm(state.weeklyTarget)} · ${STAGES[state.weeklyTier]}`
      if (state.weeklyKind === 'trio') return `阿尔宙斯三相(${state.weeklyTypes.map(tp).join('/')}) · ${STAGES[state.weeklyTier]}`
      if (state.weeklyKind === 'worldCatch') return '阿尔宙斯 · 普通捕获'
      return state.weeklyKind === 'second' ? `阿尔宙斯 · 二盾(${tp(state.shieldType)})` : `阿尔宙斯 · 首盾(${state.shieldBoost}×)`
    }
    if (state.scene === 'candy') return `${tp(state.candyType)}系工厂 · 冲 ${state.candyGoal} 层`
    if (state.scene === 'bloc') return `方块首领 · ${nm(state.blocBoss)}(${FLAVORS.find(([k]) => k === state.blocFlavor)?.[1] || ''})`
    if (state.scene === 'underground') return `地下通道 · ${L()?.caveNames?.[state.caveTheme] || state.caveTheme}(${state.fromFloor}层起)`
    return `章节团战 · ${state.raidShiny ? '✦ ' : ''}${nm(state.raidTarget)}`
  }

  function autoFill(S) {
    const lim = slotLimit(), bk = B(), d = DD(), lv = L()
    if (state.scene === 'hunt' && S?.box && bk?.jobs) {
      for (const sc of ['ready', 'own', 'all']) {
        const rec = globalThis.Duels?.recommended(globalThis.Duels?.extract(bk.jobs.get(bk.bossKey(state.target, state.tier, sc, false))?.result, state.tier))
        if (rec?.team?.length) { state.team = rec.team.slice(0, lim).map((m) => cloneMember(m, S)).filter(Boolean); return '已载入当前推荐队' }
      }
    }
    if (S?.box && S.members?.length) {
      const cands = S.members.map((m, i) => ({ m, i })).filter(({ m }) => m.source === 'box' && !m.away)
        .sort((a, b) => (lv?.powerOf?.(b.m) || b.m.level) - (lv?.powerOf?.(a.m) || a.m.level))
      const team = state.team.slice(0, lim), used = new Set(team.filter((x) => x.i >= 0).map((x) => x.i)), opt = simOpt(S)
      for (const { m, i } of cands) {
        if (team.length >= lim) break
        if (used.has(i)) continue
        const next = [...team, cloneMember({ ...m, i }, S)]
        if (!lv?.checkTrialParty || lv.checkTrialParty(state.scene, opt, next, S.box).ok) { team.push(next.at(-1)); used.add(i) }
      }
      state.team = team
      return '已从我的 Box 补齐出战位'
    }
    const sample = d?.core?.targets?.find((t) => t.id === state.target)?.high
    if (sample?.ids?.length) {
      state.team = sample.ids.slice(0, lim).map((id) => cloneMember({ id, level: 100, rank: 5, shiny: true, shinyBonus: 20, source: 'dex' }, S))
      return '已载入满练参考样本'
    }
    return ''
  }

  function ensureDefaults(S) {
    if (state.initialized) { if (S?.box && state.pickerTab === 'dex' && !state.team.length) state.pickerTab = 'box'; return }
    state.initialized = true
    state.autoSwitch = S?.box ? S.box.autoSwitch !== false : true
    state.pickerTab = S?.box ? 'box' : 'dex'
    const lv = L(), d = DD()
    if (S?.candy && lv?.dailyMeta?.types?.includes(S.candy)) state.candyType = S.candy
    if (S?.boss && lv?.dailyMeta?.bosses?.includes(S.boss)) state.blocBoss = S.boss
    if (S?.flavor && lv?.dailyMeta?.flavors?.includes(S.flavor)) state.blocFlavor = S.flavor
    if (d?.chapterRaids?.[0]?.megaId) state.raidTarget = d.chapterRaids[0].megaId
    if (S?.fresh?.[0]?.id) state.target = S.fresh[0].id
    if (S?.box) {
      const best = S.box?.underground?.best || S.info?.floor || 0
      state.fromFloor = STARTS.filter((f) => f === 1 || best >= f).at(-1) || 1
      state.caveGoal = Math.min(300, state.fromFloor + 30)
    }
    autoFill(S)
  }

  function runSim(S, pinBase = false) {
    stop()
    state.error = ''
    const chk = checkParty(S)
    if (!chk.ok) { state.error = chk.message; refresh(S); return }
    if (!state.fixedSeed) state.seed = 100001 + Math.floor(Math.random() * 800000)
    const opt = simOpt(S)
    if (typeof Worker !== 'function') return
    state.running = true; state.progress = 4; state.progressLabel = '正在推演战斗回合…'; refresh(S)
    const w = (worker = new Worker('work/planner.js'))
    w.onerror = () => { if (worker === w) { worker = null; state.running = false; state.error = '模拟引擎加载失败，请重试'; refresh(S) } }
    w.onmessage = ({ data }) => {
      if (worker !== w) return
      if (data.error) { w.terminate(); worker = null; state.running = false; state.error = data.error; refresh(S); return }
      if (data.result) {
        w.terminate(); worker = null; state.running = false; state.result = { ...data.result, label: sceneTitle(lastUi) }
        if (pinBase || !state.baseline || state.baseline.scene !== state.scene) {
          state.baseline = { label: pinBase && state.origin?.label ? state.origin.label : '首轮基准', scene: state.scene, report: cp(state.result), team: state.team.map((m) => cp(m)) }
        }
        refresh(S); return
      }
      if (Number.isFinite(data.value)) state.progress = data.value
      if (data.label) state.progressLabel = data.label
      const p = document.querySelector('#arWait progress'), t = document.querySelector('#arWait small')
      if (p) p.value = state.progress; if (t) t.textContent = state.progressLabel
    }
    w.postMessage({ box: S?.box || null, info: S?.info || null, opt })
  }

  function importLineup(payload, S) {
    state.initialized = true; clearRes(); state.baseline = null; state.tuningSlot = state.activeSlot = -1; state.savedOpen = false
    if (S?.box) state.pickerTab = 'box'
    const c = payload?.sim || {}
    if (c.scene && SCENES.some(([k]) => k === c.scene)) state.scene = c.scene
    if (state.scene === 'hunt') {
      if (c.target) state.target = +c.target
      if (c.tier >= 1 && c.tier <= 7) state.tier = +c.tier
      if (state.tier === 7 && isRoam(state.target)) state.tier = 1
      state.runs = 1000
    }
    else if (state.scene === 'weekly') {
      if (c.weeklyKind) state.weeklyKind = c.weeklyKind
      if (c.target && MEGAS.includes(+c.target)) state.weeklyTarget = +c.target
      if (c.tier >= 1 && c.tier <= 7) state.weeklyTier = +c.tier
      if (c.types?.length === 3) state.weeklyTypes = c.types.slice()
      if (c.shieldType) state.shieldType = c.shieldType
      if (c.boost) state.shieldBoost = +c.boost
      state.runs = 600
    } else if (state.scene === 'candy') { if (c.candyType) state.candyType = c.candyType; if (c.goalStage > 0) state.candyGoal = +c.goalStage; state.runs = 400 }
    else if (state.scene === 'bloc') { if (c.blocBoss) state.blocBoss = +c.blocBoss; if (c.blocFlavor) state.blocFlavor = c.blocFlavor; state.runs = 400 }
    else if (state.scene === 'underground') { if (c.caveTheme) state.caveTheme = c.caveTheme; if (STARTS.includes(+c.fromFloor)) state.fromFloor = +c.fromFloor; state.caveGoal = c.goalFloor || Math.min(300, state.fromFloor + 30); state.runs = 250 }
    else if (state.scene === 'raid') { if (c.raidTarget) state.raidTarget = +c.raidTarget; state.raidShiny = !!c.raidShiny; state.runs = 1000 }
    const members = (payload?.rawTeam?.length ? payload.rawTeam.map((m) => cloneMember(m, S)) : hydrateUnits(payload?.units, S)).filter(Boolean)
    if (members.length) {
      state.team = members.slice(0, slotLimit())
      state.origin = { label: payload?.title || sceneTitle(), scene: state.scene, team: state.team.map((m) => cp(m)) }
      runSim(S, true)
    } else autoFill(S)
  }

  function tasteText(m, pct) {
    if (m.tastePreset === 'none') return '无口味'
    if (STAT[m.tastePreset]) {
      const pen = STAT[m.dislike] && m.dislike !== m.tastePreset ? m.dislike : (L()?.TASTE_PENALTY?.[m.tastePreset] || (m.tastePreset === 'atk' ? 'spa' : 'atk'))
      return `${STAT[m.tastePreset]}+20% ${STAT[pen]}−20%`
    }
    const btTxt = B()?.taste?.(m)
    if (btTxt) return btTxt
    const ups = Object.entries(m.up || {}).filter(([k, v]) => STAT[k] && v > 0)
    if (!ups.length && !m.h) return '无口味'
    return [...ups.map(([k, v]) => `${STAT[k]}+${pct(L()?.bonus ? L().bonus(v) : (v / 25) * 0.2)}`), ...(STAT[m.h] ? [`${STAT[m.h]}−20%`] : [])].join(' ')
  }

  const isEdited = (m) => m.i >= 0 && m.baseLevel != null && (m.level !== m.baseLevel || m.rank !== m.baseRank || !!m.shiny !== !!m.baseShiny || !!m.tastePreset || [...new Set(m.ban || [])].sort().join() !== [...new Set(m.baseBan || [])].sort().join())
  const dur = (s, ui) => globalThis.Duels?.duration ? Duels.duration(s) : Number.isFinite(s) && s > 0 ? ui.fmt(s, 1) + '秒' : '—'

  function viewTarget(S, ui) {
    const bk = B(), lv = L(), d = DD(), { esc, sprite, name, types, ic, b } = ui
    const tp = bk?.type || ((k) => d?.meta?.types?.[k]?.zh || k), allT = lv?.dailyMeta?.types || Object.keys(d?.meta?.types || {})
    const scenes = `<div class="arScenes">${SCENES.map(([k, t, ico, sub]) => bt(`<span>${ic(ico, 16)}<strong>${t}</strong></span><small>${sub}</small>`, 'scene:' + k, 'arScene ' + (state.scene === k ? 'on' : ''))).join('')}</div>`
    const typeChips = (act, activeFn) => `<div class="arTypes">${allT.map((t) => bt(esc(tp(t)), `${act}:${t}`, 'arType ' + (activeFn(t) ? 'on' : ''), `style="--t:${d?.meta?.types?.[t]?.color || '#7953ad'}"`)).join('')}</div>`
    const tierRow = (list, cur, act) => `<div class="tabs arTiers">${list.map((n) => bt(STAGES[n], `${act}:${n}`, cur === n ? 'on' : '')).join('')}</div>`

    if (state.scene === 'hunt') {
      const list = S?.targets?.length ? S.targets : (d?.core?.targets || []).map((t) => ({ id: t.id }))
      const row = list.find((t) => t.id === state.target) || list[0]
      const q = bk?.normalize ? bk.normalize(state.huntQ) : state.huntQ.trim().toLowerCase()
      const picks = list.filter(
        (t) =>
          (state.huntFilter === 'fresh'
            ? t.open && !t.reg
            : state.huntFilter === 'missing'
              ? !t.reg
              : state.huntFilter === 'elite'
                ? t.elite
                : state.huntFilter === 'normal'
                  ? !t.normalDone && !isRoam(t.id)
                  : true) && (!q || !bk?.match || bk.match(bk.get(t.id), q)),
      )
      const drawer = state.huntOpen ? `<div class="arDrawer"><div class="arRow"><div class="tabs">${[['all', '全部 ' + list.length], ...(S?.box ? [['fresh', '可打异色'], ['missing', '未收集'], ['elite', '精英首通'], ['normal', '普通未抓']] : [])].map(([fk, fl]) => bt(fl, 'hfilter:' + fk, state.huntFilter === fk ? 'on' : '')).join('')}</div><label class="lookup arMiniFind">${ic('find', 15)}<input id="arHuntQuery" type="search" value="${esc(state.huntQ)}" placeholder="搜神兽名或编号"></label></div><div class="arBosses">${picks.map((t) => bt(`${sprite(t.id, 38, state.tier === 6)}<div><b>${esc(name(t.id))}</b><small>${types(t.id)}</small></div>`, 'target:' + t.id, 'arBoss ' + (t.id === state.target ? 'on' : ''))).join('') || '<p class="arMuted">无匹配目标</p>'}</div></div>` : ''
      const subText =
        state.tier === 7
          ? row?.normalDone
            ? '✓ 普通已捕获 · 预演'
            : row?.normalReady
              ? '当前可抓普通'
              : row?.normalReason || '普通捕获自选模拟'
          : row?.reg
            ? '✓ 异色已收集'
            : row?.open
              ? '当前可打异色'
              : row?.reason || '自选阵容模拟'
      return `<section class="arCard">${scenes}<div class="arHero">${sprite(state.target, 56, state.tier === 6)}<div><b>${esc(name(state.target))}</b> ${types(state.target)}<small>${esc(subText)}</small></div>${bt((state.huntOpen ? '收起列表' : '换神兽 (' + list.length + ')') + ' ' + ic('down', 13), 'hboss', 'chip arRight')}${b('回神兽表', `fight:${state.target}:${state.tier}`, 'chip')}</div>${tierRow(isRoam(state.target) ? [1, 2, 3, 4, 5, 6] : [7, 1, 2, 3, 4, 5, 6], state.tier, 'tier')}${drawer}</section>`
    }
    if (state.scene === 'weekly') {
      const tabs = `<div class="tabs">${WKINDS.map(([k, l]) => bt(l, 'wkind:' + k, state.weeklyKind === k ? 'on' : '')).join('')}</div>`
      const body = state.weeklyKind === 'mega'
        ? `<div class="arBosses">${MEGAS.map((id) => bt(`${sprite(id, 38, state.weeklyTier === 6)}<div><b>${esc(name(id))}</b><small>${types(id)}</small></div>`, 'wtarget:' + id, 'arBoss ' + (state.weeklyTarget === id ? 'on' : ''))).join('')}</div>${tierRow([7, 1, 2, 3, 4, 5, 6], state.weeklyTier, 'wtier')}`
        : state.weeklyKind === 'trio'
          ? `<small class="arMuted">任选 3 种属性（同时模拟全部 6 种切换顺序）：</small>${typeChips('wtype', (t) => state.weeklyTypes.includes(t))}${tierRow([1, 2, 3, 4, 5, 6], state.weeklyTier, 'wtier')}`
          : state.weeklyKind === 'worldCatch'
            ? `<div class="arHero">${sprite(493, 46)}<div><b>一般系阿尔宙斯 · 初次捕获战</b><small>首领属性随我方阶数光环动态缩放，禁上阵阿尔宙斯与好友卡</small></div></div>`
            : state.weeklyKind === 'shield'
              ? `<div class="arRow"><span class="arLabel">首盾倍率</span><div class="tabs">${[1, 1.5, 2].map((x) => bt(x + '×', 'sboost:' + x, state.shieldBoost === x ? 'on' : '')).join('')}</div></div>`
              : `<small class="arMuted">点选二盾属性（克制该属性的精灵伤害 ×1.5）：</small>${typeChips('stype', (t) => state.shieldType === t)}`
      return `<section class="arCard">${scenes}${tabs}${body}</section>`
    }
    if (state.scene === 'candy') {
      return `<section class="arCard">${scenes}<small class="arMuted">选择工厂属性${S?.candy ? `（今日：${tp(S.candy)}系）` : ''}与检验目标层：</small>${typeChips('ctype', (t) => state.candyType === t)}<div class="arRow"><div class="tabs">${[25, 50, 75, 100, 150, 200].map((s) => bt(s + '层', 'cgoal:' + s, state.candyGoal === s ? 'on' : '')).join('')}</div><div class="arStep">${bt('−5', 'cstep:-5')}<b>第 ${state.candyGoal} 层</b>${bt('+5', 'cstep:5')}</div></div></section>`
    }
    if (state.scene === 'bloc') {
      const bosses = lv?.dailyMeta?.bosses || [143]
      return `<section class="arCard">${scenes}<div class="arBosses">${bosses.map((id) => bt(`${sprite(id, 38)}<div><b>${esc(name(id))}</b><small>${types(id)}</small></div>`, 'bboss:' + id, 'arBoss ' + (state.blocBoss === id ? 'on' : ''))).join('')}</div><div class="arRow"><div class="tabs">${FLAVORS.map(([k, l]) => bt(l, 'bflavor:' + k, state.blocFlavor === k ? 'on' : '')).join('')}</div><small class="arMuted">限时 60 秒 · 最多 4 只</small></div></section>`
    }
    if (state.scene === 'underground') {
      const best = S?.box?.underground?.best || S?.info?.floor || 0
      return `<section class="arCard">${scenes}<div class="arBosses">${Object.keys(lv?.caveNames || {}).map((k) => bt(`<div><b>${esc(bk?.caveName ? bk.caveName(k) : k)}</b>${bk?.caveTags ? bk.caveTags(k) : ''}</div>`, 'cave:' + k, 'arBoss ' + (state.caveTheme === k ? 'on' : ''))).join('')}</div><div class="arRow"><span class="arLabel">起层</span><div class="tabs">${STARTS.map((f) => bt(f + '层' + (S?.box && f > 1 && best < f ? '·预' : ''), 'cstart:' + f, state.fromFloor === f ? 'on' : '')).join('')}</div><div class="arStep">${bt('−10', 'uggoal:-10')}<b>目标 ${state.caveGoal} 层</b>${bt('+10', 'uggoal:10')}</div></div></section>`
    }
    return `<section class="arCard">${scenes}<div class="arBosses">${(d?.chapterRaids || []).map((r) => bt(`${sprite(r.megaId, 38, state.raidShiny)}<div><b>${esc(r.nameZh)}</b><small>第 ${r.chapter} 章</small></div>`, 'rtarget:' + r.megaId, 'arBoss ' + (state.raidTarget === r.megaId ? 'on' : ''))).join('')}</div><div class="tabs">${bt('常规首领', 'rshiny:0', !state.raidShiny ? 'on' : '')}${bt('✦ 异色首领', 'rshiny:1', state.raidShiny ? 'on' : '')}</div></section>`
  }

  function viewBench(S, ui, plans) {
    const lv = L(), bk = B(), d = DD(), { esc, sprite, name, pct, ic } = ui
    const tp = bk?.type || ((k) => d?.meta?.types?.[k]?.zh || k), lim = slotLimit(), team = state.team.slice(0, lim), chk = checkParty(S)
    const shares = state.result?.team?.length === team.length ? globalThis.DuelPlans?.damageShares?.({ team, teamDamage: state.result.teamDamage, damageTotal: state.result.damageTotal }) : null

    const slots = Array.from({ length: lim }, (_, idx) => {
      const m = team[idx], pick = state.activeSlot === idx, tune = state.tuningSlot === idx
      if (!m) return bt(`<i class="arPos">${idx + 1}</i>${ic('plus', 20)}<strong>${pick ? '请点下方精灵' : '添加队员'}</strong><small>${S?.box ? '从我的 Box 选' : '从图鉴选'}</small>`, 'pickSlot:' + idx, 'arSlot arEmpty ' + (pick ? 'picking' : ''))
      const loan = m.source === 'loan', ed = isEdited(m), mvs = lv?.memberMoves ? lv.memberMoves(m) : []
      const bans = mvs.filter((r) => r.effectiveBan).map((r) => lv?.moveNameZh ? lv.moveNameZh(r.key, tp) : r.key)
      const src = loan ? `借 ${m.ownerName || '好友'}` : m.i >= 0 ? `${m.source === 'daycare' ? '寄放' : m.source === 'under' ? '地下' : 'Box'} #${m.i + 1}` : '图鉴预演'
      const surv = state.result?.survival && state.result.team?.length === team.length && state.result.metric === 'win' ? ` · 存 ${Math.round(state.result.survival[idx] * 100)}%` : ''
      return `<article class="arSlot ${loan ? 'isLoan' : ''} ${ed ? 'isEd' : ''} ${pick ? 'picking' : ''} ${tune ? 'tuning' : ''}">
        <div class="arSlotTop"><i class="arPos">${idx + 1}</i><span class="arSrc">${esc(src)}${ed ? '·预演' : ''}</span><span class="arArrows">${idx > 0 ? bt('←', `move:${idx}:-1`) : ''}${idx < team.length - 1 ? bt('→', `move:${idx}:1`) : ''}${bt('✕', `remove:${idx}`)}</span></div>
        ${bt(`${sprite(m.id, 54, m.shiny)}<strong>${m.shiny ? '✦ ' : ''}${esc(name(m.id))}</strong><small>R${m.rank} · Lv.${m.level}${ed ? ` (原R${m.baseRank} Lv.${m.baseLevel})` : ''}</small><span class="arTaste">${esc(tasteText(m, pct))}</span>${bans.length ? `<small class="arBan">禁 ${esc(bans.join('、'))}</small>` : ''}${Number.isFinite(shares?.[idx]) ? `<span class="dgShare">伤害 <b>${shares[idx]}%</b>${surv}<u style="--hit:${shares[idx]}%"></u></span>` : ''}`, `tune:${tune ? -1 : idx}`, 'arSlotBody')}
        <div class="arSlotFoot">${bt(tune ? '收起' : '练度/禁招', `tune:${tune ? -1 : idx}`, tune ? 'on' : '')}${bt(pick ? '取消' : '换人', `pickSlot:${pick ? -1 : idx}`, pick ? 'on' : '')}</div>
      </article>`
    }).join('')

    let tuneHtml = ''
    const tm = state.team[state.tuningSlot]
    if (tm) {
      const i = state.tuningSlot, mvs = lv?.memberMoves ? lv.memberMoves(tm) : [], atkLeft = mvs.filter((r) => r.power > 0 && !r.effectiveBan).length
      tuneHtml = `<div class="arTune">
        <div class="arRow">${sprite(tm.id, 42, tm.shiny)}<div><b>#${i + 1} ${tm.shiny ? '✦ ' : ''}${esc(name(tm.id))} 微调预演</b><small>不改动你的本地存档 · 当前 ${esc(tasteText(tm, pct))}</small></div>${isEdited(tm) ? bt('还原盒内原练度', 'mreset:' + i, 'chip') : ''}${bt(ic('close', 14), 'tune:-1', 'round')}</div>
        <div class="arRow"><span class="arLabel">进阶/等级</span><div class="tabs">${[0, 1, 2, 3, 4, 5].map((r) => bt('R' + r, `mrank:${i}:${r}`, tm.rank === r ? 'on' : '')).join('')}</div><div class="arStep">${bt('−10', `mlvstep:${i}:-10`)}${bt('−1', `mlvstep:${i}:-1`)}<input type="number" min="1" max="100" value="${tm.level}" data-ar-lv="${i}">${bt('+1', `mlvstep:${i}:1`)}${bt('+10', `mlvstep:${i}:10`)}${bt('Lv.100', `mlv:${i}:100`, tm.level === 100 ? 'on' : '')}</div><div class="tabs">${bt('普通', `mshiny:${i}:0`, !tm.shiny ? 'on' : '')}${bt('✦ 异色', `mshiny:${i}:1`, tm.shiny ? 'on' : '')}</div></div>
        <div class="arRow"><span class="arLabel">口味预演</span><div class="tabs">${TASTES.filter(([k]) => k !== '' || tm.i >= 0 || Object.keys(tm.up || {}).length).map(([k, l]) => bt(l, `mtaste:${i}:${k}`, (tm.tastePreset || '') === k ? 'on' : '')).join('')}</div>${STAT[tm.tastePreset] ? `<div class="tabs">${DISLIKES.filter(([dk]) => dk !== tm.tastePreset).map(([dk, dl]) => bt(dl, `mdislike:${i}:${dk}`, (tm.dislike || '') === dk ? 'on' : '')).join('')}</div>` : ''}</div>
        <div class="arMoves"><span class="arLabel">招式开关（点选模拟禁招，至少留 1 个攻击招式）：</span><div class="arMoveGrid">${mvs.map((mv) => bt(`<i class="type" style="--t:${d?.meta?.types?.[mv.type]?.color || '#7953ad'}">${esc(tp(mv.type))}</i><b>${esc(lv?.moveNameZh ? lv.moveNameZh(mv.key, tp) : mv.key)}</b><small>${mv.power || '变化'}</small><em>${mv.effectiveBan ? '已禁' : '启用'}</em>`, `mmove:${i}:${mv.key}`, 'arMove ' + (mv.effectiveBan ? 'banned' : ''), atkLeft <= 1 && mv.power > 0 && !mv.effectiveBan ? 'title="至少保留1个伤害招式"' : '')).join('')}</div></div>
      </div>`
    }

    const savedHtml = state.savedOpen && plans.length ? `<div class="arDrawer"><div class="arSaved">${plans.map((p, pi) => bt(`<div><b>${esc(p.title || '已存队伍')}</b><small>${esc(p.subtitle || '')}</small></div>`, 'loadSaved:' + pi, 'arBoss')).join('')}</div></div>` : ''
    return `<section class="arCard">
      <div class="arRow arBetween"><div><h3>自选出战席 <span class="arBadge ${chk.ok ? 'ok' : 'warn'}">${chk.ok ? `✓ 符合规则 (${team.length}/${lim})` : '⚠ ' + esc(chk.message)}</span></h3><small>导入自你的 Box，可调换顺序、改禁招或预演升阶再测胜率</small></div>
      <div class="arBtns">${state.origin?.scene === state.scene ? bt('↺ 还原带入队', 'restoreOrigin', 'chip') : ''}${bt(S?.box ? '✦ Box 补齐' : '✦ 载入样本', 'autofill', 'chip')}${plans.length ? bt(`队伍夹 (${plans.length})`, 'savedDrawer', 'chip ' + (state.savedOpen ? 'on' : '')) : ''}${team.length ? bt('清空', 'clear', 'bare') : ''}</div></div>
      ${savedHtml}<div class="arBench cols-${lim}">${slots}</div>${tuneHtml}
    </section>`
  }

  function viewReport(S, ui) {
    const { esc, fmt, pct, ic, b, register } = ui, chk = checkParty(S)
    const choices = state.scene === 'underground' ? [100, 250, 500] : [400, 1000, 3000]
    const shield = state.scene === 'weekly' && ['shield', 'second'].includes(state.weeklyKind)
    const bar = `<div class="arRow arBetween">${shield ? '<small class="arMuted">护盾按确定公式计算伤害区间</small>' : `<div class="arBtns"><div class="tabs">${choices.map((n) => bt(fmt(n, 0) + '场', 'runs:' + n, state.runs === n ? 'on' : '')).join('')}</div>${bt('自动换人:' + (state.autoSwitch ? '开' : '关'), 'autoswitch', 'chip ' + (state.autoSwitch ? 'on' : ''))}${bt(state.fixedSeed ? '同种子对照' : '随机新种子', 'seedmode', 'chip ' + (state.fixedSeed ? 'on' : ''))}</div>`}${bt(`${ic('bolt', 16)} ${state.running ? '停止测算' : '开始测算胜率'}`, state.running ? 'stop' : 'run', 'primary arRun', !chk.ok && !state.running ? 'disabled' : '')}</div>`
    if (state.running) return `<section class="arCard">${bar}<div class="waiting" id="arWait"><div class="inline"><strong>正在模拟自选阵容…</strong>${bt('停止', 'stop', 'bare')}</div><progress max="100" value="${state.progress}"></progress><small>${esc(state.progressLabel)}</small></div></section>`
    if (state.error) return `<section class="arCard">${bar}<div class="arAlert">${esc(state.error)}</div></section>`
    if (!state.result) return `<section class="arCard">${bar}</section>`

    const r = state.result, rate = (v) => (globalThis.Duels?.rate ? Duels.rate(v) : pct(v))
    const metrics = r.metric === 'damage'
      ? `<div class="arMetrics"><div class="arMetric main"><small>预计总伤害</small><strong>${fmt(r.damage, 0)}</strong><span>波动 ${fmt(r.low, 0)}–${fmt(r.high, 0)}</span></div><div class="arMetric"><small>站场时长</small><strong>${fmt(r.seconds, 1)}秒</strong><span>倍率 ${r.boost}×</span></div></div>`
      : r.metric === 'climb'
        ? `<div class="arMetrics"><div class="arMetric main"><small>${esc(r.goalLabel)} 到达率</small><strong>${rate(r.value)}</strong><span>${r.wins}/${r.n} 场 · 95% ${pct(r.lo)}–${pct(r.hi)}</span></div><div class="arMetric"><small>平均推进</small><strong>${fmt(r.depth.mean, 1)} ${r.scene === 'bloc' ? '阶' : '层'}</strong><span>最高 ${r.depth.best}</span></div><div class="arMetric"><small>80% 波动范围</small><strong>${r.depth.low}–${r.depth.high}</strong><span>${r.avgMinutes ? '单趟约 ' + Math.round(r.avgMinutes) + ' 分' : r.rewards || ''}</span></div></div>`
        : (() => {
            const cap = r.scene === 'hunt' && (r.tier === 6 || r.tier === 7) && Number.isFinite(r.captureSeconds)
            return `<div class="arMetrics"><div class="arMetric main"><small>模拟胜率</small><strong>${rate(r.value)}</strong><span>${r.wins}/${r.n} 胜 · 95% ${pct(r.lo)}–${pct(r.hi)}</span></div><div class="arMetric"><small>${cap ? '平均捕获用时' : r.paceSeconds ? '平均过关用时' : '平均回合'}</small><strong>${esc(cap ? dur(r.captureSeconds, ui) : r.paceSeconds ? dur(r.paceSeconds, ui) : fmt(r.avgTurns, 1) + ' 回合')}</strong><span>${cap ? `每球 ${dur(r.paceSeconds, ui)} · 单球捕获率 ${rate(r.catchRate)}` : r.avgBattleSeconds ? `单场 ${dur(r.avgBattleSeconds, ui)}` : ''}</span></div><div class="arMetric"><small>${r.wins === 0 ? '平均削血' : '平均回合'}</small><strong>${r.wins === 0 ? pct(r.fraction || 0) : fmt(r.avgTurns, 1)}</strong><span>用时按 ×3 估算，含重试</span></div></div>`
          })()

    let delta = ''
    const base = state.baseline
    if (base?.scene === state.scene && base.report) {
      const br = base.report, same = JSON.stringify(base.team?.map((x) => [x.id, x.rank, x.level, x.ban, x.tastePreset])) === JSON.stringify(state.team.map((x) => [x.id, x.rank, x.level, x.ban, x.tastePreset])) && br.wins === r.wins
      if (same) delta = `<div class="arDelta">基准「<b>${esc(base.label)}</b>」已锁定 · 调整上方阵容再测即可对比胜率与耗时变化</div>`
      else {
        const dp = r.metric === 'damage' ? r.damage - br.damage : (r.value - br.value) * 100
        const tNow = r.captureSeconds ?? r.paceSeconds, tBase = br.captureSeconds ?? br.paceSeconds
        const dt = Number.isFinite(tNow) && Number.isFinite(tBase) ? tBase - tNow : null
        const txt = r.metric === 'damage' ? `伤害 ${dp >= 0 ? '+' : ''}${fmt(dp, 0)}` : `胜率 ${dp >= 0 ? '+' : ''}${fmt(dp, 1)} 个百分点` + (r.metric === 'climb' ? ` · 均层 ${r.depth.mean - br.depth.mean >= 0 ? '+' : ''}${fmt(r.depth.mean - br.depth.mean, 1)}` : dt && Math.abs(dt) >= 0.1 ? ` · 用时${dt > 0 ? '省 ' : '慢 '}${dur(Math.abs(dt), ui)}` : '')
        delta = `<div class="arDelta ${dp > 0.05 || (Math.abs(dp) <= 0.05 && dt > 0.1) ? 'good' : dp < -0.05 ? 'bad' : ''}"><span>较基准「<b>${esc(base.label)}</b>」：<strong>${esc(txt)}</strong></span><span class="arBtns">${bt('切回基准队', 'useBaseline', 'chip')}${bt('设为新基准', 'pinBaseline', 'chip')}</span></div>`
      }
    }
    const orders = r.orders?.length > 1 ? `<div class="arOrders"><span>三相顺序胜率：</span>${r.orders.map((o) => `<span>${o.ids.map((id) => esc(ui.name(id).replace(/^阿尔宙斯[·(]?|\)$/g, ''))).join('→')} <b>${rate(o.value)}</b></span>`).join('')}</div>` : ''
    const sub = r.metric === 'damage' ? `预计伤害 ${fmt(r.damage, 0)}` : `${r.metric === 'climb' ? r.goalLabel + ' ' : '胜率 '}${rate(r.value)} (${r.wins}/${r.n})`
    const ix = register ? register(state.team.slice(0, slotLimit()), '自选试阵 · ' + (r.label || sceneTitle(ui)), sub, r, simOpt(S)) : -1
    return `<section class="arCard">${bar}<div class="arReport"><div class="arRow arBetween"><b>模拟结果 · ${esc(r.label || sceneTitle(ui))}</b><div class="arBtns">${bt('设为对比基准', 'pinBaseline', 'chip')}${ix >= 0 ? b(ic('save', 14) + ' 存队伍夹', 'store:' + ix, 'chip') + b(ic('copy', 14) + ' 复制阵容', 'copy:' + ix, 'chip') : ''}</div></div>${delta}${metrics}${orders}</div></section>`
  }

  function viewPicker(S, ui) {
    const bk = B(), lv = L(), d = DD(), { esc, sprite, name, types, pct, ic, b } = ui
    const tp = bk?.type || ((k) => d?.meta?.types?.[k]?.zh || k), hasBox = !!S?.box && S.members?.length > 0
    const loans = S?.info?.loans || [], canLoan = state.scene === 'hunt' || state.scene === 'underground' || (state.scene === 'weekly' && state.weeklyKind === 'mega')
    if (!hasBox && state.pickerTab !== 'dex') state.pickerTab = 'dex'
    if (!canLoan && state.pickerTab === 'loan') state.pickerTab = hasBox ? 'box' : 'dex'

    const pool = state.pickerTab === 'box' && hasBox ? S.members.map((m, i) => ({ m, i, k: 'box' })).filter((x) => x.m.source === 'box' && !x.m.away)
      : state.pickerTab === 'allbox' && hasBox ? S.members.map((m, i) => ({ m, i, k: 'box' })).filter((x) => x.m.source !== 'loan')
      : state.pickerTab === 'loan' && canLoan ? loans.map((m, li) => ({ m: { ...m, source: 'loan' }, i: -1, li, k: 'loan' }))
      : (d?.dex || []).map((x) => ({ m: { id: x.id, level: 100, rank: 5, shiny: !x.noShiny, shinyBonus: 20, source: 'dex', up: {}, h: '', ban: [] }, i: -1, k: 'dex' }))

    const q = bk?.normalize ? bk.normalize(state.pickerQuery) : state.pickerQuery.trim().toLowerCase()
    const map = new Map((d?.dex || []).map((x) => [x.id, x])), pw = (m) => lv?.powerOf?.(m) || (map.get(m.id)?.bst || 400) * (1 + m.rank * 0.15)
    const list = pool.filter(({ m }) => {
      const sp = map.get(m.id)
      return sp && (!state.pickerShiny || m.shiny) && (!state.pickerType || sp.types?.includes(state.pickerType)) && (!q || !bk?.match || bk.match(sp, q))
    }).sort((a, b) => state.pickerSort === 'id' ? a.m.id - b.m.id : state.pickerSort === 'level' ? b.m.rank - a.m.rank || b.m.level - a.m.level : pw(b.m) - pw(a.m))

    const lim = slotLimit(), team = state.team.slice(0, lim), slot = state.activeSlot >= 0 && state.activeSlot < lim ? state.activeSlot : team.length < lim ? team.length : -1, opt = simOpt(S)
    const cards = list.slice(0, state.pickerLimit).map(({ m, i, li, k }) => {
      const inAt = k === 'box' ? team.findIndex((x) => x.i === i) : k === 'loan' ? team.findIndex((x) => x.source === 'loan' && x.id === m.id && x.ownerName === (m.ownerName || m.name || '')) : team.findIndex((x) => x.i < 0 && x.source !== 'loan' && x.id === m.id)
      let warn = ''
      if (inAt < 0 && slot >= 0 && lv?.checkTrialParty) {
        const next = slot < team.length ? team.with(slot, cloneMember({ ...m, i }, S)) : [...team, cloneMember({ ...m, i }, S)]
        const c = lv.checkTrialParty(state.scene, opt, next, S?.box || null)
        if (!c.ok) warn = { LEGEND_LIMIT: '传说限1', MEGA_LIMIT: '超级限1', DUPLICATE_FAMILY: '同族', LOAN_LIMIT: '借卡限1' }[c.code] || '受限'
      }
      const act = k === 'box' ? `pickBox:${i}` : k === 'loan' ? `pickLoan:${li}` : `pickDex:${m.id}`
      const sub = k === 'loan' ? `借 ${m.ownerName || m.name || '好友'} · R${m.rank} Lv.${m.level}` : k === 'dex' ? `R5 · Lv.100 · #${map.get(m.id)?.num || m.id}` : `#${i + 1} · R${m.rank} Lv.${m.level}`
      return bt(`${inAt >= 0 ? `<em class="arIn">#${inAt + 1}</em>` : warn ? `<em class="arWarn">${warn}</em>` : ''}${sprite(m.id, 44, m.shiny)}<div class="arPickInfo"><strong>${m.shiny ? '✦ ' : ''}${esc(name(m.id))}</strong><small>${esc(sub)}</small><span>${k !== 'dex' ? esc(tasteText(m, pct)) : types(m.id)}</span></div>`, act, `arPick ${inAt >= 0 ? 'inTeam' : ''} ${warn ? 'conflict' : ''}`)
    }).join('')

    const allT = lv?.dailyMeta?.types || Object.keys(d?.meta?.types || {})
    return `<section class="arCard">
      <div class="arRow arBetween"><div><h3>${state.activeSlot >= 0 ? `正在替换第 ${state.activeSlot + 1} 号位` : '从我的 Box 选人入阵'}</h3><small>${hasBox ? '保留盒内真实等级、进阶、异色加成、口味与禁招' : '同步 Box 后可直接导入个人精灵'}</small></div>${!hasBox ? b('同步 Box', 'sync', 'primary') : ''}</div>
      <div class="tabs">${hasBox ? bt(`我的 Box 在盒 (${S.members.filter((m) => m.source === 'box' && !m.away).length})`, 'ptab:box', state.pickerTab === 'box' ? 'on' : '') + bt(`全部自有 (${S.members.filter((m) => m.source !== 'loan').length})`, 'ptab:allbox', state.pickerTab === 'allbox' ? 'on' : '') : ''}${hasBox && canLoan && loans.length ? bt(`好友支援 (${loans.length})`, 'ptab:loan', state.pickerTab === 'loan' ? 'on' : '') : ''}${bt('全图鉴满练模板', 'ptab:dex', state.pickerTab === 'dex' ? 'on' : '')}</div>
      <div class="arRow"><label class="lookup arSearch">${ic('find', 16)}<input id="arPickerQuery" type="search" autocomplete="off" value="${esc(state.pickerQuery)}" placeholder="搜 Box 精灵、属性、招式或编号"></label><div class="tabs">${bt('战力', 'psort:power', state.pickerSort === 'power' ? 'on' : '')}${bt('阶数', 'psort:level', state.pickerSort === 'level' ? 'on' : '')}${bt('编号', 'psort:id', state.pickerSort === 'id' ? 'on' : '')}${state.pickerTab !== 'dex' ? bt('✦ 异色', 'pshiny', state.pickerShiny ? 'on' : '') : ''}</div></div>
      <div class="arTypes">${bt('全部', 'ptype:', 'arType ' + (!state.pickerType ? 'on' : ''), 'style="--t:#7953ad"')}${allT.map((t) => bt(esc(tp(t)), 'ptype:' + t, 'arType ' + (state.pickerType === t ? 'on' : ''), `style="--t:${d?.meta?.types?.[t]?.color || '#7953ad'}"`)).join('')}</div>
      <div class="arPicks">${cards || '<p class="arMuted">无匹配精灵</p>'}</div>
      ${list.length > state.pickerLimit ? `<div class="arMore">${bt(`展开更多（剩 ${list.length - state.pickerLimit} 只）`, 'pmore', 'chip')}</div>` : ''}
    </section>`
  }

  function place(cand, matchFn, ui) {
    const lim = slotLimit(), team = state.team.slice(0, lim), ex = team.findIndex(matchFn)
    if (ex >= 0) {
      if (state.activeSlot >= 0 && state.activeSlot !== ex && state.activeSlot < team.length) [team[state.activeSlot], team[ex]] = [team[ex], team[state.activeSlot]]
      else { team.splice(ex, 1); if (state.tuningSlot === ex) state.tuningSlot = -1 }
      state.activeSlot = -1; state.team = team; clearRes(); return
    }
    if (state.activeSlot >= 0 && state.activeSlot < lim) {
      if (state.activeSlot < team.length) team[state.activeSlot] = cand; else team.push(cand)
      state.activeSlot = -1
    } else if (team.length < lim) team.push(cand)
    else { ui?.flash?.(`最多上阵 ${lim} 只，请先点某槽位「换人」或移除成员`); return }
    state.team = team; clearRes()
  }

  function page(S, ui, plans = []) {
    lastUi = ui; ensureDefaults(S)
    return `<div class="page arPage" id="arRoot">${viewTarget(S, ui)}${viewBench(S, ui, plans)}${viewReport(S, ui)}${viewPicker(S, ui)}</div>`
  }

  function refresh(S) {
    const host = document.querySelector('#arRoot')
    if (!host || !lastUi) return
    const actId = document.activeElement?.id, pos = actId ? document.activeElement.selectionStart : null, top = host.scrollTop
    host.outerHTML = page(S, lastUi, B()?.read?.('lineups', []) || [])
    const next = document.querySelector('#arRoot')
    if (next) next.scrollTop = top
    const inp = actId && document.getElementById(actId)
    if (inp) { inp.focus({ preventScroll: true }); try { if (pos != null) inp.setSelectionRange(pos, pos) } catch {} }
  }

  function handleInput(t, S) {
    if (t.id === 'arPickerQuery') { state.pickerQuery = t.value; state.pickerLimit = 36; refresh(S); return true }
    if (t.id === 'arHuntQuery') { state.huntQ = t.value; refresh(S); return true }
    if (t.dataset?.arLv != null && state.team[+t.dataset.arLv]) { state.team[+t.dataset.arLv].level = Math.max(1, Math.min(100, Math.round(+t.value || 1))); clearRes(); return true }
    return false
  }

  function act(code, S, ui, plans = []) {
    lastUi = ui || lastUi
    const [, cmd, a, v] = code.split(':'), n = Number(a)
    if (cmd === 'scene' && SCENES.some(([k]) => k === a) && state.scene !== a) {
      state.scene = a; state.activeSlot = state.tuningSlot = -1; state.baseline = null; clearRes()
      if (state.team.length > slotLimit(a)) state.team = state.team.slice(0, slotLimit(a))
      if (!state.team.length) autoFill(S)
      state.runs = a === 'underground' ? 250 : a === 'candy' || a === 'bloc' ? 400 : 1000
    } else if (cmd === 'hboss') state.huntOpen = !state.huntOpen
    else if (cmd === 'hfilter') state.huntFilter = a || 'all'
    else if (cmd === 'target') {
      state.target = n
      if (state.tier === 7 && isRoam(n)) state.tier = 1
      state.huntOpen = false
      state.baseline = null
      clearRes()
    }
    else if (cmd === 'tier') { state.tier = n; state.baseline = null; clearRes() }
    else if (cmd === 'wkind') { state.weeklyKind = a; state.baseline = null; clearRes() }
    else if (cmd === 'wtarget') { state.weeklyTarget = n; state.baseline = null; clearRes() }
    else if (cmd === 'wtier') { state.weeklyTier = n; state.baseline = null; clearRes() }
    else if (cmd === 'wtype') { state.weeklyTypes = state.weeklyTypes.includes(a) ? (state.weeklyTypes.length > 1 ? state.weeklyTypes.filter((x) => x !== a) : state.weeklyTypes) : [...state.weeklyTypes.slice(-2), a]; state.baseline = null; clearRes() }
    else if (cmd === 'sboost') { state.shieldBoost = +a || 1; clearRes() }
    else if (cmd === 'stype') { state.shieldType = a; clearRes() }
    else if (cmd === 'ctype') { state.candyType = a; state.baseline = null; clearRes() }
    else if (cmd === 'cgoal') { state.candyGoal = Math.max(5, Math.min(1000, n)); clearRes() }
    else if (cmd === 'cstep') { state.candyGoal = Math.max(5, Math.min(1000, state.candyGoal + n)); clearRes() }
    else if (cmd === 'bboss') { state.blocBoss = n; state.baseline = null; clearRes() }
    else if (cmd === 'bflavor') { state.blocFlavor = a; state.baseline = null; clearRes() }
    else if (cmd === 'cave') { state.caveTheme = a; state.baseline = null; clearRes() }
    else if (cmd === 'cstart') { state.fromFloor = n; if (state.caveGoal < n + 10) state.caveGoal = Math.min(300, n + 25); state.baseline = null; clearRes() }
    else if (cmd === 'uggoal') { state.caveGoal = Math.max(state.fromFloor, Math.min(300, state.caveGoal + n)); clearRes() }
    else if (cmd === 'rtarget') { state.raidTarget = n; state.baseline = null; clearRes() }
    else if (cmd === 'rshiny') { state.raidShiny = a === '1'; clearRes() }
    else if (cmd === 'pickSlot') state.activeSlot = state.activeSlot === n ? -1 : n
    else if (cmd === 'tune') state.tuningSlot = state.tuningSlot === n ? -1 : n
    else if (cmd === 'move') { const to = n + +v; if (n >= 0 && to >= 0 && n < state.team.length && to < state.team.length) { ;[state.team[n], state.team[to]] = [state.team[to], state.team[n]]; if (state.tuningSlot === n) state.tuningSlot = to; else if (state.tuningSlot === to) state.tuningSlot = n; clearRes() } }
    else if (cmd === 'remove' && state.team[n]) { state.team.splice(n, 1); if (state.tuningSlot === n) state.tuningSlot = -1; else if (state.tuningSlot > n) state.tuningSlot--; state.activeSlot = -1; clearRes() }
    else if (cmd === 'clear') { state.team = []; state.activeSlot = state.tuningSlot = -1; clearRes() }
    else if (cmd === 'autofill') { const msg = autoFill(S); clearRes(); if (msg) ui?.flash?.(msg) }
    else if (cmd === 'restoreOrigin' && state.origin?.team?.length) { state.team = state.origin.team.map((m) => cp(m)); state.activeSlot = state.tuningSlot = -1; clearRes(); ui?.flash?.('已还原带入阵容') }
    else if (cmd === 'savedDrawer') state.savedOpen = !state.savedOpen
    else if (cmd === 'loadSaved' && plans[n]) { state.savedOpen = false; importLineup(plans[n], S); return }
    else if (cmd === 'mrank' && state.team[n]) { state.team[n].rank = Math.max(0, Math.min(5, +v || 0)); clearRes() }
    else if (cmd === 'mlv' && state.team[n]) { state.team[n].level = Math.max(1, Math.min(100, +v || 100)); clearRes() }
    else if (cmd === 'mlvstep' && state.team[n]) { state.team[n].level = Math.max(1, Math.min(100, state.team[n].level + +v)); clearRes() }
    else if (cmd === 'mshiny' && state.team[n]) { state.team[n].shiny = v === '1'; clearRes() }
    else if (cmd === 'mtaste' && state.team[n]) { state.team[n].tastePreset = v || ''; if (state.team[n].dislike === v) state.team[n].dislike = ''; clearRes() }
    else if (cmd === 'mdislike' && state.team[n]) { state.team[n].dislike = v || ''; clearRes() }
    else if (cmd === 'mmove' && state.team[n] && v) {
      const m = state.team[n], rows = L()?.memberMoves?.(m) || [], cur = new Set(m.ban || [])
      if (cur.has(v)) cur.delete(v)
      else {
        const row = rows.find((r) => r.key === v), rem = rows.filter((r) => r.key !== v && r.power > 0 && !cur.has(r.key))
        if (row?.power > 0 && !rem.length) { ui?.flash?.('至少需保留 1 个伤害招式'); return }
        cur.add(v)
      }
      m.ban = [...cur]; clearRes()
    } else if (cmd === 'mreset' && state.team[n]?.i >= 0 && S?.members?.[state.team[n].i]) { const i = state.team[n].i; state.team[n] = cloneMember({ ...S.members[i], i }, S); clearRes() }
    else if (cmd === 'runs') state.runs = Math.max(20, Math.min(10000, n))
    else if (cmd === 'autoswitch') { state.autoSwitch = !state.autoSwitch; clearRes() }
    else if (cmd === 'seedmode') { state.fixedSeed = !state.fixedSeed; if (state.fixedSeed) state.seed = 713451 }
    else if (cmd === 'run') { runSim(S, false); return }
    else if (cmd === 'stop') stop()
    else if (cmd === 'pinBaseline' && state.result) { state.baseline = { label: '锁定基准', scene: state.scene, report: cp(state.result), team: state.team.map((m) => cp(m)) }; ui?.flash?.('已设为对比基准') }
    else if (cmd === 'useBaseline' && state.baseline?.team?.length) { state.team = state.baseline.team.map((m) => cp(m)); state.result = cp(state.baseline.report); state.tuningSlot = state.activeSlot = -1 }
    else if (cmd === 'ptab') { state.pickerTab = a; state.pickerLimit = 36 }
    else if (cmd === 'ptype') { state.pickerType = a || ''; state.pickerLimit = 36 }
    else if (cmd === 'psort') state.pickerSort = a || 'power'
    else if (cmd === 'pshiny') { state.pickerShiny = !state.pickerShiny; state.pickerLimit = 36 }
    else if (cmd === 'pmore') state.pickerLimit += 48
    else if (cmd === 'pickBox' && S?.members?.[n]) place(cloneMember({ ...S.members[n], i: n }, S), (x) => x.i === n, ui)
    else if (cmd === 'pickLoan' && S?.info?.loans?.[n]) { const l = S.info.loans[n], ow = String(l.ownerName || l.name || ''); place(cloneMember({ ...l, source: 'loan', ownerName: ow }, S), (x) => x.source === 'loan' && x.id === l.id && x.ownerName === ow, ui) }
    else if (cmd === 'pickDex' && B()?.get?.(n)) place(cloneMember({ id: n, level: 100, rank: 5, shiny: !B().get(n).noShiny, shinyBonus: 20, source: 'dex' }, S), (x) => x.i < 0 && x.source !== 'loan' && x.id === n, ui)
    else return
    refresh(S)
  }

  globalThis.Arena = { state, page, act, importLineup, handleInput, stop }
})()
