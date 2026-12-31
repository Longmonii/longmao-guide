;(() => {
  const stats = { atk: '物攻', def: '防御', spa: '特攻', spd: '特防', spe: '速度' }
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
     <small>${m.borrowed ? '借用 · ' : ''}Lv.${api.esc(m.level)} · ${api.esc(m.rank)} 阶</small>
     <div class="rest-taste">${taste || '<span>无口味加成</span>'}</div>
   </li>`
  }
  function render(r, api) {
    if (r.status === 'unavailable') {
      return `<div class="rest-empty" role="status"><b>${api.esc(r.message)}</b><small>进入定点神兽捕获战后，再同步一次 Box。</small></div>`
    }
    const caught = r.status === 'caught',
      closed = r.status === 'left'
    const sample = Number.isFinite(r.winRate) && r.sampleBattles > 0
    const chance = sample ? Number((r.winRate * 100).toFixed(1)) + '%' : '暂无'
    const needed = caught ? r.throws : r.neededThrows
    const remain = needed > r.throws ? needed - r.throws : 0
    const projected = !closed && !caught && r.estimatedMs > 0
    const pace = sample && r.secondsPerWin > 0 ? duration(r.secondsPerWin * 1000) : null
    const estimate = projected && sample && r.winRate > 0 ? r.battles + Math.ceil(remain / r.winRate) : null
    const clock = caught
      ? duration(r.elapsedMs)
      : projected
        ? '约 ' + duration(Math.round(r.estimatedMs / 60000) * 60000)
        : closed
          ? '已结束'
          : sample && r.sampleWins === 0
            ? '未测到胜场'
            : '暂无法估算'
    const played = r.battles ?? r.throws + r.defeats
    const count = caught ? played + ' 场' : estimate ? '约 ' + estimate + ' 场' : '—'
    const note = caught
      ? '预计 ' + stamp(r.at) + ' 命中'
      : closed
        ? '挑战已中止'
        : projected
          ? '超过单次离线时限 · 余程按胜率估算'
          : '本次离线时段内未命中'
    const detail = sample
      ? `${r.sampleBattles} 场 · ${r.sampleWins} 胜${r.sampleWins < 10 ? ' · 误差较大' : ''}`
      : '样本不足'
    const log = caught
      ? `胜 ${r.wins ?? r.throws} 场 · 败 ${r.defeats} 场`
      : `${duration(r.elapsedMs)}内 · 模拟投球 ${r.throws} 次`
    return `<section class="rest-panel" aria-label="当前神兽挑战">
     <div class="rest-head">
       <div class="rest-target">
        <div class="rest-medal">${api.sprite(r.id, 84, r.shiny)}</div>
        <div><small>${r.shiny ? '✦ 异色' : '普通'} · 定点挑战</small><h2>${api.esc(api.name(r.id))}</h2></div>
       </div>
       <div class="rest-outcome"><small>从存档时刻到捕获 · 离线</small><h3 data-duration>${clock}</h3><small>${note}</small></div>
     </div>
     <dl class="rest-data">
      <div><dt>当前队模拟胜率</dt><dd data-odds>${chance}</dd><small>${detail}</small></div>
      <div><dt>预计命中</dt><dd data-needed>${needed > 0 ? '第 ' + needed + ' 球' : '暂无法确定'}</dd><small>从这份存档开始计数</small></div>
      <div><dt>预计挑战</dt><dd>${count}</dd><small>${log}</small></div>
      <div><dt>平均赢一次</dt><dd>${pace || '—'}</dd><small>含败局和重新开战</small></div>
     </dl>
     ${!caught && !closed ? `<div class="rest-est">本次离线模拟 ${played} 场，${r.wins ?? r.throws} 胜 ${r.defeats} 败。${remain ? '距命中还差 ' + remain + ' 次有效投球。' : ''}</div>` : ''}
     <div class="rest-subhead"><h3>存档出战阵容</h3><small>换目标或消耗其他首领投球后请重新同步</small></div>
  <ol class="rest-lineup">${r.team.map((m) => member(m, api)).join('')}</ol>
  </section>`
  }
  SnapshotTools.register('rest', async (root, api) => {
    const result = await api.run()
    if (api.active()) root.innerHTML = render(result, api)
  })
})()
