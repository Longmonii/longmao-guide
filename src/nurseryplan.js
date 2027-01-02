'use strict'
;(function nurseryModule() {
  const duration = (value) => {
    const n = Math.max(0, Math.ceil(value))
    if (!Number.isFinite(n)) return '—'
    return (n >= 60 ? Math.floor(n / 60) + '小时' : '') + (n % 60 || !n ? (n % 60) + '分' : '')
  }
  const fmtHours = (h) => {
    if (!Number.isFinite(h)) return '—'
    if (h <= 0) return '已满级'
    if (h < 1) return Math.max(5, Math.round(h * 60)) + ' 分钟'
    return (h < 10 ? Book.fmt(h, 1) : Math.round(h).toLocaleString('zh-CN')) + ' 小时'
  }
  const lift = (n) => (n > 0 ? '+' : '') + Book.fmt(n, 0) + '%'
  const eggRate = (p) => Book.pct(p, p >= 0.01 ? 2 : 3)
  const unlockName = { support: '第 2 辅助位', eggs: '孵化槽', slots: '寄放位' }

  let cachedScores = null
  function buildScores() {
    if (cachedScores) return cachedScores
    const map = new Map()
    if (typeof HandbookRatings !== 'undefined' && HandbookRatings?.formScore && typeof D !== 'undefined' && D?.dex) {
      for (const m of D.dex) {
        const raw = HandbookRatings.formScore(m.id)?.scores?.overall
        if (!Number.isFinite(raw)) continue
        const g = HandbookRatings.grade(raw, 'overall')
        if (g > (map.get(m.id) || 0)) map.set(m.id, g)
        if (m.num && g > (map.get(m.num) || 0)) map.set(m.num, g)
      }
    }
    cachedScores = map
    return map
  }

  // Fallback reference templates when the visitor has not synced a Box yet.
  const defaultFleets = [
    { key: 'water', helperId: 226, types: ['water', 'ice', 'flying'], label: '水 · 冰 · 飞行', maxBoost: 160 },
    { key: 'fire', helperId: 322, types: ['fire', 'rock', 'ground'], label: '火 · 岩石 · 地面', maxBoost: 160 },
    { key: 'fighting', helperId: 307, types: ['fighting', 'psychic', 'steel'], label: '格斗 · 超能力 · 钢', maxBoost: 160 },
    { key: 'fairy', helperId: 36, types: ['fairy', 'normal', 'dragon'], label: '妖精 · 一般 · 龙', maxBoost: 160 },
    { key: 'grass', helperId: 682, types: ['grass', 'bug', 'poison'], label: '草 · 虫 · 毒', maxBoost: 160 },
    { key: 'ghost', helperId: 200, types: ['ghost', 'dark', 'electric'], label: '幽灵 · 恶 · 电', maxBoost: 160 },
    { key: 'all', helperId: 531, types: [], label: '全属性通用', maxBoost: 100 },
  ]

  function normalizePen(p) {
    if (!p) return null
    if (p.layer !== undefined) return p
    const idx = (p.active || []).findIndex((m) => m.id === 132 && !m.shiny)
    if (idx < 0) return { ...p, layer: null }
    const active = p.active.slice()
    const [ditto] = active.splice(idx, 1)
    return { ...p, layer: { ...ditto, until: null }, active }
  }

  function mount(root, S, { esc, sprite, ic, types, eggId }) {
    if (!root) return
    const { fmt, pct, name } = Book
    const now = S.info?.tick || Date.now()
    const realPen = normalizePen(S.info?.nursery || null)
    const hasBox = !!S.box?.mons?.length
    const virtualPen =
      realPen ||
      (hasBox
        ? {
            level: 8,
            slots: 4,
            support: 2,
            eggs: 4,
            pts: 44000,
            next: null,
            lack: 0,
            active: [],
            trainees: [],
            occupied: 0,
            berries: [0, 0, 0, 2],
            noEgg: [],
          }
        : null)
    const scores = buildScores()
    const advice = hasBox
      ? NurseryAdvice.plan({
          box: S.box,
          info: realPen ? S.info : { ...(S.info || {}), nursery: virtualPen },
          now,
          dex: D.dex,
          scores,
        })
      : {
          eggs: [],
          xp: [],
          currentXp: [],
          traineeStatus: [],
          xpFleets: [],
          farmPlans: NurseryAdvice.plan({
            box: { mons: [{ id: 25, level: 50, rank: 0, source: 'box' }] },
            info: {
              nursery: {
                level: 8,
                slots: 4,
                support: 2,
                eggs: 4,
                pts: 44000,
                active: [],
                trainees: [],
                occupied: 0,
                berries: [0, 0, 0, 0],
              },
            },
            now,
            dex: D.dex,
          }).farmPlans,
          freeRiders: [],
          notes: [],
        }

    const { eggs = [], xp = [], traineeStatus = [], xpFleets = [], farmPlans = [], freeRiders = [], notes = [] } = advice
    const mons = S.box?.mons || []
    const free = mons.filter((m, i) => {
      const flags = S.info?.seq?.[i]
      return (
        m.source === 'box' &&
        !(flags?.otherSide ?? m.away) &&
        !flags?.team &&
        !flags?.deployed &&
        !flags?.last
      )
    })
    const available = [...(realPen?.layer ? [realPen.layer] : []), ...(realPen?.active || []), ...free]
    const bestDitto = available
      .filter((m) => m.id === 132)
      .sort((a, b) => Number(!!b.shiny) - Number(!!a.shiny) || (b.rank || 0) - (a.rank || 0))[0]
    const bestNurse = available
      .filter((m) => [113, 440, 242].includes(m.id))
      .sort((a, b) => (b.rank || 0) - (a.rank || 0))[0]

    const state = {
      tab: 'eggs',
      egg: 0,
      efilter: 'all',
      esearch: '',
      emore: false,
      xp: 0,
      fleet: 0,
      calcParent: 1,
      calcDitto: bestDitto ? (bestDitto.shiny ? bestDitto.rank || 0 : -1) : 5,
      calcSecond: bestNurse ? bestNurse.rank || 0 : 5,
      calcBerry: 2,
      hgroup: '全部',
      hrank: 5,
      hmine: false,
      hsearch: '',
    }
    if (eggId) {
      const idx = eggs.findIndex((m) => m.id === eggId)
      if (idx >= 0) {
        state.tab = 'eggs'
        state.egg = idx
      }
    }

    const petName = (m) => (m.shiny ? '异色' : '') + esc(name(m.id))
    const slotTag = (m) => (Number.isInteger(m?.i) ? ` #${m.i + 1}` : '')
    const rankLv = (m) => `R${m.rank ?? 0}` + (m.level ? ` · Lv.${m.level}` : '')
    const remaining = (m) => (m.until > now ? '锁 ' + duration((m.until - now) / 60000) : '可换')
    const typePill = (key) => {
      const info = D.meta?.types?.[key]
      return info ? `<i class="type" style="--t:${info.color}">${esc(info.zh)}</i>` : ''
    }
    const unitCard = (m, role, sub = '', size = 44, extraClass = '') => {
      if (!m)
        return `<div class="npSlotCard is-empty ${extraClass}"><span class="npRole">${esc(role)}</span><b>空位 / 待准备</b><small>${esc(sub)}</small></div>`
      return `<div class="npSlotCard ${extraClass}">
        <div class="npSlotHead"><span class="npRole">${esc(role)}</span>${m.until > now ? `<em class="npLockTag">${remaining(m)}</em>` : ''}</div>
        <div class="npUnit">${sprite(m.id, size, !!m.shiny)}<div>
          <b>${m.shiny ? '<span class="npStar">✦</span>' : ''}${esc(name(m.id))}</b>
          <small>${rankLv(m)}${slotTag(m)}${sub ? ' · ' + esc(sub) : ''}</small>
        </div></div>
      </div>`
    }

    function renderStatus() {
      if (!realPen) {
        return `<section class="npBanner">
          <div class="npBannerText">
            <strong>${hasBox ? '当前为精简 Box 预览（按满级槽位推演）' : '同步存档后自动带入你的保育屋阵容'}</strong>
            <small>下方可直接查看孵异色、三系冲级、挂机配方与 64 种辅助数值。</small>
          </div>
          <div class="npBannerBtns">
            <button type="button" class="primary" data-do="sync">${ic('sync', 16)} 同步 Box</button>
            <button type="button" class="chip" data-do="file">导入存档</button>
          </div>
        </section>`
      }
      const p = realPen
      const berries = p.berries?.[3] ?? 0
      const full = p.occupied >= p.eggs
      const shortcut = p.next
        ? `差 ${fmt(p.lack)} 分开${unlockName[p.unlock]}（约 ${Math.ceil(p.lack / 250)} 蛋）`
        : ''
      const audinoTip =
        Array.isArray(p.audino) && p.audino[0] > 0 && p.audino[0] < 25
          ? `差不多娃娃石 ${p.audino[0]}/25 蛋`
          : ''
      const shinyDittoActive = p.active.some((m) => m.id === 132)
      const hasDitto = !!(p.layer || shinyDittoActive)
      const alerts = [
        p.waiting ? `赠蛋待入槽 ${p.waiting} 颗` : '',
        full ? '孵化槽已满' : '',
        !hasDitto ? '未放百变怪（不产蛋）' : '',
        p.queued ? `已预喂靛莓果 ${p.queued} 颗` : '',
        p.layRemaining != null ? (p.layRemaining > 0 ? `距产蛋 ${duration(p.layRemaining)}` : '产蛋已就绪') : '',
        audinoTip,
      ].filter(Boolean)

      const alertChips = alerts.map((a) => `<span class="npAlertTag">${esc(a)}</span>`).join('')
      const midStatus = p.next
        ? `<div class="npProgress"><progress max="${p.next}" value="${p.pts || 0}"></progress><div class="npStatusMeta"><small>${esc(shortcut)}</small>${alertChips}</div></div>`
        : `<div class="npStatusMeta"><span class="npOkPill">槽位全开</span>${alertChips}</div>`

      const supSlots = [0, 1]
        .map((idx) => {
          const m = p.active[idx]
          if (m) {
            const eff = Live.supportEffect(m.id, m.rank, m.shiny, p.active[1 - idx]?.id) || ''
            return `<div class="npMiniChip is-sup">${sprite(m.id, 34, m.shiny)}<div><b><i>辅助 ${idx + 1}</i>${petName(m)} R${m.rank}</b><small>${esc(eff)} · ${remaining(m)}</small></div></div>`
          }
          if (idx >= p.support) return `<div class="npMiniChip is-idle"><small>辅助 ${idx + 1} · 2,500 分解锁</small></div>`
          return `<div class="npMiniChip is-idle"><small>辅助 ${idx + 1} · 空置</small></div>`
        })
        .join('')

      const laySlot = p.layer
        ? `<div class="npMiniChip is-lay">${sprite(p.layer.id, 34, p.layer.shiny)}<div><b><i>生蛋位</i>${petName(p.layer)} R${p.layer.rank}</b><small>0 占槽产蛋 · 可换</small></div></div>`
        : shinyDittoActive
          ? `<div class="npMiniChip is-idle"><small>生蛋位 · 异色百变怪已在岗</small></div>`
          : `<div class="npMiniChip is-idle"><small>生蛋位 · 可放普通百变怪(0占槽)</small></div>`

      const traineeSlots = [0, 1, 2, 3]
        .map((idx) => {
          const m = p.trainees[idx]
          if (m) {
            return `<div class="npMiniChip">${sprite(m.id, 34, m.shiny)}<div><b><i>寄放 ${idx + 1}</i>${petName(m)}</b><small>R${m.rank} · Lv.${m.level}</small></div></div>`
          }
          if (idx >= p.slots) return `<div class="npMiniChip is-idle"><small>寄放 ${idx + 1} · 未解锁</small></div>`
          return `<div class="npMiniChip is-idle"><small>寄放 ${idx + 1} · 空置</small></div>`
        })
        .join('')

      return `<section class="npBlock npStatusBar">
        <div class="npStatusHead">
          <div class="npLvBadge"><b>Lv.${p.level}</b><span>${fmt(p.pts)} 分</span></div>
          ${midStatus}
          <div class="npNums">
            <div><small>寄放</small><b>${p.trainees.length}<span>/${p.slots}</span></b></div>
            <div><small>辅助</small><b>${Math.min(p.active.length, p.support)}<span>/${p.support}</span></b></div>
            <div><small>孵化</small><b class="${full ? 'is-warn' : ''}">${p.occupied ?? '—'}<span>/${p.eggs}</span></b></div>
            <div><small>靛莓果</small><b class="is-berry">${fmt(berries)}<span>颗</span></b></div>
          </div>
        </div>
        ${p.migration ? `<p class="npHint">${esc(p.migration)}</p>` : ''}
        <div class="npDutyGrid">
          <div class="npDutySup">${supSlots}${laySlot}</div>
          <div class="npDutyTrain">${traineeSlots}</div>
        </div>
        ${p.active.length ? '<small class="npHint">锁定时间按同步时刻计算。取回辅助会中断效果，正在搜寻的产物进度会清零。</small>' : ''}
      </section>`
    }

    function renderGoalTabs() {
      const topFleet = xpFleets[0]
      const tabs = [
        ['eggs', 'shine', '孵异色 · 生蛋', eggs.length ? `${eggs.length} 个待补目标` : '配队与闪率试算'],
        ['xp', 'bolt', '极速冲级 · 系别', topFleet?.boost ? `最高 +${topFleet.boost}%（×${fmt(5 * (1 + topFleet.boost / 100), 1)}）` : '6 组三系专精'],
        ['farm', 'gem', '挂机刷资源', '糖果 · 树果 · 晶洞 · 心愿'],
        ['helpers', 'dex', '64 辅助图鉴', 'R0–R5 数值与搭档'],
      ]
      return `<nav class="npGoalNav" aria-label="培育屋四大目标">${tabs
        .map(
          ([k, icon, label, sub]) =>
            `<button type="button" data-np-tab="${k}" aria-pressed="${state.tab === k}">
              <span class="npGoalIcon">${ic(icon, 19)}</span>
              <span><b>${label}</b><small>${esc(sub)}</small></span>
            </button>`,
        )
        .join('')}</nav>`
    }

    function previewMount() {
      const host = root.querySelector('.npPreview')
      if (!host || !window.SnapshotTools) return
      const template = document.createElement('template')
      template.innerHTML = SnapshotTools.panel('eggs')
      const box = template.content.querySelector('[data-tool-root]')
      if (!box) return
      host.replaceChildren(box)
      SnapshotTools.mount(previewMount)
      const run = host.querySelector('[data-run-snapshot]')
      if (run) run.textContent = '预览当前存档蛋槽与后续批次'
    }

    function renderEggCalc() {
      const liftDitto = state.calcSecond === -2 && state.calcDitto >= 0
      const liftNurse = state.calcSecond === -3 && state.calcDitto < 0
      const boost = liftDitto || liftNurse
      const nurseRank = liftNurse ? 5 : state.calcSecond >= 0 ? state.calcSecond : -1
      const berries = state.calcBerry
      const r = Live.nurseryEggs({
        shiny: !!state.calcParent,
        ditto: state.calcDitto,
        nurse: nurseRank,
        berries,
        victini: boost,
      })
      const per100 = 100 * r.expected
      const avgBatches = r.expected > 0 ? 1 / r.expected : null
      const pillGroup = (key, opts) =>
        `<div class="npTabs">${opts
          .map(
            ([val, text]) =>
              `<button type="button" data-np-${key.toLowerCase()}="${val}" aria-pressed="${state[key] === val}">${text}</button>`,
          )
          .join('')}</div>`
      const partnerOpts =
        state.calcDitto >= 0
          ? [
              [5, '护士 R5 (20%)'],
              [3, '护士 R3 (16%)'],
              [-2, '比克提尼 (+1阶)'],
              [-1, '不带'],
            ]
          : [
              [5, '护士 R5 (20%)'],
              [3, '护士 R3 (16%)'],
              [-3, '护士R5+比克 (25%)'],
              [-1, '不带'],
            ]
      return `<div class="npCalcGrid">
        <div><small class="npLabel">1. 亲本</small>${pillGroup('calcParent', [
          [1, '✦ 异色 1/16'],
          [0, '普通 1/512'],
        ])}</div>
        <div><small class="npLabel">2. 百变怪</small>${pillGroup('calcDitto', [
          [-1, '普通 0占槽'],
          [0, '✦R0'],
          [3, '✦R3'],
          [4, '✦R4'],
          [5, '✦R5 ×1.25'],
        ])}</div>
        <div><small class="npLabel">3. 辅助搭档</small>${pillGroup('calcSecond', partnerOpts)}</div>
        <div><small class="npLabel">4. 预投靛莓果</small>${pillGroup('calcBerry', [
          [0, '不喂 ×1'],
          [1, '喂 1 颗 ×2'],
          [2, '喂 2 颗（双蛋翻倍）'],
        ])}</div>
      </div>
      <div class="npMetrics is-calc">
        <div><small>首颗异色率</small><b>${pct(r.prob, r.prob >= 0.01 ? 2 : 3)}</b></div>
        <div><small>双蛋 & 第二颗</small><b>${r.twins ? r.twins + '% · ' + pct(r.second, r.second >= 0.01 ? 2 : 3) : '无双蛋'}</b></div>
        <div><small>百批期望出闪</small><b>${fmt(per100, 2)} 只</b></div>
        <div><small>平均出闪批次</small><b>${avgBatches ? '约 ' + fmt(avgBatches, 1) + ' 批 · ' + duration(r.min) + '孵' : '—'}</b></div>
      </div>
      <small class="npHint">参考：异色百变怪 R5 + 护士 R5 + 2 颗果效率最高（百批 18.75 闪）；普通亲本不建议喂靛莓果。</small>`
    }

    function renderEggChoices() {
      if (!eggs.length) return ''
      const counts = {
        all: eggs.length,
        noWild: eggs.filter((e) => e.noWild).length,
        meta: eggs.filter((e) => (e.bestGrade || 0) >= 80).length,
        multi: eggs.filter((e) => (e.missingCount || e.missing?.length || 1) >= 2).length,
        shinyParent: eggs.filter((e) => e.parent?.shiny).length,
      }
      const norm = (s) =>
        String(s ?? '')
          .trim()
          .toLowerCase()
          .replace(/[\s#]/g, '')
      const q = norm(state.esearch).replace(/^0+(?=\d)/, '')
      const filtered = eggs.flatMap((row, i) => {
        if (state.efilter === 'noWild' && !row.noWild) return []
        if (state.efilter === 'meta' && !((row.bestGrade || 0) >= 80)) return []
        if (state.efilter === 'multi' && !((row.missingCount || row.missing?.length || 1) >= 2)) return []
        if (state.efilter === 'shinyParent' && !row.parent?.shiny) return []
        const hit = (id) => id && (norm(name(id)).includes(q) || String(id).includes(q))
        if (q && !hit(row.id) && !hit(row.target) && !hit(row.parent?.id) && !hit(row.bestFormId)) return []
        return [i]
      })
      const filters = [
        ['all', '推荐优先 ' + counts.all],
        ...(counts.noWild ? [['noWild', '野外无刷点 ' + counts.noWild]] : []),
        ...(counts.meta ? [['meta', '实战主力 ' + counts.meta]] : []),
        ...(counts.multi ? [['multi', '一蛋多补 ' + counts.multi]] : []),
        ...(counts.shinyParent && counts.shinyParent < counts.all
          ? [['shinyParent', '异色亲本 ' + counts.shinyParent]]
          : []),
      ]
      const shown = filtered.slice(0, state.emore ? filtered.length : 8)
      return `<div class="npFilterBar">
        <div class="npTabs">${filters
          .map(
            ([k, label]) =>
              `<button type="button" data-np-efilter="${k}" aria-pressed="${state.efilter === k}">${label}</button>`,
          )
          .join('')}</div>
        <label class="npSearch">${ic('find', 15)}<input type="search" data-np-input="esearch" value="${esc(state.esearch)}" placeholder="搜目标或亲本" aria-label="搜孵蛋目标"></label>
      </div>
      <div class="npTargetGrid">${
        shown
          .map((i) => {
            const r = eggs[i]
            const badges = (r.tags || []).slice(0, 2)
            return `<button type="button" class="npTargetBtn" data-np-egg="${i}" aria-pressed="${state.egg === i}">
              ${sprite(r.id, 48, true)}
              <div class="npTargetText">
                <b>${esc(name(r.id))}${r.target && r.target !== r.id ? ' → ' + esc(name(r.target)) : ''}</b>
                <div class="npTagRow">
                  <span class="npTag ${r.parent.shiny ? 'is-pink' : ''}">${r.parent.shiny ? '异色亲本 ' : '普通亲本 '}${eggRate(r.rate)}</span>
                  ${badges.map((t) => `<span class="npTag ${t.includes('无刷点') ? 'is-amber' : t.includes('主力') || t.includes('实战') ? 'is-violet' : 'is-mint'}">${esc(t)}</span>`).join('')}
                </div>
              </div>
            </button>`
          })
          .join('') || '<small class="npEmpty">没有匹配该筛选的孵蛋目标</small>'
      }</div>
      ${
        filtered.length > 8
          ? `<button class="npToggle" data-np-emore type="button" aria-expanded="${state.emore}">${state.emore ? '收起其余目标' : '展开其余 ' + (filtered.length - 8) + ' 个目标'} ${ic('down', 15)}</button>`
          : ''
      }`
    }

    function renderEggBlueprint() {
      if (!eggs.length) {
        const tplDitto = bestDitto || { id: 132, rank: 5, shiny: true }
        return `<section class="npBlock npBlueprint">
          <div class="npTitle"><h3>${ic('shine', 18)} 生蛋标准部署</h3><span class="npPill">固定 4 小时 / 批</span></div>
          <div class="npSlotGrid">
            ${unitCard(tplDitto, tplDitto.shiny ? '辅助位 1 · 产蛋' : '生蛋位 · 0占槽', bestDitto ? (bestDitto.shiny ? '异色加成 ×' + Live.nurseryRanks.ditto[bestDitto.rank || 0] : '专属位产蛋 ×1') : '异色 R5 闪率 ×1.25')}
            ${unitCard(bestNurse || { id: 242, rank: 5 }, tplDitto.shiny ? '辅助位 2 · 搭档' : '辅助位 1 · 搭档', 'R5 缩至 3.5h 孵 · 20% 双蛋')}
            <div class="npSlotCard is-focus"><div class="npSlotHead"><span class="npRole">寄放位 1 · 唯一亲本</span></div>
              <div class="npUnit">${sprite(130, 44, true)}<div><b>只放 1 只异色亲本</b><small>100% 定向产蛋 · 混放会平分概率</small></div></div></div>
            <div class="npSlotCard is-bonus"><div class="npSlotHead"><span class="npRole">寄放位 2–4 · 蹭经验位</span></div>
              <div class="npUnit">${sprite(382, 44)}<div><b>留空或放神兽 / 幻兽</b><small>神兽不生蛋，蹭经验不抢产蛋率</small></div></div></div>
          </div>
          ${notes.length ? `<div class="npInstruction"><strong class="npHold">提示</strong><span>${esc(notes.join('；'))}</span></div>` : ''}
        </section>`
      }
      const item = eggs[state.egg] || eggs[0]
      const { parent, helpers, rate, minutes, twins, second, id, target, action, ready, tags = [], batches } = item
      const fruit = item.berries ?? Number(!!item.berry)
      const h1 = helpers[0] || null
      const h2 = helpers[1] || null
      const h3 = helpers[2] || null
      const dedicated = h1 && h1.id === 132 && !h1.shiny
      const partnerCard = h2 && h3
        ? `<div class="npSlotCard is-sup">
            <div class="npSlotHead"><span class="npRole">辅助位 1–2 · 双搭档</span></div>
            <div class="npRiderFaces">${sprite(h2.id, 38, !!h2.shiny)}${sprite(h3.id, 38, !!h3.shiny)}
              <div><b>${esc(name(h2.id))} ＋ ${esc(name(h3.id))}</b><small>${Math.round(twins * 100)}% 双蛋 · ${duration(minutes)}孵</small></div>
            </div>
          </div>`
        : h2
          ? unitCard(
              h2,
              dedicated ? '辅助位 1 · 提速增产' : '辅助位 2 · 提速增产',
              h2.id === 494 ? '百变怪 +1 阶' : `${Math.round(twins * 100)}% 双蛋 · ${duration(minutes)}孵`,
              44,
              'is-sup',
            )
          : unitCard(
              null,
              dedicated ? '辅助位 1' : '辅助位 2',
              !dedicated && (virtualPen?.support || 1) < 2 ? '2,500 分解锁' : '放吉利蛋/幸福蛋出双蛋',
            )
      const riderHtml = freeRiders.length
        ? `<div class="npSlotCard is-bonus">
            <div class="npSlotHead"><span class="npRole">寄放位 2–${Math.min(4, (virtualPen?.slots || 4))} · 神兽蹭经验</span></div>
            <div class="npRiderFaces">${freeRiders.map((m) => sprite(m.id, 36, m.shiny)).join('')}
              <div><b>可放 ${freeRiders.map((m) => esc(name(m.id))).join('、')}</b><small>神兽不生蛋，不抢亲本概率</small></div>
            </div>
          </div>`
        : `<div class="npSlotCard is-bonus"><div class="npSlotHead"><span class="npRole">寄放位 2–4 · 勿混放普通宠</span></div>
            <b>留空或放未满级神兽</b><small>混放可生蛋精灵会分摊目标产蛋率</small></div>`

      return `<section class="npBlock npBlueprint">
        <div class="npHeroHead">
          <div>
            <div class="npKicker">${ic('shine', 15)} ${state.egg === 0 ? '推荐优先孵育' : '已选生蛋方案'}</div>
            <h2>异色${esc(name(id))}${target && target !== id ? ` <small>→ 进化补 ${esc(name(target))}</small>` : ''}</h2>
            <div class="npTagRow">
              ${Book.get(id) ? types(id) : ''}
              ${tags.map((t) => `<span class="npTag ${t.includes('无刷点') ? 'is-amber' : 'is-violet'}">${esc(t)}</span>`).join('')}
            </div>
          </div>
          <div class="npHeroSprite">${sprite(id, 80, true)}</div>
        </div>
        <div class="npSlotGrid">
          ${unitCard(h1, dedicated ? '生蛋位 · 0占槽' : '辅助位 1 · 开启生蛋', h1?.shiny ? '闪率 ×' + Live.nurseryRanks.ditto[h1.rank || 0] : '专属位产蛋 ×1', 44, 'is-sup')}
          ${partnerCard}
          ${unitCard(parent, '寄放位 1 · 唯一亲本', parent.shiny ? '100% 定向 · 异色 1/16' : '100% 定向 · 普通 1/512', 44, 'is-focus')}
          ${riderHtml}
        </div>
        <div class="npMetrics">
          <div><small>首颗异色率</small><b class="is-pink">${eggRate(rate)}</b></div>
          <div><small>双蛋 & 第二颗</small><b>${twins > 0 ? Book.pct(twins, 0) + ' · ' + eggRate(second) : '无双蛋'}</b></div>
          <div><small>平均出闪预期</small><b>${batches ? `约 ${fmt(batches, 1)} 批（${fmtHours(batches * 4)}）` : '—'}</b></div>
          <div><small>树果 & 耗时</small><b>${parent.shiny && fruit ? `喂 ${fruit} 颗靛莓果` : '不喂果'} · 4h产/${duration(minutes)}孵</b></div>
        </div>
        <div class="npInstruction"><strong class="${ready ? '' : 'npHold'}">${ready ? '直接部署' : '前置准备'}</strong><span>${esc(action)}</span></div>
      </section>`
    }

    function renderEggsTab() {
      const topShiny = eggs.find((e) => e.parent?.shiny)
      const sameRateHint = topShiny
        ? `同色亲本闪率相同（${eggRate(topShiny.rate)}），按「野外无刷点 → 高分主力 → 一蛋多补」排序`
        : '异色亲本基础闪率高 32 倍，优先孵野外无刷点或高分进化链'
      return `<div class="npStack">
        <div id="npEggHero">${renderEggBlueprint()}</div>
        ${
          eggs.length
            ? `<section class="npBlock"><div class="npTitle"><h3>${ic('star', 17)} 优先孵谁？</h3><small>${esc(sameRateHint)}</small></div>
              <div id="npEggList">${renderEggChoices()}</div></section>`
            : ''
        }
        ${realPen ? `<section class="npBlock npEggView"><div class="npTitle"><h3>${ic('timer', 17)} 当前蛋槽预览</h3><small>按存档亲本与辅助推算</small></div><div class="npPreview" data-snap="eggs"></div></section>` : ''}
        <section class="npBlock"><div class="npTitle"><h3>${ic('find', 17)} 生蛋概率试算</h3><small>闪率 = 亲本(1/16 或 1/512) × 靛莓果(×2) × 异色百变怪(×1.05～1.30)</small></div>
          <div id="npCalcHost">${renderEggCalc()}</div></section>
      </div>`
    }

    function renderXpFleetDetail() {
      const list = xpFleets.length ? xpFleets : defaultFleets
      const fleet = list[Math.min(state.fleet, list.length - 1)] || list[0]
      const h1 = fleet.helpers?.[0] || { id: fleet.helperId, rank: 5 }
      const h2 = fleet.helpers?.[1] || ((virtualPen?.support || 2) > 1 ? { id: 151, rank: 5 } : null)
      const activeBoost = fleet.helpers?.length ? fleet.boost : fleet.maxBoost
      const normalMult = 1 + activeBoost / 100
      const shinyMult = 5 * normalMult
      const trainees = fleet.trainees || []
      const slotCount = Math.max(1, Math.min(4, virtualPen?.slots || 4))

      return `<div class="npFleetDetail">
        <div class="npFleetBanner">
          <div>
            <div class="npKicker">${ic('bolt', 15)} ${esc(fleet.label)}冲级阵容</div>
            <h4>普通 ×${fmt(normalMult, 2)} 倍 · 同族异色代练 <span class="is-pink">×${fmt(shinyMult, 1)} 倍</span>（+${activeBoost}%）</h4>
            <small>${fleet.helpers?.length ? esc(fleet.action) : `满配参考：${esc(name(fleet.helperId))} R5 ＋ 梦幻（+${fleet.maxBoost}%）`}</small>
          </div>
          <div class="npTypePills">${(fleet.types || []).slice(0, 6).map(typePill).join('')}</div>
        </div>
        <div class="npSlotGrid is-two">
          ${unitCard(h1, '辅助位 1 · 专精核心', fleet.helpers?.length ? '已从 Box 选出' : 'R5 提供 +' + (fleet.key === 'all' ? 50 : 80) + '%', 42, 'is-sup')}
          ${
            h2
              ? unitCard(
                  h2,
                  '辅助位 2 · 翻倍搭档',
                  h2.id === 151 ? '复制专精 ×2' : h2.id === 494 ? '专精 +1 阶' : '叠加经验加成',
                  42,
                  'is-sup',
                )
              : unitCard(null, '辅助位 2', '2,500 分解锁后放梦幻翻倍')
          }
        </div>
        <div class="npSlotGrid">
          ${
            trainees.length
              ? Array.from({ length: 4 }, (_, idx) => {
                  const row = trainees[idx]
                  if (!row) {
                    return `<div class="npSlotCard is-empty"><span class="npRole">寄放位 ${idx + 1}</span><b>${idx < slotCount ? '空位' : '未解锁'}</b><small>${idx < slotCount ? '可放对应系未满级精灵' : '升级保育屋解锁'}</small></div>`
                  }
                  const dep = row.deposit,
                    tar = row.target
                  const note = row.isProxy
                    ? `代练 ${name(tar.id)} Lv.${tar.level}`
                    : `Lv.${tar.level} → 100`
                  return `<div class="npSlotCard ${row.isProxy ? 'is-proxy' : 'is-focus'}">
                    <div class="npSlotHead">
                      <span class="npRole">寄放位 ${idx + 1}${row.isProxy ? ' · ✦代练' : ''}</span>
                      ${row.grade >= 75 ? `<em class="npGradeTag">${fmt(row.grade, 0)}分</em>` : ''}
                    </div>
                    <div class="npUnit">${sprite(dep.id, 42, !!dep.shiny)}<div>
                      <b>${dep.shiny ? '<span class="npStar">✦</span>' : ''}${esc(name(dep.id))}${slotTag(dep)}</b>
                      <small>${esc(note)} · <b>×${fmt(row.mult || normalMult, 1)}</b> · 约 ${fmtHours(row.hours)}</small>
                    </div></div>
                  </div>`
                }).join('')
              : `<div class="npSlotCard is-empty npSpanFull"><span class="npRole">寄放位 1–4</span>
                  <b>${hasBox ? '该系精灵均已满 100 级' : '放入最多 4 只对应属性精灵（或同族异色代练）'}</b>
                  <small>R0 满级约 ${fmtHours(Live.nurseryHours({ level: 1, rank: 0, mult: normalMult }))} · 异色代练 R5 满级约 ${fmtHours(Live.nurseryHours({ level: 1, rank: 5, mult: shinyMult }))}</small></div>`
          }
        </div>
      </div>`
    }

    function renderXpTab() {
      const rulesStrip = `<div class="npRuleStrip">
        <div><strong>三系专精 ＋ 梦幻</strong><small>R5 专精 +80%，配梦幻复制达 <b>+160%（×2.6）</b>，比差不多娃娃快 30%。</small></div>
        <div><strong>同族异色 5 倍代练</strong><small>经验全进化链共享；寄放同族异色（满级亦可），包里主力享 <b>×5～×13</b> 倍速。</small></div>
        <div><strong>同族单留防平分</strong><small>每升 1 阶经验需求 ×1.5；同族包里只留 1 只未满级，避免经验被平分。</small></div>
      </div>`

      const bestSwap = xp[state.xp] || xp[0] || null
      const currentSection =
        realPen && realPen.trainees.length
          ? `<section class="npBlock">
              <div class="npTitle">
                <h3>${ic('grow', 17)} 当前寄放阵容诊断</h3>
                ${
                  bestSwap
                    ? `<strong>平均加成 ${lift(advice.currentXp.reduce((a, b) => a + b, 0) / advice.currentXp.length)} → ${lift(bestSwap.average)}</strong>`
                    : '<small>当前辅助已是现有最高加成</small>'
                }
              </div>
              ${
                xp.length > 1
                  ? `<div class="npTeams">${xp
                      .slice(0, 3)
                      .map(
                        (row, i) => `<button type="button" data-np-xp="${i}" aria-pressed="${state.xp === i}">
                          <span class="npFaces">${row.helpers.map((m) => sprite(m.id, 38, m.shiny)).join('')}</span>
                          <span><b>${row.helpers.map(petName).join(' ＋ ')}</b><small>${row.ready ? '可立即换上' : '等锁定期'}</small></span>
                          <strong>${lift(row.average)}</strong>
                        </button>`,
                      )
                      .join('')}</div>`
                  : ''
              }
              ${
                bestSwap
                  ? `<div class="npInstruction"><strong class="${bestSwap.ready ? '' : 'npHold'}">${bestSwap.ready ? '一键提速' : '等待解锁'}</strong><span>${esc(bestSwap.action)}</span></div>`
                  : ''
              }
              <div class="npDiagGrid">${traineeStatus
                .map((st, idx) => {
                  const chosenBoost = bestSwap ? bestSwap.bySlot[idx] : st.beforeBoost
                  const chosenMult = (st.trainee.shiny ? 5 : 1) * (1 + chosenBoost / 100)
                  const helperHrs = st.hoursHelper ?? st.hoursAfter
                  return `<div class="npDiagCard">
                    <div class="npUnit">${sprite(st.trainee.id, 42, st.trainee.shiny)}<div>
                      <b>${petName(st.trainee)} <small>R${st.trainee.rank} · Lv.${st.trainee.level}</small></b>
                      <small>经验倍率 <b>×${fmt(st.beforeMult, 2)}${chosenMult > st.beforeMult ? ' → ×' + fmt(chosenMult, 2) : ''}</b> · ${
                        st.familyMaxed
                          ? '全族已满 100 级'
                          : `满级约 ${fmtHours(st.hoursBefore)}${helperHrs < st.hoursBefore ? ' → ' + fmtHours(helperHrs) : ''}`
                      }</small>
                    </div></div>
                    ${
                      st.shinyProxy && !st.familyMaxed
                        ? `<div class="npTipBadge is-pink">✦ 换包里 ${petName(st.shinyProxy)}${slotTag(st.shinyProxy)} 进槽代练 → 直飙 ×${fmt(st.bestMult, 1)} 倍（约 ${fmtHours(st.hoursAfter)} 满级）</div>`
                        : st.splitCount > 1
                          ? `<div class="npTipBadge is-amber">包里同族有 ${st.splitCount} 只未满级正在平分经验（÷${st.splitCount}）</div>`
                          : st.familyMaxed
                            ? `<div class="npTipBadge">该进化链无未满级成员，仅在需生蛋时保留</div>`
                            : ''
                    }
                  </div>`
                })
                .join('')}</div>
            </section>`
          : ''

      const list = xpFleets.length ? xpFleets : defaultFleets
      const fleetButtons = list
        .map((f, i) => {
          const boost = f.helpers?.length ? f.boost : f.maxBoost
          const count = f.trainees?.length || 0
          return `<button type="button" class="npFleetBtn" data-np-fleet="${i}" aria-pressed="${state.fleet === i}">
            ${sprite(f.helperId, 44)}
            <div>
              <b>${esc(f.label)}</b>
              <small>${esc(name(f.helperId))}＋梦幻 · ${f.helpers?.length ? `当前 +${boost}%` : `满配 +${f.maxBoost}%`}${hasBox ? ` · ${count} 只待练` : ''}</small>
            </div>
          </button>`
        })
        .join('')

      return `<div class="npStack">
        ${rulesStrip}
        ${currentSection}
        <section class="npBlock">
          <div class="npTitle"><h3>${ic('bolt', 17)} 三系专精车队配人</h3><small>选系别查看 2 辅助 ＋ 4 寄放摆法</small></div>
          <div class="npFleetTabs" id="npFleetTabs">${fleetButtons}</div>
          <div id="npFleetHost">${renderXpFleetDetail()}</div>
        </section>
      </div>`
    }

    function renderFarmTab() {
      return `<div class="npStack">
        <section class="npBlock">
          <div class="npTitle"><h3>${ic('gem', 18)} 挂机刷资源配方</h3><small>不孵蛋时按需切换；4 个寄放位照常获得基础经验</small></div>
          <div class="npFarmGrid">${farmPlans
            .map((plan) => {
              const pair =
                plan.helpers?.length > 0
                  ? plan.helpers
                  : plan.templateIds.map((id) => ({ id, rank: 5, template: true }))
              return `<article class="npFarmCard ${plan.owned ? 'is-owned' : ''}">
                <div class="npFarmHead">
                  <div>
                    <span class="npTag ${plan.owned ? 'is-mint' : 'is-violet'}">${esc(plan.badge)}</span>
                    <h4>${esc(plan.title)}</h4>
                  </div>
                  ${hasBox ? `<em class="npReadyBadge ${plan.owned && plan.ready ? 'is-go' : ''}">${!plan.owned ? '缺核心' : plan.noSlot ? (plan.ready ? '今日可领' : '今日已领') : plan.ready ? '可直上' : '等解锁'}</em>` : ''}
                </div>
                <div class="npFarmSlots ${pair.length === 1 ? 'is-single' : ''}">
                  ${pair
                    .map(
                      (m, idx) => `<div class="npFarmUnit ${m.template ? 'is-tpl' : ''}">
                        ${sprite(m.id, 42, !!m.shiny)}
                        <div><b><i>${plan.noSlot ? '全位置生效' : '辅助 ' + (idx + 1)}</i>${m.shiny ? '✦' : ''}${esc(name(m.id))}</b>
                        <small>${m.template ? '推荐 R5' : `R${m.rank ?? 0}${slotTag(m)}`}</small></div>
                      </div>`,
                    )
                    .join('')}
                </div>
                <div class="npFarmStats">
                  <div><small>配方</small><b>${esc(plan.templateText)}</b></div>
                  <div><small>${hasBox ? '当前产出' : '满配产出'}</small><b class="is-accent">${esc(hasBox ? plan.currentText : plan.ceilingText)}</b></div>
                  ${hasBox ? `<div><small>满配上限</small><span>${esc(plan.ceilingText)}</span></div>` : ''}
                </div>
                <small class="npFarmTip">${esc(plan.tip)}</small>
                ${hasBox ? `<div class="npFarmAction">${esc(plan.action)}</div>` : ''}
              </article>`
            })
            .join('')}</div>
        </section>
      </div>`
    }

    function renderHelpersList() {
      const ownedById = new Map()
      for (const m of mons) {
        if (m.source === 'loan') continue
        if (!ownedById.has(m.id)) ownedById.set(m.id, [])
        ownedById.get(m.id).push(m)
      }
      const q = state.hsearch.trim().toLowerCase()
      const rows = Live.supportRoster.filter((row) => {
        if (state.hgroup !== '全部' && row.group !== state.hgroup) return false
        const held = ownedById.get(row.id) || []
        if (state.hmine && !held.length) return false
        if (!q) return true
        const eff = (Live.supportEffect(row.id, state.hrank, false) || '') + ' ' + (Live.supportEffect(row.id, state.hrank, true) || '')
        const tZh = (Live.nurseryTypes[row.id] || []).map((k) => D.meta?.types?.[k]?.zh || '').join(' ')
        return (
          name(row.id).toLowerCase().includes(q) ||
          String(row.id).includes(q) ||
          eff.toLowerCase().includes(q) ||
          tZh.includes(q)
        )
      })
      if (!rows.length) return '<p class="npEmpty">没有匹配的辅助精灵，换个分类或关键词试试。</p>'
      return `<div class="npHelperGrid">${rows
        .map((row) => {
          const held = ownedById.get(row.id) || []
          const bestNormal = Math.max(-1, ...held.filter((m) => !m.shiny).map((m) => m.rank || 0))
          const bestShiny = Math.max(-1, ...held.filter((m) => m.shiny).map((m) => m.rank || 0))
          const effNormal = Live.supportEffect(row.id, state.hrank, false) || ''
          const effShiny = Live.supportEffect(row.id, state.hrank, true) || ''
          const partner = Live.supportPartner ? Live.supportPartner(row.id) : null
          const spTypes = Live.nurseryTypes[row.id] || []
          const heldText = [bestShiny >= 0 ? `✦R${bestShiny}` : '', bestNormal >= 0 ? `普R${bestNormal}` : '']
            .filter(Boolean)
            .join(' · ')
          return `<div class="npHelperCard ${held.length ? 'is-owned' : ''} ${row.id === 132 ? 'is-ditto' : ''}">
            <div class="npHelperTop">
              ${sprite(row.id, 44, bestShiny >= 0 || row.id === 132)}
              <div>
                <b>${esc(name(row.id))} <small>#${row.id}</small></b>
                <div class="npTagRow">
                  <span class="npTag">${esc(row.group)}</span>
                  ${spTypes.map(typePill).join('')}
                  ${hasBox ? `<span class="npTag ${held.length ? 'is-mint' : ''}">${heldText || '未持有'}</span>` : ''}
                </div>
              </div>
            </div>
            <div class="npHelperEff">
              <b>R${state.hrank}：${esc(effNormal)}</b>
              ${row.id === 132 ? `<b class="is-pink">✦ 异色 R${state.hrank}：${esc(effShiny)}</b>` : ''}
            </div>
            ${
              partner
                ? `<div class="npPartnerRow">
                    ${partner.canCopy ? '<span class="npMiniTag is-violet">梦幻 ×2</span>' : ''}
                    ${partner.canLift === true ? '<span class="npMiniTag is-mint">比克提尼 +1阶</span>' : partner.canLift === 'shiny' ? '<span class="npMiniTag is-pink">仅异色可配比克提尼</span>' : ''}
                    <small>${esc(partner.note)}</small>
                  </div>`
                : ''
            }
          </div>`
        })
        .join('')}</div>`
    }

    function renderHelpersTab() {
      const groups = [
        ['全部', '全部 64'],
        ['经验', '经验 7'],
        ['孵蛋', '孵蛋 12'],
        ['产出', '产出 18'],
        ['树果', '树果 21'],
        ['特殊', '特殊 6'],
      ]
      return `<div class="npStack">
        <div class="npRuleStrip">
          <div><strong>✦ 异色与锁定</strong><small>仅<b>异色百变怪</b>加闪率（普通走 0 占槽位）；异色百变怪、护士、提升出生等级的辅助、比克提尼和蒂安希锁 <b>4h</b>。</small></div>
          <div><strong>梦幻 (#151) 复制</strong><small>经验、糖果、晶洞、树果、金币 ×2；不可配百变怪、护士、时拉比。</small></div>
          <div><strong>比克提尼 (#494) 升阶</strong><small>经验、产出、树果、护士、异色百变怪 +1 阶（含 R5→R6）。</small></div>
        </div>
        <section class="npBlock">
          <div class="npFilterBar">
            <div class="npTabs">${groups
              .map(
                ([g, label]) =>
                  `<button type="button" data-np-hgroup="${g}" aria-pressed="${state.hgroup === g}">${label}</button>`,
              )
              .join('')}</div>
            <div class="npTabs">${[0, 1, 2, 3, 4, 5]
              .map(
                (r) =>
                  `<button type="button" data-np-hrank="${r}" aria-pressed="${state.hrank === r}">R${r}</button>`,
              )
              .join('')}</div>
            ${
              hasBox
                ? `<button type="button" class="npMineBtn" data-np-hmine aria-pressed="${state.hmine}">仅看我有</button>`
                : ''
            }
            <label class="npSearch">${ic('find', 15)}<input type="search" data-np-input="hsearch" value="${esc(state.hsearch)}" placeholder="搜精灵、属性或产物" aria-label="搜辅助"></label>
          </div>
          <div id="npHelperHost">${renderHelpersList()}</div>
        </section>
      </div>`
    }

    function renderActiveTab() {
      if (state.tab === 'xp') return renderXpTab()
      if (state.tab === 'farm') return renderFarmTab()
      if (state.tab === 'helpers') return renderHelpersTab()
      return renderEggsTab()
    }

    function drawAll() {
      root.innerHTML = `<div class="npPage">
        ${renderStatus()}
        ${renderGoalTabs()}
        <div id="npTabBody">${renderActiveTab()}</div>
      </div>`
      if (state.tab === 'eggs' && realPen) previewMount()
    }

    drawAll()

    root.oninput = (e) => {
      const input = e.target.closest('[data-np-input]')
      if (!input) return
      const key = input.getAttribute('data-np-input')
      state[key] = input.value
      if (key === 'esearch') {
        state.emore = false
        const host = root.querySelector('#npEggList')
        if (host) {
          host.innerHTML = renderEggChoices()
          const next = host.querySelector('[data-np-input="esearch"]')
          if (next) {
            next.focus({ preventScroll: true })
            next.setSelectionRange(state.esearch.length, state.esearch.length)
          }
        }
      } else if (key === 'hsearch') {
        const host = root.querySelector('#npHelperHost')
        if (host) host.innerHTML = renderHelpersList()
      }
    }

    root.onclick = (e) => {
      const button = e.target.closest('button')
      if (!button) return
      if (button.hasAttribute('data-np-tab')) {
        const nextTab = button.getAttribute('data-np-tab')
        if (state.tab === nextTab) return
        state.tab = nextTab
        root.querySelectorAll('[data-np-tab]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b.getAttribute('data-np-tab') === state.tab)),
        )
        root.querySelector('#npTabBody').innerHTML = renderActiveTab()
        if (state.tab === 'eggs' && realPen) previewMount()
        return
      }
      if (button.hasAttribute('data-np-egg')) {
        state.egg = +button.getAttribute('data-np-egg')
        const hero = root.querySelector('#npEggHero')
        if (hero) hero.innerHTML = renderEggBlueprint()
        root.querySelectorAll('[data-np-egg]').forEach((b) =>
          b.setAttribute('aria-pressed', String(+b.getAttribute('data-np-egg') === state.egg)),
        )
        return
      }
      if (button.hasAttribute('data-np-efilter')) {
        state.efilter = button.getAttribute('data-np-efilter')
        state.emore = false
        const host = root.querySelector('#npEggList')
        if (host) host.innerHTML = renderEggChoices()
        return
      }
      if (button.hasAttribute('data-np-emore')) {
        state.emore = !state.emore
        const host = root.querySelector('#npEggList')
        if (host) host.innerHTML = renderEggChoices()
        return
      }
      if (button.hasAttribute('data-np-xp')) {
        state.xp = +button.getAttribute('data-np-xp')
        root.querySelector('#npTabBody').innerHTML = renderXpTab()
        return
      }
      if (button.hasAttribute('data-np-fleet')) {
        state.fleet = +button.getAttribute('data-np-fleet')
        root.querySelectorAll('[data-np-fleet]').forEach((b) =>
          b.setAttribute('aria-pressed', String(+b.getAttribute('data-np-fleet') === state.fleet)),
        )
        const host = root.querySelector('#npFleetHost')
        if (host) host.innerHTML = renderXpFleetDetail()
        return
      }
      for (const calcKey of ['calcParent', 'calcDitto', 'calcSecond', 'calcBerry']) {
        if (button.hasAttribute('data-np-' + calcKey.toLowerCase())) {
          state[calcKey] = +button.getAttribute('data-np-' + calcKey.toLowerCase())
          if (state.calcDitto < 0 && state.calcSecond === -2) state.calcSecond = -3
          if (state.calcDitto >= 0 && state.calcSecond === -3) state.calcSecond = -2
          const host = root.querySelector('#npCalcHost')
          if (host) host.innerHTML = renderEggCalc()
          return
        }
      }
      if (button.hasAttribute('data-np-hgroup')) {
        state.hgroup = button.getAttribute('data-np-hgroup')
        root.querySelectorAll('[data-np-hgroup]').forEach((b) =>
          b.setAttribute('aria-pressed', String(b.getAttribute('data-np-hgroup') === state.hgroup)),
        )
        const host = root.querySelector('#npHelperHost')
        if (host) host.innerHTML = renderHelpersList()
        return
      }
      if (button.hasAttribute('data-np-hrank')) {
        state.hrank = +button.getAttribute('data-np-hrank')
        root.querySelectorAll('[data-np-hrank]').forEach((b) =>
          b.setAttribute('aria-pressed', String(+b.getAttribute('data-np-hrank') === state.hrank)),
        )
        const host = root.querySelector('#npHelperHost')
        if (host) host.innerHTML = renderHelpersList()
        return
      }
      if (button.hasAttribute('data-np-hmine')) {
        state.hmine = !state.hmine
        button.setAttribute('aria-pressed', String(state.hmine))
        const host = root.querySelector('#npHelperHost')
        if (host) host.innerHTML = renderHelpersList()
      }
    }
  }

  window.NurseryPlan = Object.freeze({ mount })
})()
