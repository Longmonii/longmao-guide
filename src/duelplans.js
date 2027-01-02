'use strict'
;(() => {
  function lender(m, loans = []) {
    if (m?.source !== 'loan') return ''
    const card = loans?.find(
      (x) =>
        (m.loanKey && x.loanKey === m.loanKey && m.owner && x.owner === m.owner) ||
        (m.key && x.key === m.key),
    )
    return String(card?.ownerName || m.ownerName || m.name || '未记录昵称')
  }
  function options(target) {
    if (!target?.met) return []
    return (target.options || [target.cheap]).filter(
      (q) =>
        q?.team?.length &&
        !q.lowValue &&
        q.verified &&
        (target.threshold < 1 || q.n >= 6000) &&
        q.value >= target.threshold &&
        q.batches?.length === 2 &&
        q.batches.every((w) => w / (q.n / 2) >= target.threshold),
    )
  }
  // Allocate rounded tenths by position, leaving the tower's reserve damage
  // in the denominator even when only the opening team is displayed.
  function damageShares({ team, teamDamage: d, damageTotal }) {
    if (!team?.length || d?.length !== team.length || !d.every((v) => Number.isFinite(v) && v >= 0))
      return null
    const sum = d.reduce((s, v) => s + v, 0),
      total = Number.isFinite(damageTotal) ? Math.max(sum, damageTotal) : sum
    if (!(total > 0)) return null
    const units = d.map((v) => (1000 * v) / total),
      parts = units.map(Math.floor)
    let left = Math.round((1000 * sum) / total) - parts.reduce((s, v) => s + v, 0)
    const order = units.map((_, i) => i).sort((a, b) => units[b] - parts[b] - (units[a] - parts[a]))
    for (let i = 0; i < left; i++) parts[order[i]]++
    return parts.map((p) => p / 10)
  }
  function damageBar(share) {
    if (!Number.isFinite(share)) return ''
    return `<span class="dgShare" title="全场模拟累计伤害占比，包含败局与溢出伤害，不计辅助效果">伤害 <b>${share}%</b><u style="--hit:${share}%"></u></span>`
  }
  function feeding(bill, changes, { esc, fmt, name, memberName }) {
    if (!bill?.training?.length) return ''
    const members = new Map((changes || []).map((c) => [c.i, c.to?.id != null ? c.to : c]))
    const rows = bill.training.map((t) => {
      const m = members.get(t.i)
      const id = m?.id ?? bill.recruitIds?.[t.i] ?? (typeof Book !== 'undefined' ? Book.S?.members?.[t.i]?.id : undefined)
      const normal = ['big', 'xl', 'm', 's']
        .flatMap((k) => {
          const n = t.parts['exp-candy-' + k]
          return n ? [k.toUpperCase() + ' × ' + fmt(n, 0)] : []
        })
        .join(' → ')
      const rare = t.parts['rare-candy']
      const order = [
        normal,
        t.missingXP ? '还需 ' + fmt(t.missingXP, 0) + ' 经验' : '',
        rare ? 'Lv.' + (t.rareFrom ?? t.end - rare) + ' 起用神奇糖果 × ' + rare : '',
      ].filter(Boolean)
      const who = m?.id && memberName ? memberName(m) : id ? name(id) : ''
      const title = (who ? who + ' · ' : '') + t.rank + ' 阶 Lv.' + t.from + ' → ' + t.end
      return `<div><b>${esc(title)}</b><span>${esc(order.join(' → '))}${t.lostXP ? ' · 溢出 ' + fmt(t.lostXP, 0) + ' 经验' : ''}</span></div>`
    })
    return (
      '<details class="dgFeed"><summary>糖果怎么喂 · ' +
      rows.length +
      ' 步</summary>' +
      rows.join('') +
      '</details>'
    )
  }
  function view(ui) {
    const {
      name,
      esc,
      b,
      sprite,
      ic,
      fmt,
      pct,
      cost,
      prop,
      moves,
      taste,
      loanStatus,
      register,
      loans,
      scope,
      title,
    } = ui
    const rate = (x) => esc(Duels.rate(x))
    const tag = ui.memberName || ((x) => (x.shiny ? '✦ ' + name(x.id) : name(x.id)))
    const level = (m) => (m.rank || 0) + ' 阶 · Lv.' + (m.level || 1)
    const status = (m) =>
      m.source === 'loan'
        ? '借自 ' + lender(m, loans)
        : ['recruit', 'capture'].includes(m.source)
          ? '需捕获'
          : m.source === 'under'
            ? '地下'
            : m.source === 'daycare'
              ? '寄放'
              : ''
    function flavor(m) {
      const t = Object.entries(m.up || {})
        .filter(([k, v]) => prop[k] && v > 0)
        .map(([k, v]) => `<span class="dgUp">${esc(prop[k])} +${pct(Live.bonus(v))}</span>`)
      if (prop[m.h]) t.push(`<span class="dgDown">${esc(prop[m.h])} −20%</span>`)
      return '<span class="dgTaste">' + (t.join('') || '<span class="dgNeutral">口味未定</span>') + '</span>'
    }
    function member(m, i, changed, share) {
      const loan = m.source === 'loan'
      const owner = lender(m, loans)
      const state = loan && loanStatus(m)
      const note = moves(m)
      const label = [i + 1, tag(m), level(m), status(m), state, taste(m) || '口味未定', note]
        .filter(Boolean)
        .join(' · ')
      return `<button type="button" class="dgMon ${loan ? 'dgLoan' : ''} ${changed ? 'dgChanged' : ''}" data-do="mon:${m.id}" title="${esc(label)}" aria-label="${esc(label)}">
        <i>${i + 1}</i>${sprite(m.id, 54, m.shiny)}
        <strong>${esc(tag(m))}</strong><small>${level(m)}</small>
        ${status(m) ? `<span class="dgFrom" ${loan ? 'data-owner="' + esc(owner) + '"' : ''}>${esc(status(m))}${state ? ' · ' + esc(state) : ''}</span>` : ''}
        ${flavor(m)}${damageBar(share)}${note ? '<small class="dgMove">' + esc(note) + '</small>' : ''}
      </button>`
    }
    function party(v, current, caption, side = '', champion = false, decision = null) {
      const timed = !ui.factory && (current || Number.isFinite(v.paceSeconds))
      const time = Duels.duration(decision?.capture ? v.captureSeconds : Duels.pace(v))
      const paceLabel = decision?.label || Duels.paceLabel(ui.tier)
      const heading = champion
        ? '胜率优先'
        : current
          ? timed && Duels.pace(v)
            ? '省时推荐'
            : '当前'
          : v.kind === 'free'
            ? '换队后'
            : '培养后'
      const suffix =
        title +
        ' · ' +
        heading +
        ' ' +
        Duels.rate(v.value) +
        (timed && Duels.pace(v) ? ' · ' + paceLabel + ' ' + time : '')
      const pace = timed
        ? `<span class="dgTiming">${paceLabel}<strong class="dgPace">${time}</strong></span>`
        : ''
      const battle =
        timed && Number.isFinite(v.avgBattleSeconds)
          ? '单场 ' + Duels.duration(v.avgBattleSeconds) + ' · '
          : ''
      const ball = decision?.capture ? '平均投一球 ' + Duels.duration(Duels.pace(v)) + ' · ' : ''
      const rateLabel = ui.factory ? (current ? '当前' : '预计') + '到达率' : current ? '胜率' : '预计胜率'
      const role = champion ? 'dgChampion' : current ? 'dgCurrent' : 'dgProposed'
      const rateClass = champion ? 'dgChampionRate' : current ? 'dgBase' : 'dgAfter'
      const ix = register(v.team, suffix, caption, v)
      const shares = damageShares(v)
      const actions =
        b(
          ic('bolt', 13) + ' 自选测胜率',
          'tryTeam:' + ix,
          'dgTryBtn',
          '带着这套 Box 阵容去自选试阵台调换成员、改禁招或预演练度测胜率',
        ) +
        b(ic('save', 15), 'store:' + ix, 'round', '存入队伍夹') +
        b(ic('copy', 15), 'copy:' + ix, 'round', '复制阵容')
      const changed = new Set(v.changes?.map((x) => x.i))
      const metrics = `${pace}<span>${rateLabel}</span>
         <strong class="${rateClass}" title="${fmt(v.wins ?? Math.round(v.value * v.n), 0)} ${ui.factory ? '次到达' : '胜'} / ${fmt(v.n, 0)} 场">${rate(v.value)}</strong>`
      const main = ui.factory && current && ui.factoryHeader
      return `<section class="${role}">
        <div class="dgHead">${main ? ui.factoryHeader : `${decision?.against ? '' : metrics}${side}
         <small>${battle}${ball}${v.value === 1 ? (ui.factory ? '样本全部到达 · ' : '样本全胜 · ') : ''}${fmt(v.n, 0)} 场</small>`}<div class="dgActions">${actions}</div>
        </div>
        <div class="${champion ? '' : 'units '}dgUnits">${v.team.map((m, i) => member(m, i, changed.has(m.i) && m.source !== 'loan', shares?.[i])).join('')}</div>
        ${peerNote(v)}
      </section>`
    }
    function peerNote(v) {
      const borrowed = v.team.find((m) => m.source === 'loan')
      if (!borrowed) return ''
      const peer = v.guestPeer
      if (!peer?.member || !Number.isFinite(peer.value)) {
        if (Number.isFinite(v.guestGain) && v.guestGain > 0)
          return '<small class="dgNoPeer">比纯自有队高 ' + fmt(v.guestGain * 100, 1) + ' 个百分点</small>'
        return ''
      }
      const slot = v.team.indexOf(borrowed) + 1
      const comparison = (r) =>
        (Duels.pace(r)
          ? (ui.tier === 6 || ui.tier === 7 ? '每球 ' : '过关 ') + Duels.duration(r.paceSeconds, true) + ' · '
          : '') + rate(r.value)
      const card = (m, label, p) =>
        `<div><b>${sprite(m.id, 22, m.shiny)}${esc(label + ' · ' + tag(m))}</b><span>${esc(level(m))} · ${m.shiny ? '异色' + (Number.isFinite(m.shinyBonus) ? ' 图鉴 +' + m.shinyBonus + '%' : '') : '普通'} · ${esc(taste(m) || '口味未定')} · ${esc(moves(m) || '默认招式')}</span><b>${rate(p)}</b></div>`
      return `<details class="dgFeed dgPeer"><summary>${slot ? slot + '号位 ' : ''}${esc(tag(borrowed))} · 同位置用自己的 ${comparison(peer)} → 借用 ${comparison(v)}</summary>
      ${card(peer.member, '我的', peer.value)}${card(borrowed, '借自 ' + lender(borrowed, loans), v.value)}
      <small>固定其余队员与顺序，各 ${peer.n} 场 · 亲密度不加战斗属性</small></details>`
    }
    function currentTeam(v, r, champion, decision) {
      const borrower = v.team.find((m) => m.source === 'loan')
      const own = v.owned || (champion || v === r.baseline ? r.owned : null)
      const state = borrower && loanStatus(borrower)
      const scopeLabel = scope === 'own' ? '仅自有' : borrower ? '借自 ' + lender(borrower, loans) : '自有队'
      const ownLabel = Duels.pace(own)
        ? Duels.duration(decision.capture ? Duels.goalTime(own) : Duels.pace(own), true) +
          ' · ' +
          rate(own.value)
        : Number.isFinite(own?.value)
          ? rate(own.value)
          : ''
      const delta = borrower ? b('纯自有' + (ownLabel ? ' ' + ownLabel : ''), 'scope:own', 'dgOwn') : ''
      const label = state ? '当前' + state + ' · 仅预演' : scopeLabel
      const side = '<span class="dgFlag ' + (state ? 'warn' : '') + '">' + esc(label) + '</span>' + delta
      return party(v, true, scopeLabel, side, champion, decision)
    }
    function original(v, r, base = r?.baseline || r) {
      const d = Duels.decision(r, ui.tier)
      const sample = [
        d.tested > 1 ? '复测 ' + fmt(d.tested, 0) + ' 队' : '',
        d.capture && Number.isFinite(r.catchRate) ? '单球 ' + rate(r.catchRate) : '',
      ]
        .filter(Boolean)
        .join(' · ')
      const line = `<div class="dgVerdict"><b>${esc(d.title)}</b>${d.against ? `<span>比胜率优先队平均省 <strong>${esc(d.saved)}</strong> · ${esc(d.cost)}</span>` : ''}<small>${sample}</small></div>`
      const main = currentTeam(v, r, false, d)
      if (!d.against) return line + main
      function choice(team, pick) {
        const code = pick ? 'time' : 'wins'
        const seconds = d.capture ? team.captureSeconds : Duels.pace(team)
        return `<button type="button" class="dgStrategy" aria-pressed="${pick}" data-do="duelChoice:${code}">
          <b>${pick ? '省时推荐' : '胜率优先'}</b>
          <span class="dgTiming">${d.label}<strong class="dgPace">${Duels.duration(seconds)}</strong></span>
          <span>胜率 <strong class="${pick ? 'dgBase' : 'dgChampionRate'}">${rate(team.value)}</strong></span>
        </button>`
      }
      return `<div class="dgCompare">${line}
        <div class="dgChoices" role="group" aria-label="切换查看阵容">${choice(v, true)}${choice(base, false)}</div>
        <div data-duel-party="time">${main}</div>
        <div data-duel-party="wins" hidden>${currentTeam(base, r, true, d)}</div>
      </div>`
    }
    const need = (q) =>
      q.recruits?.length
        ? '需补抓'
        : q.inventoryKnown === false
          ? '库存待核'
          : q.bill?.affordable === false
            ? '缺材料'
            : !q.changes?.length
              ? '不花材料'
              : '库存够用'
    function prices(q) {
      const used = cost(q.bill?.used) || ''
      const missing = cost(q.bill?.missing) || ''
      if (!q.changes?.length) return '<div class="dgFree">无需培养 · 按下方阵容、顺序和禁招出场</div>'
      return `<div class="dgCosts">${used ? '<span>消耗</span><b>' + esc(used) + '</b>' : ''}
      ${q.inventoryKnown === false ? '<span>库存</span><b>同步完整库存后核对用量</b>' : missing ? '<span class="dgWarn">还缺</span><b class="dgWarn">' + esc(missing) + '</b>' : ''}</div>${feeding(q.bill, q.changes, ui)}`
    }
    function change(c, q) {
      const m = c.before || c.m,
        to = c.to
      if (!m || !to) return ''
      const rating = q.ratings?.find((x) => x.i === c.i) || HandbookRatings.formScore(to.id)?.scores
      const num = (x, k = 'overall') => (Number.isFinite(x) ? fmt(HandbookRatings.grade(x, k), 1) : '—')
      const rank = m.rank !== to.rank
      const blocks = cost(c.blocks)
      const train = rank || m.level !== to.level
      const steps = [
        c.recruit || ['recruit', 'capture'].includes(m.source) ? '先捕获' : ui.factory ? '自有' : '',
        train ? level(m) + ' → ' + level(to) : '',
        blocks ? blocks + ' → ' + taste(to) : '',
      ].filter(Boolean)
      return `<div class="dgEdit${ui.factory ? ' fgUpgrade' : ''}">${sprite(to.id, 43, to.shiny)}<div><b>${esc(tag(to))}</b>
        <small>${esc(steps.join(' · '))}</small></div>
        <div class="dgGrades"><small>综合 <b>${num(rating?.overall)}</b></small><small>${ui.factory ? '工厂' : '神兽'} <b>${num(ui.factory ? rating?.candy : rating?.bosses, ui.factory ? 'candy' : 'bosses')}</b></small></div></div>`
    }
    function short(q) {
      const trained = q.changes?.map((c) => c.to).filter(Boolean) || []
      if (trained.length)
        return (
          trained
            .slice(0, 2)
            .map(ui.memberName || ((m) => name(m.id)))
            .join('、') + (trained.length > 2 ? ' 等 ' + trained.length + ' 只' : '')
        )
      const loan = q.team.find((m) => m.source === 'loan')
      return loan ? '借 ' + name(loan.id) : '免费换队'
    }
    function candidate(q, base) {
      const delta = Number((q.value * 100).toFixed(1)) - Number((base.value * 100).toFixed(1))
      const side = `<span class="dgGain">+${delta > 0 ? fmt(delta, 1) : '&lt;0.1'} 个百分点</span>`
      const changes = (q.changes || []).map((c) => change(c, q)).join('')
      return `<div class="dgReport">
        <div class="dgEditGrid">${changes}</div>
        ${prices(q)}
        ${party(q, false, need(q), side)}
      </div>`
    }
    function growth(base, training, selection = {}) {
      if (training?.stale) return '<div class="dgWarnings">这支队伍已变化，请同步 Box 后重算。</div>'
      const targets = training?.targets || []
      const groups = targets.map((t) => options(t).filter((q) => q.value > base.value))
      const nearest = targets.map(
        (t) =>
          [t.closest, training.best]
            .filter((q) => q?.verified && q.team?.length && !q.lowValue && q.value > base.value)
            .sort((a, b) => b.value - a.value || b.n - a.n)[0],
      )
      let first = groups.findIndex((g) => g.length > 0)
      if (first < 0) first = Math.max(0, nearest.findLastIndex(Boolean))
      const i = targets[selection.grade] ? selection.grade : first
      const pool = groups[i] || []
      const j = pool[selection.choice] ? selection.choice : 0
      const cards = targets
        .map((t, k) => {
          const q = groups[k]?.[k === i ? j : 0] || nearest[k]
          const label = groups[k].length ? short(q) : q ? '最接近' : '查看原因'
          return `<button class="dgTarget ${!groups[k].length ? 'dgTry ' : ''}${k === i ? 'selected' : ''}" data-do="grade:${k}" data-threshold="${t.threshold}" aria-pressed="${k === i}" data-met="${!!groups[k].length}">
          <span>目标 <b>${rate(t.threshold)}</b></span>${q ? '<strong>' + rate(q.value) + '</strong>' : ''}
          <small>${esc(label)}${q ? ' · ' + need(q) : ''}</small></button>`
        })
        .join('')
      const tabs =
        pool.length > 1
          ? '<div class="dgAlternates"><b>同档换队</b>' +
            pool
              .map(
                (r, k) =>
                  `<button class="dgChoice ${j === k ? 'on' : ''}" data-do="variant:${k}" aria-pressed="${j === k}">${esc(short(r))} <b>${rate(r.value)}</b> · ${need(r)}</button>`,
              )
              .join('') +
            '</div>'
          : ''
      const q = pool[j] || nearest[i]
      const failed = q?.n - (q?.wins ?? Math.round(q?.n * q?.value))
      const detail = training.search?.fullTeams
        ? '已比较 ' +
          fmt(training.search.fullTeams, 0) +
          ' 套满编队，其中 ' +
          fmt(training.search.replaced, 0) +
          ' 套换掉了所有原队员。'
        : ''
      const notice = pool.length
        ? ''
        : `<div class="dgNearest"><b>${rate(targets[i]?.threshold)} 尚未达标${q ? ' · ' + (q.wins ?? q.n - failed) + ' / ' + q.n + ' 胜，' + failed + ' 场失利' : ''}</b>
        <small>${esc(q && detail ? detail : targets[i]?.reason || '本轮搜索没有找到通过复测的组合。')}${q ? ' 下方是最接近的方案。' : ''}</small></div>`
      const flags = q?.recruits?.length ? '<div class="dgWarnings">补抓按 0 阶 Lv.5 估算</div>' : ''
      return `<div class="dgGrowth"><div class="dgTitle"><b>提升胜率 · 从 ${rate(base.value)} 起</b>${b('收起', 'deep', 'bare')}</div>
        <div class="dgTargets">${cards}</div>${tabs}${notice}${flags}
        ${q ? candidate(q, base) : ''}
        </div>`
    }
    return { original, growth, party, prices, change, short }
  }
  function choose(host, code) {
    if (!host || !['time', 'wins'].includes(code)) return
    for (const b of host.querySelectorAll('.dgStrategy'))
      b.setAttribute('aria-pressed', String(b.dataset.do === 'duelChoice:' + code))
    for (const panel of host.querySelectorAll('[data-duel-party]'))
      panel.hidden = panel.dataset.duelParty !== code
  }
  function blocRanks(change, { cost, esc }) {
    if (!change.ranks?.length) return ''
    const rows = change.ranks.map(r => {
      const diff = Math.round(r.delta * 1000) / 10
      const delta = r.current ? '' : '（' + (diff > 0 ? '+' : '') + diff + ' 个百分点）'
      return '<div class="leagueNote"><strong>R' + r.rank + ' Lv.' + r.level + (r.chosen ? ' · 方案' : '') +
        '</strong> · ' + esc(cost(r.bill.used) || '无需材料') + '<p>原队 ' + Duels.rate(r.prob) +
        delta + ' · 重排 ' + Duels.rate(r.best.value) + '</p></div>'
    }).join('')
    return '<details class="details"><summary>逐阶到达率与本只累计投入</summary>' +
      '<p class="leagueHint">其余成员按本方案培养，括号内为固定站位比上一行的变化。</p>' + rows + '</details>'
  }
  globalThis.DuelPlans = { blocRanks, choose, lender, options, view, damageShares, damageBar, feeding }
})()
