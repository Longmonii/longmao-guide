;(() => {
  'use strict'
  const num = (n) => n.toLocaleString('zh-CN')
  const failure = '本次计算未完成，请重新同步 Box。'
  SnapshotTools.register('casino', async (root, api) => {
    const { wallet, held, best, quick, reason } = await api.run()
    if (!api.active()) return
    if (!quick?.options) {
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
      ['五线模式 · 两条路线选一条', advice],
    ]
    const walletBar = `<div class="arc-wallet">${purse}${values
      .map(([title, value]) => `<div><small>${title}</small><strong>${value}</strong></div>`)
      .join('')}</div>`
    function card(top) {
      const plan = top ? best : quick
      const title = top ? '现有金币拿最多' : '按性价比选'
      const mark = top ? 'M2 6l5 4 5-7 5 7 5-4-2 13H4ZM5 15h14' : 'M14 2 3 14h8l-1 8 11-13h-8z'
      const tag = top ? '不超余额' : '每档前 5 奖 · 不限余额'
      const head = `<div class="arc-head"><h3><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${mark}"/></svg>${title}</h3><small>${tag}</small></div>`
      const wrap = (body) =>
        `<section class="arc-plan ${top ? 'arc-best' : 'arc-quick'}">${head}${body}</section>`
      if (!plan) return wrap(`<div class="arc-empty">${api.esc(reason || failure)}</div>`)
      if (!plan.steps.length)
        return wrap(
          `<div class="arc-empty">${!top ? '暂未找到奖励。' : wallet < 2500 ? '五线模式至少需要 2,500 金币。' : '现有金币还拿不到代币。'}</div>`,
        )
      const { coins, spent, turns } = plan
      const remaining = wallet - spent
      const summary = `<div class="arc-counts"><strong class="arc-added">+${num(coins)}</strong> 代币<span>拿完有 <b class="arc-end">${num(held + coins)}</b></span></div>
        <div class="arc-summary"><span>共转 <b>${num(turns)}</b> 次</span><span>花 <b>${num(spent)}</b> 金币</span><span class="${remaining < 0 ? 'arc-deficit' : ''}">${remaining < 0 ? '还差' : '剩'} <b>${num(Math.abs(remaining))}</b> 金币</span></div>
        <div class="arc-yield"><span>每万金币 <b>${per(plan)}</b> 代币</span>${top ? '<small>点步骤标记完成</small>' : `<b>第 ${winner.stop} 奖就停</b>`}</div>`
      if (!top) {
        const stops = winner.prizes.slice(0, winner.stop).map((p, i, all) =>
          `<span>第 ${num(p.count)} 转 <b>+${num(p.coins - (all[i-1]?.coins || 0))}</b></span>`).join('')
        return wrap(`${summary}<button type="button" class="arc-run" aria-pressed="false" title="点一下标记完成，再点取消">
          <span class="arc-index"><span>1</span></span><strong>×${num(winner.mult)} 连转 ${num(turns)} 次</strong>
          <small>${turns > winner.stop ? '含 ' + num(turns - winner.stop) + ' 次空转' : '每转都有奖'}</small></button><div class="arc-stops">${stops}</div>`)
      }
      const rows = plan.steps.map((s, i) => `<button type="button" class="arc-line arc-step" aria-pressed="false" title="点一下标记完成，再点取消">
           <span class="arc-index"><span>${i + 1}</span></span><span class="arc-mult">×${num(s.mult)}</span><span class="arc-count">${num(s.count)} 次</span>
           <span class="arc-price">${num(s.spent)}</span><strong class="arc-earn">+${num(s.coins)}</strong>
           <span class="arc-rate">${per(s)}</span>
          </button>`).join('')
      return wrap(`${summary}
        <div class="arc-line arc-cols"><span>步</span><span>倍率</span><span>连转</span><span>花费金币</span><span>得代币</span><span>代币/万金</span></div>
        ${rows}`)
    }

    function table(o) {
      return `<table class="arc-cumulative" aria-label="${o.mult} 倍累计收益">
        <thead><tr><th>领到</th><th>累计转数</th><th>花费金币</th><th>获得代币</th><th>代币/万金</th></tr></thead><tbody>
        ${o.prizes.map((p, i) => `<tr class="${o.stop === i + 1 ? 'arc-peak' : ''}">
          <td>第 ${i + 1} 奖</td><td>${num(p.count)} 次</td><td>${num(p.spent)}</td><td>+${num(p.coins)}</td><td>${per(p)}</td>
        </tr>`).join('')}</tbody></table>`
    }
    const compare = winner ? `<section class="ls-panel arc-compare">
      <div class="arc-help"><b>各倍率回报</b><span>每万金币可得代币</span><small>从当前进度累计，含空转</small></div>
      <div class="arc-tabs" role="group" aria-label="按倍率查看前五奖">
        ${quick.options.map((o, i) => `<button type="button" data-arc-choice="${i}" aria-pressed="${i === 0}">
          <span>×${num(o.mult)}</span><b>${per(o.prizes[o.stop - 1])}</b>
        </button>`).join('')}
      </div>
      <div data-arc-detail>${table(winner)}</div>
    </section>` : ''
    root.innerHTML = `<div class="ls-tool ls-slots">${walletBar}
      <div class="arc-paths">${card(true)}${card(false)}</div>${compare}
    </div>`
    root.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-arc-choice]')
      if (tab) {
        for (const option of root.querySelectorAll('[data-arc-choice]')) option.setAttribute('aria-pressed', String(tab === option))
        root.querySelector('[data-arc-detail]').innerHTML = table(quick.options[Number(tab.dataset.arcChoice)])
        return
      }
      const step = e.target.closest('.arc-step, .arc-run')
      if (step) step.setAttribute('aria-pressed', String(step.getAttribute('aria-pressed') !== 'true'))
    })
  })
})()
