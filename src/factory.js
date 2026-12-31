'use strict'
;(() => {
  function show(r, selection, ui) {
    const { name, esc, fmt, cost, b } = ui
    const g = r.growth,
      { checkpoint: c, recommended: pick, recommendedCurrent: current } = g
    const rate = (x) => esc(Duels.rate(x))
    const memberName = (m) => (m.shiny ? '✦ 异色' : '普通') + name(m.id)
    const tag = (m) => esc(memberName(m))
    const order = (t) => t.map(tag).join(' → ')
    const factoryHeader = `<div class="fgTop"><div><b>推荐出战</b>
      <small>${current ? '稳达 ' + esc(current.label) + ' · ' : ''}平均 ${fmt(pick.mean, 1)} 层</small></div>
      <div><b>${esc(c.label)} · 到达率 <strong class="dgBase">${rate(pick.prob)}</strong></b>
      <small>${pick.wins} / ${pick.n} 次 · ${esc(c.reward)}</small></div></div>`
    const view = DuelPlans.view({ ...ui, factory: true, factoryHeader, memberName })
    const set = (q, now, caption) =>
      view.party({ ...q, value: q.prob }, now, caption, '<span class="dgFlag">' + esc(c.label) + '</span>')
    const routes = g.path?.routes || []
    const index = routes[selection] ? selection : 0
    const known = g.inventoryKnown !== false
    function taste(row) {
      const goal = row.tasteGoal
      if (!goal) return ''
      return `<div class="fgTaste">若 ${tag(goal.member)} ${esc(ui.taste(goal.member))}，约 <b>${rate(goal.prob)}</b><small>初始口味随机，方块另计</small></div>`
    }
    function swaps(a, z, recruits = []) {
      const key = (m) => m.i + '@' + m.id
      const diff = (x, y) => x.filter((m) => !y.some((t) => key(m) === key(t)))
      const enter = diff(z, a),
        out = diff(a, z)
      if (!enter.length && !out.length) {
        return z.some((m, i) => key(a[i]) !== key(m))
          ? '<div class="fgSwap">调整出场顺序，按下方排列</div>'
          : ''
      }
      const row = (label, items) =>
        items.length ? '<span><b>' + label + '</b> ' + items.map(tag).join('、') + '</span>' : ''
      const owned = enter.filter(
        (m) => !recruits.some((x) => (x.i == null ? x.id === m.id : key(x) === key(m))),
      )
      const capture = recruits.length
        ? '<span><b>补抓换入</b> ' +
          recruits.map((m) => b(tag(m) + ' ↗', 'mon:' + m.id, 'chip')).join(' ') +
          '</span>'
        : ''
      return '<div class="fgSwap">' + row('换下', out) + row('换入', owned) + capture + '</div>'
    }
    function ladder(change) {
      if (!change.ranks?.length) return ''
      return `<details class="fgLadder"><summary>${tag(change.to)} · 逐阶到达率与全队用料</summary>${change.ranks
        .map((x) => {
          const v = x.best
          const bill = x.teamBill
          const step =
            x.current && change.before?.source === 'capture'
              ? '补抓前'
              : `${x.rank} 阶 Lv.${x.level}${x.chosen ? ' · 推荐' : x.current ? ' · 原练度' : ''}`
          return `<div class="fgStep"><b>${step}</b>
          <strong>${rate(v.prob ?? v.value)}</strong><span>${!known ? '库存待同步' : esc(cost(bill.used) || '不消耗材料')}${!known || bill.affordable ? '' : ' · 缺 ' + esc(cost(bill.missing))}</span>
          <small>${order(v.team)}</small></div>`
        })
        .join('')}</details>`
    }
    const rewards = `<details class="fgOption"><summary>推荐队沿途奖励</summary>
      <div class="fgFoot">每趟预计 ${esc(pick.rewards)}</div>
      ${g.recommendedCheckpoints.map((t) => `<div class="rewardRow"><b>${esc(t.label)}</b><span>${esc(t.reward)}</span><strong>${rate(t.prob)}</strong></div>`).join('')}
      <small class="fgFoot">稳达要求两批各到达至少 80%，且合计的 95% 置信下限不低于 80%。</small></details>`
    const recommendation = `<section class="fgFirst">${set(pick, true, c.label + ' · 推荐出战')}${rewards}</section>`
    function choices() {
      if (routes.length < 2) return ''
      return `<details class="fgChoices"><summary>${index ? '切换方案' : '其他选择'} · ${routes
        .filter((_, i) => i !== index)
        .map((q) => esc(view.short(q)) + ' ' + rate(q.prob))
        .join(' ／ ')}</summary>
      <div>${routes
        .map(
          (q, i) => `<button type="button" data-do="fg:${i}" aria-pressed="${index === i}">
      <b>${i === 0 ? '推荐 · ' : ''}${esc(view.short(q))}</b>
      <small>${q.captures?.length ? '补抓 ' + q.captures.length + ' 只' : '自有精灵'} · ${rate(q.prob)}${q.tasteGoal ? ' · 配合口味 ' + rate(q.tasteGoal.prob) : ''}</small></button>`,
        )
        .join('')}</div></details>`
    }
    function plan(q) {
      const title = `<b>${pick.met ? '已达标' : '冲' + esc(c.label)}</b>`
      if (!q) {
        const peak = g.path?.peak
        const note = pick.met
          ? '按推荐队出战即可，无需培养。'
          : !pick.wins && !peak?.wins && g.tested?.highest < c.stage
            ? `本轮复测${g.tested.count ? '了 ' + g.tested.count + ' 种培养方案，' : ''}最高到第 ${g.tested.highest} 层，未到第 ${c.stage} 层。暂时保留材料。`
            : peak?.prob > pick.prob
              ? `本轮培养后最高 ${rate(peak.prob)}，两批模拟未能确认提升，建议先留材料。`
              : `本轮复测中，${esc(c.label)} 最高 ${rate(pick.prob)}，暂不建议花材料。`
        return `<section class="fgPlan"><div class="fgTitle">${title}</div><p class="fgMessage">${note}</p>${taste(pick)}</section>`
      }
      const price = known ? view.prices(q) : '<div class="fgFoot">同步完整进度后核对材料和库存。</div>'
      return `<section class="fgPlan"><div class="fgTitle">${title}<span>${!known ? '库存待同步' : q.bill.affordable ? '材料够用' : '需补材料'}</span>
        <strong>${rate(pick.prob)} → ${rate(q.prob)}</strong><em>+${fmt((q.prob - pick.prob) * 100, 1)} 个百分点</em></div>
        <div class="fgChange">${swaps(pick.team, q.team, q.captures)}</div>
        <div class="dgEditGrid">${q.changes.map((x) => view.change(x, q)).join('')}</div>
        ${price}${taste(q)}
        ${q.changes.map(ladder).join('')}
        <details class="fgOrder"><summary>培养后出场顺序</summary>${set(q, false, c.label + ' · 培养后')}</details>
        ${choices()}</section>`
    }
    return `<div class="duDetail factoryGrowth">${recommendation}${plan(routes[index])}</div>`
  }
  window.FactoryPlans = Object.freeze({ show })
})()
