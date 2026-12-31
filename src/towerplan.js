'use strict'
;(() => {
  function best(t, now = new Date()) {
    const d = new Date(now)
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
    return t?.week === d.toISOString().slice(0, 10) ? t.best || 0 : 0
  }
  function summary(r) {
    if (!r?.checkpoint) return r?.plan?.status === 'limit' ? '已达模拟上限' : '需要本周进度'
    const { status, choice } = r.plan
    const label = {
      free: r.baseline.stable ? '无需培养' : '先试一轮',
      ready: '练 ' + choice?.changes.length + ' 只',
      short: '还缺材料',
      recruit: '先补抓',
      missing: '缺少库存',
      unmet: '暂无达标方案',
    }
    return '第 ' + r.checkpoint.floor + ' 层 · ' + label[status]
  }
  function show(r, ui) {
    const { esc, pct, sprite, name, ic, fmt } = ui
    const { plan, checkpoint: c, baseline: base } = r
    const { status, choice: q, optional, entryLevel, targetLevel } = plan
    if (!c)
      return `<section class="towerPlan"><div class="twMain">${status === 'limit' ? '本周已领至 ' + plan.cap + ' 层模拟上限' : '请同步完整存档，确认本周已领进度。'}</div></section>`
    const free = status === 'free'
    const tag = {
      free: '无需培养',
      ready: '材料够用',
      short: '还缺材料',
      recruit: '需要补抓',
      missing: '缺少库存',
      unmet: '暂未达标',
    }[status]
    const goal = `<div class="twGoal">
      <div class="twTitle"><span>下一档奖励</span><strong>第 ${c.floor} 层</strong><b>${esc(c.reward)}</b></div>
      <div class="twRate"><span>当前过关率</span><strong>${pct(c.prob)}</strong><b>本周最高 ${r.best} 层</b></div>
      ${q ? `<div class="twRate"><span>培养后</span><strong>${pct(q.prob)}</strong><b>${q.wins} / ${q.n} 次过关</b></div>` : ''}
    </div>`
    const change = ({ before: m, to: t, i }) => `<div class="twEdit">${sprite(t.id, 48, !!t.shiny)}
      <div><b>${i < 0 ? '补抓 ' : ''}${t.shiny ? '异色' : ''}${esc(name(t.id))}</b>
      <div><span>${m.rank} 阶 Lv.${m.level}</span> → <strong>${t.rank} 阶 Lv.${t.level}</strong></div>
      ${t.level < targetLevel ? '<small>仅参与前段轮换</small>' : ''}</div></div>`
    function training({ bill, changes, captures }) {
      const recruit = captures.length
        ? `<p>${captures.some((x) => x.special) ? '含传说或幻之宝可梦，仅作备选。' : '普通种可从进化链补齐。'}补抓按非异色 0 阶 Lv.5、无口味估算，不含获取、解锁与进化成本。</p>`
        : ''
      return `${recruit}<div class="twEdits">${changes.map(change).join('')}</div>
        <div class="twBill"><div><span>用掉</span><b>${esc(Book.cost(bill.used) || '无需消耗库存')}</b></div>
        ${!bill.affordable ? `<div class="twLack"><span>还缺</span><b>${esc(Book.cost(bill.missing))}</b></div>` : ''}</div>
        ${DuelPlans.feeding(bill, changes, ui)}`
    }
    const advice = free
      ? `<p>当前模拟 ${base.n} 次，${base.wins} 次通过第 ${c.floor} 层。${base.stable ? '先省下糖果和进阶石。' : '结果仍有波动，建议先用现有成员挑战。'}</p>`
      : status === 'missing'
        ? '<p>同步完整库存后再计算用料。</p>'
        : status === 'unmet'
          ? '<p>本轮没有找到通过复测的培养组合。</p>'
          : ''
    const extra = optional
      ? `<details class="twOption">
      <summary>可选加练 · ${pct(c.prob)} → ${pct(optional.prob)}</summary>
      <p>同样 ${optional.n} 次模拟，培养后多通过 ${optional.wins - base.wins} 次。</p>
      ${training(optional)}</details>`
      : ''
    const eligibility = !r.eligible
      ? `当前没有符合首层条件的成员，模拟从 0 层计。首层至少 Lv.${entryLevel}。`
      : !base.best
        ? `已满足首层等级，但这 ${base.n} 次都未通过第 1 层。`
        : ''
    return `<section class="towerPlan">${goal}
      ${plan.active ? `<div class="twNotice">正在挑战第 ${plan.active} 层。本轮名单已锁定，以下按重新开塔计算。</div>` : ''}
      <section class="twMain">
        <div class="twHead"><h3>${q ? '省料方案' : free ? '先试一轮 · 0 投入' : '培养建议'}</h3><b class="${free || status === 'ready' ? 'twOk' : 'twWait'}">${tag}</b></div>
        ${eligibility ? `<p>${eligibility}</p>` : ''}${advice}${q ? training(q) : ''}${extra}
      </section>
      <div class="twMeta">${ic('tower', 16)} 首层 Lv.${entryLevel}+ · 第 ${c.floor} 层 Lv.${targetLevel}+ · 平均通过 ${fmt(base.mean, 1)} 层</div>
      <details class="twMore"><summary>轮换与培养建议怎么算</summary>
        <p>每次从第 1 层开始，按存活成员和楼层等级自动轮换。低于 Lv.${targetLevel} 的成员可以在前段参战，无法上第 ${c.floor} 层。</p>
        <p>当前 ${base.n} 次模拟通过 ${base.wins} 次，过关率达到 80% 时先试一轮。培养方案另要求两组各 100 次都达到 80%，且合并后的 95% 置信下限达到 80%。${optional ? '可选加练还要求至少提升 5 个百分点，且超过配对抽样误差。' : ''}</p>
        <p>优先用现有库存，对通过复测的方案按进阶石和经验折算成本，能用经验糖就省下神奇糖果。只搜索部分组合，实际结果会有波动。</p>
      </details>
    </section>`
  }
  window.TowerPlan = { show, summary, best }
})()
