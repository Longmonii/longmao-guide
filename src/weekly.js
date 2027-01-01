'use strict'
;(() => {
  const stageNames = { shield: '第一面盾', worldCatch: '普通捕获', second: '第二面盾', trio: '精英与异色' }
  const stamps = { 7: '初次捕获', 1: '精英 Ⅰ', 2: '精英 Ⅱ', 3: '精英 Ⅲ', 4: '精英 Ⅳ', 5: '精英 Ⅴ', 6: '异色' }
  const kinds = { arceus: '阿尔宙斯', mega: '传说超级团体战', tower: '对战塔' }
  const STAT_ZH = { atk: '物攻', def: '物防', spa: '特攻', spd: '特防', spe: '速度', hp: '体力' }
  function flavorChips(m, pct, esc) {
    const ups = Object.entries(m?.up || {}).filter(([k, v]) => STAT_ZH[k] && v > 0)
    if (ups.length || (m?.h && STAT_ZH[m.h])) {
      const chips = ups.map(([k, v]) => {
        const bonus = typeof Live !== 'undefined' && Live.bonus ? Live.bonus(v) : Math.min(0.2, (v / 25) * 0.2)
        return `<span class="wkUp">${STAT_ZH[k]} +${pct(bonus)}</span>`
      })
      if (m?.h && STAT_ZH[m.h]) chips.push(`<span class="wkDown">${STAT_ZH[m.h]} −20%</span>`)
      return `<div class="wkTaste">${chips.join('')}</div>`
    }
    const raw = Book?.taste?.(m)
    return `<div class="wkTaste">${raw ? `<span class="wkNeutral">${esc(raw)}</span>` : '<span class="wkNeutral">口味未定</span>'}</div>`
  }
  function billView(bill, hasChanges, esc, changes, ui) {
    const used = bill ? Book?.cost?.(bill.used) || '' : ''
    const missing = bill && !bill.affordable ? Book?.cost?.(bill.missing) || '库存待确认' : ''
    const feed =
      bill?.training?.length && globalThis.DuelPlans?.feeding
        ? DuelPlans.feeding(bill, changes, { esc, fmt: ui.fmt, name: ui.name })
        : ''
    if (!hasChanges) {
      return '<div class="wkBill wkBillFree"><span>无需材料</span><b>仅调整上阵成员或站位即可生效</b></div>'
    }
    if (!bill) {
      return '<div class="wkBill"><div><span>材料核算</span><b>同步完整库存后可自动核对糖果与宝石缺口</b></div></div>'
    }
    return `<div class="wkBill"><div><span>需要消耗</span><b>${esc(used || '无需消耗库存')}</b></div>${
      missing ? `<div class="wkLack"><span>当前还缺</span><b>${esc(missing)}</b></div>` : ''
    }</div>${feed}`
  }
  const time = (ms) =>
    ms
      ? new Date(ms).toLocaleString('zh-CN', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
        })
      : '待确认'
  const weekday = ms => new Date(ms).toLocaleDateString('zh-CN', { weekday: 'short' })
  const opening = ms => weekday(ms) + '开启 · ' + time(ms)
  const overall = (id) => {
    const score = Rankings.score(id)?.score
    return Number.isFinite(score) ? Book.fmt(HandbookRatings.grade(score), 1) : '—'
  }
  const allTypes = () => Object.keys(WeeklyConfig.arceusForms)
  function initial(view) {
    const a = view.arceus,
      m = view.mega
    const ids = m.activeIds.length ? m.activeIds : m.previewIds
    const target =
      m.targets.find((x) => x.id === m.selected && ids.includes(x.id)) ||
      m.targets.find((x) => ids.includes(x.id) && x.owned && x.tier) ||
      m.targets.find((x) => ids.includes(x.id)) ||
      m.targets[0]
    let stage = 'shield'
    if (a.phase === 'capture') {
      if (!(a.normalCaught || a.fullForms)) stage = 'worldCatch'
      else stage = a.secondFallAt ? 'trio' : 'second'
    }
    return {
      kind: m.open ? 'mega' : 'arceus',
      target: target.id,
      megaTier: target.tier || 6,
      stage,
      tier: a.tier >= 1 && a.tier <= 6 ? a.tier : 1,
      types: a.types?.slice() || [],
      type: a.type || '',
    }
  }
  function options(view, s) {
    if (s.kind === 'mega') return { kind: 'mega', target: s.target, tier: s.megaTier }
    const a = view.arceus
    if (s.stage === 'worldCatch') return { kind: 'worldCatch', target: 493, tier: 7 }
    if (s.stage === 'trio')
      return { kind: 'trio', target: 493, tier: s.tier, types: [...s.types], hpx: a.hpx }
    const second = s.stage === 'second',
      row = second ? a.second : a.shield
    return {
      kind: 'shield',
      target: 493,
      second,
      used: row.known ? row.used : [],
      remaining: row.known ? row.left : 3,
      boost: second ? 1 : row.boost,
      type: second ? s.type : null,
    }
  }
  let memory
  function context(S) {
    const d = Date.now()
    const old = memory && memory.info === S.info && memory.box === S.box
    if (old && d >= memory.at && d < memory.expires) return memory
    const live = S.info?.weekly
    const view = WeeklyConfig.weekly({}, d)
    const a = view.arceus, last = live?.arceus, m = live?.mega
    const same = last?.start === a.start
    const fresh = same && last.dayEnd === a.dayEnd
    const megaFresh = m?.open === view.mega.open && m?.week === view.mega.week
    if (megaFresh) view.mega = m
    else if (m) Object.assign(view.mega, { unlocked: m.unlocked, targets: m.targets })
    if (last) {
      // A change of day resets the two rosters, not the league or collection.
      // Never reuse a previous edition's encounter for the upcoming preview.
      const ended = same && (last.phase === 'over' || (last.captureEnd && last.captureEnd <= d))
      if (a.phase === 'over' || !same || ended) {
        if (ended) a.phase = 'over'
        Object.assign(a, { unlocked: last.unlocked, forms: last.forms, fullForms: last.fullForms })
      } else if (fresh) view.arceus = last
      else {
        const reset = (row, base) => ({ ...base, damage: row.damage, known: row.known,
          attempts: row.known ? 0 : null, left: row.known ? 3 : null })
        view.arceus = { ...last, day: a.day, dayEnd: a.dayEnd,
          phase: last.phase === 'capture' ? 'capture' : a.phase,
          shield: reset(last.shield, a.shield), second: reset(last.second, a.second) }
      }
    }
    const expires = Math.min(
      ...[
        view.mega.start,
        view.mega.end,
        view.arceus.dayEnd,
        view.arceus.next,
        view.arceus.captureEnd,
        view.arceus.shieldEnd,
        view.arceus.shieldEnd + 48 * 3600000,
      ].filter((t) => t > d),
    )
    const s = initial(view)
    if (old) s.kind = memory.s.kind
    return (memory = { info: S.info, box: S.box, view, fresh, megaFresh, expires, at: d, s })
  }
  function change(S, key, v) {
    const { view, s } = context(S)
    if (key === 'kind' && Object.hasOwn(kinds, v)) s.kind = v
    if (key === 'stage' && Object.hasOwn(stageNames, v)) s.stage = v
    if (key === 'target') {
      const m = view.mega.targets.find((t) => t.id === +v)
      if (m) {
        s.target = m.id
        s.megaTier = m.tier || 6
      }
    }
    if (key === 'tier' && Object.hasOwn(stamps, v)) s[s.kind === 'mega' ? 'megaTier' : 'tier'] = +v
    if (key === 'twFilter' && ['all', 'level', 'rank', 'taste'].includes(v)) s.towerFilter = v
    if (key === 'type' && allTypes().includes(v)) {
      if (s.stage === 'trio') {
        if (s.types.includes(v)) s.types = s.types.filter((k) => k !== v)
        else s.types = [...s.types.slice(-2), v]
      } else s.type = s.type === v ? '' : v
    }
    if (key === 'reset') {
      const current = initial(view)
      Object.assign(s, { types: current.types, type: current.type })
    }
  }
  const tab = (k, id, content, on, cls = '') =>
    `<button type="button" class="${cls}" data-do="wk:${k}:${id}" data-wk-${k}="${id}" aria-pressed="${!!on}">${content}</button>`
  function navigation(view, s, ui, home = false) {
    const { arceus: a, mega: m } = view
    const { sprite, ic, fmt } = ui
    const target = m.activeIds[0] || m.previewIds[0] || 73831
    const tw = Book?.S?.info?.tower
    const twRes =
      Book?.jobs &&
      [...Book.jobs.values()].find(
        (j) => j.opt?.mode === 'tower' && j.opt?.nextReward && !j.opt?.targetFloor && j.result,
      )?.result
    const twBest = tw && globalThis.TowerPlan ? TowerPlan.best(tw) : 0
    const twPaid = tw && globalThis.TowerPlan?.paid ? TowerPlan.paid(tw) : 0
    const towerLabel =
      twRes && globalThis.TowerPlan
        ? TowerPlan.summary(twRes)
        : tw
          ? (twBest ? '本周最高 ' + twBest + ' 层' : '周一刷新') +
            (twPaid
              ? ' · 已领 ' + twPaid + ' 层'
              : Number.isFinite(tw.bp) && fmt
                ? ' · ' + fmt(tw.bp, 0) + ' BP'
                : '')
          : '每周一刷新 · 冲档与连练规划'
    const entries = [
      [
        'arceus',
        493,
        a.phase === 'capture'
          ? '捕获至 ' + time(a.captureEnd)
          : a.phase === 'shield'
            ? '首盾 · 至 ' + time(a.shieldEnd)
            : a.phase === 'unknown'
              ? Date.now() < a.shieldEnd ? '本期已开 · 破盾待确认' : '首盾已截止 · 捕获待确认'
              : opening(a.next),
      ],
      ['mega', target, m.open ? '本期至 ' + time(m.end) : opening(m.start)],
      ['tower', 0, towerLabel],
    ]
    return `<div class="wkNav ${home ? 'wkHome' : ''}">${entries
      .map(([k, id, label]) => {
        const icon =
          k === 'tower'
            ? `<span class="wkTowerBadge">${ui.itemArt?.('tower', 40) || ic?.('tower', 26) || ''}</span>`
            : sprite(id, 54)
        const body = `${icon}<span><b>${kinds[k]}</b><small>${label}</small></span>${home ? ic('next', 16) : ''}`
        return home
          ? `<button type="button" class="wkNavItem" data-do="go:weekly:${k}">${body}</button>`
          : tab('kind', k, body, k === s.kind, 'wkNavItem')
      })
      .join('')}</div>`
  }
  function tabs(S, ui) {
    const { s } = context(S)
    const { ic } = ui
    const items = [
      ['arceus', ic ? ic('star', 17) : ''],
      ['mega', ic ? ic('bolt', 17) : ''],
      ['tower', ic ? ic('tower', 17) : ''],
    ]
    return `<nav class="wkHeaderTabs" role="tablist" aria-label="每周玩法切换">${items
      .map(([k, icon]) => tab('kind', k, `${icon}<span>${kinds[k]}</span>`, k === s.kind, 'wkHeadTab'))
      .join('')}</nav>`
  }
  function links(S, ui) {
    const { view, s } = context(S)
    return `<section class="wkEntry"><h2>${ui.ic('shine', 20)} 每周备战</h2>${navigation(view, s, ui, true)}</section>`
  }
  function nameType(key) {
    if (!D.meta.types[key]) return ''
    return `<span class="wkType" style="--type:${D.meta.types[key].color}">${Book.type(key)}</span>`
  }
  const equalTypes = (a, b) => a.length === (b || []).length && a.every((k) => b.includes(k))
  function tiers(value, actual, from) {
    return `<div class="wkTiers">${(from ? [7, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6]).map((k) => tab('tier', k, stamps[k] + (actual === k ? '<i>当前</i>' : ''), value === k)).join('')}</div>`
  }
  function formSelect(a, s, ui) {
    if (s.stage === 'shield' || s.stage === 'worldCatch') return ''
    const tri = s.stage === 'trio'
    const has = (k) => (tri ? s.types.includes(k) : k === s.type)
    const ok = tri ? s.types.length === 3 : !!s.type
    const label = tri ? '三相属性' : '二盾属性'
    const known = tri ? a.types?.length === 3 && equalTypes(s.types, a.types) : !!a.type && a.type === s.type
    const statusText = known
      ? '本期已确认 · 点开可换属性预演'
      : ok
        ? tri
          ? '手动预演 · 同场按血量连切这 3 种属性'
          : '手动预演 · 克制该系伤害 ×1.5'
        : tri
          ? '请点选 3 种属性试配（开局随机顺序连切三形态）'
          : '属性未公布 · 可任选 1 种属性预演克制队'
    return `<details class="wkTypes" ${!ok ? 'open' : ''}><summary>${label}　${allTypes().filter(has).map(nameType).join(' ')} <small>${statusText}</small></summary>
   <div>${allTypes()
     .map((k) => tab('type', k, nameType(k), has(k)))
     .join('')}${ui.b('重置为当期', 'wk:reset', 'bare')}</div></details>`
  }
  function formRatings(a, ui) {
    const got = Book.S.shiny
    const all = Object.entries(WeeklyConfig.arceusForms).map(([k, id]) => ({
      k,
      id,
      score: overall(id),
      inTrio: a.types?.includes(k),
    }))
    all.sort((a, b) => Number(!!b.inTrio) - Number(!!a.inTrio) || Number(b.score) - Number(a.score))
    const labels = all.map(({ k, id, score, inTrio }) =>
      ui.b(
        `${ui.sprite(id, 37, got.has(id))}${nameType(k)}<b>${score}</b><small>${inTrio ? '本期 ' : ''}${got.has(id) ? '已收异色' : ''}</small>`,
        'score:' + id,
        'wkForm',
      ),
    )
    return `<details class="wkForms"><summary>18 种形态满养评分 · ${Book.S.box ? '普通持有 ' + a.forms + ' / 18' : '选一只看详情'}</summary><div>${labels.join('')}</div></details>`
  }
  function world(view, s, ui) {
    const a = view.arceus
    const upcoming = a.phase === 'over'
    const start = upcoming ? a.next : a.start
    const { sprite, b, fmt, pct } = ui
    const dmg = s.stage === 'shield' || s.stage === 'second'
    const sh = s.stage === 'second' ? a.second : a.shield
    const info =
      s.stage === 'second'
        ? '捕获后开放第二面盾 · 属性克制本段护盾的精灵伤害 ×1.5（次数与已用精灵和首盾分开算）。'
        : s.stage === 'shield'
          ? '全服共打第一面盾 · 每天可出 3 队，同日每只精灵限上阵 1 次（打满 3 队共需 18 只）。'
          : s.stage === 'worldCatch'
            ? '首盾击破后开放 24 小时 · 对手为一般系阿尔宙斯（单球 1%，已集齐 18 种普通形态可跳过）。'
            : '二盾击破后开放 · 同一场战斗按 2/3、1/3 血量依次切换 3 种属性（前 4 阶领宝石，通关 5 阶解锁异色）。'
    const progress =
      a.phase === 'unknown'
        ? Date.now() < a.shieldEnd ? '本期已开 · 全服进度待确认' : '首盾已截止 · 捕获待确认'
        : upcoming
          ? '下期备战'
          : a.phase === 'shield'
            ? '首盾进行中'
            : a.secondFallAt
              ? '二盾已破'
              : '已开放捕获'
    const confirmed =
      a.unlocked &&
      (s.stage === 'shield'
        ? a.phase === 'shield'
        : s.stage === 'second'
          ? a.phase === 'capture' && !a.secondFallAt && (a.normalCaught || a.fullForms)
          : s.stage === 'worldCatch'
            ? a.phase === 'capture' && a.tier === 7
            : a.phase === 'capture' && a.tier === s.tier && equalTypes(s.types, a.types))
    const stats = upcoming
      ? [['每面盾每日', '3 队'], ['下期开盾 · 本地时间', weekday(start) + ' ' + time(start)]]
      : dmg
      ? [
          [sh.known ? (confirmed ? '今日可打' : '剩余试配') : '试配上限', (sh.known ? sh.left : 3) + ' 次'],
          ['本期贡献', Number.isFinite(sh.damage) && sh.known ? fmt(sh.damage, 0) : '—'],
          [a.captureEnd ? '捕获截止' : '换日', time(a.captureEnd || a.dayEnd)],
        ]
      : [
          ['已过精英', fmt(a.best ?? 0, 0) + ' 阶'],
          ['普通', a.normalCaught ? '已捕获' : a.fullForms ? '全形态' : '未捕获'],
          ['异色', a.shinyCaught ? '已捕获' : '未捕获'],
        ]
    return `<section class="wkIntro"><div class="wkHero">${sprite(493, 75, s.stage === 'trio' && s.tier === 6)}
    <div><h2>阿尔宙斯 ${b('满养 ' + overall(493) + ' 分', 'score:493', 'wkRating')}</h2><small>${progress}${a.unlocked ? ' · 普通 ' + a.forms + '/18' : Book.S.info?.weekly ? ' · 需通关神奥联盟' : ''}</small></div>
    <dl>${stats.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl></div>
    <div class="wkStages">${Object.entries(stageNames)
      .map(([k, name], i) => tab('stage', k, `<i>${i + 1}</i> ${name}`, s.stage === k))
      .join('')}</div>
    <p>${confirmed ? '' : '<strong>预演</strong> · '}${info}${dmg && a.left != null && a.hp ? ' 剩余 ' + fmt(a.left, 0) + ' / ' + fmt(a.hp, 0) : ''}</p>
    ${formSelect(a, s, ui)}
    ${s.stage === 'trio' ? tiers(s.tier, a.tier, false) : ''}
    <details class="wkRules"><summary>每周怎么打</summary><ol>
    <li><b>${upcoming ? '下期' : '本期'}开盾</b>　${weekday(start)} ${time(start)}（本地时间）。首盾限时三天，每面盾每天可派 3 队，按巴黎时间 18 点换日。</li>
    <li><b>普通捕获</b>　首盾打破后开放 24 小时，对手为一般系。已集齐 18 种普通形态可以跳过。</li>
    <li><b>再打第二面盾</b>　两面盾的次数和用过的精灵分开算，手动选属性可以提前试队。</li>
    <li><b>精英与异色</b>　二盾及时击破后，时限再延长 24 小时。解锁地下通道后可打精英，前四阶可选至尊宝石，第五阶解锁异色。</li>
    </ol><p>不能借好友或派自己的阿尔宙斯。页面时间已换算到本地。</p></details>
    ${formRatings(a, ui)}
   </section>`
  }
  function mega(view, s, ui) {
    const m = view.mega,
      active = m.activeIds.length ? m.activeIds : m.previewIds
    const t = m.targets.find((t) => t.id === s.target)
    const { sprite, name, b, esc, pct } = ui
    const tag = active.length ? (m.open ? '本期开放' : '下期预告') : '名单待确认'
    const chosen = m.open && active.includes(t.id)
    const info = !m.unlocked
      ? '需通关卡洛斯'
      : !t.owned
        ? '需持有' + name(t.base)
        : !chosen
          ? '非当前确认目标 · 可预演'
          : t.tier === 0
            ? '本期已完成'
            : '已满足基础条件'
    const boss = (k) =>
      tab(
        'target',
        k.id,
        `${active.includes(k.id) ? '<i>' + tag + '</i>' : ''}${sprite(k.id, 50)}<b>${esc(name(k.id))}</b><strong>${overall(k.id)} 分</strong><small>${k.shinyCaught ? '异色已收集' : k.normalCaught ? '普通已收集' : '待收集'}</small>`,
        s.target === k.id,
      )
    const odds = s.megaTier === 6 ? t.shinyOdds : s.megaTier === 7 ? t.normalOdds : null
    return `<section class="wkIntro"><div class="wkLine"><h3>${tag}</h3><small>全图鉴满养评分 · 本地时间</small></div>
     <div class="wkTargets">${m.targets
       .slice()
       .sort((x, y) => Number(active.includes(y.id)) - Number(active.includes(x.id)))
       .map(boss)
       .join('')}</div>
     <div class="wkLine"><h3>${esc(name(t.id))} ${b('看评分', 'score:' + t.id, 'wkRating')}</h3><small>${esc(info)}${Number.isFinite(odds) ? ' · 每球 ' + pct(odds, 2) : ''}</small></div>
     ${tiers(s.megaTier, t.tier, true)}
    <details class="wkRules"><summary>本周怎么选 · ${time(m.start)} 至 ${time(m.end)}</summary><p>巴黎时间周二开放。先通关卡洛斯联盟并持有基础形态，捕获普通形态后打五档精英，再挑战异色。初捕和异色的保底次数分开累计，跨周保留。</p><p>${esc(name(t.id))}　普通已投 ${t.normalTries} 球 · 异色已投 ${t.shinyTries} 球。${active.length ? '' : '本期名单尚未确认，八个目标都可试配。'}</p></details></section>`
  }
  function teamView(r, title, shield, ui, extra = {}) {
    const { b, esc, sprite, name, pct, fmt, ic, register } = ui
    const { changed = null, changesByIdx = null, sub = '', delta = '', legend = false, compact = false } = extra
    const idx = register(r.team, title, '', r)
    const amount = shield
      ? `<b>${fmt(r.damage, 0)} 伤害</b><small>波动 ${fmt(r.low, 0)} – ${fmt(r.high, 0)} · ${fmt(r.seconds, 1)} 秒</small>`
      : r.wins || r.value > 0
        ? `<b>${pct(r.value)} 胜率</b><small>${r.wins} / ${r.n} 场${sub ? ' · ' + esc(sub) : ''}</small>`
        : `<b>平均削血 ${pct(r.fraction || 0)}</b><small>0 / ${r.n} 场</small>`
    const cards = r.team
      .map((m, pos) => {
        const loan = m.source === 'loan'
        const isChanged = !!(changed?.has(m.i) && !loan)
        const cInfo = isChanged ? changesByIdx?.get(m.i) : null
        const lender = loan ? DuelPlans.lender(m, Book?.S?.info?.loans) : ''
        const rankLine = cInfo
          ? `<small class="wkRankUp">${cInfo.from.rank} 阶 Lv.${cInfo.from.level} → <b>${m.rank} 阶 Lv.${m.level}</b></small>`
          : `<small>${m.rank} 阶 · Lv.${m.level}</small>`
        const badges = [
          loan ? `<span class="wkLoanTag">借自 ${esc(lender)}</span>` : '',
          isChanged && !cInfo ? '<span class="wkUpgradeTag">已提升</span>' : '',
          shield && m.bonus > 1 ? '<span class="wkBoostTag">克制 ×1.5</span>' : '',
        ]
          .filter(Boolean)
          .join('')
        const meta = shield
          ? badges
            ? `<div class="wkTaste">${badges}</div>`
            : ''
          : `${badges ? `<div class="wkTaste">${badges}</div>` : ''}${flavorChips(m, pct, esc)}`
        return `<article class="wkMember ${isChanged ? 'wkChanged' : ''} ${loan ? 'wkLoan' : ''}" data-wk-member="${m.id}" data-wk-index="${m.i}">
        <i class="wkPos" title="出战顺位 ${pos + 1}">${pos + 1}</i>
        <button type="button" data-do="mon:${m.id}">${sprite(m.id, compact ? 50 : 56, m.shiny)}<strong>${m.shiny ? '✦ ' : ''}${esc(name(m.id))}</strong></button>
        <span data-wk-score title="本场单兵适性分（综合克制、输出与站场能力，当前候选最高为 100 分）">${fmt(m.score)}</span>${rankLine}
        <div class="wkShare">${shield ? fmt(m.damage, 0) + ' · ' : '伤害 '}${pct(m.share)}</div><i><u style="width:${Math.max(0, Math.min(100, m.share * 100 || 0))}%"></u></i>
        ${meta}</article>`
      })
      .join('')
    return `<div class="wkSquad ${compact ? 'wkSquadCompact' : ''}"><div class="wkLine wkSquadHead"><div class="wkActions"><h3>${esc(title)}</h3>${b(ic('bolt', 13) + ' 自选测胜率', 'tryTeam:' + idx, 'dgTryBtn', '带着这套阵容去自选试阵台调换成员或禁招测算')}${b(ic('copy', 15), 'copy:' + idx, 'round', '复制阵容')}${b(ic('save', 15), 'store:' + idx, 'round', '存入队伍夹')}${delta ? `<span class="wkGain">${esc(delta)}</span>` : ''}${legend ? '<span class="wkLegend">左上为站位 · 右上为单兵适性（最高 100）· 条形为全场伤害占比</span>' : ''}</div><div class="wkAmount">${amount}</div></div><div class="wkTeam">${cards}</div></div>`
  }
  function training(r, ui) {
    const { fmt, sprite, esc, name, pct } = ui
    const value = (v, k) => (k === 'damage' ? fmt(v, 0) : pct(v))
    const level = (m) => m.rank + ' 阶 Lv.' + m.level
    const shield = r.metric === 'damage'
    const rows = r.upgrades
      .map((u) => {
        const label = { damage: '首队伤害', win: '胜率', progress: '平均削血' }[u.metric]
        const bill = u.cost
        const statusTag = !bill
          ? '<em class="wkTagMuted">库存待同步</em>'
          : bill.affordable
            ? '<em class="wkTagOk">库存够用</em>'
            : '<em class="wkTagShort">材料不足</em>'
        const deltaNum =
          u.metric === 'damage'
            ? '+' + fmt(u.after - u.before, 0) + ' 伤害'
            : '+' + fmt((u.after - u.before) * 100, 1) + ' 个百分点'
        const simulatedRow = shield
          ? { damage: u.after, low: u.after, high: u.after, seconds: r.seconds || 80, team: u.team }
          : {
              value: u.metric === 'win' ? u.after : 0,
              fraction: u.metric === 'progress' ? u.after : 0,
              wins: u.wins ?? Math.round(u.after * (u.n || r.n || 600)),
              n: u.n || r.n || 600,
              team: u.team,
            }
        const squadHtml = teamView(
          simulatedRow,
          '培养 ' + name(u.id) + ' 后的推荐阵容',
          shield,
          ui,
          {
            changed: new Set([u.i]),
            changesByIdx: new Map([[u.i, u]]),
            delta: deltaNum,
            compact: true,
          },
        )
        return `<details class="wkSingleUp"><summary>${sprite(u.id, 40)}<div><strong>${esc(name(u.id))}</strong><small>${level(u.from)} → ${level(u.to)}</small></div>
         <div class="wkSingleGain"><b>${label} ${value(u.before, u.metric)} → ${value(u.after, u.metric)}</b>${statusTag}</div></summary>
          <div class="wkSingleBody">${billView(bill, true, esc, [u], ui)}${squadHtml}</div></details>`
      })
      .join('')
    return `<section class="wkPanel wkTraining" data-wk-upgrades><div class="wkLine"><h3>单只培养收益速览</h3><small>${shield ? '按首队增伤测算' : '按最高胜率队复测'} · 每项独立，展开查看完整阵容</small></div>${rows || '<p>这次没有测出更好的单只培养方案。</p>'}</section>`
  }
  function finishTime(row, balls) {
    if (!row?.paceSeconds) return null
    return balls ? row.paceSeconds * balls - 1.12 : row.paceSeconds
  }
  function expectedBalls(r, s, view) {
    if (![6, 7].includes(r.tier)) return 0
    const target = view.mega.targets.find((t) => t.id === s.target)
    return WeeklyConfig.weeklyThrows(s.kind, r.tier === 6 ? target?.shinyTries : target?.normalTries)
  }
  function goalPanel(job, balls, ui) {
    const { esc, fmt, name, sprite } = ui
    const wrap = (content) => `<section class="wkPanel wkGoals" data-wk-goals>${content}</section>`
    const pending = '<h3>达标怎么练</h3>'
    if (!job) return wrap(pending + '<p>当前推荐阵容在本轮模拟中已全胜，无需额外培养。</p>')
    if (!job.result) return wrap(pending + ui.loadView(job))
    const g = job.result.goals
    if (!g) return wrap(pending + '<p>本轮没有可复测的提档目标。</p>')
    const shield = job.result.kind === 'shield'
    const number = (n) => (shield ? fmt(n, 0) : Duels.rate(n))
    const title = shield ? '剩余总伤害怎么提高' : '达标怎么练'
    const header = `<div class="wkLine"><h3>${title}</h3><small>${
      shield
        ? '当前预计合计 ' + number(g.base.value) + ' · 按剩余出战次数推算增伤方案'
        : '当前最高胜率 ' + number(g.base.value) + ' · 展开即可查看培养后完整出战阵容与用料'
    }</small></div>`
    const groups = new Map(),
      unmet = []
    for (const t of g.targets) {
      const label = shield ? (t.gain ? '+' + t.gain + '%' : number(t.threshold)) : number(t.threshold)
      if (!t.plan) {
        unmet.push(label)
        continue
      }
      // Multiple targets may genuinely share one cheapest verified lineup.
      if (!groups.has(t.plan)) groups.set(t.plan, [])
      groups.get(t.plan).push(label)
    }
    if (g.closest && ![...groups.keys()].some((x) => x.value >= g.closest.value)) groups.set(g.closest, [])
    const entries = [...groups.entries()]
    const firstAffordable = entries.findIndex(([q]) => !q.changes.length || q.cost?.affordable)
    const defaultOpen = firstAffordable >= 0 ? firstAffordable : 0
    const level = (m) => m.rank + ' 阶 Lv.' + m.level
    function card([q, labels], index) {
      const statusTag = !q.changes.length
        ? '<em class="wkTagOk">0 消耗换队</em>'
        : !q.cost
          ? '<em class="wkTagMuted">库存待同步</em>'
          : q.cost.affordable
            ? '<em class="wkTagOk">库存够用</em>'
            : '<em class="wkTagShort">材料不足</em>'
      const edits = q.changes.length
        ? `<div class="wkEditGrid">${q.changes
            .map(
              (c) =>
                `<div class="wkEdit">${sprite(c.id, 36, c.from.shiny)}<div><strong>${c.from.shiny ? '✦ ' : ''}${esc(name(c.id))}</strong><span>${level(c.from)} → <b>${level(c.to)}</b></span></div></div>`,
            )
            .join('')}</div>`
        : ''
      const members = q.changes.map((c) => name(c.id))
      const who = q.changes.length
        ? q.changes.length <= 2
          ? '培养 ' + esc(members.join('、'))
          : '培养 ' + esc(members.slice(0, 2).join('、')) + ' 等 ' + q.changes.length + ' 只'
        : '免费调整出战阵容'
      const when = finishTime(q, balls)
      const deltaVal = shield
        ? q.value - g.base.value > 0
          ? '+' + fmt(q.value - g.base.value, 0) + ' 伤害'
          : ''
        : q.value - g.base.value > 0
          ? '+' + fmt((q.value - g.base.value) * 100, 1) + ' 个百分点'
          : ''
      const performance = shield
        ? number(q.value) + ' 伤害'
        : q.wins
          ? number(q.value) + ' 胜率'
          : '平均削血 ' + Duels.rate(q.fraction)
      const label = labels.length ? '目标 ' + labels.join(' / ') : '本轮上限'
      const changedSet = new Set(q.changes.map((c) => c.i))
      const changesMap = new Map(q.changes.map((c) => [c.i, c]))
      const timeSub = !shield && when ? '平均' + (balls ? '抓到 ' : '过关 ') + Duels.duration(when) : ''
      const squads = shield
        ? q.teams
            .map((row, idx) =>
              teamView(row, (q.changes.length ? '培养后' : '调整后') + '第 ' + (idx + 1) + ' 队', true, ui, {
                changed: changedSet,
                changesByIdx: changesMap,
                compact: true,
              }),
            )
            .join('')
        : teamView(q, q.changes.length ? '培养后出战阵容' : '调整后出战阵容', false, ui, {
            changed: changedSet,
            changesByIdx: changesMap,
            sub: timeSub,
            delta: deltaVal,
            compact: true,
          })
      return `<details class="wkGoal" ${index === defaultOpen ? 'open' : ''}><summary><strong>${label}</strong><span class="wkGoalWho">${who}${statusTag}</span><b>${performance}</b></summary>
      <div class="wkGoalBody">${edits}${billView(q.cost, q.changes.length > 0, esc, q.changes, ui)}${squads}</div></details>`
    }
    const none =
      shield && !groups.size
        ? !g.tested
          ? '当前可选精灵的等级和阶数均已拉满。'
          : '本轮未找到能继续增加总伤害的培养方案。'
        : ''
    const note = none || (unmet.length ? '更高目标（' + unmet.join('、') + '）在当前候选池满练下暂未达标。' : '')
    return wrap(header + entries.map(card).join('') + (note ? `<p class="wkGoalNote">${note}</p>` : ''))
  }
  function ordersSection(r, ui) {
    if (!(r.orders?.length > 1)) return ''
    const { pct } = ui
    const sorted = r.orders.slice().sort((a, b) => a.value - b.value)
    const low = sorted[0],
      high = sorted[sorted.length - 1]
    const perOrder = low.n || Math.round((r.n || 600) / sorted.length)
    const spread = high.value - low.value > 1e-6
    const rangeText = spread
      ? `最低 ${pct(low.value)} ～ 最高 ${pct(high.value)}（6 种均值即总胜率 ${pct(r.value)}）`
      : `6 种随机顺序全部 ${pct(low.value)}`
    const stepsOf = (ids) =>
      ids
        .map((id, idx) => `<span class="wkPhaseStep"><em class="wkPhaseNum">${idx + 1}</em>${ui.types(id)}</span>`)
        .join('<span class="wkPhaseArrow">→</span>')
    const rows = sorted
      .map((o) => {
        const cls =
          o.value >= 1 - 1e-9
            ? 'wkOrderFull'
            : spread && o.value <= low.value + 1e-6
              ? 'wkOrderWeak'
              : o.value < 0.95
                ? 'wkOrderMid'
                : ''
        return `<div class="wkOrderRow ${cls}"><div class="wkOrderSeq">${stepsOf(o.ids)}</div><b>${pct(o.value)}</b></div>`
      })
      .join('')
    const weakTip =
      spread && low.value < 1
        ? `最易翻车的是 ${low.ids.map((id) => ui.types(id)).join(' → ')}（<b>${pct(low.value)}</b>）：开战仅针对第 1 属性自动排位，前两段战损后进入末段更容易减员。`
        : ''
    return `<details class="wkOrders" ${spread && low.value < 0.98 ? 'open' : ''}><summary>三相出场顺序 · ${r.orders.length} 种随机排列胜率　<small>${rangeText}</small></summary>
      <p class="wkOrderExplain">同一场战斗里，阿尔宙斯在血量降至 <b>2/3</b>、<b>1/3</b> 时依次切换属性；开局随机抽取 1 种先后顺序（每种模拟 ${perOrder} 场）。${weakTip}</p>
      <div class="wkOrderGrid">${rows}</div></details>`
  }
  function result(r, s, view, ui, opt) {
    const { esc, pct, fmt, sprite, name } = ui
    if (!r.team.length) return `<div class="wkPending">${esc(r.reason || '暂无可安排的成员')}</div>`
    const shield = r.metric === 'damage'
    const balls = expectedBalls(r, s, view)
    const expected = finishTime(r, balls)
    const slow = finishTime(r.bestWin, balls)
    const goalJob =
      shield || r.bestWin?.value < 1 ? Book.weekly({ ...opt, planGoals: true, goalBase: r.bestWin }) : null
    const active = shield ? r.teams : [r]
    const amount = shield ? r.teams.reduce((sum, t) => sum + t.damage, 0) : 0
    const isBestWinToo = !shield && expected && !(r.bestWin?.value > r.value)
    const title = shield
      ? `${active.length} 队合计约 ${fmt(amount, 0)} 伤害`
      : r.paceSeconds
        ? `${isBestWinToo ? '模拟最快且胜率最高' : '预计最快'} · 平均${balls ? '抓到' : '过关'} ${Duels.duration(expected)}`
        : `未测到胜场 · 平均削血 ${pct(r.fraction)}`
    const hint = shield
      ? r.unknownType
        ? '二盾属性未公布，暂按无克制估算'
        : r.boostUnknown
          ? '首盾倍率待确认，暂按 1 倍估算'
          : '同日每只精灵限上阵 1 次'
      : r.hpxDefault
        ? '按常规首领血量和攻击力估算 · ×3 含重试'
        : '用时按 ×3 估算，含重试'
    const contextTags =
      s.kind === 'arceus' && s.stage === 'trio' && s.types.length === 3
        ? `<div class="wkContextTypes">${s.types.map(nameType).join('')}</div>`
        : s.kind === 'arceus' && s.stage === 'second' && s.type
          ? `<div class="wkContextTypes">${nameType(s.type)}</div>`
          : ''
    const subParts = []
    if (balls && expected) {
      subParts.push(`平均每球约 ${Duels.duration(r.paceSeconds)} · 平均需投 ${fmt(balls, 1).replace(/\.0$/, '')} 球`)
    }
    if (!shield && expected && r.bestWin?.value > r.value) {
      subParts.push(
        `比胜率最高队省 ${slow - expected < 0.05 ? '不到 0.1 秒' : Duels.duration(slow - expected)}（胜率低 ${fmt((r.bestWin.value - r.value) * 100, 1)} 个百分点）`,
      )
    }
    const lineup = active
      .map((x, i) =>
        teamView(
          x,
          shield
            ? '第 ' + (i + 1) + ' 队'
            : (s.stage === 'worldCatch' && s.kind === 'arceus' ? '普通捕获' : stamps[r.tier]) + '推荐阵容',
          shield,
          ui,
          { legend: i === 0 },
        ),
      )
      .join('')
    const compare =
      !shield && r.bestWin?.value > r.value
        ? `<details class="wkCompare"><summary>对比胜率最高队 · ${pct(r.bestWin.value)} 胜率 · 平均${balls ? '抓到' : '过关'} ${Duels.duration(slow)}</summary>${teamView(r.bestWin, '胜率优先阵容', false, ui)}</details>`
        : ''
    const bench = r.scores?.length
      ? `<details class="wkBench"><summary>替补参考 · 本场单兵适性前 ${r.scores.length} 名</summary><div>${r.scores.map((m) => `<button type="button" data-do="mon:${m.id}">${sprite(m.id, 36, m.shiny)}<span>${esc(name(m.id))}<small>${m.rank} 阶 · Lv.${m.level}</small></span><b>${fmt(m.score)}</b></button>`).join('')}</div></details>`
      : ''
    const orders = ordersSection(r, ui)
    return `<div class="wkResults"><section class="wkPanel">
     <div class="wkBanner">
       <div class="wkBannerMain"><b>${title}</b>${subParts.length ? `<small class="wkBannerSub">${subParts.join(' · ')}</small>` : ''}</div>
       <div class="wkBannerSide">${contextTags}<small>${hint}</small></div>
     </div>
     ${lineup}${compare}${orders}${bench}</section>
     <div data-wk-progress="${balls}">${goalPanel(goalJob, balls, ui)}</div>
     ${r.upgrades?.length ? training(r, ui) : ''}</div>`
  }
  function page(S, ui) {
    const { s, view, fresh, megaFresh } = context(S)
    if (s.kind === 'tower') {
      const twOpt = { towerFilter: s.towerFilter || 'all' }
      const job = S.box ? Book.daily('tower') : null
      const body = !S.box
        ? `<div class="wkPending">同步完整存档后计算本周对战塔进度与培养方案${ui.b('同步 Box', 'sync', 'chip')}</div>`
        : job?.result
          ? TowerPlan.show(job.result, ui, twOpt)
          : ui.loadView(job)
      return `<div class="page wkPage">${body}</div>`
    }
    const optionsForFight = options(view, s)
    const intro = s.kind === 'mega' ? mega(view, s, ui) : world(view, s, ui)
    const unknown = s.kind === 'arceus' && s.stage === 'trio' && s.types.length !== 3
    const job = S.box && !unknown ? Book.weekly(optionsForFight) : null
    const ask = `<div class="wkPending">${S.box ? '需要同步本机完整存档来确认活动进度' : '同步 Box 后自动配队'}${ui.b('同步 Box', S.box ? 'localSync' : 'sync', 'chip')}</div>`
    const body = unknown
      ? '<div class="wkPending">选齐三种属性后自动试配</div>'
      : !S.box
        ? ''
        : job?.result
          ? result(job.result, s, view, ui, optionsForFight)
          : ui.loadView(job)
    return `<div class="page wkPage">${(s.kind === 'mega' ? megaFresh : fresh) ? '' : ask}${intro}${body}</div>`
  }
  function simContext(S) {
    const { s, view } = context(S)
    if (s.kind === 'tower') return null
    if (s.kind === 'mega') return { scene: 'weekly', weeklyKind: 'mega', target: s.target, tier: s.megaTier }
    if (s.stage === 'worldCatch') return { scene: 'weekly', weeklyKind: 'worldCatch', target: 493, tier: 7 }
    if (s.stage === 'trio') return { scene: 'weekly', weeklyKind: 'trio', target: 493, tier: s.tier, types: s.types.slice() }
    const second = s.stage === 'second'
    return {
      scene: 'weekly',
      weeklyKind: second ? 'second' : 'shield',
      target: 493,
      boost: second ? 1 : view.arceus.shield?.boost || 1,
      shieldType: second ? s.type : '',
    }
  }
  globalThis.Weekly = { initial, options, change, page, links, tabs, goalPanel, finishTime, simContext,
    nextChange: () => memory?.expires }
})()
