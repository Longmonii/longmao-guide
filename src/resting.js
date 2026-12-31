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
  const approxStamp = (ms) =>
    new Intl.DateTimeFormat('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(ms)
  function sequenceBlock(hits, secondsPerWin, api) {
    if (!Array.isArray(hits) || !hits.length) return ''
    const items = hits
      .map((hit, i) => {
        const prev = i ? hits[i - 1] : 0
        const gap = hit - prev
        const approxMs =
          secondsPerWin > 0 ? Math.max(60000, Math.round((hit * secondsPerWin) / 60) * 60000) : 0
        return `<li class="${i === 0 ? 'rest-hit-next' : ''}">
      <small>${i === 0 ? '下次异色命中' : '第 ' + (i + 1) + ' 次命中'}</small>
      <b>第 ${api.esc(hit)} 球</b>
      <span>${i === 0 ? '还差 ' + api.esc(hit) + ' 球' : '间隔 +' + api.esc(gap) + ' 球'}${approxMs ? ' · 约 ' + duration(approxMs) : ''}</span>
    </li>`
      })
      .join('')
    return `<div class="rest-seq">
     <div class="rest-subhead">
       <h3>异色神兽共用捕获序列 · 未来多个命中位置</h3>
       <span class="rest-badge">常规异色共用同一序列</span>
     </div>
     <p class="rest-seq-note">所有常规异色定点神兽（固定 1% 球率）共用同一条首领投球序列，换打其他常规异色神兽不会重置进度，命中球位完全一致。普通定点神兽、超级团体战与章节超级团战每投 1 球也会将该序列推进 1 步（超级团体战满 250 球未中后另有专属保底）。</p>
     <ol class="rest-hits">${items}</ol>
   </div>`
  }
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
    const hits = Array.isArray(r.shinyHits) ? r.shinyHits : []
    if (r.status === 'sequence') {
      const next = r.neededThrows ?? hits[0] ?? 0
      return `<section class="rest-panel" aria-label="当前神兽挑战">
     <div class="rest-head">
       <div class="rest-target">
        <div class="rest-medal">${api.sprite(382, 84, true)}</div>
        <div><small>✦ 常规异色定点 · 共用首领序列</small><h2>首领捕获序列推演</h2></div>
       </div>
       <div class="rest-outcome">
        <small>距离下一次常规异色捕获</small>
        <h3 data-needed>${next > 0 ? '还差 ' + api.esc(next) + ' 球（第 ' + api.esc(next) + ' 球）' : '暂无法确定'}</h3>
        <small>进入定点神兽捕获战后可模拟当前阵容耗时</small>
       </div>
     </div>
     <div class="rest-est" role="status">${api.esc(r.message)} 进入目标定点神兽捕获战并保存后再同步，可一并模拟当前出战阵容胜率、预计抓到耗时与估算现实捕获时刻。</div>
     ${sequenceBlock(hits, 0, api)}
  </section>`
    }
    if (r.status === 'pending') {
      const next = r.neededThrows
      return `<section class="rest-panel" aria-label="当前神兽挑战">
     <div class="rest-head">
       <div class="rest-target">
        <div class="rest-medal">${api.sprite(r.id, 84, r.shiny)}</div>
        <div><small>${r.shiny ? '✦ 异色' : '普通'} · 定点挑战</small><h2>${api.esc(api.name(r.id))}</h2></div>
       </div>
       <div class="rest-outcome">
        <small>当前阵容预计抓到 · 实时模拟中</small>
        <h3 data-duration>模拟战斗中…</h3>
        <small data-rest-phase>${api.esc(r.phase || '正在加载离线战斗引擎…')}</small>
        <div class="rest-prog"><i data-rest-bar style="width:${Math.max(4, r.percent || 4)}%"></i></div>
       </div>
     </div>
     <dl class="rest-data">
      <div><dt>当前队模拟胜率</dt><dd data-odds>计算中…</dd><small>正在抽样 240 场独立战斗</small></div>
      <div><dt>距离下次捕获</dt><dd data-needed>${next > 0 ? '第 ' + api.esc(next) + ' 球' : '校验球率中…'}</dd><small>${next > 0 ? '已离线算出 · 从这份存档起还差 ' + api.esc(next) + ' 球' : '普通捕获正在核对球种与累计加成'}</small></div>
      <div><dt>预计挑战</dt><dd>计算中…</dd><small>模拟 8 小时离线窗口</small></div>
      <div><dt>平均赢一次</dt><dd>计算中…</dd><small>含败局和重新开战</small></div>
     </dl>
     ${sequenceBlock(hits, 0, api)}
     <div class="rest-subhead"><h3>存档出战阵容</h3><small>球位序列已就绪，战斗模拟完成后自动填入耗时与胜率</small></div>
     <ol class="rest-lineup">${r.team.map((m) => member(m, api)).join('')}</ol>
  </section>`
    }
    const caught = r.status === 'caught',
      closed = r.status === 'left'
    const sample = Number.isFinite(r.winRate) && r.sampleBattles > 0
    const chance = sample ? Number((r.winRate * 100).toFixed(1)) + '%' : '暂无'
    const needed = caught ? r.throws : r.neededThrows
    const remain = needed > r.throws ? needed - r.throws : 0
    const projected = !closed && !caught && r.estimatedMs > 0
    const pace = sample && r.secondsPerWin > 0 ? duration(r.secondsPerWin * 1000) : null
    const shinyPace = r.shiny && sample && r.secondsPerWin > 0 ? r.secondsPerWin : 0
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
      ? '估算时刻 · 预计 ' + stamp(r.at) + ' 命中（保持离线）'
      : closed
        ? '挑战已中止'
        : projected
          ? Number.isFinite(r.estimatedAt)
            ? '估算时刻 · 约 ' + approxStamp(r.estimatedAt) + ' 命中（超单次离线时限按胜率估算）'
            : '超过单次离线时限 · 余程按胜率估算'
          : '本次离线时段内未命中 · 现实时刻仅能估算'
    const neededSub =
      needed > 0
        ? caught
          ? '从这份存档起第 ' + needed + ' 球命中'
          : r.throws > 0 && remain > 0
            ? '从存档起共差 ' + needed + ' 球 · 8 小时后还差 ' + remain + ' 球'
            : '从这份存档起还差 ' + needed + ' 球'
        : '从这份存档开始计数'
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
       <div class="rest-outcome"><small>当前阵容预计抓到 · 从存档起算</small><h3 data-duration>${clock}</h3><small>${note}</small></div>
     </div>
     <dl class="rest-data">
      <div><dt>当前队模拟胜率</dt><dd data-odds>${chance}</dd><small>${detail}</small></div>
      <div><dt>距离下次捕获</dt><dd data-needed>${needed > 0 ? '第 ' + needed + ' 球' : '暂无法确定'}</dd><small>${neededSub}</small></div>
      <div><dt>预计挑战</dt><dd>${count}</dd><small>${log}</small></div>
      <div><dt>平均赢一次</dt><dd>${pace || '—'}</dd><small>含败局和重新开战</small></div>
     </dl>
     ${!caught && !closed ? `<div class="rest-est">本次离线模拟 ${played} 场，${r.wins ?? r.throws} 胜 ${r.defeats} 败。${remain ? '距命中还差 ' + remain + ' 次有效投球。' : ''}精确到现实时间的捕获时刻只能按模拟胜率估算，实际受在线操作与随机波动影响。</div>` : ''}
     ${sequenceBlock(hits, shinyPace, api)}
     <div class="rest-subhead"><h3>存档出战阵容</h3><small>换目标或消耗其他首领投球后请重新同步</small></div>
  <ol class="rest-lineup">${r.team.map((m) => member(m, api)).join('')}</ol>
  </section>`
  }
  SnapshotTools.register('rest', async (root, api) => {
    const preview = api.preview?.()
    if (preview && (preview.status === 'sequence' || preview.status === 'unavailable')) {
      if (api.active()) root.innerHTML = render(preview, api)
      return
    }
    if (preview && preview.status === 'pending' && api.active()) {
      root.innerHTML = render(preview, api)
    }
    const result = await api.run({}, (p) => {
      if (!api.active()) return
      const phase = root.querySelector?.('[data-rest-phase]')
      const bar = root.querySelector?.('[data-rest-bar]')
      if (phase && p?.label) phase.textContent = p.label
      if (bar && Number.isFinite(p?.percent)) bar.style.width = Math.max(4, Math.min(99, p.percent)) + '%'
    })
    if (api.active()) root.innerHTML = render(result, api)
  })
})()
