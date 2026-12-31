'use strict'
;(() => {
  const eligible = (q) =>
    q?.met &&
    q.verified &&
    q.team?.length &&
    q.lo >= 0.8 &&
    q.n > 0 &&
    q.batches?.length === 2 &&
    q.batches.every((n) => n * 2 >= 0.8 * q.n)
  function show(r, selection, ui) {
    const { name, esc, fmt, cost, sprite, b } = ui
    const { current, checkpoint: c, base, free, already, reason, closest } = r.growth
    const view = DuelPlans.view({ ...ui, factory: true })
    const rate = (x) => esc(Duels.rate(x))
    const tag = (m) => esc((m.shiny ? '✦ ' : '') + name(m.id))
    const order = (t) => t.map(tag).join(' → ')
    const set = (q, now = false, caption = '') =>
      view.party({ ...q, value: q.prob }, now, caption, '<span class="dgFlag">' + esc(c.label) + '</span>')
    const material = (q) =>
      q.kind === 'free'
        ? '免培养'
        : q.captures?.length
          ? '需补抓'
          : q.bill?.affordable
            ? '库存够用'
            : '需补材料'
    const options = r.growth.options.filter(eligible)
    const index = options[selection] ? selection : 0
    const q = options[index]
    const top = `<div class="outcome fgTop"><div><small>当前稳达</small>
      <strong>${esc(current?.label || '尚未达档')}</strong><p>${esc(current?.reward || '先拿首档奖励')}</p></div>
      <div><small>${ui.manual ? '自选目标' : already ? '最高奖励' : '下一档'}</small>
      <strong>${esc(c.label)}</strong><p>${esc(c.reward)}</p></div>
      <div><small>原队到达率</small><strong>${rate(base.prob)}</strong><p>${base.wins} / ${base.n} 次</p></div></div>`
    function swaps(a, z) {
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
      return '<div class="fgSwap">' + row('换入', enter) + row('换下', out) + '</div>'
    }
    function ladder(change) {
      if (!change.ranks?.length) return ''
      return `<details class="fgLadder"><summary>${tag(change.to)} · 逐阶到达率与全队用料</summary>${change.ranks
        .map((x) => {
          const v = x.best
          const bill = x.teamBill
          return `<div class="fgStep"><b>${x.rank} 阶 Lv.${x.level}${x.chosen ? ' · 推荐' : x.current ? ' · 原练度' : ''}</b>
          <strong>${rate(v.prob ?? v.value)}</strong><span>${esc(cost(bill.used) || '不消耗材料')}${bill.affordable ? '' : ' · 缺 ' + esc(cost(bill.missing))}</span>
          <small>${order(v.team)}</small></div>`
        })
        .join('')}</details>`
    }
    function plan(x) {
      const delta = (x.prob - base.prob) * 100
      const extra = x.captures?.length
        ? '<div class="fgCatch">补抓 ' +
          x.captures.map((m) => b(tag(m) + ' · 看来源', 'mon:' + m.id, 'chip')).join(' ') +
          '</div>'
        : ''
      return `<section class="fgPlan"><div class="fgTitle"><b>${x.kind === 'free' ? '只换队，不用培养' : '培养计划'}</b>
      <span>${material(x)}</span>
      <strong>${rate(base.prob)} → ${rate(x.prob)}</strong>${delta > 0 ? '<em>+' + fmt(delta, 1) + ' 个百分点</em>' : ''}</div>
      ${extra}${swaps(base.team, x.team)}<div class="dgEditGrid">${x.changes.map((c) => view.change(c, x)).join('')}</div>
      ${x.kind === 'free' ? '' : view.prices(x)}
      <div class="fgTeam">${set(x, false, material(x))}</div>
      <div class="fgFoot">平均 ${fmt(x.mean, 1)} 层 · 每趟预计 ${esc(x.rewards)}</div>
      ${x.changes.map(ladder).join('')}</section>`
    }
    const tabs =
      options.length > 1
        ? '<div class="fgChoices">' +
          options
            .map(
              (x, i) =>
                `<button type="button" data-do="fg:${i}" aria-pressed="${index === i}"><b>${i === 0 ? '首选 · ' : ''}${esc(view.short(x))}</b><small>${material(x)} · ${rate(x.prob)}</small></button>`,
            )
            .join('') +
          '</div>'
        : ''
    const waived =
      free?.verified && !free.met && free.prob > base.prob
        ? `<details class="fgOption"><summary>不花材料 · 换队可到 ${rate(free.prob)}</summary>${swaps(base.team, free.team)}${set(free, false, '免培养')}</details>`
        : ''
    const near =
      closest?.verified && closest.prob > Math.max(base.prob, free?.prob || 0)
        ? ' · 最接近的队伍 ' + rate(closest.prob)
        : ''
    const content = q
      ? tabs + plan(q)
      : '<div class="fgMessage">' + esc(reason || '暂未找到稳定达标的队伍') + near + '</div>'
    const currentTeam = `<div class="fgTeam">${set(base, true, '原队')}<div class="fgFoot">平均 ${fmt(base.mean, 1)} 层 · 每趟预计 ${esc(base.rewards)}</div></div>`
    const baseView = q
      ? `<details class="fgOption"><summary>查看原队 · ${esc(c.label)} ${rate(base.prob)}</summary>${currentTeam}</details>`
      : currentTeam
    const rewards = `<details class="fgOption"><summary>原队沿途奖励与到达率</summary>${r.checkpoints.map((t) => `<div class="rewardRow"><b>${esc(t.label)}</b><span>${esc(t.reward)}</span><strong>${rate(t.prob)}</strong></div>`).join('')}</details>`
    return `<div class="duDetail factoryGrowth">${top}${content}${waived}${baseView}${rewards}<small class="fgFoot">稳达按两批模拟各 ≥ 80%，且合计 95% 置信下限 ≥ 80% 计算。</small></div>`
  }
  window.FactoryPlans = Object.freeze({ show })
})()
