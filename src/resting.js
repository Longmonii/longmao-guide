;(() => {
  const stats = { atk: '物攻', def: '防御', spa: '特攻', spd: '特防', spe: '速度' }
  const duration = (ms) => {
    const seconds = Math.ceil(ms / 1000)
    const h = Math.floor(seconds / 3600),
      m = Math.floor(seconds / 60) % 60,
      s = seconds % 60
    return [h && h + ' 小时', m && m + ' 分', s && s + ' 秒'].filter(Boolean).join(' ') || '0 秒'
  }
  const approxStamp = (ms) =>
    new Intl.DateTimeFormat('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(ms)
  const fruits = ['不吃果', '金色蔓莓果']
  const rateText = rate => Number((rate * 100).toFixed(2)) + '%'
  const scenes = [
    { key: 'daily', title: '每日闪光团战', icon: 25, shiny: true, rates: ['1%', '1.5%'],
      note: '各地区每天第 150 球必抓', base: 'shinyHits' },
    { key: 'normal', title: '普通定点神兽', icon: 382, rates: ['1.18%', '1.76%'],
      note: '如烈空坐首捕 · 第 251 球起提升', base: 'normalHits' },
    { key: 'roam', title: '游走神兽', icon: 243, rates: ['4%', '6%'],
      note: '如路上遇雷公 · 大师球必抓', base: 'roamHits' },
    { key: 'shiny', title: '闪光定点神兽', icon: 384, shiny: true, rates: ['1%'],
      note: '精英Ⅴ后的闪光挑战 · 无保底', base: 'shinyHits' },
    { key: 'mega', title: '周二传说超级团战', icon: 71501, rates: ['1%'],
      note: '普通和闪光分开计 · 第 251 球起提升', base: 'shinyHits' },
    { key: 'world', title: '世界首领捕获战', icon: 493, rates: ['1%'],
      note: '阿尔宙斯普通和闪光 · 无保底', base: 'shinyHits' },
  ]
  const positions = (r, scene, fruit) => fruit === 0 ? r?.[scene.base] : r?.berryHits?.[scene.key]?.[1]
  function rules() {
    return `<details class="rest-more">
      <summary>目标举例与树果用法</summary>
      <dl class="rest-pity">
        <div><dt>普通定点</dt><dd>如盖欧卡、固拉多、烈空坐。游走神兽解锁闪光挑战后看「闪光定点神兽」。</dd></div>
        <div><dt>道路游走</dt><dd>雷公、炎帝、水君、拉帝亚斯、拉帝欧斯、艾姆利多、龙卷云、雷电云。大师球自动使用，必抓，也占一球。</dd></div>
        <div><dt>周二传说超级团战</dt><dd>超级超梦、超级拉帝亚斯和拉帝欧斯、原始盖欧卡和固拉多、超级烈空坐、超级蒂安希。</dd></div>
        <div><dt>树果效果</dt><dd>蔓莓果 ×1.25，金色蔓莓果 ×1.5。每颗 1 小时，同种续时，换果覆盖。</dd></div>
        <div><dt>其他固定精灵</dt><dd>红色暴鲤龙看普通定点。其他章节固定精灵可吃果，基础捕获率各异。</dd></div>
      </dl>
    </details>
    <details class="rest-more">
      <summary>树果和保底会改变后面的球吗？</summary>
      <p>不会。在线和离线共用同一条首领投球序列。保底也只占一球，换目标不重置。</p>
      <dl class="rest-pity">
        <div><dt>每日闪光团战</dt><dd>同区连败 149 球后必抓，每天重置。</dd></div>
        <div><dt>普通定点神兽</dt><dd>同一目标第 251 球起每球加 0.1 个百分点。先加保底再乘树果倍率，不吃果上限 60%，金色蔓莓果上限 90%。</dd></div>
        <div><dt>周二传说超级团战</dt><dd>每只普通、闪光分开计。第 251 球起每球加 0.1 个百分点，第 1240 球必抓。</dd></div>
        <div><dt>无累积保底</dt><dd>游走神兽、闪光定点神兽和世界首领捕获战。</dd></div>
      </dl>
    </details>`
  }
  function plan(r, scene, fruit, api) {
    const hits = positions(r, scene, fruit)
    if (!hits?.length) return ''
    const items = hits.map((hit, i) => {
      const gap = i ? '间隔 +' + api.esc(hit - hits[i - 1]) + ' 球' : '下一次'
      return `<li><b>第 ${api.esc(hit)} 球</b><small>${gap}</small></li>`
    }).join('')
    return `${shinyReminder(r.shinyHits, hits[0], scene, api)}
      <div class="rest-plan-head"><h3>未来投球计划</h3>
      <b>${scene.title} · ${scene.rates.length > 1 ? fruits[fruit] : '树果无效'} · ${scene.rates[fruit]}</b></div>
      <ol class="rest-steps">${items}</ol>
      <p>从存档后第 1 球算起，按${fruit ? '树果持续生效' : '所选概率'}推算，不含保底。</p>`
  }
  function shinyReminder([first, second] = [], hit, scene, api) {
    if (!(first > 0)) return ''
    const reminder = first === 1 ? '下一球就能抓闪光定点神兽' : '闪光定点神兽还差 ' + api.esc(first) + ' 球'
    let note = ''
    if (scene.key === 'daily' && hit > 150) {
      note = '当天连续打同一地区，每日团战会先在第 150 球保底。'
    } else if (hit < first) {
      note = `第 ${api.esc(hit)} 球若用在${scene.title}，距闪光定点还差 ${api.esc(first - hit)} 球。`
    } else if (second > first) {
      const condition = scene.key === 'shiny' ? '错过这球' : '这球若用在' + scene.title
      note = `${condition}，下次抓闪光定点要再投 ${api.esc(second - first)} 球。`
    }
    return `<p class="rest-alert"><b>${reminder}。</b>${note}</p>`
  }
  function activity(r) {
    if (!r || r.status === 'sequence') return r?.activity
    const key = r.challengeMode === 'route' ? 'normal' : r.challengeMode
    return { key, id: r.id, boost: r.odds?.boost, shiny: r.shiny }
  }
  function comparison(r, api, selected, fruit = 0) {
    const live = activity(r)
    const tag = label => `<span class="rest-current">${label}</span>`
    const item = (key, title) => `<li>${title}${live?.key === key ? tag('当前') : ''}</li>`
    const preview = scenes.find(s => s.key === (selected ?? live?.key)) || scenes[0]
    const rows = scenes.map(scene => {
      const active = live?.key === scene.key
      const badge = active ? '当前 · ' + api.esc(api.name(live.id)) : ''
      const exact = active && r.odds && (r.priorTries >= 250 || live.boost > 1)
      const need = exact && (r.status === 'caught' ? r.throws : r.neededThrows)
      const note = exact ? `存档时 ${rateText(r.odds.rate)}${need ? ' · 预计还需 ' + api.esc(need) + ' 球' : ''}` : scene.note
      // A regular berry is neither of the two displayed columns.
      const rowOnly = active && live.boost === 1.25
      const cells = scene.rates.map((rate, index) => {
        const hit = positions(r, scene, index)?.[0]
        const here = active && !rowOnly && index === Number(live.boost === 1.5)
        const marker = here ? tag(badge) : ''
        if (!hit) return `<td>${marker}<span>${rate}</span></td>`
        const kind = scene.rates.length === 1 ? '树果无效' : fruits[index]
        return `<td><button type="button" data-scene="${scene.key}" data-fruit="${index}"
          ${here ? 'aria-current="true"' : ''} aria-pressed="${selected === scene.key && fruit === index}"
          aria-label="${here ? badge + '，' : ''}${scene.title}，${kind}，基础捕获率 ${rate}，第 ${api.esc(hit)} 球，查看后续机会">${marker}<small>${here && exact ? '基础 ' : ''}${rate}</small><b>第 ${api.esc(hit)} 球</b></button></td>`
      }).join('')
      return `<tr><th scope="row"><div class="rest-label">${api.sprite(active ? live.id : scene.icon, 42, !!(active ? live.shiny ?? scene.shiny : scene.shiny))}
        <div><b>${scene.title}</b>${rowOnly ? tag(badge + ' · 蔓莓果') : ''}<small>${note}</small></div></div></th>${cells}
        ${scene.rates.length === 1 ? '<td class="rest-immune">树果无效</td>' : ''}</tr>`
    }).join('')
    return `<section class="rest-guide">
      <div class="rest-caption"><b>哪些共用投球进度？</b><small>在线、离线每投一球都算</small></div>
      <div class="rest-scope">
        <div><b>会推进</b><ul>
          <li>定点、游走神兽</li><li>每日闪光团战</li><li>周二传说超级团战</li>
          <li>世界首领捕获战</li>${item('event', '活动首领')}<li>章节固定精灵（如卡比兽）</li>
        </ul></div>
        <div><b>不推进</b><ul>
          ${item('wild', '普通、闪光野怪')}${item('chapter', '章节团战（掉超级石）')}${item('elite', '精英Ⅰ～Ⅴ通关战')}
          <li>世界首领打盾</li>${item('gym', '道馆战')}
        </ul></div>
      </div>
      <div class="rest-caption"><b>${r ? '点球数预览计划' : '各玩法捕获率'}</b><small>不计保底 · 吃果按持续生效算</small></div>
      <table class="rest-matrix" aria-label="按玩法和树果对照捕获率及投球机会">
        <thead><tr><th scope="col">玩法与保底</th><th scope="col">${fruits[0]}</th><th scope="col">${fruits[1]}<small>捕获率 ×1.5</small></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p class="rest-note">每日闪光团战不吃果时，和闪光定点共用 1% 的机会。同一球只能用一次。</p>
      ${r ? `<section class="rest-plan" aria-live="polite">${plan(r, preview, fruit, api)}</section>` : ''}
    </section>`
  }
  const intro = api => `<div class="rest-panel">${comparison(null, api)}${rules()}</div>`
  function noChallenge(r, api, selected, fruit) {
    return `<section class="rest-panel" aria-label="神兽捕获预测">
      ${comparison(r, api, selected, fruit)}
      ${rules()}
      ${r.activity ? '' : `<p class="rest-note">${api.esc(r.message)}在定点捕获战中保存并同步，可估算用时。</p>`}
    </section>`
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
  function statusNote(r, remaining, projected) {
    if (r.status === 'left') {
      const end = r.throws > 0 ? `本时段预计可投 ${r.throws} 球，` : '本时段无法继续投球，'
      return end + (remaining ? `还差 ${remaining} 球。` : '请等下次开放。') +
        (projected ? '累计用时不含等待开放的时间。' : '')
    }
    if (r.status === 'window') {
      const limit = duration(r.windowMs || r.elapsedMs)
      return `单次离线上限 ${limit}，预计可投 ${r.throws} 球。` +
        (projected ? '其余用时按胜率估算。' : '')
    }
    return ''
  }
  function report(r, remaining, projected, api) {
    const played = r.battles ?? r.throws + r.defeats
    const sample = Number.isFinite(r.winRate) && r.sampleBattles > 0
    const rate = sample ? Number((r.winRate * 100).toFixed(1)) + '%' : '暂无'
    const stats = sample ? `${r.sampleBattles} 场 · ${r.sampleWins} 胜` : '样本不足'
    const pace = r.secondsPerWin > 0
      ? `平均赢一次需 ${duration(r.secondsPerWin * 1000)}，含败局和重试${r.routeNodes ? '及 ' + r.routeNodes + ' 段前置野战' : ''}。`
      : '暂时无法估算赢一次需要多久。'
    const attempts = projected && remaining && r.winRate > 0
      ? `按此胜率，预计共需挑战 ${played + Math.ceil(remaining / r.winRate)} 场。` : ''
    const detail = projected && r.status === 'window'
      ? '<p>估算时刻假设挑战不中断。若离线达到 8 小时，需回到游戏才能继续累计。</p>' : ''
    return `<details class="rest-more">
      <summary>模拟详情 <small>${sample ? '胜率 ' + rate : ''}</small></summary>
      <p>逐场模拟了 ${played} 场，${r.wins ?? r.throws} 胜、${r.defeats} 败，投了 ${r.throws} 球。${remaining ? '此后还需 ' + remaining + ' 次有效投球。' : ''}</p>
      <p>胜率抽样 · ${stats}。${pace}${attempts}</p>
      ${detail}
      <p>离线每步 1.12 秒，实际用时受胜负和动画影响。</p>
    </details>`
  }
  function activeOdds(r, api) {
    const normal = r.challengeMode === 'normal' || r.challengeMode === 'route'
    const tries = r.priorTries || 0
    const pity = normal || r.challengeMode === 'mega'
      ? `已投 ${api.esc(tries)} 球 · ${tries >= 250 ? '保底加成中' : '第 251 球起提升'}` : '无累积保底'
    const { boost, boostMs, rate } = r.odds || {}
    const berry = !normal ? '树果无效' : boost > 1
      ? `${boost === 1.5 ? fruits[1] : '蔓莓果'} ×${boost} · 剩余 ${duration(boostMs)}` : '未吃果'
    return `<div class="rest-odds"><span>${pity}</span>${rate ? `<span>${berry}</span>
      <b>存档时捕获率 ${rateText(rate)}</b>` : ''}</div>`
  }
  function render(r, api, selected, fruit) {
    if (r.status === 'unavailable')
      return `<div class="rest-empty" role="status"><b>${api.esc(r.message)}</b><span>请检查挑战状态，保存后重新同步完整存档。</span></div>`
    if (r.status === 'sequence') return noChallenge(r, api, selected, fruit)
    const mode = r.challengeMode
    const label = mode === 'world' || mode === 'mega'
      ? (r.shiny ? '闪光' : '普通') + ' · ' + (mode === 'world' ? '世界首领' : '周二传说超级团战')
      : r.shiny ? '闪光定点神兽' : '普通定点神兽'
    const caught = r.status === 'caught'
    const pending = r.status === 'pending'
    const projected = !caught && !pending && r.estimatedMs > 0
    const needed = caught ? r.throws : r.neededThrows
    const remaining = Math.max(0, (needed || 0) - (r.throws || 0))
    const noWins = r.sampleBattles > 0 && r.sampleWins === 0
    const time = caught ? duration(r.elapsedMs)
      : projected ? duration(Math.max(1, Math.round(r.estimatedMs / 60000)) * 60000)
      : pending ? '计算中…' : '暂无法估算'
    const when = caught ? '约 ' + approxStamp(r.at) + ' 抓到'
      : projected && r.status === 'window' && Number.isFinite(r.estimatedAt)
        ? '持续挑战，约 ' + approxStamp(r.estimatedAt) + ' 抓到'
        : noWins ? '抽样未测到胜场' : ''
    const note = statusNote(r, remaining, projected) + (projected && r.sampleWins < 10 ? '胜场少，误差较大。' : '')
    const caption = r.status === 'left' ? '累计战斗用时' : '预计用时'
    return `<section class="rest-panel" aria-label="神兽捕获预测">
      <div class="rest-head">
        <div class="rest-target">
          <div class="rest-medal" ${r.shiny ? 'role="img" aria-label="异色"' : ''}>${api.sprite(r.id, 76, r.shiny)}</div>
          <div><small>存档时正在捕获</small><h2>${api.esc(api.name(r.id))}</h2><small>${label}</small></div>
        </div>
        <div class="rest-metric"><small>预计还要投</small>
          <strong data-needed>${needed > 0 ? api.esc(needed) + ' 球' : pending ? '计算中…' : '暂无法预测'}</strong>
        </div>
        <div class="rest-metric"><small>${caption}</small>
          <strong data-duration>${time}</strong>${when ? '<small>' + when + '</small>' : ''}
        </div>
        ${activeOdds(r, api)}
      </div>
      ${pending ? `<div class="rest-progress" role="status"><span data-rest-phase>${api.esc(r.phase)}</span>
        <div class="rest-prog"><i data-rest-bar style="width:${Math.max(4, Math.min(99, r.percent || 0))}%"></i></div></div>`
        : `${note ? '<p class="rest-alert">' + note + '</p>' : ''}
          <p class="rest-note">按离线估算，在线 ×3 可参考。换队或换目标后请同步。</p>
          ${report(r, remaining, projected, api)}`}
      <details class="rest-more">
        <summary>出战阵容 <small>存档时 · ${r.team.length} 只</small></summary>
        <ol class="rest-lineup">${r.team.map((m) => member(m, api)).join('')}</ol>
      </details>
      <details class="rest-more rest-compare" open>
        <summary>玩法对照与未来投球计划 <small>不计保底</small></summary>
        ${comparison(r, api, selected, fruit)}
      </details>
      ${rules()}
    </section>`
  }

  SnapshotTools.register('rest', async (root, api) => {
    let selected, fruit
    function show(result) {
      if (!api.active()) return
      const live = activity(result)
      if (!selected && live?.boost !== 1.25 && scenes.some(s => s.key === live?.key)) {
        selected = live.key
        fruit = live.boost === 1.5 ? 1 : 0
      }
      root.innerHTML = render(result, api, selected, fruit)
      const buttons = root.querySelectorAll?.('.rest-matrix button') || []
      for (const button of buttons) {
        button.onclick = () => {
          const scene = scenes.find(s => s.key === button.dataset.scene)
          selected = scene.key
          fruit = Number(button.dataset.fruit)
          for (const other of buttons) other.setAttribute('aria-pressed', String(other === button))
          const panel = root.querySelector('.rest-plan')
          panel.innerHTML = plan(result, scene, fruit, api)
          panel.scrollIntoView({ block: 'nearest' })
        }
      }
    }
    const preview = api.preview?.()
    if (preview && (preview.status === 'sequence' || preview.status === 'unavailable')) {
      show(preview)
      return
    }
    if (preview?.status === 'pending') show(preview)
    const result = await api.run({}, (p) => {
      if (!api.active()) return
      const phase = root.querySelector?.('[data-rest-phase]')
      const bar = root.querySelector?.('[data-rest-bar]')
      if (phase && p?.label) phase.textContent = p.label
      if (bar && Number.isFinite(p?.percent)) bar.style.width = Math.max(4, Math.min(99, p.percent)) + '%'
    })
    show(result)
  }, intro)
})()
