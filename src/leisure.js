;(() => {
  'use strict'
  const stat = { atk: '物攻', def: '物防', spa: '特攻', spd: '特防', spe: '速度' }
  const color = { atk: '红', def: '黄', spa: '蓝', spd: '绿', spe: '粉', rainbow: '彩虹' }
  const num = (n) => n.toLocaleString('zh-CN')
  const pct = (n) => +(100 * n).toFixed(1) + '%'
  const cube = (k) => `<i class="ls-cube ls-${k}" aria-hidden="true"></i>`
  const amount = (k, n, held) =>
    `<span class="ls-amount">${cube(k)}${color[k]}块 × ${n}${held < n ? `<em>缺 ${n - held}</em>` : ''}</span>`
  const pair = (up, down) =>
    `<span class="ls-rise">↑ ${stat[up]}</span> <span class="ls-drop">↓ ${stat[down]}</span>`
  const heading = (title, aside = '') => `<div class="ls-head"><h3>${title}</h3>${aside}</div>`
  const failure = '本次计算未完成，请重新同步 Box。'
  function mixture(c, stock, rainbow) {
    if (!c) return ''
    const { now, atk, spa, mixed } = c.rates
    const recipe = c.recipe
    return `<details class="ls-more"><summary>当前练度 · 单挑样本</summary>
   <div class="ls-scores">${[
     ['当前', now],
     ['物攻', atk],
     ['特攻', spa],
     ['双攻', mixed],
   ]
     .map(([label, value]) => `<span>${label}<b>${pct(value)}</b></span>`)
     .join('')}</div>
   <small>同级同阶 · 每套 ${num(c.trials)} 场。双攻为物攻 +${pct(c.mixed.atk)}、特攻 +${pct(c.mixed.spa)}、速度 −20%。</small>
   ${recipe ? `<div class="ls-recipe"><small>双攻示例</small>${amount('rainbow', recipe.rainbow, rainbow)}${recipe.steps.map((s) => ' → ' + amount(s.key, s.n, stock[s.key])).join('')}</div>` : ''}
  </details>`
  }
  SnapshotTools.register('blocks', async (root, api) => {
    const report = await api.run()
    if (!api.active()) return
    const { stock, rainbow, members } = report
    if (!members.length) {
      root.innerHTML = '<p class="ls-panel">当前地区暂无可用精灵。</p>'
      return
    }
    const names = new Map(members.map((m) => [m.id, api.name(m.id)]))
    const name = (m) => api.esc(names.get(m.id))
    const find = (key) => root.querySelector(key)
    let detail = report.selected,
      request = 0
    root.innerHTML = `${report.locked ? '<p>解锁合众地区后才能喂方块。</p>' : ''}<div class="ls-tool ls-blocks">
   <div class="ls-panel ls-roster">
    ${heading('选择精灵', '<small>按能力值</small>')}
    <input type="search" aria-label="搜索精灵" placeholder="名称、图鉴号或个体编号" class="ls-search">
    <div class="ls-filter"><button type="button" aria-pressed="false">下一块命中</button><label>能力 ≥ <input type="number" aria-label="命中推荐的最低能力值" min="0" max="9999" value="700"></label></div>
    <div class="ls-list" role="group" aria-label="盒内精灵"></div>
   </div>
   <div class="ls-content" aria-live="polite"></div>
  </div>`
    const list = find('.ls-list'),
      content = find('.ls-content'),
      query = find('.ls-search'),
      min = find('.ls-filter input'),
      match = find('.ls-filter button')
    let filtered = false
    function drawList() {
      const q = query.value.trim().toLowerCase()
      const threshold = Math.max(0, +min.value || 0)
      const hits = members.filter((m) => m.one && m.power >= threshold)
      match.textContent = '下一块命中 · ' + hits.length
      match.setAttribute('aria-pressed', String(filtered))
      const choices = (filtered ? hits : members).filter(
        (m) =>
          !q || names.get(m.id).toLowerCase().includes(q) || String(m.id) === q || '#' + (m.index + 1) === q,
      )
      list.innerHTML = ''
      if (!choices.length) {
        list.innerHTML = '<small>暂无匹配，试试降低门槛或切换到全部。</small>'
        return
      }
      let count = 0
      function more() {
        list.querySelector('.ls-next')?.remove()
        list.insertAdjacentHTML(
          'beforeend',
          choices
            .slice(count, count + 30)
            .map(
              (
                m,
              ) => `<button type="button" data-ls-index="${m.index}" aria-pressed="${m.index === detail.index}">
     ${api.sprite(m.id, 46, m.shiny)}<span><b>${m.shiny ? '✦ ' : ''}${name(m)}</b><small>Lv.${m.level} · ${m.rank}阶 · #${m.index + 1}</small></span>
     <strong>${m.power}${m.one ? '<small>命中</small>' : ''}</strong>
    </button>`,
            )
            .join(''),
        )
        count += 30
        if (count < choices.length) {
          list.insertAdjacentHTML(
            'beforeend',
            `<button type="button" class="ls-next">更多 · 剩 ${choices.length - count} 只</button>`,
          )
          list.querySelector('.ls-next').addEventListener('click', more)
        }
      }
      more()
      list.scrollTop = 0
    }
    function render() {
      const { index, current, sequence, routes, up, down, comparison } = detail
      const m = members.find((m) => m.index === index)
      const target = (key, value) =>
        `<label><b>${key === 'up' ? '+20%' : '−20%'}</b><select aria-label="${key === 'up' ? '提升' : '降低'}的能力" name="${key}">${Object.entries(
          stat,
        )
          .map(([k, label]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${label}</option>`)
          .join('')}</select></label>`
      const existing = current.down
        ? Object.entries(current.up)
            .map(([k, v]) => stat[k] + ' +' + pct(v))
            .concat([stat[current.down] + ' −20%'])
            .join(' · ')
        : '未设置'
      const rec = m.rec
      const matched = rec && up === rec.up && down === rec.down
      const exact = sequence.findIndex((s) => s.up === up && s.down === down) + 1
      content.innerHTML = `<section class="ls-panel">
    <div class="ls-profile">${api.sprite(m.id, 68, m.shiny)}<div><h3>${m.shiny ? '✦ ' : ''}${name(m)} <small>#${m.index + 1} · 能力 ${m.power}</small></h3><small>当前 · ${existing}</small></div></div>
    ${rec?'<div class="ls-guidance"><b>满练综合</b> '+stat[rec.up]+' +20%　'+stat[rec.down]+' −20%　<span>比中性高 '+rec.gain+' 分</span></div>':'<small>综合建议保留中性口味</small>'}
    <div class="ls-target">${target('up', up)}${target('down', down)}
    ${rec ? `<button type="button" class="ls-reset" ${matched ? 'disabled' : ''}>${matched ? '已选推荐' : `推荐 · ↑${stat[rec.up]} ↓${stat[rec.down]}`}</button>` : ''}</div>
    <div class="ls-routes">${
      routes
        .map((r, i) => {
          const costs = [
            r.rainbow && amount('rainbow', r.rainbow, rainbow),
            r.normal && amount(up, r.normal, stock[up]),
          ].filter(Boolean)
          return `<div class="ls-recipe"><b>${!costs.length ? '已满' : i ? '省单色' : '省彩虹'}</b>${costs.join(' → ') || '无需再喂'}</div>`
        })
        .join('') || '<small>未来 120 块没有该下降项。</small>'
    }</div>
    <div class="ls-stock"><small>库存</small> ${amount('rainbow', rainbow)}${amount(up, stock[up])}</div>
    ${mixture(comparison, stock, rainbow)}
   </section>
   <section class="ls-panel">
    ${heading('彩虹方块顺序', `<small>${exact ? '第 ' + exact + ' 块命中方向' : '120 块内未命中方向'}</small>`)}
    <div class="ls-rows"></div>
    <div class="ls-foot"><small>彩虹起步 +10% · 降低 20%</small><button type="button" class="ls-next">再看 8 块</button></div>
   </section>`
      const rows = find('.ls-rows'),
        more = find('.ls-foot button')
      let count = 0
      function extend() {
        rows.insertAdjacentHTML(
          'beforeend',
          sequence
            .slice(count, count + 8)
            .map(
              (s, i) =>
                `<div class="ls-draw ${s.up === up && s.down === down ? 'ls-hit' : ''}"><small>${count + i + 1}</small>${pair(s.up, s.down)}</div>`,
            )
            .join(''),
        )
        count += 8
        more.hidden = count >= sequence.length
      }
      extend()
      more.addEventListener('click', extend)
      find('.ls-reset')?.addEventListener('click', () => choose({ index }))
      find('.ls-target').addEventListener('change', (e) => {
        const a = find('[name=up]').value,
          b = find('[name=down]').value
        const swap = a === b
        choose({
          index,
          up: swap && e.target.name === 'down' ? down : a,
          down: swap && e.target.name === 'up' ? up : b,
        })
      })
      for (const button of list.querySelectorAll('[data-ls-index]'))
        button.setAttribute('aria-pressed', String(+button.dataset.lsIndex === index))
    }
    async function choose(options) {
      const id = ++request
      content.setAttribute('aria-busy', 'true')
      try {
        const next = await api.run(options)
        if (!api.active() || id !== request) return
        detail = next.selected
        render()
      } catch {
        if (api.active() && id === request) content.innerHTML = `<p class="ls-panel">${failure}</p>`
      } finally {
        if (id === request) content.removeAttribute('aria-busy')
      }
    }
    query.addEventListener('input', drawList)
    min.addEventListener('input', () => {
      filtered = true
      drawList()
    })
    match.addEventListener('click', () => {
      filtered = !filtered
      drawList()
    })
    list.addEventListener('click', (e) => {
      const button = e.target.closest('[data-ls-index]')
      if (button) choose({ index: +button.dataset.lsIndex })
    })
    drawList()
    render()
  })

  SnapshotTools.register('casino', async (root, api) => {
    const { wallet, held, best, quick, reason } = await api.run()
    if (!api.active()) return
    if (!best || !quick) {
      root.innerHTML = `<div class="ls-panel">${api.esc(reason || failure)}</div>`
      return
    }
    const same =
      best.steps.length === quick.steps.length &&
      best.steps.every((s, i) => s.mult === quick.steps[i].mult && s.count === quick.steps[i].count)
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
      ['预计最多再拿', '+' + num(best.coins)],
      ['拿完代币总数', num(held + best.coins)],
    ]
    const walletBar = `<div class="arc-wallet">${purse}${values
      .map(([title, value]) => `<div><small>${title}</small><strong>${value}</strong></div>`)
      .join('')}</div>`
    if (!best.coins) {
      root.innerHTML = `<div class="ls-tool ls-slots">${walletBar}<div class="ls-panel arc-empty"><b>先留着金币</b><span>${wallet < 2500 ? '五线模式至少需要 2,500 金币。' : '现有金币能转的次数内没有代币奖励。'}</span></div></div>`
      return
    }
    // The first efficient stop can fall inside a merged run. Show that
    // checkpoint without telling the player to spin those turns twice.
    function card(plan, top) {
      const first = top && !same ? null : quick.first
      const split =
        first && first.mult === plan.steps[0].mult && first.count > 0 && first.count < plan.steps[0].count
      const sequence = plan.steps.slice()
      if (split) {
        const next = sequence[0]
        sequence.splice(0, 1, first, {
          mult: next.mult,
          count: next.count - first.count,
          spent: next.spent - first.spent,
          coins: next.coins - first.coins,
        })
      }
      const mark = top ? 'M2 6l5 4 5-7 5 7 5-4-2 13H4ZM5 15h14' : 'M14 2 3 14h8l-1 8 11-13h-8z'
      const note = top
        ? same
          ? '两种走法相同'
          : best.coins > quick.coins
            ? '多拿 ' + num(best.coins - quick.coins)
            : quick.steps.length > best.steps.length
              ? '少切 ' + num(quick.steps.length - best.steps.length) + ' 次倍率'
              : '总奖励相同'
        : quick.turns < best.turns
          ? '少转 ' + num(best.turns - quick.turns) + ' 次'
          : '先转最划算的一段'
      return `<section class="arc-plan ${top ? 'arc-best' : 'arc-quick'}">
        <div class="arc-head"><h3><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${mark}"/></svg>${top ? '代币最多' : '先赚一笔'}</h3><small>${note}</small></div>
        <div class="arc-counts"><strong class="arc-added">+${num(plan.coins)}</strong> 代币<span>拿完有 <b class="arc-end">${num(held + plan.coins)}</b></span></div>
        <div class="arc-summary"><span>共转 <b>${num(plan.turns)}</b> 次</span><span>花 <b>${num(plan.spent)}</b> 金币</span><span>剩 <b>${num(wallet - plan.spent)}</b></span></div>
        <div class="arc-line arc-cols"><span>步骤</span><span>倍率</span><span>连转次数</span><span>花费金币</span><span>获得代币</span></div>
        ${sequence
          .map(
            (
              s,
              i,
            ) => `<button type="button" class="arc-line arc-step" aria-pressed="false" title="点一下标记完成，再点取消" aria-label="第 ${i + 1} 步，${s.mult} 倍，连转 ${s.count} 次，花 ${s.spent} 金币，获得 ${s.coins} 代币。标记完成">
          <span class="arc-index"><span>${i + 1}</span></span>
          <span class="arc-mult">×${num(s.mult)}</span><span class="arc-count">${num(s.count)} 次</span>
          <span class="arc-price">${num(s.spent)}</span><strong class="arc-earn">+${num(s.coins)}</strong>
        </button>${i === 0 && first && sequence.length > 1 ? '<div class="arc-stop">这段最划算，想省金币可以停</div>' : ''}`,
          )
          .join('')}
      </section>`
    }
    root.innerHTML = `<div class="ls-tool ls-slots">${walletBar}
      <div class="arc-help"><b>五线模式</b><span>${same ? '按顺序转' : '两条路线只走一条'}</span><small>点步骤标记完成</small></div>
      <div class="arc-paths ${same ? 'arc-only' : ''}">${card(best, true)}${same ? '' : card(quick, false)}</div>
    </div>`
    root.addEventListener('click', (e) => {
      const step = e.target.closest('.arc-step')
      if (step) step.setAttribute('aria-pressed', String(step.getAttribute('aria-pressed') !== 'true'))
    })
  })
})()
