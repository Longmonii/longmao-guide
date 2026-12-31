'use strict'
;(() => {
  const marks = {
    kanto: [1, '#237a65', '#e6f6ef'],
    johto: [155, '#ac5730', '#ffede4'],
    hoenn: [258, '#3374a1', '#e7f3ff'],
    sinnoh: [393, '#5857b1', '#eeecff'],
    unova: [495, '#607a22', '#eef5dc'],
    kalos: [653, '#a44c7b', '#fdebf3'],
  }
  const methods = {
    all: '全部',
    evolve: '进化',
    trade: '交换',
    egg: '孵蛋',
    map: '地图',
    raid: '团体战',
    legend: '神兽',
    special: '特殊',
    unknown: '待确认',
  }
  const views = { shiny: '异色加成池', extra: '神兽与特殊', normal: '普通图鉴' }
  const viewTips = {
    shiny: '计入地区异色属性加成的常规物种（全区共 660 种）',
    extra: '免占升档名额的传说、幻兽与特殊任务种（共 61 种，异色出战照常享受本区加成）',
    normal: '单区全部基础物种（含神兽，共 721 种），集齐后本区野外异色率翻倍',
  }
  const padNum = (n) => '#' + String(n).padStart(3, '0')
  let cache
  function progress() {
    const { box, info } = Book.S
    if (!cache || cache.box !== box || cache.info !== info) {
      const coverage = DexProgress.coverage({ box, info, dex: D.dex })
      const missing = new Set(coverage.regions.flatMap((r) => r.missing))
      const normal = new Set(coverage.regions.flatMap((r) => r.normalMissing))
      cache = { box, info, coverage, missing, normal }
    }
    return cache
  }
  const label = (key) => Book.region[key] || key
  function mount(root, ui, memory) {
    const { esc, ic, sprite, name, b } = ui
    const S = Book.S
    const { coverage } = progress()
    const tab = (attr, key, text, pressed, cls = '', tip = '') =>
      `<button type="button" class="${cls}" data-dex-${attr}="${key}" aria-pressed="${pressed}"${tip ? ` title="${esc(tip)}"` : ''}>${text}</button>`
    const btn = (text, code, css = 'dxAct') => b(text, code, css)
    const pet = (n) => esc(name(n))
    const numOf = (n) => padNum(Book.get(n)?.num || n)

    if (!coverage.known && !coverage.normalKnown) {
      let preview = coverage.regions.find((r) => r.key === memory.region) || coverage.regions[0]
      const renderGuest = () => {
        root.innerHTML = `<section class="dxSyncBanner">
          ${sprite(175, 54, true)}
          <div class="dxSyncText">
            <h3>同步存档，生成六区异色加成补全方案</h3>
            <p>自动核算各区距下一档（+2%）还差几只、盒内哪些异色可直进；神兽免计升档分母，但异色神兽出战照常吃满本区加成。</p>
          </div>
          <div class="dxSyncBtns">${b(ic('sync', 15) + '同步 Box', 'sync', 'primary')}${b('导入存档', 'file', 'chip')}</div>
        </section>
        <div class="dxSummary">
          <h3>六区异色加成概览</h3>
          <div class="dxPills">
            <span class="dxPill">加成池共 <b>${coverage.pool.length}</b> 种</span>
            <span class="dxPill">普通图鉴 <b>${coverage.normalPool.length}</b> 种</span>
            <span class="dxPill">每集齐 10% <b>+2%</b> · 单区满档 <b>+20%</b></span>
          </div>
        </div>
        <div class="dxCards">${coverage.regions
          .map((r) => {
            const [id, ink, bg] = marks[r.key]
            const perTier = Math.ceil(r.pool.length / r.steps)
            return `<button class="dxRegion" type="button" data-dex-region="${r.key}" aria-pressed="${preview.key === r.key}" style="--dx-ink:${ink};--dx-bg:${bg}">
              <span class="dxRegHead"><strong>${esc(label(r.key))}</strong>${sprite(id, 34, true)}</span>
              <span class="dxRegStat"><b>${r.pool.length}<small> 种</small></b><small>普通 ${r.normalPool.length}</small></span>
              <span class="dxTicks">${Array.from({ length: r.steps }, () => '<i style="--fill:0%"></i>').join('')}</span>
              <span class="dxRemaining"><span>约 ${perTier} 只 / +2%</span><em>最高 +20%</em></span>
            </button>`
          })
          .join('')}</div>
        <div class="dxGoal dxGuestHint">
          <div class="dxIntro">
            <h3>${ic('dex', 17)} ${esc(label(preview.key))} · 计分池 ${preview.pool.length} 种 / 普通图鉴 ${preview.normalPool.length} 种</h3>
            <div class="dxGoalMeta"><span class="dxMetaTag">首档需 ${Math.ceil(preview.pool.length / preview.steps)} 只异色 → +2%</span></div>
          </div>
          <p class="dxGuestDesc">神兽、幻兽与 7 种特殊任务精灵不占升档分母（无需刷齐即可拿满 +20%），且异色神兽出战同样享受归属地区的全属性加成。点右上角「查图鉴」可浏览全部 ${D.dex.length} 个形态。</p>
        </div>`
      }
      root.onclick = (e) => {
        const reg = e.target.closest('button')?.dataset?.dexRegion
        if (!reg) return
        const hit = coverage.regions.find((r) => r.key === reg)
        if (hit) {
          preview = hit
          memory.region = hit.key
          renderGuest()
        }
      }
      renderGuest()
      return
    }

    const result = coverage.known
      ? DexRoutes.plan({
          box: S.box,
          info: S.info,
          dex: D.dex,
          coverage,
          chapters: D.chapters,
          raid: S.raid,
          draw: S.draw,
          targets: S.targets,
        })
      : { regions: coverage.regions.map((r) => ({ key: r.key, need: 0, rows: [], extras: [], steps: [], ready: 0, remaining: 0 })) }
    if (!coverage.known) memory.view = 'normal'

    const data = coverage.regions.map((r) => {
      const { steps: stepsPlan, ...plan } = result.regions.find((q) => q.key === r.key) || {}
      return { ...r, ...plan, stepsPlan: stepsPlan || [] }
    })
    const next = coverage.known
      ? data
          .filter((r) => r.need > 0 && r.open !== false)
          .sort((a, b) => a.remaining - b.remaining || a.need - b.need || b.benefit - a.benefit)[0]
      : null
    let active = data.find((r) => r.key === memory.region) || next || data[0]
    let query = ''
    const totalBonus = coverage.known ? data.reduce((sum, r) => sum + (r.bonus || 0), 0) : 0

    function regionCard(r) {
      const [id, ink, bg] = marks[r.key]
      const isNormal = memory.view === 'normal' && coverage.normalKnown
      const gotN = isNormal ? r.normalGot.length : r.got.length
      const poolN = isNormal ? r.normalPool.length : r.pool.length
      const mainVal = isNormal
        ? r.normalMissing.length === 0
          ? '异色×2'
          : Math.floor((gotN * 100) / poolN) + '%'
        : '+' + r.bonus + '%'
      const foot = isNormal
        ? r.normalMissing.length
          ? '差 ' + r.normalMissing.length + ' 只集齐'
          : '✓ 普通已齐'
        : r.need
          ? '差 ' + r.need + ' 只 → +' + r.next + '%'
          : '✓ 已满 +20%'
      return `<button class="dxRegion ${r.open === false ? 'is-locked' : ''}" type="button" data-dex-region="${r.key}" aria-pressed="${active.key === r.key}" style="--dx-ink:${ink};--dx-bg:${bg}">
       <span class="dxRegHead"><strong>${esc(label(r.key))}</strong>${sprite(id, 34, !isNormal)}</span>
       <span class="dxRegStat"><b>${mainVal}</b><small>${gotN} / ${poolN}</small></span>
       <span class="dxTicks">${Array.from({ length: r.steps }, (_, i) => `<i style="--fill:${Math.min(100, Math.max(0, ((gotN * r.steps) / poolN - i) * 100))}%"></i>`).join('')}</span>
       <span class="dxRemaining"><span>${foot}</span>${r.open === false ? '<em>未开放</em>' : ''}</span></button>`
    }
    function command(m, id) {
      if (m.kind === 'special' && m.text.includes('游戏城')) return btn('去游戏城', 'go:casino')
      if (m.kind === 'trade') return btn('去交换', 'dexTrade:' + (m.want || id))
      if (m.kind === 'legend' && Book.ids.includes(m.from || id))
        return btn('看胜率', 'fight:' + (m.from || id) + ':6')
      if (m.kind === 'raid') return btn('看团战', 'go:raid')
      if (m.kind === 'egg') return btn('去孵蛋', 'dexEgg:' + (m.from || id))
      if (m.kind === 'map' && m.ch) return btn('＋路线', 'need:' + (m.from || id))
      return btn('看图鉴', 'mon:' + id)
    }
    function line(row, method) {
      const m = method === 'all' ? row : row.methods.find((a) => a.kind === method)
      const rest = row.methods.filter((o) => o.kind !== m.kind || o.text !== m.text)
      const target = row.id
      return `<article data-dex-row="${target}" class="dxRow">
       <div class="dxLine">
         ${btn(
           sprite(target, 40, true) +
             '<span class="dxMonText"><span class="dxMonName"><small class="dxNum">' +
             numOf(target) +
             '</small><strong>' +
             pet(target) +
             '</strong></span><small class="dxTypes">' +
             ui.types(target) +
             '</small></span>',
           'mon:' + target,
           'dxMon',
         )}
         <div class="dxWhy"><span class="dxKind ${m.ready ? 'dxNow' : ''}">${m.ready ? '可直进' : esc(methods[m.kind] || '其他')}</span><span>${esc(m.text)}</span></div>
         ${command(m, target)}
       </div>
       ${
         rest.length
           ? `<details class="dxAlt"><summary>其他 ${rest.length} 种途径 · ${[...new Set(rest.map((a) => methods[a.kind]))].join(' / ')}</summary>${rest
               .map((o) => `<div class="dxOther"><span><i class="dxKind">${esc(methods[o.kind] || '其他')}</i>${esc(o.text)}</span>${command(o, target)}</div>`)
               .join('')}</details>`
           : ''
       }
       </article>`
    }
    function step(item, i) {
      const ids = item.gains?.length ? item.gains : [item.id]
      const iconId = ids.at(-1)
      const badge = item.ready
        ? '可直进' + (ids.length > 1 ? ' +' + ids.length : '')
        : (methods[item.kind] || '获取') + (ids.length > 1 ? ' +' + ids.length : '')
      return `<div class="dxStep ${item.ready ? 'is-ready' : ''}">
        <b>${i + 1}</b>
        ${sprite(iconId, 36, true)}
        <div class="dxStepBody">
          <div class="dxStepHead"><strong>${ids.map(pet).join(' → ')}</strong><span class="dxKind ${item.ready ? 'dxNow' : ''}">${esc(badge)}</span></div>
          <span>${esc(item.text)}</span>
        </div>
        ${command(item, item.id)}
      </div>`
    }
    function recommendation(r) {
      const heading =
        esc(label(r.key)) + ' · ' + (r.need ? '再补 ' + r.need + ' 只升至 +' + r.next + '%' : '异色加成已满 (+20%)')
      const items = r.stepsPlan || []
      const bonusLabel = r.bonus ? `本区当前 +${r.bonus}% 加成` : '本区异色属性加成（最高 +20%）'
      const tags =
        r.open === false
          ? '<span class="dxMetaTag is-muted">地区尚未开放</span>'
          : r.need
            ? (r.ready ? `<span class="dxMetaTag is-ready">可直接进化 ${r.ready} 只</span>` : '') +
              (r.remaining
                ? `<span class="dxMetaTag">还需获取 ${r.remaining} 只</span>`
                : r.ready
                  ? '<span class="dxMetaTag is-ready">现有库存即可升档</span>'
                  : '')
            : '<span class="dxMetaTag is-ready">全档位达成</span>'
      return `<div class="dxGoal">
       <div class="dxIntro"><h3>${ic('shine', 17)} ${heading}</h3><div class="dxGoalMeta">${tags}</div></div>
       <p class="dxRuleHint">本区 <b>${r.pool.length}</b> 种常规精灵计入升档（每满 10% 全属性 +2%）；<b>神兽与幻兽免占升档名额</b>，但异色神兽出战<b>照常享受${bonusLabel}</b>。</p>
       ${
         r.need && items.length
           ? `<div class="dxSteps ${items.length === 1 ? 'is-single' : ''}">${items.slice(0, 4).map(step).join('')}</div>${
               items.length > 4
                 ? `<details class="dxFold"><summary>展开其余 ${items.length - 4} 步推荐方案</summary><div class="dxSteps">${items
                     .slice(4)
                     .map((m, i) => step(m, i + 4))
                     .join('')}</div></details>`
                 : ''
             }`
           : ''
       }</div>`
    }
    function drawNormals() {
      const host = root.querySelector('.dxNormals')
      if (!host) return
      const q = Book.normalize(query)
      const shown = active.normalMissing.filter((id) => !q || Book.match(Book.get(id), q))
      host.innerHTML =
        shown
          .map((id) =>
            btn(
              `<span class="dxNormTop">${numOf(id)}</span>${sprite(id, 44)}<strong>${pet(id)}</strong><small>${ui.types(id)}</small>`,
              'mon:' + id,
              'dxNormal',
            ),
          )
          .join('') ||
        `<p class="dxNothing">${active.normalMissing.length ? '没有匹配的目标' : '本区普通图鉴已全部集齐'}</p>`
    }
    function normal(r) {
      const { normalGot, normalPool, normalMissing } = r
      if (!coverage.normalKnown)
        return `<div class="dxNoData"><p>同步完整游戏存档后可核对本区缺失的普通图鉴。</p>${b('同步完整存档', 'sync', 'primary')}</div>`
      const count = normalMissing.length
      return `<div class="dxGoal"><div class="dxIntro"><h3>${esc(label(r.key))}普通图鉴 · ${normalGot.length} / ${normalPool.length}</h3>
       <div class="dxGoalMeta"><span class="dxMetaTag ${count ? '' : 'is-ready'}">${count ? '还差 ' + count + ' 只' : '✓ 已集齐 · 野闪率 ×2'}</span></div></div>
       <p class="dxRuleHint">含本区传说与幻兽共 <b>${normalPool.length}</b> 种基础图鉴（不含超级形态与活动装扮）；全部登记后本区野外遭遇异色概率 <b>×2</b>。</p></div>
       <div class="dxNormals"></div>`
    }
    function drawRows() {
      const method = memory.method
      const list = memory.view === 'extra' ? active.extras : active.rows
      const q = Book.normalize(query)
      const shown = list.filter(
        (r) =>
          (method === 'all' || r.methods.some((m) => m.kind === method)) &&
          (!q || Book.match(Book.get(r.id), q)),
      )
      const more = shown.length - memory.limit
      const rowsEl = root.querySelector('.dxRows')
      if (!rowsEl) return
      rowsEl.innerHTML =
        shown
          .slice(0, memory.limit)
          .map((r) => line(r, method))
          .join('') +
        (!shown.length
          ? '<p class="dxNothing">' + (list.length ? '没有匹配的目标' : '本区该类图鉴已全部集齐') + '</p>'
          : '')
      const moreWrap = root.querySelector('.dxMoreWrap')
      if (moreWrap)
        moreWrap.innerHTML =
          more > 0
            ? tab('more', '', '继续展开 ' + Math.min(more, 24) + ' 只（剩余 ' + more + ' 只）', false, 'dxMore')
            : ''
    }
    function draw() {
      const r = active
      const list = memory.view === 'extra' ? r.extras : r.rows
      if (
        memory.view !== 'normal' &&
        memory.method !== 'all' &&
        !list.some((row) => row.methods.some((m) => m.kind === memory.method))
      )
        memory.method = 'all'
      const filters = Object.entries(methods)
        .map(([kind, title]) => {
          const count =
            kind === 'all'
              ? list.length
              : list.filter((row) => row.methods.some((m) => m.kind === kind)).length
          return count || kind === 'all'
            ? tab('method', kind, `${title} <small>${count}</small>`, memory.method === kind)
            : ''
        })
        .join('')
      const viewEntries = Object.entries(views).filter(([v]) => coverage.known || v === 'normal')
      const viewCount = (v) =>
        v === 'shiny'
          ? r.rows.length
            ? '缺 ' + r.rows.length
            : '✓'
          : v === 'extra'
            ? r.extras.length
              ? '缺 ' + r.extras.length
              : '✓'
            : coverage.normalKnown
              ? r.normalMissing.length
                ? '缺 ' + r.normalMissing.length
                : '✓'
              : ''
      root.innerHTML = `<div class="dxSummary">
       <h3>地区图鉴进度</h3>
       <div class="dxPills">
         ${coverage.known ? `<span class="dxPill">异色加成池 <b>${coverage.shiny.length}</b> / ${coverage.pool.length}</span><span class="dxPill">六区总加成 <b>+${totalBonus}%</b></span>` : ''}
         ${coverage.normalKnown ? `<span class="dxPill">普通图鉴 <b>${coverage.normal.length}</b> / ${coverage.normalPool.length}</span>` : ''}
         ${next && next.key !== r.key ? `<button type="button" class="dxPill dxNextHint" data-dex-region="${next.key}">最近升档：${esc(label(next.key))}（差 ${next.need} 只）</button>` : ''}
       </div>
     </div>
     <div class="dxCards">${data.map(regionCard).join('')}</div>
     <div class="dxToolbar">
       <div class="dxViews" role="group" aria-label="图鉴类别">${viewEntries
         .map(([v, title]) => {
           const sub = viewCount(v)
           return tab('view', v, `${title}${sub ? ` <small>${sub}</small>` : ''}`, memory.view === v, '', viewTips[v])
         })
         .join('')}</div>
       <label class="dxFind">${ic('find', 15)}<input data-dex-query type="search" placeholder="在${esc(label(r.key))}筛选名称、属性或地点" aria-label="在本区找精灵" value="${esc(query)}"></label>
     </div>
     ${
       memory.view === 'normal'
         ? normal(r)
         : `
       ${
         memory.view === 'extra'
           ? `<div class="dxGoal"><div class="dxIntro"><h3>${esc(label(r.key))} · 神兽、幻兽与特殊异色收藏</h3><div class="dxGoalMeta"><span class="dxMetaTag is-ready">✓ 免占升档分母</span><span class="dxMetaTag">${r.bonus ? `异色出战享本区 +${r.bonus}% 全属性加成` : '异色出战同样享受本区加成'}</span></div></div><p class="dxRuleHint">共 61 种（54 只传说/幻兽 + 花岩怪、洛托姆、双斧战龙线、火神蛾线）<b>无需收集即可拿满 +20% 地区加成</b>；抓到异色后出战<b>同样吃满${r.bonus ? `本区当前 +${r.bonus}% ` : '本区'}异色属性加成</b>。</p></div>`
           : recommendation(r)
       }
       <div class="dxTools" role="group" aria-label="获取途径筛选">${filters}</div>
       <div class="dxRows"></div>
       <div class="dxMoreWrap"></div>`
     }
     <details class="dxNotes"><summary>加成生效范围与计分规则说明</summary><ul>
       <li><b>升档计分池（660 种，排除神兽更易满档）</b>：六区 721 种基础图鉴中，扣除 54 只传说/幻兽及 7 种特殊任务精灵（花岩怪、洛托姆、牙牙一家、燃烧虫一家），其余 660 种按「历史曾登记异色」计入进度；单区每集齐 10% 升一档（+2%），满档 +20%。</li>
       <li><b>战斗属性加成（异色神兽同样吃满）</b>：加成对<b>所有归属该地区的异色精灵</b>生效——包括异色传说、异色幻兽及超级/原始回归形态，出战时全属性（体力、双攻、双防、速度）按本区当前档位提升；普通（非异色）个体不享受该加成。</li>
       <li><b>多形态与普通图鉴（721 种）</b>：同一基础种的不同形态（如未知图腾、多丽米亚、超级进化）共用一格计分；活动装扮皮卡丘仅在全图鉴展示。单区普通图鉴（含神兽普通形态）集齐后，该地区野外异色出现率翻倍。</li>
     </ul></details>`
      if (memory.view === 'normal') {
        if (coverage.normalKnown) drawNormals()
      } else {
        drawRows()
      }
    }
    root.onclick = (e) => {
      const d = e.target.closest('button')?.dataset
      if (!d) return
      if ('dexMore' in d) {
        memory.limit += 24
        return drawRows()
      }
      if (d.dexRegion) {
        active = data.find((r) => r.key === d.dexRegion) || active
        memory.region = active.key
      } else if (d.dexView) {
        memory.view = d.dexView
      } else if (!d.dexMethod) return
      query = ''
      memory.method = d.dexMethod || 'all'
      memory.limit = 24
      draw()
    }
    root.oninput = (e) => {
      if ('dexQuery' in e.target.dataset) {
        query = e.target.value
        memory.limit = 24
        if (memory.view === 'normal') drawNormals()
        else drawRows()
      }
    }
    draw()
  }
  window.DexGuide = { mount, progress }
})()
