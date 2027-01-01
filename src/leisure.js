;(() => {
  'use strict'
  const num = (n) => n.toLocaleString('zh-CN')
  const failure = '本次计算未完成，请重新同步 Box。'
  SnapshotTools.register('casino', async (root, api) => {
    const { wallet, held, best, quick, reason } = await api.run()
    if (!api.active()) return
    if (!quick?.routes) {
      root.innerHTML = `<div class="ls-panel">${api.esc(reason || failure)}</div>`
      return
    }
    const purse = `<svg class="arc-token" viewBox="0 0 72 64" aria-hidden="true">
      <path d="M11 11l2 6 6 2-6 2-2 6-2-6-6-2 6-2zm44-9 1.8 5.2L62 9l-5.2 1.8L55 16l-1.8-5.2L48 9l5.2-1.8z" fill="#ffe9a7"/>
      <g stroke="#8a4b5d" stroke-width="1.8" stroke-linejoin="round">
        <path d="M9 38v12c0 10 37 10 37 0V38Z" fill="#efae54"/>
        <path d="M9 44c0 10 37 10 37 0" fill="none"/>
        <ellipse cx="27.5" cy="38" rx="18.5" ry="7.6" fill="#ffdb70"/>
        <circle cx="44" cy="32" r="21" fill="#efae54"/>
        <circle cx="46" cy="30" r="20" fill="#ffd769"/>
        <circle cx="46" cy="30" r="15" fill="#ffed9c" stroke="#e79b49"/>
        <path d="M46 19l3.2 7 7.7 1.2-5.5 5.4 1.3 7.5-6.7-3.6-6.7 3.6 1.3-7.5-5.5-5.4 7.7-1.2z" fill="#f8b64f" stroke="#cb7d33"/>
      </g></svg>`
    const winner = quick.options[0]
    const rate = ({ coins, spent }) => spent ? coins * 10000 / spent : 0
    const per = (p) => rate(p).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const gap = quick.spent - wallet
    const betterNow = best?.spent && rate(best) > rate(quick)
    const same = best?.spent && best.coins === quick.coins && best.spent === quick.spent
    const advice = !winner ? '暂未找到奖励' : !best ? '仅算出回报路线'
      : betterNow ? '现有金币路线更划算'
      : same ? '两条路线收益相同'
      : best.spent && rate(best) === rate(quick) ? '两条路线回报率相同'
      : gap > 0 ? `再攒 ${num(gap)} 金币` : '最高回报档现在就能转'
    const values = [
      ['现有金币', num(wallet)],
      ['已有代币', num(held)],
      ['五线模式 · 首段与现有金币对比', advice],
    ]
    const walletBar = `<div class="arc-wallet">${purse}${values
      .map(([title, value]) => `<div><small>${title}</small><strong>${value}</strong></div>`)
      .join('')}</div>`
    // Rate is always computed from total coins and total cost, never the
    // average of the per-segment ratios. View changes never touch the save.
    function accumulate(steps) {
      let coins = 0, spent = 0
      return steps.map(s => {
        coins += s.coins
        spent += s.spent
        return { ...s, total: { coins, spent } }
      })
    }
    const left = accumulate(best?.steps || [])
    const series = accumulate(quick.routes)
    const limit = 8
    let current = 0, done = 0
    const pageStart = () => current - current % limit
    function line(s, i, top) {
      const a = s.total
      const attrs = top ? 'aria-pressed="false" title="标记完成或取消"' :
        `data-arc-row="${i}" aria-pressed="${i === current}" title="查看第 ${i+1} 段的领奖明细"`
      return `<button type="button" class="arc-line arc-step${!top && i < done ? ' arc-done' : ''}" ${attrs}>
        <span class="arc-index"><span>${i+1}</span></span>
        <span class="arc-action"><b class="arc-mult">×${s.mult}</b> ${num(s.count)} 次</span>
        <span class="arc-price">${num(s.spent)}</span><strong class="arc-earn">+${num(s.coins)}</strong>
        <b class="arc-rate">${per(s)}</b><span class="arc-average">${per(a)}</span>
        <small class="arc-total">${top ? '' : `领 ${s.stop} 奖 · `}累计花 ${num(a.spent)} 金币 · 得 ${num(a.coins)} 代币${a.spent > wallet ? `<span class="arc-deficit">还差 ${num(a.spent-wallet)}</span>` : ''}</small>
      </button>`
    }
    function card(top) {
      const plan = top ? best : series[current]
      const title = top ? '现有金币拿最多' : '按性价比选'
      const mark = top ? 'M2 6l5 4 5-7 5 7 5-4-2 13H4ZM5 15h14' : 'M14 2 3 14h8l-1 8 11-13h-8z'
      const tag = top ? '不超余额' : `每档前 5 奖 · 共 ${series.length} 段`
      const head = `<div class="arc-head"><h3><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${mark}"/></svg>${title}</h3><small>${tag}</small></div>`
      const wrap = body => `<section class="arc-plan ${top ? 'arc-best' : 'arc-quick'}">${head}${body}</section>`
      if (top && !plan) return wrap(`<div class="arc-empty">${api.esc(reason || failure)}</div>`)
      if (!plan || !plan.coins)
        return wrap(`<div class="arc-empty">${!top ? '暂未找到奖励。' : wallet < 2500 ? '五线模式至少需要 2,500 金币。' : '现有金币还拿不到代币。'}</div>`)
      const { coins, spent } = plan
      const remaining = wallet - (top ? spent : plan.total.spent)
      const summary = `<div class="arc-counts">${top ? '' : '第 ' + (current+1) + ' 段'} <strong class="arc-added">+${num(coins)}</strong> 代币<span>${top ? '拿完有' : '累计拿'} <b class="arc-end">${num(top ? held + coins : plan.total.coins)}</b></span></div>
        <div class="arc-summary"><span>${top ? '共' : '本段'}转 <b>${num(top ? plan.turns : plan.count)}</b> 次</span><span>花 <b>${num(spent)}</b> 金币</span><span class="${remaining < 0 ? 'arc-deficit' : ''}">${top ? '' : '累计'}${remaining < 0 ? '还差' : '剩'} <b>${num(Math.abs(remaining))}</b> 金币</span></div>
        <div class="arc-yield"><span>${top ? '全程' : '本段'}每万金币 <b>${per(plan)}</b> 代币</span>${top ? '<small>点行标记完成</small>' : `<span>累计每万 <b>${per(plan.total)}</b> 代币</span>`}</div>`
      let details = '', pager = ''
      const start = top ? 0 : pageStart()
      const steps = top ? left : series.slice(start, start + limit)
      if (!top) {
        const stops = plan.options[0].prizes.slice(0, plan.stop).map((p, i, all) =>
          `<span>第 ${num(p.count)} 转 <b>+${num(p.coins - (all[i-1]?.coins || 0))}</b></span>`).join('')
        const finished = done === series.length
        const preview = current !== done
        const label = finished ? '已全部完成' : preview ? '回到第 ' + (done+1) + ' 段' : '完成这段'
        details = `<div class="arc-run"><strong>×${plan.mult} 连转 ${num(plan.count)} 次</strong>
          <small>第 ${plan.stop} 奖就停 · ${plan.count > plan.stop ? '含 ' + num(plan.count - plan.stop) + ' 次空转' : '每转都有奖'}</small>
          <button type="button" data-arc-next ${finished ? 'disabled' : ''}>${label}</button></div>
          <div class="arc-stops">${stops}${done ? '<button type="button" data-arc-undo>撤销上段</button>' : ''}</div>`
        if (series.length > limit)
          pager = `<div class="arc-pager"><button type="button" data-arc-page="-1" ${start ? '' : 'disabled'}>上一页</button>
            <span>${start+1}–${start+steps.length} / ${series.length} 段</span>
            <button type="button" data-arc-page="1" ${start+limit >= series.length ? 'disabled' : ''}>下一页</button></div>`
      }
      return wrap(`${summary}${details}
        <div class="arc-line arc-cols"><span>段</span><span>倍率 · 连转</span><span>花费金币</span><span>得代币</span><span>本段/万</span><span>累计/万</span></div>
        ${steps.map((s, i) => line(s, start+i, top)).join('')}${pager}`)
    }
    function table(o) {
      return `<table class="arc-cumulative" aria-label="${o.mult} 倍累计收益">
        <thead><tr><th>领到</th><th>累计转数</th><th>花费金币</th><th>获得代币</th><th>代币/万金</th></tr></thead><tbody>
        ${o.prizes.map((p, i) => `<tr class="${o.stop === i + 1 ? 'arc-peak' : ''}">
          <td>第 ${i + 1} 奖</td><td>${num(p.count)} 次</td><td>${num(p.spent)}</td><td>+${num(p.coins)}</td><td>${per(p)}</td>
        </tr>`).join('')}</tbody></table>`
    }
    function compare() {
      const options = series[current]?.options
      if (!options) return ''
      return `<section class="ls-panel arc-compare">
        <div class="arc-help"><b>第 ${current+1} 段 · 各倍率回报</b><span>每万金币可得代币</span><small>从本段起累计，含空转</small></div>
        <div class="arc-tabs" role="group" aria-label="按倍率查看前五奖">
          ${options.map((o, i) => `<button type="button" data-arc-choice="${i}" aria-pressed="${i === 0}">
            <span>×${num(o.mult)}</span><b>${per(o.prizes[o.stop - 1])}</b>
          </button>`).join('')}
        </div>
        <div data-arc-detail>${table(options[0])}</div>
      </section>`
    }
    root.innerHTML = `<div class="ls-tool ls-slots">${walletBar}
      <div class="arc-paths">${card(true)}${card(false)}</div>${compare()}
    </div>`
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('button')
      if (!btn || btn.disabled) return
      const d = btn.dataset
      if (d.arcChoice != null) {
        for (const option of root.querySelectorAll('[data-arc-choice]')) option.setAttribute('aria-pressed', String(btn === option))
        root.querySelector('[data-arc-detail]').innerHTML = table(series[current].options[Number(d.arcChoice)])
        return
      }
      if (btn.closest('.arc-best')) {
        btn.setAttribute('aria-pressed', String(btn.getAttribute('aria-pressed') !== 'true'))
        return
      }
      if (d.arcRow != null) current = Number(d.arcRow)
      else if (d.arcPage) current = pageStart() + Number(d.arcPage) * limit
      else if (d.arcUndo != null) current = --done
      else if (d.arcNext != null) {
        if (current === done) done++
        current = Math.min(done, series.length-1)
      } else return
      root.querySelector('.arc-quick').outerHTML = card(false)
      root.querySelector('.arc-compare').outerHTML = compare()
      const focus = root.querySelector(d.arcRow != null ? `[data-arc-row="${current}"]` :
        d.arcPage ? `[data-arc-page="${d.arcPage}"]` : '[data-arc-next]')
      focus?.focus({ preventScroll: true })
    })
  })
})()
