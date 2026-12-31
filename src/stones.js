'use strict'
;(() => {
  SnapshotTools.register('stones', async (root, api) => {
    const data = await api.run()
    if (!api.active()) return
    const { esc, sprite, fmt } = api
    const rows = data.rows
      .slice()
      .sort(
        (a, b) => Number(!!b.pending) - Number(!!a.pending) || Number(a.done) - Number(b.done) || a.id - b.id,
      )
    const methods = [...new Set(rows.map((r) => r.method))]
    root.innerHTML = `<div class="stone-desk">
      <div class="rock-head">
        <b>普通 ${data.normal} / ${rows.length}</b><b>异色 ${data.shiny} / ${rows.length}</b>
        <small>${data.open ? '掉率与保底按有效次数计算，首领按对应颜色获胜计。' : '通关卡洛斯后解锁常规掉落。'}</small>
      </div>
      <div class="rock-filter">
        <input type="search" data-rock-find placeholder="精灵、石头或地点" aria-label="精灵、石头或地点">
        <select data-rock-owned aria-label="收藏状态">
          <option value="">全部状态</option><option value="missing">尚未集齐</option>
          <option value="normal">缺普通</option><option value="shiny">缺异色</option>
          <option value="done">已集齐</option>
        </select>
        <select data-rock-method aria-label="获取方式">
          <option value="">全部来源</option>${methods.map((m) => `<option>${esc(m)}</option>`).join('')}
          <option>剧情</option>
        </select>
      </div>
      <div class="rock-list" data-rock-list></div>
    </div>`
    const list = root.querySelector('[data-rock-list]')
    const search = root.querySelector('[data-rock-find]')
    const owned = root.querySelector('[data-rock-owned]')
    const method = root.querySelector('[data-rock-method]')
    const badge = (value, label) =>
      `<span class="${value ? 'has' : ''}">${label} ${value ? '×' + value : '缺'}</span>`
    const chance = (c) => {
      const rate = fmt(100 * c.chance, 2) + '%'
      const cap = c.pool > 1 ? `共享池 ${c.cap} 次内出一种` : c.cap === 1 ? '必掉' : c.cap + ' 次内保底'
      return `<div><strong>${c.color} ${rate}</strong> <small>${cap}</small></div>`
    }
    const status = (r) => {
      if (r.pending) return `<strong>${r.pending}石待领取</strong>`
      if (r.done) return '<small>双色已集齐</small>'
      if (r.progress)
        return ['普通', '异色']
          .map((label, i) =>
            (i ? r.shiny : r.normal) ? '' : `<div>${label} <strong>${r.progress[i]}</strong></div>`,
          )
          .join('')
      if (!data.open) return '<small>卡洛斯通关后</small>'
      if (!r.checks.length) return `<small>${r.id === 65 ? '推入奖槽后获得' : '按孵出颜色获得'}</small>`
      return (r.gap ? `<small>冷却还差 ${r.gap} 战</small>` : '') + r.checks.map(chance).join('')
    }
    const row = (r) => `<div class="rock-row">
      <div class="rock-name">${sprite(r.megaId, 48, !!r.shiny)}
        <div><b>${esc(r.name)}</b><div>${badge(r.normal, '普通')}${badge(r.shiny, '异色')}</div></div>
      </div>
      <div class="rock-source"><span>${esc(r.method)}</span>${esc(r.source)}
        ${r.story ? `<small>普通剧情 · ${esc(r.story)}</small>` : ''}
      </div>
      <div class="rock-rate">${status(r)}</div>
    </div>`
    const normalize = (text) => text.normalize('NFKC').trim().toLowerCase()
    function update() {
      const q = normalize(search.value)
      const matches = rows.filter((r) => {
        if (method.value === '剧情' ? !r.story : method.value && r.method !== method.value) return false
        if ((owned.value === 'missing' && r.done) || (owned.value === 'done' && !r.done)) return false
        if ((owned.value === 'normal' && r.normal) || (owned.value === 'shiny' && r.shiny)) return false
        return !q || normalize([r.name, r.id, r.key, r.source, r.story].join(' ')).includes(q)
      })
      list.innerHTML = matches.map(row).join('') || '<p>没有符合条件的超级石。</p>'
    }
    search.addEventListener('input', update)
    method.addEventListener('change', update)
    owned.addEventListener('change', update)
    update()
  })
})()
