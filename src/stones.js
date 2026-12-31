'use strict'
;(() => {
  // Keep the current search while the same tab redraws after a Box sync.
  const filters = { search: '', owned: '', method: '' }
  const duration = (ms) => {
    const seconds = Math.ceil(ms / 1000)
    if (seconds < 60) return seconds + ' 秒'
    const part = (n, unit) => n ? ' ' + n + unit : ''
    if (seconds < 3600) return Math.floor(seconds / 60) + ' 分' + part(seconds % 60, ' 秒')
    const minutes = Math.ceil(seconds / 60)
    const hours = Math.floor(minutes / 60)
    if (hours >= 24) return Math.floor(hours / 24) + ' 天' + part(hours % 24, ' 时') + part(minutes % 60, ' 分')
    return hours + ' 时' + part(minutes % 60, ' 分')
  }
  function order(row) {
    if (row.pending) return 0
    if (row.done) return 4
    if (row.forecast?.etaKind === 'measured') return 1
    return row.forecast ? 2 : 3
  }
  SnapshotTools.register('stones', async (root, api) => {
    const data = await api.run()
    if (!api.active()) return
    const { esc, sprite, fmt } = api
    const methods = [...new Set(data.rows.map((r) => r.method))]
    const rows = data.rows.slice().sort((a, b) =>
      order(a) - order(b) ||
      (order(a) === 1 ? a.forecast.etaMs - b.forecast.etaMs : 0) ||
      (a.forecast?.count || 0) - (b.forecast?.count || 0) || a.id - b.id)
    const nextShiny = (r) => !r.pending && r.forecast?.color === '异色'
    const methodIcons = {
      章节首领: 'M7 3h10v6a5 5 0 1 1-10 0zM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5M12 14v6m-5 1h10',
      晶洞: 'M2 9l5-6h10l5 6-10 12zM2 9h20m-14 0 4-6 4 6-4 12z',
      击败: 'm14 2-10 12h7l-1 8L20 9h-7z',
      调查: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
      游戏城: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
      里程碑: 'M5 22V3q4-2 8 0t7 0v10q-4 2-7 0t-8 0',
      剧情: 'M4 4q4-2 8 1 4-3 8-1v15q-4-2-8 1-4-3-8-1V4m8 1v15',
    }
    const drawIcon = (k) =>
      methodIcons[k]
        ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${methodIcons[k]}"/></svg>`
        : ''
    const counts = {
      all: rows.length,
      missing: rows.filter((r) => !r.done).length,
      normal: rows.filter((r) => !r.normal).length,
      shiny: rows.filter((r) => !r.shiny).length,
      done: rows.filter((r) => r.done).length,
    }
    const ownedTabs = [
      ['', `全部 ${counts.all}`, ''],
      ['next', `下颗异色 ${rows.filter(nextShiny).length}`, ''],
      ['missing', `未集齐 ${counts.missing}`, ''],
      ['normal', `缺普通 ${counts.normal}`, 'rock-dot-normal'],
      ['shiny', `✦ 缺异色 ${counts.shiny}`, 'rock-dot-shiny'],
      ['done', `✓ 已集齐 ${counts.done}`, 'rock-dot-done'],
    ]
    const methodTabs = [['', '全部来源'], ...methods.map((m) => [m, m]), ['剧情', '剧情']]
    let ownedVal = filters.owned, methodVal = filters.method
    root.innerHTML = `<div class="stone-desk">
      <div class="rock-head">
        <b>普通 ${data.normal} / ${rows.length}</b><b>异色 ${data.shiny} / ${rows.length}</b>
        <small>${!data.open ? '通关卡洛斯后解锁常规掉落。'
          : rows.some(r => r.forecast || r.tasks?.length) ?
            '刷同一目标至少 30 秒后再同步测速。首领按连胜估算，落败后请同步。'
          : '同步完整存档后可查看下一颗。'}</small>
      </div>
      <div class="rock-filters" data-rock-filters>
        <div class="rock-filter-top">
          <input type="search" data-rock-find placeholder="精灵、石头或地点" aria-label="精灵、石头或地点">
          <div class="rock-owned-seg" role="group" aria-label="收藏状态" data-rock-owned-bar></div>
        </div>
        <div class="rock-method-tags" role="group" aria-label="获取方式" data-rock-method-bar></div>
      </div>
      <div class="rock-list" data-rock-list></div>
    </div>`
    const list = root.querySelector('[data-rock-list]')
    const search = root.querySelector('[data-rock-find]')
    search.value = filters.search
    const filterBox = root.querySelector('[data-rock-filters]')
    const ownedBar = root.querySelector('[data-rock-owned-bar]')
    const methodBar = root.querySelector('[data-rock-method-bar]')
    function renderFilters() {
      ownedBar.innerHTML = ownedTabs
        .map(
          ([k, label, dot]) =>
            `<button type="button" data-rock-act="owned" data-val="${esc(k)}" aria-pressed="${ownedVal === k}">${dot ? `<i class="${dot}"></i>` : ''}<span>${esc(label)}</span></button>`,
        )
        .join('')
      methodBar.innerHTML = methodTabs
        .map(
          ([k, label]) =>
            `<button type="button" data-rock-act="method" data-val="${esc(k)}" aria-pressed="${methodVal === k}">${drawIcon(k)}<span>${esc(label)}</span></button>`,
        )
        .join('')
    }
    const badge = (value, label) =>
      `<span class="${value ? 'has' : ''}">${label} ${value ? '×' + value : '缺'}</span>`
    const chance = c => {
      const cap = c.pool > 1 ? `共享池 ${c.cap} 次内出一种` : c.cap === 1 ? '必掉' : `${c.cap} 次内保底`
      return `<small>${esc(c.color || '下次')} ${fmt(100 * c.chance, 2)}% · ${cap}</small>`
    }
    const tone = c => c === '异色' ? 'rkShinyStone' : 'rkNormalStone'
    function timing(f) {
      const minimum = f.minBattles ? `至少 ${fmt(f.minBattles)} 战` : ''
      if (f.etaKind === 'measured') {
        const per = f.unit === '个至尊晶洞' ? '个' : f.unit === '次胜利' ? '场' : '次'
        return `<strong>约 ${duration(f.etaMs)}</strong><small>${duration(f.paceMs)}/${per}${minimum ? ' · ' + minimum : ''}</small>`
      }
      if (f.etaKind === 'lower')
        return `<strong>最快约 ${duration(f.etaMs)}</strong><small>${minimum} · 仅计冷却</small>`
      return `<b>${minimum || (f.minBattles === 0 ? '冷却已结束' : '待测速')}</b>${f.minBattles != null ? '<small>用时待测速</small>' : ''}`
    }
    function result(r) {
      const note = s => `<div class="rock-task">${s}</div>`
      if (r.pending) return note(`<strong class="${tone(r.pending)}">${esc(r.pending)}石待领取</strong> · 现在可领`)
      if (r.done) return note('双色已集齐')
      if (!data.open) return note('卡洛斯通关后解锁')
      if (r.tasks?.length)
        return note(r.tasks.map(t => `<div>${t.color ? `<b class="${tone(t.color)}">${esc(t.color)}</b> ` : ''}${esc(t.text)}${t.etaKind === 'measured' ? ' · 约 ' + duration(t.etaMs) + (t.coins ? '后上台' : '') : ''}</div>`).join(''))
      const f = r.forecast
      if (!f) return note(r.id === 448 && r.shiny ? '普通石由剧情赠送' : '缺少预测数据，请重新同步完整存档')
      return `<div class="rock-next">
        <b class="${tone(f.color)}">下颗${esc(f.color)}</b>
        <strong>还需 ${fmt(f.count)} ${esc(f.unit)}</strong>
        ${r.gap ? `<small>冷却还差 ${fmt(r.gap)} 战</small>` : ''}</div>
        <div class="rock-time">${timing(f)}</div>`
    }
    const row = r => `<div class="rock-row">
      <div class="rock-name">${sprite(r.megaId, 48, !!r.shiny)}
        <div><b>${esc(r.name)}</b><div>${badge(r.normal, '普通')}${badge(r.shiny, '异色')}</div></div>
      </div>
      <div class="rock-source"><span>${esc(r.method)}</span>${esc(r.source)}
        ${r.story && !r.normal ? `<small>普通剧情 · ${esc(r.story)}</small>` : ''}
        ${r.checks.map(chance).join('')}
      </div>
      ${result(r)}
    </div>`
    const normalize = (text) => text.normalize('NFKC').trim().toLowerCase()
    function update() {
      Object.assign(filters, { search: search.value, owned: ownedVal, method: methodVal })
      const q = normalize(search.value)
      const matches = rows.filter((r) => {
        if (methodVal === '剧情' ? !r.story : methodVal && r.method !== methodVal) return false
        if ((ownedVal === 'missing' && r.done) || (ownedVal === 'done' && !r.done)) return false
        if (ownedVal === 'next' && !nextShiny(r)) return false
        if ((ownedVal === 'normal' && r.normal) || (ownedVal === 'shiny' && r.shiny)) return false
        return !q || normalize([r.name, r.id, r.key, r.source, r.story].join(' ')).includes(q)
      })
      list.innerHTML = matches.length
        ? '<div class="rock-columns"><b>超级石 · 收藏</b><b>来源与单次掉率</b><b>下一颗 · 有效次数</b><b>预计用时</b></div>' + matches.map(row).join('')
        : '<p>没有符合条件的超级石。</p>'
    }
    search.addEventListener('input', update)
    filterBox.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('button[data-rock-act]')
      if (!btn) return
      const act = btn.dataset.rockAct,
        val = btn.dataset.val || ''
      if (act === 'owned') {
        if (ownedVal === val) return
        ownedVal = val
      } else if (act === 'method') {
        methodVal = methodVal === val ? '' : val
      } else return
      renderFilters()
      update()
    })
    renderFilters()
    update()
  })
})()
