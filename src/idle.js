'use strict'
;(() => {
  const labels = { xp: '直接经验', total: '金币买糖后总经验', coins: '金币', distinct: '不同异色', missing: '未登记异色', kinds: '可遇异色种类' }
  const mascots = { xp: 242, total: 685, coins: 52 }
  const icons = {
    xp: 'M2 18l7-7 4 4 9-10m-7 0h7v7',
    total: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M8 9 2 7l1 5-1 5 6-2m8 0 6 2-1-5 1-5-6 2',
    coins: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 8l3 4 3-4m-3 4v5m-3-4h6',
    distinct: 'm10 3 2 7 7 2-7 2-2 7-2-7-7-2 7-2zM19 1v6m-3-3h6m-3 12v6m-3-3h6',
    missing: 'M4 4q4-2 8 1 4-3 8-1v9M4 4v15q4-2 8 1V5m7 10v7m-3.5-3.5h7',
    kinds: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M3 12h6m6 0h6m-12 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  }
  const icon = k => `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`
  const fmt = n => n.toLocaleString('zh-CN')
  const pct = n => n > 0 && n < 0.0001 ? '不足 0.01%' : Number((n * 100).toFixed(2)) + '%'
  const amount = (row, k) => ['distinct', 'missing'].includes(k)
    ? (row[k] > 0 && row[k] < 0.001 ? '不足 0.001' : row[k].toFixed(3)) + ' 种'
    : fmt(row[k]) + (k === 'kinds' ? ' 种' : '')
  const rate = (row, key) => amount(row, key) + (key === 'kinds' ? '' : '<em>/小时</em>')
  const place = row => {
    const c = Book.sources.get(row.start)
    return c.regionZh + (row.mapNo === null ? ' · 🏆 宝可梦联盟' : ' ' + String(row.mapNo).padStart(2, '0') + ' · ' + c.nameZh)
  }
  const limit = 20
  const modes = ['离线', '在线']
  const ranked = (r, key, i) => r.rows[r.ranks[key][i]]
  function details(r, row, key, api, mode) {
    const targets = row.targets.filter(t => key !== 'missing' || t.missing)
    const purchases = row.shop.purchases.map(p => p.name + ' × ' + p.count + '（每颗 ' + fmt(p.price) + ' 金币）')
    return `<div class="idleDetail"><b>${mode} · ${api.esc(place(row))}</b>
      <p><b>每轮约 ${row.seconds.toFixed(1)} 秒</b> · 跑完路线 ${pct(row.win)} · ${r.hours} 小时击败约 ${row.wild} 只野怪</p>
      <div class="idleParty">${r.team.map((m, i) =>
        `<span>${api.sprite(m.id, 38, m.shiny)}<b>${api.esc(api.name(m.id))}<small>+${fmt(row.gains[i])} 经验</small></b></span>`
      ).join('')}</div>
      <p><b>金币 ${fmt(row.coins)}</b> · ${purchases.join('、') || '不够买一颗经验糖果'}，余 ${fmt(row.shop.left)} 金币</p>
      <p>直接经验 ${fmt(row.xp)} ＋ 糖果经验 ${fmt(row.shop.xp)} ＝ <b>总经验 ${fmt(row.total)}</b></p>
      <p><b>可遇 ${row.kinds} 种，预计抓到 ${amount(row, 'distinct')}不同异色</b>，其中 ${amount(row, 'missing')}未登记。${targets.length ? '下列为一小时内至少抓到一次的概率，✦ 表示未登记。' : ''}</p>
      ${targets.length ? `<div class="idleTargets">${targets.map(t =>
        `<span>${api.sprite(t.id, 32, true)}${t.missing ? '✦ ' : ''}${api.esc(api.name(t.id))} ${pct(t.chance)}</span>`
      ).join('')}</div>` : ''}
    </div>`
  }
  function results(reports, key, api) {
    const shown = new Set()
    const goals = Object.entries(labels).map(([k, title]) => {
      const best = reports.map(r => ranked(r, k, 0))
      const pool = best.map(row => mascots[k] ? [] : row.targets.filter(t => k !== 'missing' || t.missing))
      const candidates = pool.flat()
      const id = mascots[k] || (candidates.find(t => !shown.has(t.id)) || candidates[0])?.id
      const shiny = !mascots[k]
      if (shiny && id) shown.add(id)
      const source = modes.filter((_, i) => pool[i].some(t => t.id === id)).join('、')
      const tip = id ? (shiny ? source + '可遇异色 · ' : '目标配图 · ') + api.esc(api.name(id)) : ''
      return `<button type="button" data-idle-key="${k}" aria-pressed="${k === key}" title="${tip}">
        <span class="idleArt" aria-hidden="true">${id ? api.sprite(id, 120, shiny) : ''}</span>
        <span class="idleLabel">${icon(k)}${title}</span>
        ${best.map((row, i) => `<span class="idleBest"><small>${modes[i]}</small><strong>${rate(row, k)}</strong>
          <b>${row[k] ? api.esc(place(row)) : '暂无收益'}</b></span>`).join('')}</button>`
    }).join('')
    const ranks = reports[0].ranks[key]
    const count = ranks.length === limit ? '前 ' + limit + ' 名' : '共 ' + ranks.length + ' 条路线'
    const rows = ranks.map((_, i) =>
      `<details><summary><small>${i + 1}</small>${reports.map((r, m) => {
        const row = ranked(r, key, i)
        return `<span class="idleRank"><small>${modes[m]}</small><b>${api.esc(place(row))}</b><strong>${rate(row, key)}</strong></span>`
      }).join('')}</summary></details>`
    ).join('')
    return `<div class="idleGoals" role="group" aria-label="按挂机目标排序">${goals}</div>
      <div class="idleList"><div class="idleTitle"><h3>${icon(key)}${labels[key]}排行</h3><small>${key === 'kinds' ? '可遇范围' : '每小时'} · ${count}</small></div>
      ${reports.some(r => ranked(r, key, 0)[key]) ? rows : '<p>本次没有可获得的' + labels[key] + '，请切换目标。</p><br>'}</div>`
  }
  function report([r, online], api) {
    return `<section class="idlePlan">
      <div class="idleSetup">
        <h3>当前冒险队伍</h3>
        <div class="idleParty">${r.team.map(m => `<span>${api.sprite(m.id, 42, m.shiny)}<b>${api.esc(api.name(m.id))}<small>Lv.${m.level} · ${m.rank} 阶${m.loan ? ' · 借用' : !m.room ? ' · 已满' : m.buddy ? ' · 伙伴' : ''}</small></b></span>`).join('')}</div>
        <p>${r.autoSwitch ? '自动换人' : '按队伍顺序出战'} · 等级上限 ${r.cap} · ${api.esc(Book.region[r.region])}商店 · ${r.badges} 枚徽章${r.split ? ' · 仅比较当前分区' : ''}</p>
        ${r.team.every(m => !m.room) ? '<p>全队已达等级上限或为借员。仍可赚金币，把糖果留给其他精灵。</p>' : ''}
      </div>
      <div class="idleTitle"><h3>每小时挂机收益</h3><small>离线每步 1.12 秒，遇馆主折返 · 在线每步约 ${online.ms / 1000} 秒，含馆主重战</small></div>
      <div data-idle-results class="idlePlan"></div>
      <details class="idleMethod"><summary>怎么算收益？</summary>
        <p>从存档时间起推演 1 小时，按早晨、白天、夜间分段，每条路线每时段模拟 ${r.samples} 轮。按当前等级、阶数、口味和禁招作战，战败重试也计时。每轮从满血出发，按沿途治疗点恢复。</p>
        <p>离线每步 1.12 秒，遇馆主折返。已通关联盟依次跑完各段训练师。在线含馆主重战，按存档速度每步约 ${online.ms / 1000} 秒，实际动画速度会影响收益。按自动捕获估算，每次捕获另计 3 步。战败前击倒的对手仍给经验。</p>
        <p>直接经验为全队可获得的战斗经验之和，扣除等级溢出，相同时优先升级更快的路线。金币含训练师、路线拾取期望及在线馆主重战，计入跨区折扣。只用新赚的金币按商店性价比买整颗糖，糖果按面值计一次，可留给其他成员。</p>
        <p>按普通野怪的出现权重、击败频率、地区图鉴加成和捕获率估算异色，同一图鉴编号只算一种。计入经验、金币、捕获及异色树果的剩余时间。忽略特殊天气、群战、游走、剧情、首通奖励、重复捕获转糖和升级后的战力变化。结果相近时可视作并列。</p>
      </details></section>`
  }
  SnapshotTools.register('idle', async (root, api) => {
    root.innerHTML = '<div class="snapWait" role="status">正在计算离线和在线的每小时收益…</div>'
    const progress = [0, 0]
    const reports = await Promise.all(modes.map(async (_, i) => {
      const r = await api.run({ online: i === 1, hours: 1, limit }, p => {
        progress[i] = p.percent
        const wait = root.querySelector('.snapWait')
        if (api.active() && wait) wait.textContent = '正在比较每小时收益 · ' + Math.floor((progress[0] + progress[1]) / 2) + '%'
      })
      progress[i] = 100
      return r
    }))
    if (!api.active()) return
    const empty = reports.find(r => !r.rows?.length)
    if (empty) {
      root.innerHTML = '<div class="snapWait">' + api.esc(empty.message || '当前没有可循环的路线。') + '</div>'
      return
    }
    root.innerHTML = report(reports, api)
    const list = root.querySelector('[data-idle-results]')
    function refresh(key) {
      list.innerHTML = results(reports, key, api)
      list.querySelectorAll('.idleList details').forEach((item, i) => {
        item.ontoggle = () => {
          if (!item.open) return
          const sides = reports.map((r, m) => details(r, ranked(r, key, i), key, api, modes[m]))
          item.insertAdjacentHTML('beforeend', '<div class="idlePair">' + sides.join('') + '</div>')
          item.ontoggle = null
        }
      })
      for (const button of list.querySelectorAll('[data-idle-key]')) button.onclick = () => {
        refresh(button.dataset.idleKey)
        list.querySelector('[aria-pressed=true]').focus({ preventScroll: true })
      }
    }
    refresh(reports.some(r => ranked(r, 'xp', 0).xp) ? 'xp' : 'total')
  })
})()
