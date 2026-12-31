;(() => {
  'use strict'
  const num = (n) => n.toLocaleString('zh-CN')
  const failure = '本次计算未完成，请重新同步 Box。'
  SnapshotTools.register('casino', async (root, api) => {
    const { wallet, held, best, quick, reason } = await api.run()
    if (!api.active()) return
    if (!quick) {
      root.innerHTML = `<div class="ls-panel">${api.esc(reason || failure)}</div>`
      return
    }
    const per = (coins, spent, unit = 1) => {
      if (!spent) return '—'
      const ratio = (coins * unit) / spent
      const digits = unit === 1 ? 8 : 2
      if (ratio > 0 && ratio < 10 ** -digits) return unit === 1 ? '&lt;0.00000001' : '&lt;0.01'
      return ratio.toLocaleString('zh-CN', { maximumFractionDigits: digits })
    }
    const checked = [new Set(), new Set()]
    const batch = 10
    let shown = Math.min(batch, quick.steps.length)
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
    const values = [
      ['现有金币', num(wallet)],
      ['已有代币', num(held)],
      ['现在最多再拿', best ? '+' + num(best.coins) : '—'],
      ['拿完代币总数', best ? num(held + best.coins) : '—'],
    ]
    const walletBar = `<div class="arc-wallet">${purse}${values
      .map(([title, value]) => `<div><small>${title}</small><strong>${value}</strong></div>`)
      .join('')}</div>`
    function card(top) {
      const plan = top ? best : quick
      const steps = top ? plan?.steps : plan.steps.slice(0, shown)
      const title = top ? '现有金币拿最多' : '下一奖最划算'
      const mark = top ? 'M2 6l5 4 5-7 5 7 5-4-2 13H4ZM5 15h14' : 'M14 2 3 14h8l-1 8 11-13h-8z'
      const tag = top ? '只花现有金币' : `前 ${shown} 奖 · 不限余额`
      const head = `<div class="arc-head"><h3><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${mark}"/></svg>${title}</h3><small>${tag}</small></div>`
      const wrap = (body) =>
        `<section class="arc-plan ${top ? 'arc-best' : 'arc-quick'}">${head}${body}</section>`
      if (!plan) return wrap(`<div class="arc-empty">${api.esc(reason || failure)}</div>`)
      if (!steps.length)
        return wrap(
          `<div class="arc-empty">${!top ? '暂未找到奖励。' : wallet < 2500 ? '五线模式至少需要 2,500 金币。' : '现有金币还拿不到代币。'}</div>`,
        )
      let coins = 0,
        spent = 0,
        turns = 0
      const rows = steps
        .map((s, i) => {
          coins += s.coins
          spent += s.spent
          turns += s.count
          const gap = spent - wallet
          const index = Number(!top)
          return `<button type="button" class="arc-line arc-step" data-arc-path="${index}" data-arc-id="${i}" aria-pressed="${checked[index].has(i)}" title="点一下标记完成，再点取消">
           <span class="arc-index"><span>${i + 1}</span></span><span class="arc-mult">×${num(s.mult)}</span><span class="arc-count">${num(s.count)} 次</span>
           <span class="arc-price">${num(s.spent)}</span><strong class="arc-earn">+${num(s.coins)}</strong>
           <span class="arc-rate">${per(s.coins, s.spent, 10000)}</span>
           ${gap > 0 ? `<span class="arc-short">累计还差 ${num(gap)} 金币</span>` : ''}
          </button>`
        })
        .join('')
      const gap = spent - wallet
      const more = !top && shown < quick.steps.length
      const summary = `<div class="arc-counts"><strong class="arc-added">+${num(coins)}</strong> 代币<span>拿完有 <b class="arc-end">${num(held + coins)}</b></span></div>
        <div class="arc-summary"><span>共转 <b>${num(turns)}</b> 次</span><span>花 <b>${num(spent)}</b> 金币</span><span class="${gap > 0 ? 'arc-deficit' : ''}">${gap > 0 ? '还差' : '剩'} <b>${num(Math.abs(gap))}</b></span></div>
        <div class="arc-yield"><span>每 1 金币 ≈ <b>${per(coins, spent)}</b> 代币</span><span>每万金币 ≈ <b>${per(coins, spent, 10000)}</b> 代币</span></div>`
      return wrap(`${summary}
        <div class="arc-line arc-cols"><span>${top ? '步' : '奖'}</span><span>倍率</span><span>连转</span><span>花费金币</span><span>得代币</span><span>代币/万金</span></div>
        ${rows}
        ${more ? `<button type="button" data-arc-more class="arc-more">再看 ${Math.min(batch, quick.steps.length - shown)} 奖 ↓</button>` : ''}`)
    }
    root.innerHTML = `<div class="ls-tool ls-slots">${walletBar}
      <div class="arc-help"><b>五线模式</b><span>从同一进度出发，选一条走</span><small>点步骤标记完成</small></div>
      <div class="arc-paths">${card(true)}${card(false)}</div>
    </div>`
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-arc-more]')) {
        const previous = shown
        shown = Math.min(shown + batch, quick.steps.length)
        root.querySelector('.arc-quick').outerHTML = card(false)
        root.querySelector(`.arc-quick [data-arc-id="${previous}"]`)?.focus({ preventScroll: true })
        return
      }
      const step = e.target.closest('.arc-step')
      if (!step) return
      const set = checked[Number(step.dataset.arcPath)],
        id = Number(step.dataset.arcId)
      if (set.has(id)) set.delete(id)
      else set.add(id)
      step.setAttribute('aria-pressed', String(set.has(id)))
    })
  })
})()
