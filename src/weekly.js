'use strict'
;(() => {
  const stageNames = { shield: '第一面盾', worldCatch: '普通捕获', second: '第二面盾', trio: '精英与异色' }
  const stamps = { 7: '初次捕获', 1: '精英 Ⅰ', 2: '精英 Ⅱ', 3: '精英 Ⅲ', 4: '精英 Ⅳ', 5: '精英 Ⅴ', 6: '异色' }
  const kinds = { arceus: '阿尔宙斯', mega: '传说超级团体战' }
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
    const old = memory?.info === S.info && memory?.box === S.box
    if (old && d < memory.expires) return memory
    const live = S.info?.weekly
    const fallback = WeeklyConfig.weekly({}, d)
    const fresh =
      live?.arceus.start === fallback.arceus.start &&
      live?.arceus.dayEnd === fallback.arceus.dayEnd &&
      live?.mega.open === fallback.mega.open &&
      live?.mega.week === fallback.mega.week &&
      (!live.arceus.captureEnd || live.arceus.captureEnd > d || live.arceus.phase === 'over')
    const view = fresh ? live : fallback
    const expires = Math.min(
      ...[
        view.mega.start,
        view.mega.end,
        view.arceus.dayEnd,
        view.arceus.next,
        view.arceus.captureEnd,
        view.arceus.shieldEnd,
      ].filter((t) => t > d),
    )
    return (memory = { info: S.info, box: S.box, view, fresh, expires, s: initial(view) })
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
    const { sprite, ic } = ui
    const target = m.activeIds[0] || m.previewIds[0] || 73831
    const entries = [
      [
        'arceus',
        493,
        a.phase === 'capture'
          ? '捕获至 ' + time(a.captureEnd)
          : a.phase === 'shield'
            ? '首盾 · 至 ' + time(a.shieldEnd)
            : a.phase === 'unknown' && Date.now() < a.shieldEnd
              ? '本期 · 护盾状态待确认'
              : '周五开启 · ' + time(a.next),
      ],
      ['mega', target, m.open ? '本期至 ' + time(m.end) : '周二开启 · ' + time(m.start)],
    ]
    return `<div class="wkNav ${home ? 'wkHome' : ''}">${entries
      .map(([k, id, label]) => {
        const body = `${sprite(id, 54)}<span><b>${kinds[k]}</b><small>${label}</small></span>${home ? ic('next', 16) : ''}`
        return home
          ? `<button type="button" class="wkNavItem" data-do="go:weekly:${k}">${body}</button>`
          : tab('kind', k, body, k === s.kind, 'wkNavItem')
      })
      .join('')}</div>`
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
    const label = tri ? '三相属性' : '本段护盾属性'
    const known = tri ? a.types?.length === 3 && equalTypes(s.types, a.types) : !!a.type && a.type === s.type
    return `<details class="wkTypes" ${!ok ? 'open' : ''}><summary>${label}　${allTypes().filter(has).map(nameType).join(' ')} <small>${known ? '存档 · 可试配' : ok ? '预演 · 可切换' : tri ? '选 3 种试配' : '未公布 · 可手选试配'}</small></summary>
   <div>${allTypes()
     .map((k) => tab('type', k, nameType(k), has(k)))
     .join('')}${ui.b('重置', 'wk:reset', 'bare')}</div></details>`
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
    const { sprite, b, fmt, pct } = ui
    const dmg = s.stage === 'shield' || s.stage === 'second'
    const sh = s.stage === 'second' ? a.second : a.shield
    const info =
      s.stage === 'second'
        ? '克制本段属性的精灵伤害 ×1.5。'
        : s.stage === 'shield'
          ? '每天 3 次，每只精灵只能出战一次。'
          : s.stage === 'worldCatch'
            ? '首盾击破后开放，先捕获再打第二面盾。'
            : '二盾击破后开放，同一场依次切换三属性。'
    const progress =
      a.phase === 'unknown'
        ? '全服进度待确认'
        : a.phase === 'over'
          ? '本期已结束'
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
    const stats = dmg
      ? [
          [sh.known ? (confirmed ? '今日可打' : '剩余试配') : '试配上限', (sh.known ? sh.left : 3) + ' 次'],
          ['本期贡献', Number.isFinite(sh.damage) && sh.known ? fmt(sh.damage, 0) : '—'],
          [a.phase === 'over' ? '下期开放' : '换日', time(a.phase === 'over' ? a.next : a.dayEnd)],
        ]
      : [
          ['已过精英', fmt(a.best ?? 0, 0) + ' 阶'],
          ['普通', a.normalCaught ? '已捕获' : a.fullForms ? '全形态' : '未捕获'],
          ['异色', a.shinyCaught ? '已捕获' : '未捕获'],
        ]
    return `<section class="wkIntro"><div class="wkHero">${sprite(493, 75, s.stage === 'trio' && s.tier === 6)}
    <div><h2>阿尔宙斯 ${b('满养 ' + overall(493) + ' 分', 'score:493', 'wkRating')}</h2><small>${progress} · ${a.unlocked ? '普通 ' + a.forms + '/18' : '需通关神奥联盟'}</small></div>
    <dl>${stats.map(([k, t]) => `<div><dt>${k}</dt><dd>${t}</dd></div>`).join('')}</dl></div>
    <div class="wkStages">${Object.entries(stageNames)
      .map(([k, name], i) => tab('stage', k, `<i>${i + 1}</i> ${name}`, s.stage === k))
      .join('')}</div>
    <p>${confirmed ? '' : '<strong>预演</strong> · '}${info}${dmg && a.left != null && a.hp ? ' 剩余 ' + fmt(a.left, 0) + ' / ' + fmt(a.hp, 0) : ''}</p>
    ${formSelect(a, s, ui)}
    ${s.stage === 'trio' ? tiers(s.tier, a.tier, false) : ''}
    <details class="wkRules"><summary>每周怎么打</summary><ol>
    <li><b>周五开盾</b>　巴黎时间 18 点开启，首盾限时三天。每面盾每天可派 3 队，18 点换日。</li>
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
    <details class="wkRules"><summary>本周怎么选 · ${time(m.start)} 至 ${time(m.end)}</summary><p>巴黎时间周二开放。先通关卡洛斯联盟并持有基础形态，捕获普通形态后打五档精英，再挑战异色。初捕和异色分开计球，跨周保留。</p><p>${esc(name(t.id))}　普通已投 ${t.normalTries} 球 · 异色已投 ${t.shinyTries} 球。${active.length ? '' : '本期名单尚未确认，八个目标都可试配。'}</p></details></section>`
  }
  function teamView(r, title, shield, ui) {
    const { b, esc, sprite, name, pct, fmt, ic, register } = ui
    const idx = register(r.team, title, '', r)
    const amount = shield
      ? `<b>${fmt(r.damage, 0)} 伤害</b><small>${fmt(r.low, 0)} – ${fmt(r.high, 0)} · ${r.seconds} 秒</small>`
      : `<b>${pct(r.value)} 胜率</b><small>${r.wins} / ${r.n} 场</small>`
    const cards = r.team
      .map((m) => {
        const loan = m.source === 'loan'
        const note = loan
          ? '借自 ' + DuelPlans.lender(m, Book.S.info?.loans)
          : shield
            ? m.bonus > 1
              ? '属性克制 ×1.5'
              : ''
            : Book.taste(m) || '口味未定'
        return `<article class="wkMember" data-wk-member="${m.id}" data-wk-index="${m.i}">
        <button type="button" data-do="mon:${m.id}">${sprite(m.id, 56, m.shiny)}<strong>${m.shiny ? '✦ ' : ''}${esc(name(m.id))}</strong></button>
        <span data-wk-score title="本场适性，当前候选最高为 100">${fmt(m.score)}</span><small>${m.rank} 阶 · Lv.${m.level}</small>
        <div class="wkShare">${shield ? fmt(m.damage, 0) + ' 伤害 · ' : '伤害 '}${pct(m.share)}</div><i><u style="width:${Math.max(0, Math.min(100, m.share * 100 || 0))}%"></u></i>
        ${note ? `<small class="wkNote">${esc(note)}${loan && !shield ? '<br>' + esc(Book.taste(m) || '口味未定') : ''}</small>` : ''}</article>`
      })
      .join('')
    return `<div class="wkSquad"><div class="wkLine"><div class="wkActions"><h3>${esc(title)}</h3>${b(ic('copy', 15), 'copy:' + idx, 'round', '复制阵容')}${b(ic('save', 15), 'store:' + idx, 'round', '存入队伍夹')}</div><div class="wkAmount">${amount}</div></div><div class="wkTeam">${cards}</div></div>`
  }
  function training(r, ui) {
    const { fmt, sprite, esc, name, pct } = ui
    const value = (v, k) => (k === 'damage' ? fmt(v, 0) : pct(v))
    const level = (m) => m.rank + ' 阶 Lv.' + m.level
    const rows = r.upgrades
      .map((u) => {
        const label = { damage: '首队伤害', win: '胜率', progress: '平均削血' }[u.metric]
        const bill = u.cost
        const materials = bill ? Book.cost(bill.used) || '无消耗' : '材料待确认'
        const shortage = bill && !bill.affordable ? Book.cost(bill.missing) || '库存待确认' : ''
        return `<details><summary>${sprite(u.id, 40)}<div><strong>${esc(name(u.id))}</strong><small>${level(u.from)} → ${level(u.to)}</small></div>
         <div><b>${label} ${value(u.before, u.metric)} → ${value(u.after, u.metric)}</b>
           <small>${esc(materials)}</small>${shortage ? `<span>缺 ${esc(shortage)}</span>` : ''}</div></summary>
          <div>复测队伍　${u.team.map((m) => esc(name(m.id))).join(' · ')}</div></details>`
      })
      .join('')
    return `<section class="wkPanel wkTraining" data-wk-upgrades><div class="wkLine"><h3>单只提升对比</h3><small>${r.metric === 'damage' ? '按首队增伤' : '按胜率优先队复测'} · 每项独立</small></div>${rows || '<p>这次没有测出更好的单只培养方案。</p>'}</section>`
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
    const { esc, fmt, name, sprite, register, b, ic } = ui
    const wrap = (content) => `<section class="wkPanel wkGoals" data-wk-goals>${content}</section>`
    const pending = '<h3>达标怎么练</h3>'
    if (!job) return wrap(pending + '<p>当前胜率队在本轮模拟中全胜，无需额外培养。</p>')
    if (!job.result) return wrap(pending + ui.loadView(job))
    const g = job.result.goals
    if (!g) return wrap(pending + '<p>本轮没有可复测的目标。</p>')
    const shield = job.result.kind === 'shield'
    const number = (n) => (shield ? fmt(n, 0) : Duels.rate(n))
    const title = shield ? '剩余总伤害怎么提高' : '达标怎么练'
    const header = `<div class="wkLine"><h3>${title}</h3><small>${shield ? '当前合计' : '当前最高胜率'} ${number(g.base.value)} · ${shield ? '个人增伤目标' : '目标按模拟胜率'}</small></div>`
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
    const level = (m) => m.rank + ' 阶 Lv.' + m.level
    function roster(row, index) {
      const title = shield ? '第 ' + (index + 1) + ' 队' : '复测队伍'
      const idx = register(row.team, title, '', row)
      const names = row.team
        .map((m) =>
          esc(
            (m.source === 'loan' ? '借 ' + DuelPlans.lender(m, Book.S.info?.loans) + ' 的 ' : '') +
              (m.shiny ? '✦ ' : '') +
              name(m.id),
          ),
        )
        .join(' · ')
      return `<div class="wkGoalTeam"><b>${title}</b><span>${names}</span>${b(ic('copy', 15), 'copy:' + idx, 'round', '复制阵容')}</div>`
    }
    function card([q, labels], index) {
      const materials = q.cost
        ? Book.cost(q.cost.used) || (q.cost.affordable ? '无需材料' : '')
        : q.changes.length
          ? '材料待确认'
          : '无需材料'
      const shortage = q.cost && !q.cost.affordable ? Book.cost(q.cost.missing) || '库存待确认' : ''
      const edits = q.changes
        .map(
          (c) =>
            `<div class="wkEdit">${sprite(c.id, 32, c.from.shiny)}<strong>${esc(name(c.id))}</strong><span>${level(c.from)} → ${level(c.to)}</span></div>`,
        )
        .join('')
      const members = q.changes.map((c) => name(c.id)).join('、')
      const who = q.changes.length
        ? q.changes.length <= 2
          ? esc(members)
          : '培养 ' + q.changes.length + ' 只'
        : '只换队'
      const when = finishTime(q, balls)
      const performance = shield
        ? number(q.value) + ' 伤害'
        : q.wins
          ? number(q.value) + ' 胜率'
          : '平均削血 ' + Duels.rate(q.fraction)
      const stats = shield
        ? ''
        : `<small>${q.wins} / ${q.n} 场${when ? ' · 平均' + (balls ? '抓到' : '过关') + ' ' + Duels.duration(when) : ''}</small>`
      const label = labels.length ? '目标 ' + labels.join(' / ') : '本轮最高'
      return `<details class="wkGoal" ${index === 0 ? 'open' : ''}><summary><strong>${label}</strong><span>${who}${shortage ? '<em>材料不足</em>' : ''}</span><b>${performance}</b></summary>
      <div class="wkGoalBody">${edits}<div class="wkSpend">${esc(materials)}${shortage ? '<strong>还缺 ' + esc(shortage) + '</strong>' : ''}</div>${stats}${(shield ? q.teams : [q]).map(roster).join('')}</div></details>`
    }
    const none =
      shield && !groups.size
        ? !g.tested
          ? '当前可选精灵的等级和阶数已满。'
          : '本轮未找到能增加总伤害的培养方案。'
        : ''
    const note = none || (unmet.length ? '本轮未达标　' + unmet.join('、') : '')
    return wrap(header + [...groups.entries()].map(card).join('') + (note ? `<p>${note}</p>` : ''))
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
    const title = shield
      ? `${active.length} 队合计约 ${fmt(amount, 0)} 伤害`
      : r.paceSeconds
        ? `预计最快 · 平均${balls ? '抓到' : '过关'} ${Duels.duration(expected)}`
        : `未测到胜场 · 平均削血 ${pct(r.fraction)}`
    const hint = shield
      ? r.unknownType
        ? '未确认属性，按无克制估算'
        : r.boostUnknown
          ? '首盾倍率待确认，按 1 倍估算'
          : '每只限用一次'
      : r.hpxDefault
        ? '三相 · 默认参数'
        : '4 倍速 · 含败局'
    const lineup = active
      .map((x, i) =>
        teamView(
          x,
          shield
            ? '第 ' + (i + 1) + ' 队'
            : (s.stage === 'worldCatch' && s.kind === 'arceus' ? '普通捕获' : stamps[r.tier]) + '推荐',
          shield,
          ui,
        ),
      )
      .join('')
    const advantage = !expected
      ? ''
      : r.bestWin?.value > r.value
        ? `比胜率优先队省 ${slow - expected < 0.05 ? '不到 0.1 秒' : Duels.duration(slow - expected)} · 胜率低 ${fmt((r.bestWin.value - r.value) * 100, 1)} 个百分点`
        : '这队胜率也最高'
    const rhythm = expected
      ? `<div class="wkRhythm"><b>${advantage}</b>${balls ? `<small>平均 ${Duels.duration(r.paceSeconds)} 投一球 · 预计 ${fmt(balls, 1)} 球</small>` : ''}</div>`
      : ''
    const compare =
      !shield && r.bestWin?.value > r.value
        ? `<details class="wkCompare"><summary>胜率最高队 · ${pct(r.bestWin.value)} · 平均${balls ? '抓到' : '过关'} ${Duels.duration(slow)}</summary>${teamView(r.bestWin, '胜率优先', false, ui)}</details>`
        : ''
    const bench = r.scores?.length
      ? `<details class="wkBench"><summary>其他人选 · 本场适性前 ${r.scores.length} 名</summary><div>${r.scores.map((m) => `<button type="button" data-do="mon:${m.id}">${sprite(m.id, 36, m.shiny)}<span>${esc(name(m.id))}<small>${m.rank} 阶 · Lv.${m.level}</small></span><b>${fmt(m.score)}</b></button>`).join('')}</div></details>`
      : ''
    const orders =
      r.orders?.length > 1
        ? `<details class="wkOrders"><summary>三相顺序 · ${r.orders.length} 种胜率</summary><div>${r.orders
            .slice()
            .sort((a, b) => a.value - b.value)
            .map((o) => `<div>${o.ids.map((id) => ui.types(id)).join(' → ')} <b>${pct(o.value)}</b></div>`)
            .join('')}</div></details>`
        : ''
    return `<div class="wkResults"><section class="wkPanel">
     <div class="wkBanner"><b>${title}</b><small>${hint}</small></div>
     ${rhythm}${lineup}${compare}${orders}
     <p>右上角为本场适性，当前可选精灵中最高为 100 分。</p>${bench}</section>
     <div data-wk-progress="${balls}">${goalPanel(goalJob, balls, ui)}</div>
     ${r.upgrades?.length ? training(r, ui) : ''}</div>`
  }
  function page(S, ui) {
    const { s, view, fresh } = context(S)
    const optionsForFight = options(view, s)
    const head = navigation(view, s, ui)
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
    return `<div class="page wkPage">${head}${!fresh ? ask : ''}${intro}${body}</div>`
  }
  globalThis.Weekly = { initial, options, change, page, links, goalPanel, finishTime }
})()
