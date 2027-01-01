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
  function modeLabel(r) {
    if (r.challengeMode === 'mega') {
      return r.shiny ? '✦ 周二传说超级团体战 · 异色挑战' : '周二传说超级团体战 · 普通初捕'
    }
    if (r.challengeMode === 'world') {
      return r.shiny ? '✦ 世界首领 · 异色挑战' : '世界首领 · 普通捕获'
    }
    if (r.challengeMode === 'route' || r.routeNodes > 0) {
      return '普通 · 定点挑战（含前置路段）'
    }
    return (r.shiny ? '✦ 异色' : '普通') + ' · 定点挑战'
  }
  function renderHitList(hits, secondsPerWin, firstLabel, api) {
    if (!Array.isArray(hits) || !hits.length) return ''
    const items = hits
      .map((hit, i) => {
        const prev = i ? hits[i - 1] : 0
        const gap = hit - prev
        const approxMs =
          secondsPerWin > 0 ? Math.max(60000, Math.round((hit * secondsPerWin) / 60) * 60000) : 0
        return `<li class="${i === 0 ? 'rest-hit-next' : ''}">
      <small>${i === 0 ? firstLabel : '第 ' + (i + 1) + ' 次命中'}</small>
      <b>第 ${api.esc(hit)} 球</b>
      <span>${i === 0 ? '还差 ' + api.esc(hit) + ' 球' : '间隔 +' + api.esc(gap) + ' 球'}${approxMs ? ' · 约 ' + duration(approxMs) : ''}</span>
    </li>`
      })
      .join('')
    return `<ol class="rest-hits">${items}</ol>`
  }
  function shinySequenceBlock(hits, secondsPerWin, api, folded = false) {
    if (!Array.isArray(hits) || !hits.length) return ''
    const note = `<p class="rest-seq-note">所有常规异色定点神兽、世界首领普通与异色阿尔宙斯（固定 1% 球率），以及未满 250 球保底前的周二传说超级团体战（普通初捕与异色，满 250 球后每球 +0.1% 递增保底）共用同一条首领投球序列，换目标不会重置进度。普通定点神兽与章节超级团战每投 1 球也会将该序列推进 1 步。</p>`
    const list = renderHitList(hits, secondsPerWin, '下次 1% 命中', api)
    if (folded) {
      return `<details class="rest-seq rest-seq-fold">
      <summary><span>异色神兽 / 周二超传 / 世界首领共用序列（1% · 下次 第 ${api.esc(hits[0])} 球）</span><span class="rest-badge">点击展开 8 个球位</span></summary>
      ${note}${list}
    </details>`
    }
    return `<div class="rest-seq">
     <div class="rest-subhead">
       <h3>异色神兽与限时传说共用捕获序列 · 未来多个命中位置</h3>
       <span class="rest-badge">1% 首领共用同一序列</span>
     </div>
     ${note}
     ${list}
   </div>`
  }
  function normalSequenceBlock(hits, secondsPerWin, api, folded = false) {
    if (!Array.isArray(hits) || !hits.length) return ''
    const note = `<p class="rest-seq-note">所有初次挑战的普通定点神兽（含带前置野外路段的普通神兽，基础球率 3/255 ≈ 1.18%）共用同一条首领投球序列，换打其他普通神兽不会重置进度。若对同一只普通神兽累计失败满 250 球，后续每球额外 +0.1% 保底还会比基础球位更早命中。</p>`
    const list = renderHitList(hits, secondsPerWin, '下次普通命中', api)
    if (folded) {
      return `<details class="rest-seq rest-seq-fold">
      <summary><span>普通定点神兽共用基础序列（1.18% · 下次 第 ${api.esc(hits[0])} 球）</span><span class="rest-badge">点击展开 8 个球位</span></summary>
      ${note}${list}
    </details>`
    }
    return `<div class="rest-seq">
     <div class="rest-subhead">
       <h3>普通定点神兽共用捕获序列 · 未来多个命中位置</h3>
       <span class="rest-badge">普通神兽基础 1.18% 共用</span>
     </div>
     ${note}
     ${list}
   </div>`
  }
  function sequenceSection(r, secondsPerWin, api) {
    const shinyHits = Array.isArray(r.shinyHits) ? r.shinyHits : []
    const normalHits = Array.isArray(r.normalHits) ? r.normalHits : []
    const isNormalTarget =
      !r.shiny && r.challengeMode !== 'mega' && r.challengeMode !== 'world' && normalHits.length > 0
    if (isNormalTarget) {
      return (
        normalSequenceBlock(normalHits, secondsPerWin, api, false) +
        shinySequenceBlock(shinyHits, 0, api, true)
      )
    }
    return (
      shinySequenceBlock(shinyHits, secondsPerWin, api, false) +
      normalSequenceBlock(normalHits, 0, api, true)
    )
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
      return `<div class="rest-empty" role="status"><b>${api.esc(r.message)}</b><small>进入任一定点神兽、周二传说超级团体战或世界首领捕获战后，再同步一次 Box。</small></div>`
    }
    const shinyHits = Array.isArray(r.shinyHits) ? r.shinyHits : []
    const normalHits = Array.isArray(r.normalHits) ? r.normalHits : []
    if (r.status === 'sequence') {
      const shinyNext = r.neededThrows ?? shinyHits[0] ?? 0
      const normalNext = r.normalNeededThrows ?? normalHits[0] ?? 0
      return `<section class="rest-panel" aria-label="当前神兽挑战">
     <div class="rest-head">
       <div class="rest-target">
        <div class="rest-medal">${api.sprite(382, 84, true)}</div>
        <div><small>普通神兽 · 异色神兽 · 周二超传 · 世界首领</small><h2>首领捕获序列推演</h2></div>
       </div>
       <div class="rest-outcome">
        <small>距离下一次捕获（共用首领序列）</small>
        <h3 data-needed>${shinyNext > 0 ? '1% 首领还差 ' + api.esc(shinyNext) + ' 球（第 ' + api.esc(shinyNext) + ' 球）' : '暂无法确定'}</h3>
        <small>${normalNext > 0 ? '普通定点神兽（初见 1.18%）还差 ' + api.esc(normalNext) + ' 球（第 ' + api.esc(normalNext) + ' 球）' : '进入神兽捕获战后可模拟当前阵容耗时'}</small>
       </div>
     </div>
     <div class="rest-est" role="status">${api.esc(r.message)} 进入任一定点普通/异色神兽（含带前置路段神兽）、周二传说超级团体战或世界首领阿尔宙斯捕获战并保存后再同步，即可一并模拟当前出战阵容胜率、预计抓到耗时与现实捕获时刻。</div>
     ${normalSequenceBlock(normalHits, 0, api, false)}
     ${shinySequenceBlock(shinyHits, 0, api, false)}
  </section>`
    }
    const priorNote = r.priorTries > 0 ? '此前已累计 ' + api.esc(r.priorTries) + ' 球 · ' : ''
    const paceHint =
      r.routeNodes > 0 ? '含 ' + api.esc(r.routeNodes) + ' 段前置野战、败局与重开' : '含败局和重新开战'
    if (r.status === 'pending') {
      const next = r.neededThrows
      return `<section class="rest-panel" aria-label="当前神兽挑战">
     <div class="rest-head">
       <div class="rest-target">
        <div class="rest-medal">${api.sprite(r.id, 84, r.shiny)}</div>
        <div><small>${modeLabel(r)}</small><h2>${api.esc(api.name(r.id))}</h2></div>
       </div>
       <div class="rest-outcome">
        <small>当前阵容预计抓到 · 实时模拟中</small>
        <h3 data-duration>模拟战斗中…</h3>
        <small data-rest-phase>${api.esc(r.phase || '正在加载离线战斗引擎…')}</small>
        <div class="rest-prog"><i data-rest-bar style="width:${Math.max(4, r.percent || 4)}%"></i></div>
       </div>
     </div>
     <dl class="rest-data">
      <div><dt>当前队模拟胜率</dt><dd data-odds>计算中…</dd><small>正在抽样 240 场完整挑战</small></div>
      <div><dt>距离下次捕获</dt><dd data-needed>${next > 0 ? '第 ' + api.esc(next) + ' 球' : '核对增益中…'}</dd><small>${next > 0 ? priorNote + '已离线算出 · 从这份存档起还差 ' + api.esc(next) + ' 球' : '存在临时捕获增益，正按时间轴复算'}</small></div>
      <div><dt>预计挑战</dt><dd>计算中…</dd><small>模拟 8 小时离线窗口</small></div>
      <div><dt>平均赢一次</dt><dd>计算中…</dd><small>${paceHint}</small></div>
     </dl>
     ${sequenceSection(r, 0, api)}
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
    const projected = !caught && r.estimatedMs > 0
    const pace = sample && r.secondsPerWin > 0 ? duration(r.secondsPerWin * 1000) : null
    const seqPace =
      sample && r.secondsPerWin > 0 && (!r.priorTries || r.priorTries < 250) ? r.secondsPerWin : 0
    const played = r.battles ?? r.throws + r.defeats
    const estimate = projected && sample && r.winRate > 0 ? played + Math.ceil(remain / r.winRate) : null
    const clock = caught
      ? duration(r.elapsedMs)
      : projected
        ? '约 ' + duration(Math.round(r.estimatedMs / 60000) * 60000)
        : sample && r.sampleWins === 0
          ? '未测到胜场'
          : closed
            ? '已结束'
            : '暂无法估算'
    const count = caught ? played + ' 场' : estimate ? '约 ' + estimate + ' 场' : '—'
    const note = caught
      ? '估算时刻 · 预计 ' + stamp(r.at) + ' 命中（保持离线）'
      : closed
        ? projected
          ? r.throws > 0
            ? '本轮开放时段内可投 ' + r.throws + ' 球 · 跨时段累计战斗时长估算'
            : '当前开放时段已结束 · 按下次开放累计战斗时长估算'
          : sample && r.sampleWins === 0
            ? '当前开放时段已结束 · 抽样未测到胜场'
            : '挑战已中止'
        : projected
          ? Number.isFinite(r.estimatedAt)
            ? '估算时刻 · 约 ' + approxStamp(r.estimatedAt) + ' 命中（超单次离线时限按胜率估算）'
            : '超过单次离线时限 · 余程按胜率估算'
          : '本次离线时段内未命中 · 现实时刻仅能估算'
    const neededSub =
      needed > 0
        ? caught
          ? priorNote + '从这份存档起第 ' + needed + ' 球命中'
          : r.throws > 0 && remain > 0
            ? priorNote +
              '从存档起共差 ' +
              needed +
              ' 球 · ' +
              (closed ? '本时段后' : '8 小时后') +
              '还差 ' +
              remain +
              ' 球'
            : priorNote + '从这份存档起还差 ' + needed + ' 球'
        : '从这份存档开始计数'
    const detail = sample
      ? `${r.sampleBattles} 场 · ${r.sampleWins} 胜${r.sampleWins < 10 ? ' · 误差较大' : ''}`
      : '样本不足'
    const log = caught
      ? `胜 ${r.wins ?? r.throws} 场 · 败 ${r.defeats} 场`
      : `${duration(r.elapsedMs)}内 · 模拟投球 ${r.throws} 次`
    const summaryBanner = caught
      ? ''
      : closed
        ? `<div class="rest-est">本轮开放时段结束前模拟 ${played} 场，${r.wins ?? r.throws} 胜 ${r.defeats} 败（投球 ${r.throws} 次）；时段关闭后需等下次开放继续挑战。${remain ? '距命中还差 ' + remain + ' 次有效投球。' : ''}跨时段无法对应单一连续钟点，上方为累计所需战斗时长估算。</div>`
        : `<div class="rest-est">本次离线模拟 ${played} 场，${r.wins ?? r.throws} 胜 ${r.defeats} 败。${remain ? '距命中还差 ' + remain + ' 次有效投球。' : ''}精确到现实时间的捕获时刻只能按模拟胜率估算，实际受在线操作与随机波动影响。</div>`
    return `<section class="rest-panel" aria-label="当前神兽挑战">
     <div class="rest-head">
       <div class="rest-target">
        <div class="rest-medal">${api.sprite(r.id, 84, r.shiny)}</div>
        <div><small>${modeLabel(r)}</small><h2>${api.esc(api.name(r.id))}</h2></div>
       </div>
       <div class="rest-outcome"><small>当前阵容预计抓到 · 从存档起算</small><h3 data-duration>${clock}</h3><small>${note}</small></div>
     </div>
     <dl class="rest-data">
      <div><dt>当前队模拟胜率</dt><dd data-odds>${chance}</dd><small>${detail}</small></div>
      <div><dt>距离下次捕获</dt><dd data-needed>${needed > 0 ? '第 ' + needed + ' 球' : '暂无法确定'}</dd><small>${neededSub}</small></div>
      <div><dt>预计挑战</dt><dd>${count}</dd><small>${log}</small></div>
      <div><dt>平均赢一次</dt><dd>${pace || '—'}</dd><small>${paceHint}</small></div>
     </dl>
     ${summaryBanner}
     ${sequenceSection(r, seqPace, api)}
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
