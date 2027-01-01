'use strict'
window.Legends = (() => {
  const items = {
    auroraticket: ['极光船票', '对战塔达到 40 层后，在商店用 1,000 BP 兑换。四种形态共用一张。'],
    'adamant-orb': ['金刚宝珠', '持有由克希、艾姆利多和亚克诺姆后，去神奥天冠山拾取。'],
    'lustrous-orb': ['白玉宝珠', '持有由克希、艾姆利多和亚克诺姆后，去神奥天冠山拾取。'],
    'light-stone': ['光明石', '成为合众冠军后，去第 70 章古代城拾取。'],
    'dark-stone': ['黑暗石', '成为合众冠军后，去第 70 章古代城拾取。'],
    'reveal-glass': ['现形镜', '持有土地云后，去合众第 84 章 14 号道路拾取。'],
    gracidea: ['葛拉西蒂亚花', '白天带着陆上形态的谢米，去神奥第 50 章花苑花田领取。'],
    'zygarde-cell': ['基格尔德细胞', '持有哲尔尼亚斯和伊裴尔塔尔后，在卡洛斯击败野生宝可梦，收集到 100 个。'],
    'griseous-orb': ['白金宝珠'],
    'prison-bottle': ['惩戒之壶'],
    'burn-drive': ['火焰卡带'],
    'douse-drive': ['水流卡带'],
    'shock-drive': ['闪电卡带'],
    'chill-drive': ['冰冻卡带'],
  }
  const windows = {
    day: '白天',
    night: '夜间',
    new: '新月夜',
    full: '满月夜',
    raid: '周二对应团战开放时',
    form: '等本形态轮换开放',
  }
  // null opens the picker. Only an explicit choice of 0 runs the full collection.
  let target = null,
    useLoans = true,
    huntShiny = true,
    worker,
    cache,
    chapter = 0,
    index = 0
  // Keep every fight and first-clear reward, but show the unchanged lineup once.
  function compactSteps(steps) {
    const out = []
    for (const s of steps) {
      const last = out.at(-1)
      const team = s.battle?.team
      if (
        last?.kind === 'elite' &&
        (s.kind === 'elite' || s.kind === 'shine') &&
        last.id === s.id &&
        last.battle.tier + 1 === s.battle.tier &&
        last.battle.team.length === team.length &&
        team.every((m, i) => {
          const old = last.battle.team[i]
          return m.key === old.key && m.rank === old.rank && m.level === old.level
        })
      ) {
        out[out.length - 1] = { ...s, rounds: [...(last.rounds || [last]), s] }
      } else out.push(s)
    }
    return out
  }
  const compactPlan = (p) => ({
    ...p,
    steps: compactSteps(p.steps),
    alternatives: (p.alternatives || []).map((q) => ({
      ...q,
      forecast: q.conditional || q.floor < 3000,
      steps: compactSteps(q.steps),
    })),
  })
  // An older cached worker can still return a low-win route. Check each
  // battle before merging steps or showing even the first training action.
  function verifiedPlan(p, forecast = false) {
    const last = p.steps?.at(-1)
    if (last?.kind !== 'shine' || last.id !== p.id || last.battle?.tier !== 6) return false
    return p.steps.every((s) => {
      const b = s.battle
      if (!b) return !['catch', 'elite', 'shine'].includes(s.kind)
      return (
        b.target === s.id &&
        b.wins === b.checks?.[0] + b.checks?.[1] &&
        b.runs === 6000 &&
        b.checks?.length === 2 &&
        Array.isArray(b.checks) &&
        b.checks.every((n) => Number.isInteger(n) && n <= 3000 && n >= (forecast === true ? 2850 : 3000))
      )
    })
  }
  let ratings
  function stop() {
    worker?.terminate()
    worker = null
  }
  function leave() {
    stop()
    target = null
  }
  function mount(root, S, ui) {
    stop()
    const { get, name, esc, sprite, stage, region, b, cost } = ui
    const $ = (q) => root.querySelector(q)
    const button = (label, key, value = '', cls = 'chip') =>
      `<button type="button" data-lg-${key}="${value}" class="${cls}">${label}</button>`
    const draw = (id, sz = 40, shiny = false) => sprite(id, sz, shiny)
    const link = (id) => b(esc(name(id)), 'mon:' + id, 'lgLink')
    const gem = (key, n) => esc(cost({ [key]: n }))
    const clock = Live.captureCalendar(new Date())
    const owned = S.box ? S.targets.filter((t) => t.normalDone).map((t) => t.id) : []
    const done = S.box ? S.targets.filter((t) => t.reg).map((t) => t.id) : []
    const loans = S.box ? S.info?.loans || [] : []
    const stamp = JSON.stringify([clock, owned, done, S.clock?.day, loans])
    let plans = [],
      blocked = []
    let variant = 0
    const basePlan = () => [...plans, ...blocked][chapter]
    const current = () => (variant ? basePlan()?.alternatives?.[variant - 1] : basePlan())
    const battleTitle = (id, tier) =>
      tier === 6
        ? '捕捉闪光' + name(id)
        : tier
          ? '挑战' + name(id) + ' · 精英 ' + stage[tier]
          : '捕捉普通' + name(id)
    const attrs = { atk: '物攻', spa: '特攻', spd: '特防', def: '物防', spe: '速度' }
    const colors = { atk: '红色', spa: '蓝色', spd: '绿色', def: '黄色', spe: '粉色' }
    const label = (m) => (m.shiny ? '✦ ' : '') + name(m.id)
    const rate = (b) =>
      b.wins === b.runs ? '全胜' : (Math.floor((10000 * b.wins) / b.runs) / 100).toFixed(2) + '%'
    const guestOf = (s) => s.battle?.team.find((m) => m.source === 'loan')
    const loanText = (m) => '向' + DuelPlans.lender(m, loans) + '借 ' + label(m)
    function outlineTitle(s) {
      const guest = guestOf(s)
      return title(s) + (guest ? ' · ' + loanText(guest) : '')
    }
    function title(s) {
      const n = name(s.id)
      if (s.rounds) {
        const from = s.rounds[0].battle.tier
        const to = Math.min(5, s.battle.tier)
        return (
          (s.kind === 'shine' ? '' : n + ' · ') +
          '精英 ' +
          stage[from] +
          (to > from ? '～' + stage[to] : '') +
          (s.kind === 'shine' ? ' → 捕捉闪光' + n : '')
        )
      }
      switch (s.kind) {
        case 'region':
          return '通关' + region[s.region] + '联盟'
        case 'under':
          return '解锁地下通道'
        case 'item':
          return '准备' + items[s.item][0] + (s.quantity > 1 ? ' × ' + s.quantity : '')
        case 'roam':
          return '在' + region[s.region] + '抓' + n
        case 'dex':
          return s.id === 719 ? '先获得小碎钻' : '补齐' + n + '的图鉴条件'
        case 'recruit':
          return '补抓 ' + s.recruits.map(label).join('、')
        case 'taste':
          return (
            '调整口味 · ' + s.recipes.map((r) => label(r) + ' ' + colors[r.up] + ' × ' + r.count).join('、')
          )
        case 'bonus':
          return (
            '补闪光图鉴 · ' +
            s.regions.map((r) => region[r.region] + ' ' + r.registered + ' → ' + r.need + ' 种').join('、')
          )
        case 'train':
          return (
            '培养 ' +
            s.changes
              .map(
                (c) =>
                  (c.shiny ? '✦ ' : '') +
                  name(c.id) +
                  ' ' +
                  (c.rank !== c.fromRank ? c.fromRank + ' → ' + c.rank + ' 阶' : '练到 Lv.' + c.level),
              )
              .join('、')
          )
        default:
          return battleTitle(s.id, s.battle.tier)
      }
    }
    function rating(m, target) {
      const r = HandbookRatings.formScore(m.id)
      if (!r) return ''
      const col = HandbookRatings.scoreKeys.bosses.indexOf(target)
      const versus = r.detail.bosses?.[col]
      const overall = HandbookRatings.grade(r.scores.overall).toFixed(1)
      return (
        '综合 ' +
        overall +
        (Number.isFinite(versus) ? ' · 对位 ' + HandbookRatings.grade(versus, 'bosses', col).toFixed(1) : '')
      )
    }
    function reward(s) {
      return s.reward ? gem(s.reward, 1) : s.prize ? items[s.prize][0] : ''
    }
    function results(s) {
      const x = s.battle
      if (!s.rounds)
        return `<div class="lgBar"><b>首领战复测 · ${x.wins.toLocaleString('en-US')}/6,000 胜（${rate(x)}）</b>${button('带队试阵', 'try')}</div>`
      return `<div class="lgSeries"><div class="lgBar"><b>同一队按顺序打，每关复测 6,000 场</b><small>点关卡试阵</small></div>
        <div class="lgRounds">${s.rounds.map(({ battle: x }, i) => button((x.tier === 6 ? '闪光' : '精英 ' + stage[x.tier]) + '<b>' + rate(x) + '</b>', 'try', i, x.wins === x.runs ? '' : 'lgWarn')).join('')}</div></div>`
    }
    function details(s) {
      const wins = (s.rounds || [s]).filter(reward)
      return `<details class="lgWhy"><summary>查看逐关胜场、队员评分${wins.length ? '和首通奖励' : ''}</summary>
      ${(s.rounds || [s]).map(({ battle: x }) => '<p>' + esc(battleTitle(x.target, x.tier)) + ' · 两批各胜 ' + x.checks.join('、') + ' 场（每批 3,000 场）</p>').join('')}
      ${s.compared?.length ? '<p>闪光战试过的自有神兽和 Mega · ' + s.compared.map((id) => esc(name(id))).join('、') + '</p>' : ''}
      <p>${HandbookRatings.formScore(s.id)?.detail.bosses ? '对位分衡量单只精灵对' + esc(name(s.id)) + '的表现。' : '对位分暂不可用。'}配队还会比较现有练度、升阶花费和各关模拟胜场。</p>
      ${s.battle.team.map((m) => '<div class="lgBar"><span>' + esc(name(m.id)) + '</span><small>' + rating(m, s.id) + '</small></div>').join('')}
      ${wins.map((r) => '<p>精英 ' + stage[r.battle.tier] + ' 首通 · ' + reward(r) + '</p>').join('')}</details>`
    }
    function shinySources() {
      const field = new Set(D.field.flat().map(([id]) => id))
      return D.dex
        .filter((m) => {
          if (m.noShiny || m.legendary || m.mythical || m.id !== m.num) return false
          for (let depth = 0; m && depth < 3; depth++) {
            if (field.has(m.id)) return true
            m = m.evoFrom && get(m.evoFrom.id)
          }
          return false
        })
        .map((m) => m.id)
    }
    function source(id) {
      let m = get(id),
        chain = [],
        seen = new Set()
      while (m && !seen.has(m.id)) {
        seen.add(m.id)
        if (m.habitats?.length)
          return esc(m.habitats[0]) + (chain.length ? ' · ' + chain.reverse().join(' → ') : '')
        const e = m.evoFrom
        if (!e) break
        chain.push(
          esc(e.nameZh) +
            ' ' +
            esc(e.cond) +
            (e.itemSource?.first?.zh ? '（' + esc(e.itemSource.first.zh) + '）' : ''),
        )
        m = get(e.id)
      }
      return chain.reverse().join(' → ') || '查看图鉴获取方式'
    }
    function training(c, id) {
      const details = c.pay
        .map((p) => {
          const cave = Object.keys(Live.caveMeta || {}).find((k) =>
            Live.caveMeta[k].types.includes(p.k.split(':')[0]),
          )
          const missing = S.info?.gems ? (p.missing ? '还缺 ' + p.missing : '已有足够宝石') : '库存待核对'
          return `<div>${gem(p.k, p.qty)}<small>${missing}${p.missing && Live.caveNames[cave] ? ' · ' + Live.caveNames[cave] : ''}</small></div>`
        })
        .join('')
      return `<div class="lgUnit">${draw(c.id, 38, c.shiny)}<div>${c.shiny ? '<b>✦ 闪光</b> ' : '普通 '}${link(c.id)}<small>${rating(c, id)}</small>
      <p>${c.rank > c.fromRank ? (c.fromLevel < 100 ? '未满级先练到满级 · ' : '') + c.fromRank + ' 阶 → ' + c.rank + ' 阶 · 升阶后练回满级' : '练到 Lv.' + c.level}</p></div>${details ? '<div>' + details + '</div>' : ''}</div>`
    }
    function body(s) {
      const n = esc(name(s.id)),
        l = get(s.id)?.legendInfo
      if (s.kind === 'region') return '先成为' + region[s.region] + '冠军，再继续这条路线。'
      if (s.kind === 'under') return '取得神奥森林徽章，开放神兽精英挑战。'
      if (s.kind === 'item') {
        const how =
          items[s.item][1] || '核对' + esc(name(s.elite[0])) + '精英 ' + stage[s.elite[1]] + ' 的首通奖励。'
        return '<p>挑战' + n + '前需要' + items[s.item][0] + '。已有可跳过。</p>' + how
      }
      if (s.kind === 'roam')
        return `成为${region[s.region]}冠军后，在地图上找${n}的游走标记。去标记所在的户外道路遇敌并投球。`
      if (s.kind === 'dex')
        return `<p>${esc(l?.cond)}</p>${S.box ? 'Box 未确认 ' + s.missing.length + ' 种' : '按游戏图鉴核对'}<details><summary>查看所需精灵</summary>${s.missing.map(link).join('、')}</details>`
      if (s.kind === 'bonus')
        return (
          s.regions
            .map(
              (r) =>
                '<p>' +
                region[r.region] +
                '闪光图鉴收集到 ' +
                r.need +
                ' 种，地区加成达到 ' +
                r.bonus +
                '%。当前已登记 ' +
                r.registered +
                ' 种。</p>',
            )
            .join('') + '已补抓的闪光也算在内。达标后同步 Box 再核对。'
        )
      if (s.kind === 'taste') {
        const random = s.recipes.some((r) => r.roll)
        return (
          (random
            ? '<p class="lgWarn">先用「宝可方块」核对彩虹方块顺序。洗出指定加减项后，再喂纯色方块。洗不到就先停，别升阶。</p>'
            : '<p>保留现有减项，按下列数量补到 +20%。</p>') +
          s.recipes
            .map(
              (r) => `<div class="lgUnit">${draw(r.id, 38, r.shiny)}<div><b>${esc(label(r))}</b>
        <p>${r.roll ? '彩虹洗到 ↑' + attrs[r.up] + ' ↓' + attrs[r.down] : '沿用 ↓' + attrs[r.down]} · 目标${attrs[r.up]} +20%</p></div><div>${colors[r.up]}方块 × ${r.count}<small>${!S.info?.items ? '库存待核对' : r.missing ? '还缺 ' + r.missing : '库存足够'}</small></div></div>`,
            )
            .join('') +
          '<p>合众第 66 章解锁。彩虹方块用量因个体而异，另计。</p>' +
          b('去宝可方块核对', 'go:taste', 'chip')
        )
      }
      if (s.kind === 'recruit')
        return (
          `<p>为「${esc(battleTitle(s.id, s.tier))}」准备</p>` +
          s.recruits
            .map(
              (m) =>
                `<div class="lgUnit">${draw(m.id, 40, m.shiny)}<div>${m.shiny ? '✦ 需要闪光 ' : ''}${link(m.id)}<p>${source(m.id)}</p></div></div>`,
            )
            .join('')
        )
      if (s.kind === 'train') {
        const next = current().steps[index + 1]
        return (
          `<p>用于「${esc(next?.rounds ? title(next) : battleTitle(s.id, s.tier))}」</p>` +
          s.changes.map((c) => training(c, s.id)).join('') +
          (s.changes.some((c) => c.stones) ? b('去地下通道找宝石', 'go:caves', 'chip') : '')
        )
      }
      const x = s.battle
      const guest = guestOf(s)
      const location = [l?.place, windows[s.window]].filter(Boolean).join(' · ')
      return `<p>${esc(location)}</p>
       ${s.kind === 'catch' && l?.cond ? '<p>' + esc(l.cond) + '</p>' : ''}
       ${guest ? '<p><b>' + esc(loanText(guest)) + '</b> · 仅本关使用，无需培养。</p>' : ''}
       <div class="lgParty">${x.team
         .map(
           (
             m,
             i,
           ) => `<button data-do="mon:${m.id}"><small>${i + 1} · ${{ box: 'Box', loan: '好友借用', route: '沿途抓', add: '补抓', shine: '沿途闪光', hunt: '补抓闪光' }[m.source]}</small>
       ${draw(m.id, 44, m.shiny)}<b>${m.shiny ? '✦ ' : ''}${esc(name(m.id))}</b><small>Lv.${m.level} · ${m.rank} 阶${m.ban?.length ? ' · 有禁招' : ''}</small></button>`,
         )
         .join('')}</div>
       ${results(s)}${details(s)}
       ${s.kind === 'shine' ? '<p>胜场只统计战斗。击败后还要投球，捕获可能失败。</p>' : ''}`
    }
    function weakest(plan) {
      return plan.steps
        .flatMap((x) => x.rounds || [x])
        .filter((x) => x.battle)
        .sort((a, b) => a.battle.wins - b.battle.wins)[0].battle
    }
    function comparisonLine(q) {
      const worst = weakest(q)
      const outcome =
        worst.wins === worst.runs
          ? '每关全胜'
          : '最低一关 · ' +
            esc(battleTitle(worst.target, worst.tier)) +
            ' ' +
            rate(worst) +
            '（败 ' +
            (worst.runs - worst.wins) +
            ' 场）'
      return (
        '<p>' +
        (q.anchor.shiny ? '先抓闪光' : '用普通版') +
        ' · ' +
        q.steps.length +
        ' 步，宝石 ' +
        q.stones +
        ' 颗，补抓 ' +
        q.extra +
        ' 只。' +
        outcome +
        '</p>'
      )
    }
    function coreChoice(p, last) {
      const a = p.anchor,
        base = basePlan()
      if (!a) return ''
      const other = last.team.filter((m) => m.id !== a.id)
      const rooms = (a.caves || []).map((k) => Live.caveNames?.[k] || k)
      const alternatives = [base, ...base.alternatives]
      const capture = p.steps.findIndex(
        (s) => s.id === a.id && (a.shiny ? s.kind === 'shine' : ['roam', 'catch'].includes(s.kind)),
      )
      const mode = a.owned ? '已有' : a.shiny ? '先抓闪光' : '先抓普通版'
      const extra = p.steps
        .flatMap((s) => s.changes || [])
        .filter(
          (m) =>
            !m.shiny &&
            m.stones &&
            m.id !== a.id &&
            p.steps.some((s) => s.id === m.id && s.forId === a.id && s.kind === 'catch'),
        )
      const helpers = p.steps
        .filter((s) => s.kind === 'shine' || s.kind === 'catch' || s.kind === 'roam')
        .filter((s) => s.forId === a.id || (s.id === a.id && s.kind === 'shine'))
        .map((s) => (s.kind === 'shine' ? '✦ ' : '') + name(s.id))
      const pick = (q, i) =>
        button(
          (q.anchor.shiny ? '闪光' : '普通') + esc(name(q.anchor.id)) + ' · ' + q.stones + ' 颗',
          'variant',
          i,
          i === variant ? 'primary' : 'chip',
        )
      return `<section class="lgCore">
       <div class="lgBar"><strong>${draw(a.id, 36, a.shiny)} 神兽位 · ${esc((a.shiny ? '✦ ' : '') + name(a.id))}</strong><b>${mode}</b></div>
       <p>队友 · ${other.map((m) => (m.source === 'loan' ? '借 ' : '') + esc(label(m))).join('、')}</p>
       ${!a.owned && capture >= 0 ? '<p>第 ' + (capture + 1) + ' 步获得' + esc(name(a.id)) + ' · ' + esc([get(a.id)?.legendInfo?.place, windows[p.steps[capture].window]].filter(Boolean).join(' · ')) + '</p>' : ''}
       ${helpers.length > 1 ? '<p>先后顺序 · ' + helpers.map(esc).join(' → ') + ' → ✦ ' + esc(name(p.id)) + '</p>' : ''}
       ${alternatives.length > 1 ? '<div class="lgVariants">' + alternatives.map(pick).join('') + '</div>' : ''}
       ${!a.shiny && a.invested && rooms.length >= 3 ? '<small>普通版还需 ' + a.invested + ' 颗宝石，有 ' + rooms.length + ' 个洞窟评分达到 90。</small>' : ''}
       <details class="lgWhy"><summary>为什么选它 · 获取与培养成本</summary>
       <p>${a.owned ? '复用 Box 里的队员。' : capture >= 0 ? '第 ' + (capture + 1) + ' 步获得。前面的步骤已包含获取条件和过关队伍。' : '先按路线获得，再投入培养。'}这只还要投入 ${a.invested} 颗宝石。</p>
       ${alternatives.length > 1 ? alternatives.map(comparisonLine).join('') : ''}
       ${extra.map((m) => '<p>前置队还要练普通' + esc(name(m.id)) + '，用 ' + m.stones + ' 颗宝石，已计入总数。</p>').join('')}
       ${a.blocked ? '<p>先抓闪光的方案卡在「' + esc(battleTitle(a.blocked.target, a.blocked.tier)) + '」，暂未通过逐关复测。</p>' : ''}
       ${a.shiny ? '<p>闪光版按地区图鉴加成 +' + (last.team.find((m) => m.id === a.id)?.shinyBonus || 0) + '% 复测。' + (a.owned ? '沿用已有练度。' : '前置培养已计入总数。') + '</p>' : a.invested ? '<p>普通版的升阶不能转给闪光版。后续若再练一只，需另付升阶材料。</p>' : ''}
       ${rooms.length ? '<p>地下通道单洞评分 ≥90 · ' + rooms.map(esc).join('、') + '。用于估计能否多处复用，实际派遣还要看队友。</p>' : ''}
       ${a.ranking?.length ? '<p>神兽位初筛 · 固定 ' + a.mates.map((id) => esc(name(id))).join('、') + '，对比 ' + a.total + ' 个可组队的神兽形态。按满级五阶和目标口味各试 ' + a.runs + ' 场，同胜场再看该位平均伤害。最终队伍另按成本调整、逐关复测。</p>' + a.ranking.map((m, i) => '<div class="lgBar"><span>' + (i + 1) + ' · ' + esc(name(m.id)) + '</span><small>' + m.wins + '/' + a.runs + ' 胜 · 均伤 ' + m.damage + '</small></div>').join('') : ''}
       </details></section>`
    }
    function showStep() {
      const p = current()
      if (!p) return
      const { steps, failure } = p
      if (failure) {
        const title = battleTitle(failure.target, failure.tier)
        $('[data-lg-focus]').innerHTML = `<section class="lgCard lgHero">
          <div class="lgBar">${draw(p.id, 58, true)}<div><small>未找到全胜路线</small><h2>✦ 闪光${esc(name(p.id))}</h2></div>
          ${target ? button('计算全部收集路线', 'pick', 0) : button('单独规划', 'pick', p.id)}</div></section>
          <section class="lgCard lgAction"><h3>先别花宝石</h3>
          <p>卡在「${esc(title)}」。${failure.validation ? '候选队通过了初筛，但在独立复测中出现败场。' : '本轮没有找到能通过全胜筛选的队伍。'}</p>
          <p>${S.box ? (target ? '本轮调整队伍和口味后，仍没有每关两批都达到 95% 的完整路线。' : '点「单独规划」继续试口味、补抓和高胜率方案。') : '示例没有已练好的队员。同步 Box 后，会用你的实际队伍重新计算。'}</p>
          ${failure.compared?.length ? '<details class="lgWhy"><summary>试过的自有神兽和 Mega</summary>' + failure.compared.map((id) => esc(name(id))).join('、') + '</details>' : ''}
          <div class="lgBar">${S.box ? button('换个闪光目标', 'choose', '', 'primary') : b('同步 Box', 'sync', 'primary')}${b('查看这一战', 'fight:' + failure.target + ':' + (failure.tier || 7), 'chip')}</div>
          </section>`
        return
      }
      const s = steps[index]
      const end = index === steps.length - 1
      const last = steps.at(-1).battle
      const worst = weakest(p)
      const hunts = steps.flatMap((s) => s.recruits || []).filter((m) => m.shiny)
      const conditions = [
        steps.some((s) => s.recipes?.some((r) => r.roll)) && '洗出指定口味',
        steps.some((s) => s.kind === 'bonus') && '满足闪光图鉴要求',
        hunts.length && '补抓闪光' + hunts.map((m) => name(m.id)).join('、'),
      ].filter(Boolean)
      const borrowed = steps
        .map((s, i) => {
          const m = guestOf(s)
          return m ? '第 ' + (i + 1) + ' 步' + esc(loanText(m)) : ''
        })
        .filter(Boolean)
      $('[data-lg-focus]').innerHTML = `<section class="lgCard lgHero">
       <div class="lgBar">${draw(p.id, 58, true)}<div><small>${p.forecast ? (p.conditional ? '条件预演' : '高胜率预演') : target ? '指定目标' : '收集路线 · 第 ' + (chapter + 1) + ' 只'}</small>
        <h2>✦ 闪光${esc(name(p.id))}</h2></div>
        ${!target ? button('单独规划', 'pick', p.id) : button('计算全部收集路线', 'pick', 0)}</div>
        ${chapter && !target ? '<p class="lgWarn">以下假设前 ' + chapter + ' 个目标都已完成。想从当前 Box 出发，请点「单独规划」。</p>' : ''}
        <div class="lgBar"><span>${steps.length === 1 ? '直接挑战' : '共 ' + steps.length + ' 步'}${p.extra ? ' · 补抓 ' + p.extra + ' 只' : ''} · 宝石 ${p.stones} 颗${S.info?.gems && p.missing ? '（缺 ' + p.missing + '）' : ''}</span>
        ${!end ? button('看最后一战', 'step', steps.length - 1, 'chip headAction') : ''}</div>
        <p><b>${worst.wins === 6000 ? '按方案培养后 · 每关复测 6,000 场全胜' : '培养后 · 闪光战 ' + rate(last)}</b>${worst.wins === 6000 || worst === last ? '' : ' · 最低一关 ' + esc(battleTitle(worst.target, worst.tier)) + ' ' + rate(worst)}</p>
        ${conditions.length ? '<p class="lgWarn">先' + esc(conditions.join('、')) + '，达标再花宝石。</p>' : ''}
        ${target && S.box && (hunts.length || !huntShiny) ? button(huntShiny ? '不额外补抓闪光' : '优先补抓闪光', 'hunt') : ''}
        <small>${worst.wins === 6000 ? '实战仍可能输' : '每关复测 6,000 场，有败场，可能需要重试'}，投球另算。</small>
        ${borrowed.length ? '<p><b>好友借用</b> · ' + borrowed.join('、') + '</p>' : ''}
        ${coreChoice(p, last)}
       </section>
       ${
         s
           ? `<section class="lgCard lgAction">
         ${
           steps.length > 1
             ? `<div class="lgBar"><b class="lgIndex">第 ${index + 1} 步</b>
         ${button('查看全部 ' + steps.length + ' 步', 'expand', '', 'chip headAction')}</div>
         <progress aria-label="当前预览步骤" max="${steps.length}" value="${index + 1}"></progress>`
             : ''
         }
         <h3>${s.kind === 'taste' ? '调整口味' : s.kind === 'train' ? '培养队员' : s.kind === 'recruit' ? '补抓队员' : esc(title(s))}</h3><div class="lgBody">
         ${s.forId ? '<p>先取得' + (s.kind === 'shine' ? '闪光' : '') + esc(name(s.id)) + '，为挑战' + esc(name(s.forId)) + '做准备。</p>' : ''}${body(s)}</div>
         <div class="lgBar lgFoot">${index ? button('上一步', 'step', index - 1) : '<span></span>'}
          ${!end ? button('下一步　›', 'step', index + 1, 'primary') : !target && chapter + 1 < plans.length ? button('下一只　›', 'chapter', chapter + 1, 'primary') : b('同步 Box', 'sync', 'primary')}</div>
         ${!end ? '<small>接下来 · ' + esc(outlineTitle(steps[index + 1])) + '</small>' : ''}
       </section>`
           : ''
       }
       ${
         steps.length > 1
           ? `<details class="lgCard" data-lg-outline><summary>全部步骤</summary>
       ${steps.map((s, i) => button('<span>' + (i + 1) + '</span>' + esc(outlineTitle(s)), 'step', i, 'lgRow' + (index === i ? ' active' : ''))).join('')}</details>`
           : ''
       }`
    }
    function tracks() {
      const host = $('[data-lg-tracks]')
      if (!host || target) return
      const rows = [...plans, ...blocked]
      host.innerHTML = `<summary>全部闪光目标 · ${plans.length} 条路线${blocked.length ? ' · ' + blocked.length + ' 条卡住' : ''}</summary>
       ${rows.map((p, i) => button(`<span>${i + 1}</span>${draw(p.id, 30, true)}${esc(name(p.id))}<small>${p.failure ? '未达全胜' : p.steps.length + ' 步 · 宝石 ' + p.stones + ' 颗'}</small>`, 'chapter', i, 'lgRow' + (i === chapter ? ' active' : ''))).join('')}`
    }
    function choices(q = '') {
      $('[data-lg-options]').innerHTML =
        S.targets
          .filter((t) => [name(t.id), t.id, get(t.id)?.num].join(' ').includes(q.trim()))
          .map((t) =>
            button(
              draw(t.id, 34, true) + esc(name(t.id)) + (done.includes(t.id) ? ' ✓' : ''),
              'pick',
              t.id,
              'lgChoice',
            ),
          )
          .join('') || '未找到目标'
    }
    async function start() {
      stop()
      const again =
        cache &&
        cache.box === S.box &&
        cache.stamp === stamp &&
        cache.target === target &&
        cache.useLoans === useLoans &&
        cache.huntShiny === huntShiny
      if (!again) chapter = index = 0
      variant = again ? cache.variant || 0 : 0
      plans = []
      blocked = []
      root.innerHTML = `<section class="lgBar lgTop">
        ${target === null ? '<strong>指定闪光目标</strong>' : button('更换闪光目标', 'choose', '', 'primary')}
        ${
          loans.length
            ? `<div class="duScope" role="group" aria-label="好友借用范围">
          ${['当前可借', '仅自有'].map((text, i) => `<button type="button" data-lg-loans="${1 - i}" class="${useLoans === (i === 0) ? 'on' : ''}" aria-pressed="${useLoans === (i === 0)}">${text}</button>`).join('')}
        </div>`
            : ''
        }
        <span>${S.box ? '已收集 ' + done.length + ' / ' + S.targets.length : target === null ? '未同步 · 可用示例试算' : '未同步 · 示例路线'}</span>
        ${b('同步 Box', 'sync', 'chip')}${b('导入', 'file', 'chip')}</section>
        <section class="lgCard" data-lg-picker${target === null ? '' : ' hidden'}><input type="search" placeholder="搜名字或编号，如凤王" aria-label="搜索闪光目标"><div data-lg-options></div></section>
        <div data-lg-status role="status"></div>
        <div data-lg-focus></div>
        ${target ? '' : '<details data-lg-tracks class="lgCard" hidden></details>'}
        <details class="lgCard lgNote"><summary>路线怎么算</summary>
        <p>${S.box ? '从实际等级、阶数、口味和禁招出发。' : '示例按六区联盟已通关，尚无神兽和已练队员。'}本工具覆盖神兽对战的 ${S.targets.length} 个闪光目标。只补需要的普通神兽，抓到后可用于后续战斗。阿尔宙斯另见${b('每周备战', 'go:weekly', 'lgLink')}。</p>
        <p>${loans.length ? '选「当前可借」会比较好友卡，选「仅自有」会排除借用。' : '同步好友名单后可比较借用方案。'}普通定点、精英首通和闪光捕获每队至多借一只，不能借神兽或幻兽。按今日剩余额度规划，已用卡不重复安排。跨日或好友更换精灵后请重新同步。</p>
        <p>会比较可出战的神兽、Mega 和普通队员。精英与闪光每队最多一只传说或幻之宝可梦、一个 Mega 形态。同队同练度能连打的关卡合并展示，仍需在游戏中逐关挑战。</p>
        <p>按前面的步骤都已完成预演。宝石按库存和预计首通奖励逐步扣算，未同步时显示需求量。补抓队员另需练级，经验、道具和投球另计。普通定点、精英和闪光首领战逐关独立复测两批，每批 3,000 场。优先找逐关全胜的队伍。指定目标时还会试口味和补抓。条件预演和高胜率预演要求每关每批至少赢 2,850 场（95%），不计入已完成进度。若闪光队员的前置还需大批补闪光，会再试一只可先取得的神兽。模拟从满血开始，不含前置野战和投球。</p>
        <p>升阶优先试已有闪光。指定目标时，普通队员从零升到 3 阶以上，还会试算先补抓闪光再培养。普通神兽升阶会增加后续再练闪光的成本。若至少三个洞窟单项评分达到 90 分，按可跨洞复用处理，降低重复培养的惩罚。洞窟评分无法证明实际出场次数。</p>
        <p>切换步骤只影响预览。抓到后同步 Box 即可重算。</p></details>`
      const status = $('[data-lg-status]')
      if (target === null) {
        choices()
        $('[data-lg-focus]').innerHTML = `<div class="lgBar lgTop"><small>选一只开始规划，✓ 表示已收集</small>
          ${button(S.box ? '计算全部收集路线' : '试算全部收集路线', 'pick', 0)}</div>`
        return
      }
      function finish(r) {
        const forecasts = (r.forecasts || []).map((p) => compactPlan({ ...p, forecast: true }))
        plans = [...r.plans.map(compactPlan), ...forecasts]
        blocked = r.blocked.filter((p) => !forecasts.some((x) => x.id === p.id)).map(compactPlan)
        if (!current()) chapter = index = variant = 0
        status.textContent = target
          ? ''
          : blocked.length
            ? '有 ' + blocked.length + ' 个目标未达全胜，可展开下方清单查看。'
            : ''
        if (!current())
          status.innerHTML = target
            ? '已收集闪光' + esc(name(target)) + '。' + button('换个目标', 'choose')
            : '已收集全部闪光目标。'
        else if (target || !$('.lgHero') || again) showStep()
        if (!target && current()) {
          $('[data-lg-tracks]').hidden = false
          tracks()
        }
      }
      if (again) return finish(cache.result)
      const heading = target ? '正在规划闪光' + name(target) : '正在计算收集路线'
      status.innerHTML = `<div class="waiting"><div class="inline"><strong>${esc(heading)}</strong>${button('停止', 'stop', '', 'bare')}</div>
        <progress aria-label="路线计算进度" max="100" value="0"></progress><small>正在准备队员和评分…</small></div>`
      const meter = status.querySelector('progress')
      const caption = status.querySelector('strong')
      const detail = status.querySelector('small')
      function fail(msg) {
        stop()
        status.innerHTML = esc(msg) + button('重新计算', 'retry')
      }
      try {
        const w = (worker = new Worker('work/planner.js'))
        w.onmessage = ({ data }) => {
          if (w !== worker || !root.isConnected) return
          if (data.error) return fail(data.error)
          if (
            (data.preview && !data.preview.failure && !verifiedPlan(data.preview)) ||
            (data.result &&
              (!data.result.plans.every((p) => verifiedPlan(p)) ||
                data.result.forecasts?.some((p) => !verifiedPlan(p, true)) ||
                [...data.result.plans, ...(data.result.forecasts || [])].some((p) =>
                  p.alternatives?.some((q) => !verifiedPlan(q, true)),
                )))
          )
            return fail('缺少逐关复测记录，已暂停推荐。请刷新页面后重算。')
          if (data.result) {
            stop()
            cache = { box: S.box, stamp, target, useLoans, huntShiny, result: data.result }
            finish(data.result)
            return
          }
          if (Number.isFinite(data.value)) {
            meter.value = Math.max(meter.value, data.value)
            caption.textContent = heading + ' · ' + meter.value + '%'
          }
          if (data.preview && !data.preview.failure && !target) {
            plans.push(compactPlan(data.preview))
            if (
              plans.length === 1 ||
              (chapter === 0 && plans.length === 2 && index === plans[0].steps.length - 1)
            )
              showStep()
          }
          detail.textContent =
            (data.label || '') + (!target && plans.length ? ' · 已找到 ' + plans.length + ' 条全胜路线' : '')
        }
        w.onerror = () => {
          if (w === worker) fail('计算程序加载失败')
        }
        const chunks = window.handbookChunks
        if (chunks?.needs('bosses') || chunks?.needs('biomes')) {
          await Promise.all(
            ['bosses', 'biomes'].filter((k) => chunks.needs(k)).map((k) => chunks.scores(k).catch(() => {})),
          )
          if (w !== worker || !root.isConnected) return
        }
        const available = !chunks?.needs('bosses')
        const scores = ratings ?? {
          keys: available ? HandbookRatings.scoreKeys.bosses : [],
          byId: Object.fromEntries(
            HandbookRatings.scoreRoster().map((r) => [
              r.id,
              {
                overall: r.scores.overall,
                bosses: r.scores.bosses,
                match: r.detail.bosses,
                caves: (HandbookRatings.scoreKeys.biomes || []).filter(
                  (_, i) => HandbookRatings.grade(r.detail.biomes?.[i], 'biomes', i) >= 90,
                ),
              },
            ]),
          ),
        }
        if (available && !chunks?.needs('biomes')) ratings = scores
        w.postMessage({
          box: S.box,
          info: useLoans ? { loans } : undefined,
          gems: S.info?.gems,
          items: S.info?.items,
          opt: {
            ...clock,
            mode: 'legends',
            useLoans,
            day: S.clock?.day,
            shinySources: S.box && target && huntShiny ? shinySources() : [],
            switches: S.info?.seq?.map((m) => m.sw),
            ratings: scores,
            form: S.clock?.form,
            target,
            owned,
            done,
            dex: S.box ? [...S.normal] : [],
          },
        })
      } catch (e) {
        fail(e.message)
      }
    }
    root.onclick = (e) => {
      const btn = e.target.closest('button')
      if (!btn) return
      const d = btn.dataset
      if ('lgStop' in d) {
        stop()
        $('[data-lg-status]').innerHTML = '已停止计算。' + button('重新计算', 'retry')
        return
      }
      if ('lgHunt' in d) {
        huntShiny = !huntShiny
        start()
        return
      }
      if ('lgLoans' in d) {
        const enabled = d.lgLoans === '1'
        if (useLoans !== enabled) {
          useLoans = enabled
          start()
        }
        return
      }
      if ('lgChoose' in d) {
        const el = $('[data-lg-picker]')
        el.hidden = btn.closest('.lgAction') ? false : !el.hidden
        if (!el.hidden) {
          root.scrollTop = 0
          el.querySelector('input').value = ''
          el.querySelector('input').focus()
          choices(el.querySelector('input').value)
        }
      }
      if ('lgPick' in d || 'lgRetry' in d) {
        if ('lgPick' in d) {
          target = +d.lgPick
          huntShiny = true
        }
        chapter = index = 0
        start()
      }
      if ('lgVariant' in d) {
        variant = +d.lgVariant
        if (cache) cache.variant = variant
        index = 0
        showStep()
      }
      if ('lgStep' in d || 'lgChapter' in d) {
        if ('lgChapter' in d) {
          variant = 0
          if (cache) cache.variant = 0
          chapter = +d.lgChapter
          index = 0
          $('[data-lg-tracks]').open = false
          tracks()
        } else index = +d.lgStep
        showStep()
        if ('lgStep' in d) $('.lgAction')?.scrollIntoView({ block: 'start' })
        else root.scrollTop = 0
      }
      if ('lgExpand' in d) {
        const el = $('[data-lg-outline]')
        el.open = true
        el.scrollIntoView({ block: 'start' })
      }
      if ('lgTry' in d) {
        const step = current().steps[index]
        ui.tryTeam((step.rounds?.[+d.lgTry] || step).battle)
      }
    }
    root.oninput = (e) => {
      if (e.target.matches('input')) choices(e.target.value)
    }
    start()
  }
  return { mount, leave, compactSteps, verifiedPlan }
})()
