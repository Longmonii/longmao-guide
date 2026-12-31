;(() => {
  const format = new Intl.DateTimeFormat('zh-CN', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const time = (ms) => `<time datetime="${new Date(ms).toISOString()}">${format.format(ms)}</time>`
  function line(row, api) {
    const pokemon = (id, label) => `<div class="of-mon">
      ${api.sprite(id, 52, row.shiny)}
      <div><small>${label}${row.shiny ? ' · 异色' : ''}</small>
      <b>${api.esc(api.name(id))}</b></div></div>`
    const matched = row.state === 'match'
    return `<li class="of-order">
     <div class="of-pair">
       ${pokemon(row.give, '送出')}
       <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
       ${pokemon(row.want, '换取')}
     </div>
     <div class="of-result${matched ? ' of-hit' : ''}">
       <span>${matched ? '预计匹配' : row.state === 'miss' ? '到期前未匹配' : '进度不完整'}</span>
       ${matched ? time(row.at) : ''}
     </div>
     <div class="of-expiry"><small>到期</small>${time(row.expires)}</div>
   </li>`
  }
  SnapshotTools.register('offers', async (root, api) => {
    const { rows } = await api.run()
    if (!api.active()) return
    if (!rows.length) {
      root.innerHTML = '<div class="of-empty" role="status">存档中没有指定目标的系统挂单。</div>'
      return
    }
    root.innerHTML = `<section class="of-panel" aria-label="系统指定交换">
    <header><h3>预计匹配 <strong>${rows.filter((r) => r.state === 'match').length} / ${rows.length}</strong></h3>
      ${rows.some((r) => r.shiny) ? '<small>异色交换还需满足当日额度。</small>' : ''}
    </header>
    <ul>${rows.map((row) => line(row, api)).join('')}</ul>
   </section>`
  })
})()
