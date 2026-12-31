'use strict'
;(() => {
  const stat = { atk: '物攻', spa: '特攻', def: '物防', spd: '特防', spe: '速度' }
  const keys = Object.keys(stat)
  const color = { atk: '红色', def: '黄色', spa: '蓝色', spd: '绿色', spe: '粉色', rainbow: '彩虹' }
  const modes = { bosses: '神兽', biomes: '地下', tower: '对战塔', league: '联盟', candy: '工厂' }
  const piece = (k, n) => `<span class="tpCost"><i class="ls-cube ls-${k}"></i>${color[k]} × ${n}</span>`
  const pct = (n) => Number((n * 100).toFixed(1)) + '%'
  const pair = (flavor) => {
    if (!flavor?.down) return '中性'
    const plus = Object.entries(flavor.up || {})
      .filter(([k, v]) => stat[k] && v > 0)
      .map(([k, v]) => `<span class="tpPlus">${stat[k]} +${pct(v)}</span>`)
    return [...plus, `<span class="tpMinus">${stat[flavor.down]} −20%</span>`].join(' ')
  }
  const goal = (g) =>
    g
      ? (g.second ? stat[g.up] + '、' + stat[g.second] + ' 各约 +10%' : stat[g.up] + ' +20%') +
        '　' +
        stat[g.down] +
        ' −20%'
      : '保留中性'
  const pick = (attr, value, label, on) =>
    `<button type="button" data-tp-${attr}="${value}" aria-pressed="${on}">${label}</button>`
  function custom(g, id, mode) {
    const row = (k, label) =>
      `<div class="tpRow"><b>${label}</b><div>${keys.map((t) => pick(k, t, stat[t], g[k] === t)).join('')}</div></div>`
    return `<div class="tpEditor"><div class="tpRow"><b>加成</b><div>${pick('split', '0', '单项 +20%', !g.second)}${pick('split', '1', '双项各约 +10%', !!g.second)}</div></div>
      ${row('up', g.second ? '提升一' : '提升')}${g.second ? row('second', '提升二') : ''}${row('down', '降低')}
      <div class="tpRow tpMode"><b>套用</b><div>${Object.entries(modes)
        .map(([k, label]) =>
          HandbookRatings.recommendation(id, k) ? pick('mode', k, label, mode === k) : '',
        )
        .join('')}</div></div></div>`
  }
  function route(data, key) {
    const row = data[key],
      early = key === 'early'
    const heading = early ? '减项对就停' : '加减都对再停'
    if (!row)
      return `<article data-tp-route="${key}" class="tpCard"><h3>${heading}</h3><p>未来 ${data.limit} 块内没有匹配的起点</p></article>`
    const same = !early && data.early?.rainbow === row.rainbow && data.early.normal === row.normal
    const delta = data.early && data.exact ? data.early.normal - data.exact.normal : 0
    const diff = early ? '' : same ? '两条路线相同' : delta > 0 ? '省 ' + delta + ' 块纯色' : ''
    const gaps = Object.entries(row.missing || {}).filter(([, v]) => v > 0)
    const steps = [
      row.rainbow ? piece('rainbow', row.rainbow) : '',
      ...row.steps.map((s) => piece(s.key, s.n)),
    ].filter(Boolean)
    const tag = data.locked ? '合众未解锁' : gaps.length ? '材料不足' : '库存够用'
    const start = row.rainbow
      ? `第 ${row.rainbow} 块停 · ↑${stat[Object.keys(row.initial.up)[0]]} ↓${stat[row.initial.down]}`
      : '沿用当前口味'
    return `<article data-tp-route="${key}" data-rainbow="${row.rainbow}" data-normal="${row.normal}" class="tpCard">
     <div class="tpHead"><h3>${heading}</h3>${diff ? `<small>${diff}</small>` : ''}</div>
     <div class="tpRecipe">${steps.join('<i>→</i>') || '无需再喂'}</div>
     <div class="tpStatus">${start}</div>
     <div class="tpResult">${pair(row.result)}</div>
     <div class="tpAvail ${gaps.length || data.locked ? 'tpShort' : ''}">${gaps.length ? '缺 ' + gaps.map(([k, n]) => piece(k, n)).join(' ') : tag}</div>
   </article>`
  }
  function sequence(data, rows) {
    const { target, early, exact } = data
    const match = (k) => k === target?.up || k === target?.second
    return `<details class="tpSequence"><summary>彩虹方块顺序 · 共 ${rows.length} 块</summary><div>${rows
      .map(({ up, down }, i) => {
        const hit = target && target.down === down,
          tag = hit && match(up) ? 'tpFull' : hit ? 'tpHit' : ''
        return `<span class="${tag}"><b>${i + 1}</b> ↑${stat[up]}　↓${stat[down]}${[early?.rainbow, exact?.rainbow].includes(i + 1) ? ' ✓' : ''}</span>`
      })
      .join('')}</div></details>`
  }
  SnapshotTools.register('blocks', async (root, api) => {
    const report = await api.run()
    if (!api.active()) return
    const { members, stock, rainbow } = report
    if (!members?.length) {
      root.innerHTML = '<div class="ls-panel">当前地区暂无可用精灵。</div>'
      return
    }
    root.innerHTML = `<div class="tpWorkspace"><section class="tpRoster"></section><section class="tpDetail" aria-live="polite"></section></div>`
    const view = root.querySelector('.tpDetail')
    let selected = report.selected,
      request = 0,
      manual = false,
      mode = '',
      draft = null
    const cache = new Map([[selected.index, selected]])
    const current = () => members.find((m) => m.index === selected.index)
    const list = TasteList.mount(root.querySelector('.tpRoster'), {
      api,
      members,
      initial: selected.index,
      ownerTag: report.ownerTag,
      onSelect: choose,
      onToggle(i) {
        if (i === selected.index) render()
      },
    })
    function reset() {
      manual = false
      mode = ''
      const rec = current().rec
      draft = { up: rec?.up || 'atk', down: rec?.down || 'spe', second: rec?.second || null }
    }
    function render() {
      if (!api.active()) return
      const m = current()
      const plan = TastePaths.plan({ ...report, selected }, manual ? draft : undefined)
      const mark = list.manual(m.index)
      const markLabel = mark ? '取消完成' : m.done ? '推荐已完成' : '标记完成'
      const stockKeys = [
        ...new Set(
          [
            'rainbow',
            plan.target?.up,
            plan.target?.second,
            ...[plan.early, plan.exact].flatMap((r) => r?.steps?.map((x) => x.key) || []),
          ].filter(Boolean),
        ),
      ]
      const message = plan.locked ? '<p class="tpLock">先解锁合众地区，再按下方顺序喂方块。</p>' : ''
      view.innerHTML = `<div class="tpProfile" data-tp-member="${m.index}">
       ${api.sprite(m.id, 62, m.shiny)}
       <div><h3>${m.shiny ? '✦ ' : ''}${api.esc(api.name(m.id))}</h3><small>${m.rank || 0} 阶 · Lv.${m.level} · 能力 ${m.power}</small></div>
       <button type="button" data-tp-mark ${m.done && !mark ? 'disabled' : ''} aria-pressed="${mark || !!m.done}">${markLabel}</button>
       <div class="tpPresent"><small>当前</small> ${pair(selected.current)}</div>
     </div>
     <div class="tpTarget">
       <div class="tpHead"><div>${pick('recommend', '', '综合推荐', !manual)}${pick('custom', '', '自定义', manual)}</div><strong>${goal(plan.target)}</strong></div>
       ${manual ? custom(draft, m.id, mode) : ''}
     </div>${message}
     ${
       plan.stale
         ? '<p class="tpLock">口味数据不完整，请重启个人服务并同步 Box。</p>'
         : !plan.target
           ? '<p class="tpHint">综合评分建议保留中性，可自定义想要的口味。</p>'
           : plan.done
             ? `<div class="tpAchieved"><b>已达到目标 · 无需消耗</b><div class="tpResult">${pair(selected.current)}</div></div>`
             : `<div class="tpRoutes">${route(plan, 'early')}${route(plan, 'exact')}</div>`
     }
     <div class="tpStock"><small>现有</small>${stockKeys.map((k) => piece(k, k === 'rainbow' ? rainbow : stock[k])).join('')}</div>
     ${sequence(plan, selected.sequence)}`
    }
    async function choose(index) {
      const serial = ++request
      list.select(index)
      view.setAttribute('aria-busy', 'true')
      try {
        let next = cache.get(index)
        if (!next) {
          const result = await api.run({ index })
          if (!api.active() || serial !== request) return
          next = result.selected
          if (next?.index !== index) throw Error('选择的个体已变化，请同步 Box。')
          cache.set(index, next)
        }
        selected = next
        reset()
        render()
      } catch (err) {
        if (api.active() && serial === request)
          view.innerHTML = `<div class="tpLock">${api.esc(err.message || '请重新同步 Box')}</div>`
      } finally {
        if (serial === request) view.removeAttribute('aria-busy')
      }
    }
    view.addEventListener('click', (e) => {
      const d = e.target.closest('button')?.dataset
      if (!d || view.getAttribute('aria-busy') === 'true') return
      if ('tpMark' in d) {
        list.toggle(selected.index)
        return
      }
      if ('tpRecommend' in d) reset()
      else if ('tpCustom' in d) manual = true
      else if ('tpMode' in d) {
        const rec = HandbookRatings.recommendation(current().id, d.tpMode)
        if (!rec) return
        mode = d.tpMode
        draft = { up: rec.up, down: rec.down, second: rec.second || null }
      } else {
        mode = ''
        if ('tpSplit' in d) {
          draft.second =
            d.tpSplit === '1' ? draft.second || keys.find((t) => t !== draft.up && t !== draft.down) : null
        } else {
          for (const [key, val] of [
            ['up', d.tpUp],
            ['second', d.tpSecond],
            ['down', d.tpDown],
          ]) {
            if (!keys.includes(val)) continue
            const conflict = Object.keys(draft).find((k) => k !== key && draft[k] === val)
            if (conflict) draft[conflict] = draft[key]
            draft[key] = val
          }
        }
      }
      render()
    })
    reset()
    const first = list.first()
    if (first == null)
      view.innerHTML =
        '<div class="tpAchieved"><b>全部已完成</b><span>在「已完成」中选择一只查看口味。</span></div>'
    else if (first !== selected.index) await choose(first)
    else render()
  })
})()
