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
    const { checkpoint: c, base, recommended: pick, already, reason, closest } = r.growth
    const current = r.growth.recommendedCurrent
    const sameRoster = (a, b) =>
      a.team.length === b.team.length && a.team.every((m, i) => m.i === b.team[i].i && m.id === b.team[i].id)
    const replaced = !sameRoster(pick, base)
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
    const options = pick.met ? [] : r.growth.options.filter(eligible)
    const index = options[selection] ? selection : 0
    const q = options[index]
    const top = `<div class="outcome fgTop"><div><small>当前稳达</small>
      <strong>${esc(current?.label || '尚未达档')}</strong><p>${esc(current?.reward || '先拿首档奖励')}</p></div>
      <div><small>${ui.manual ? '自选目标' : already ? '最高奖励' : pick.met ? '换队可达' : '冲档目标'}</small>
      <strong>${esc(c.label)}</strong><p>${esc(c.reward)}</p></div>
      <div><small>免培养到达率</small><strong>${rate(pick.prob)}</strong><p>${pick.wins} / ${pick.n} 次</p></div></div>`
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
    const yieldLine = (x) =>
      `<div class="fgFoot">平均 ${fmt(x.mean, 1)} 层 · 每趟预计 ${esc(x.rewards)}</div>`
    function plan(x, preview = false) {
      const delta = (x.prob - pick.prob) * 100
      const extra = x.captures?.length
        ? '<div class="fgCatch">补抓 ' +
          x.captures.map((m) => b(tag(m) + ' · 看来源', 'mon:' + m.id, 'chip')).join(' ') +
          '</div>'
        : ''
      const title = x.kind === 'free' ? '稳达备选' : '培养计划'
      const swap = swaps(pick.team, x.team) || '<div class="fgSwap">沿用推荐阵容和顺序</div>'
      const heading = preview
        ? ''
        : `<div class="fgTitle"><b>${title}</b>
        <span>${material(x)}</span>
        <strong>${rate(pick.prob)} → ${rate(x.prob)}</strong>${delta > 0 ? '<em>+' + fmt(delta, 1) + ' 个百分点</em>' : ''}</div>`
      return `<section class="${preview ? 'fgTrial' : 'fgPlan'}">${heading}
      ${extra}${swap}<div class="dgEditGrid">${x.changes.map((c) => view.change(c, x)).join('')}</div>
      ${x.kind === 'free' ? '' : view.prices(x)}
      <div class="fgTeam">${set(x, false, preview ? '未稳达 · 仅供比较' : material(x))}</div>
      ${yieldLine(x)}${x.changes.map(ladder).join('')}</section>`
    }
    const heading = pick.met ? '免培养稳达' : pick.wins ? '免培养推荐' : '暂未到达 · 参考队'
    const increase = pick.wins - base.wins
    const gain = increase > 0 ? `<em>相比初选队，多到 ${increase} 次</em>` : ''
    const recommendation = `<section class="fgFirst"><div class="fgTitle"><b>${heading}</b>${gain}</div>
      ${replaced ? swaps(base.team, pick.team) : ''}<div class="fgTeam">${set(pick, true, '免培养冲档')}${yieldLine(pick)}</div></section>`
    const contrast = replaced
      ? `<details class="fgOption fgPrior"><summary><span>${base.met && !pick.met ? '稳达备选' : '初选队'} · ${rate(base.prob)}（${base.wins} / ${base.n}）</span>
        <small>平均 ${fmt(base.mean, 1)} 层 · 每趟预计 ${esc(base.rewards)}</small></summary>
        <div class="fgTeam">${set({ ...base, kind: 'free' }, false, '初选对照')}</div></details>`
      : ''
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
    function preview(x) {
      if (!x?.verified || x.prob <= pick.prob || !x.changes?.length) return ''
      const extra = x.wins - pick.wins
      const uncertain = x.vsRecommended && x.vsRecommended.delta <= x.vsRecommended.error
      const note = uncertain ? `仅多 ${extra} 次，差距在模拟波动内` : `多 ${extra} 次，仍未稳达`
      const label = x.captures?.length
        ? '需补抓' + (x.bill.affordable ? '' : '和补材料')
        : x.bill.affordable
          ? '需培养'
          : '需补材料'
      return `<details class="fgOption fgTrialDetails"><summary>培养预演 · ${label} · ${rate(x.prob)}（${x.wins} / ${x.n}）<small>${note}</small></summary>${plan(x, true)}</details>`
    }
    const content = q
      ? tabs + plan(q)
      : pick.met
        ? ''
        : '<div class="fgMessage">' + esc(reason || '暂未找到稳定达标的队伍') + '</div>' + preview(closest)
    const rewards = `<details class="fgOption"><summary>推荐队沿途奖励与到达率</summary>${r.growth.recommendedCheckpoints.map((t) => `<div class="rewardRow"><b>${esc(t.label)}</b><span>${esc(t.reward)}</span><strong>${rate(t.prob)}</strong></div>`).join('')}</details>`
    return `<div class="duDetail factoryGrowth">${top}${recommendation}${contrast}${content}${rewards}<small class="fgFoot">稳达按两批模拟各 ≥ 80%，且合计 95% 置信下限 ≥ 80% 计算。</small></div>`
  }
  window.FactoryPlans = Object.freeze({ show })
})()
