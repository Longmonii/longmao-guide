;(() => {
  const stats = { atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' }
  const duration = (ms) => {
    const seconds = Math.ceil(ms / 1000)
    const h = Math.floor(seconds / 3600),
      m = Math.floor(seconds / 60) % 60,
      s = seconds % 60
    return [h && h + ' 小时', m && m + ' 分', s && s + ' 秒'].filter(Boolean).join(' ') || '0 秒'
  }
  const stamp = (ms) =>
    new Intl.DateTimeFormat('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).format(ms)
  function member(m, api) {
    const effects = Object.entries(m.taste || {})
      .filter(([k]) => Object.hasOwn(stats, k))
      .sort((a, b) => b[1] - a[1])
    const taste = effects
      .map(
        ([k, v]) =>
          `<span class="rest-${v > 0 ? 'plus' : 'minus'}">${stats[k]} ${v > 0 ? '+' : ''}${api.esc(v)}%</span>`,
      )
      .join('')
    return `<li>${api.sprite(m.id, 54, m.shiny)}
     <b>${m.shiny ? '✦ ' : ''}${api.esc(api.name(m.id))}</b>
     <small>Lv.${api.esc(m.level)} · ${api.esc(m.rank)} 阶</small>
     <div class="rest-taste">${taste || '<span>无口味加成</span>'}</div>
   </li>`
  }
  function render(r, api) {
    if (r.status === 'unavailable') {
      return `<div class="rest-empty" role="status"><b>${api.esc(r.message)}</b><small>进入定点神兽捕获战后，再同步一次 Box。</small></div>`
    }
    const caught = r.status === 'caught',
      closed = r.status === 'left'
    const title = caught
      ? '约 ' + duration(r.elapsedMs) + ' 后捕获'
      : closed
        ? '挑战已结束'
        : duration(r.windowMs) + '内未捕获'
    const detail = caught ? '预计 ' + stamp(r.at) : closed ? '本次离线结算已中止' : '仅统计本次离线时段'
    return `<section class="rest-panel" aria-label="定点挑战估算">
  <div class="rest-head">
   <div class="rest-target">
    <div class="rest-medal">${api.sprite(r.id, 84, r.shiny)}</div>
    <div><small>${r.shiny ? '✦ 异色' : '普通'} · 定点挑战</small><h2>${api.esc(api.name(r.id))}</h2></div>
   </div>
   <div class="rest-outcome"><small>从保存时开始离线</small><h3>${title}</h3><small>${detail}</small></div>
   <dl><div><dt>投球</dt><dd>${api.esc(r.throws)}<small> 次</small></dd></div>
   <div><dt>战败</dt><dd>${api.esc(r.defeats)}<small> 次</small></dd></div></dl>
  </div>
  <div class="rest-subhead"><h3>出战阵容</h3><small>存档中的等级与口味</small></div>
  <ol class="rest-lineup">${r.team.map((m) => member(m, api)).join('')}</ol>
  </section>`
  }
  SnapshotTools.register('rest', async (root, api) => {
    const result = await api.run()
    if (api.active()) root.innerHTML = render(result, api)
  })
})()
