'use strict'
;(function nurseryModule() {
  const duration = (value) => {
    const n = Math.max(0, Math.ceil(value))
    if (!Number.isFinite(n)) return '—'
    return (n >= 60 ? Math.floor(n / 60) + '小时' : '') + (n % 60 || !n ? (n % 60) + '分' : '')
  }
  const lift = (n) => (n > 0 ? '+' : '') + Book.fmt(n, 1) + '%'
  const eggRate = (p) => Book.pct(p, 4)
  const unlockName = { support: '辅助位', eggs: '孵化槽', slots: '寄放位' }

  function mount(root, S, { esc, sprite, ic, emptyBox, types, eggId }) {
    if (!root) return
    const p = S.info?.nursery
    const { fmt, name } = Book
    const now = Date.now()
    const title = (text, icon, aside = '') =>
      `<div class="npTitle"><h3>${ic(icon, 17)}${text}</h3>${aside}</div>`
    function preview() {
      const host = root.querySelector('.npPreview')
      if (!host) return
      // Reuse the existing one-click tool and its snapshot identity checks.
      // No preview request is made when this page or a different plan opens.
      const template = document.createElement('template')
      template.innerHTML = SnapshotTools.panel('eggs')
      const box = template.content.querySelector('[data-tool-root]')
      host.replaceChildren(box)
      SnapshotTools.mount(preview)
      const run = host.querySelector('[data-run-snapshot]')
      if (run) run.textContent = '预览当前孵蛋'
    }
    const previewSection = `<section class="npBlock npEggView">${title('孵蛋预览', 'timer', '<small>按存档中的亲本和辅助计算</small>')}<div class="npPreview" data-snap="eggs"></div></section>`
    const state = { egg: 0, xp: 0, parent: 1, berry: 0, more: false, search: '' }
    if (!p || !S.box) {
      root.innerHTML = `<div class="npPage">${emptyBox()}</div>`
      return
    }
    const advice = NurseryAdvice.plan({ box: S.box, info: S.info, now, dex: D.dex })
    const { eggs = [], xp = [], notes = [] } = advice
    if (eggId)
      state.egg = Math.max(
        0,
        eggs.findIndex((m) => m.id === eggId),
      )
    const current = advice.currentXp || xp[0]?.current || []
    const berries = p.berries?.[3] ?? 0
    const mons = S.box.mons
    const free = mons.filter((m, i) => {
      const flags = S.info.seq?.[i]
      return (
        m.source === 'box' &&
        !(flags?.otherSide ?? m.away) &&
        !flags?.team &&
        !flags?.deployed &&
        !flags?.last
      )
    })
    const available = [...p.active, ...free]
    const ditto = available
      .filter((m) => m.id === 132)
      .sort((a, b) => Number(b.shiny) - Number(a.shiny) || b.rank - a.rank)[0]
    const nurse =
      p.support > 1
        ? available.filter((m) => [113, 440, 242].includes(m.id)).sort((a, b) => b.rank - a.rank)[0]
        : null
    const petName = (m) => (m.shiny ? '异色' : '') + esc(name(m.id))
    // The action uses projected Box positions, which distinguish duplicate
    // copies. Keep those numbers on each card, with names in the instruction.
    const instruction = (text) =>
      esc(text).replace(/#(\d+)/g, (ref, n) => (mons[n - 1] ? petName(mons[n - 1]) : ref))
    const nb = (m) => `${m.rank ?? 0} 阶 · Lv.${m.level ?? '—'}`
    const slot = (m) => (Number.isInteger(m.i) ? ` #${m.i + 1}` : '')
    const remaining = (m) => (m.until > now ? '还需 ' + duration((m.until - now) / 60000) : '可更换')
    const unit = (
      m,
      role = '',
      meta = '',
      size = 44,
    ) => `<div class="npUnit">${sprite(m.id, size, m.shiny)}<div>
      <b>${role ? `<i>${role}</i>` : ''}${petName(m)}</b>
      <small>${nb(m)}${slot(m)}${meta ? ' · ' + esc(meta) : ''}</small></div></div>`
    const status = () => {
      const full = p.occupied >= p.eggs
      const dims = [
        ['寄放', p.trainees.length, p.slots],
        ['辅助', p.active.length, p.support],
        ['孵化', p.occupied ?? '—', p.eggs],
      ]
      const tooltip = p.next ? `还差 ${fmt(p.lack)} 分解锁${unlockName[p.unlock]}` : '已全部解锁'
      const timing = [
        p.waiting ? `赠蛋待入槽 ${p.waiting} 颗` : '',
        p.queued ? `已投靛莓果 ${p.queued} 颗` : '',
        p.layRemaining != null
          ? p.layRemaining > 0
            ? `存档时距产蛋 ${duration(p.layRemaining)}`
            : '产蛋计时已到'
          : '',
      ].filter(Boolean)
      return `${title('当前培育屋', 'grow', `<small>Lv.${p.level} · ${fmt(p.pts)} 积分</small>`)}
        <div class="npProgress"><progress max="${p.next || p.pts || 1}" value="${p.pts || 0}"></progress><small>${tooltip}</small></div>
        <div class="npStatusNums">${dims.map(([l, n, d], i) => `<div><small>${l}</small><b class="${i === 2 && full ? 'npFull' : ''}">${n}<span> / ${d}</span></b></div>`).join('')}
        <div class="npBerry"><small>靛莓果</small><b>${fmt(berries)}<span> 颗</span></b></div></div>
        ${timing.length ? `<small class="npTiming">${timing.join(' · ')}</small>` : ''}
        <div class="npRoster">${p.trainees.map((m) => unit(m, '寄放', '', 39)).join('') || '<small>当前未寄放精灵</small>'}
        ${p.active.map((m) => unit(m, '辅助', remaining(m), 39)).join('')}</div>
        ${!p.active.some((m) => m.id === 132) && eggs.length ? '<div class="npIdle">' + ic('timer', 15) + '百变怪尚未上岗，当前暂停产蛋。</div>' : ''}`
    }
    function hero() {
      const item = eggs[state.egg]
      if (!item)
        return `<div class="npNoPlan">${sprite(132, 90)}<div><small>下一步</small><h3>${esc(notes[0] || '暂时没有合适的孵蛋目标')}</h3>${notes
          .slice(1)
          .map((n) => `<small>${esc(n)}</small>`)
          .join('')}</div></div>`
      const { parent, helpers, rate, minutes, twins, second, id, target, reason, action, ready } = item
      const idName = esc(name(id))
      const fruit = item.berries ?? Number(!!item.berry)
      const feed = item.feed ?? fruit
      const prepared = Math.max(0, fruit - feed)
      return `<div class="npHero">
        <div class="npHeroWords"><div class="npKicker">${ic('shine', 16)} ${state.egg === 0 ? '首选' : '孵蛋目标'} · ${esc(reason || '异色图鉴')}</div>
        <h2>异色${idName}</h2>
        <div class="npChips">${Book.get(id) ? types(id) : ''}${target && target !== id ? `<small>可进化为${esc(name(target))}</small>` : ''}</div></div>
        <div class="npArt">${sprite(id, 103, true)}</div>
        <div class="npNumbers"><div><small>首颗异色率</small><b>${eggRate(rate)}</b></div>
          ${twins > 0 && second != null ? `<div><small>第二颗异色率</small><b>${eggRate(second)}</b></div>` : ''}
          <div><small>双蛋概率</small><b>${Book.pct(twins, 1)}</b></div><div><small>孵化用时</small><b>${duration(minutes)}</b></div></div>
        </div>
        <div class="npInstruction"><strong class="${ready ? '' : 'npHold'}">${ready ? '下一步' : '先处理'}</strong><span>${instruction(action)}</span></div>
        <div class="npLineup">${unit(parent, '亲本')}${helpers.map((m) => unit(m, '辅助')).join('')}</div>
        <div class="npSummary"><span>${ic('timer', 15)}每 ${duration(item.layMinutes ?? 240)} 产一批</span><span>${ic('grow', 15)}${fruit ? `靛莓果 ${fruit} 颗` + (prepared ? ` · 已投 ${prepared} 颗` : '') : '不投靛莓果'}</span></div>`
    }
    function choices() {
      const normalize = (s) =>
        String(s ?? '')
          .trim()
          .toLowerCase()
          .replace(/[\s#]/g, '')
      const term = normalize(state.search).replace(/^0+(?=\d)/, '')
      const rows = eggs.flatMap((row, i) => {
        const hits = (m) => m && (normalize(name(m)).includes(term) || String(m).includes(term))
        return !term || hits(row.id) || hits(row.target) || hits(row.parent.id) ? [i] : []
      })
      const card = (i) => {
        const r = eggs[i]
        return `<button type="button" data-np-egg="${i}" aria-pressed="${state.egg === i}">${sprite(r.id, 49, true)}
          <span><b>${esc(name(r.id))}${r.target && r.target !== r.id ? ' → ' + esc(name(r.target)) : ''}</b><small>${eggRate(r.rate)}${!r.ready ? ' · 待调整' : ''}</small></span>${state.egg === i ? ic('tick', 16) : ''}</button>`
      }
      return `<div class="npCandidates">${
        rows
          .slice(0, state.more ? rows.length : 4)
          .map(card)
          .join('') || '<small>没有找到相关的推荐</small>'
      }</div>
      ${rows.length > 4 ? `<button class="npToggle" data-np-more type="button" aria-expanded="${state.more}">${state.more ? '收起' : '查看其余 ' + (rows.length - 4) + ' 个目标'} ${ic('down', 15)}</button>` : ''}`
    }
    function xpPlan() {
      const pick = xp[state.xp]
      const avg = current.reduce((a, b) => a + b, 0) / (current.length || 1)
      const headline = pick
        ? `平均加成 ${lift(avg)} → ${lift(pick.average)}`
        : p.trainees.length
          ? `当前平均加成 ${lift(avg)}`
          : '先寄放想练的精灵'
      const shift = pick
        ? `<div class="npInstruction"><strong class="${pick.ready ? '' : 'npHold'}">${pick.ready ? '练级建议' : '先处理'}</strong><span>${instruction(pick.action)}</span></div>`
        : p.trainees.length
          ? '<div class="npBlank">没有合适的替换组合，保留当前辅助。</div>'
          : ''
      const cols = xp
        .slice(0, 3)
        .map(
          (row, i) => `<button type="button" data-np-xp="${i}" aria-pressed="${state.xp === i}">
        <span class="npFaces">${row.helpers.map((m) => sprite(m.id, 42, m.shiny)).join('')}</span><span><b>${row.helpers.map(petName).join(' + ')}</b>
        <small>${row.helpers.map((m) => `${m.rank} 阶${slot(m)}`).join(' · ')}${row.ready ? '' : ' · 待调整'}</small></span><strong>${lift(row.average)}</strong></button>`,
        )
        .join('')
      const compare = p.trainees
        .map((m, i) => {
          const before = current[i] ?? 0,
            after = pick?.bySlot[i] ?? before
          const mult = (bonus) => '×' + fmt((m.shiny ? 5 : 1) * (1 + bonus / 100), 2)
          return `<div class="npTrainee">${unit(m, '', '', 42)}<div><small>经验倍率</small><b>${mult(before)}${after === before ? '' : ' → ' + mult(after)}</b></div></div>`
        })
        .join('')
      return `${title('练级辅助', 'bolt', `<strong>${headline}</strong>`)}
        ${cols ? `<div class="npTeams">${cols}</div>` : ''}${shift}
        ${compare ? `<div class="npChanges">${compare}</div>` : ''}`
    }
    function calc() {
      if (!ditto) return '<div class="npBlank">需要先准备一只可上岗的百变怪。</div>'
      const r = Live.nurseryEggs({
        shiny: !!state.parent,
        ditto: ditto.shiny ? ditto.rank : -1,
        nurse: nurse?.rank ?? -1,
        berries: state.berry,
        victini: false,
      })
      const buttons = (key, rows) =>
        `<div class="npTabs">${rows.map(([n, label]) => `<button type="button" data-np-${key}="${n}" aria-pressed="${state[key] === n}">${label}</button>`).join('')}</div>`
      return `<div class="npCalcControls">${buttons('parent', [
        [1, '异色亲本'],
        [0, '普通亲本'],
      ])}${buttons('berry', [
        [0, '不喂果'],
        [1, '喂 1 颗'],
        [2, '喂 2 颗'],
      ])}</div>
      <div class="npCalcInfo"><strong>首颗 ${eggRate(r.prob)}</strong>${r.twins ? `<strong>第二颗 ${eggRate(r.second)}</strong>` : ''}<span>双蛋 ${r.twins}% · 孵化 ${duration(r.min)}</span></div>
      <div class="npLineup">${unit(ditto, '辅助')}${nurse ? unit(nurse, '辅助') : ''}</div>
      ${state.berry > berries ? `<small class="npShort">靛莓果还缺 ${state.berry - berries} 颗，以上按补齐后计算。</small>` : ''}
      <small>${p.support < 2 ? '辅助位升至 2 个后可加入护士。' : ''}仅用于可产异色蛋的亲本，不计比克提尼。</small>`
    }
    root.innerHTML = `<div class="npPage"><div class="npTop"><section class="npBlock npNext" aria-live="polite">${hero()}</section>
       <section class="npBlock npStatus">${status()}</section></div>
       ${
         eggs.length
           ? `<section class="npPick">${title('换个孵蛋目标', 'shine', `<label class="npSearch">${ic('find', 16)}<input type="search" placeholder="搜索精灵或编号" aria-label="搜索孵蛋目标或亲本" autocomplete="off"></label>`)}
        <div class="npResults">${choices()}</div></section>`
           : ''
       }
       ${eggs.length && notes.length ? `<div class="npNotes">${notes.map((n) => `<small>${esc(n)}</small>`).join('')}</div>` : ''}
       ${previewSection}
       <section class="npBlock npXP">${xpPlan()}</section>
       <details class="npBlock npCalc"><summary>手动试算亲本和树果</summary><div class="npCalcBody">${calc()}</div></details></div>`
    preview()
    const find = (s) => root.querySelector(s)
    const update = (selector, html) => {
      find(selector).innerHTML = html
    }
    const search = find('.npSearch input')
    if (search)
      search.oninput = () => {
        state.search = search.value
        state.more = false
        update('.npResults', choices())
      }
    root.onclick = (e) => {
      const button = e.target.closest('button')
      if (!button) return
      const key = ['egg', 'xp', 'berry', 'parent', 'more'].find((k) => button.hasAttribute('data-np-' + k))
      if (!key) return
      state[key] = key === 'more' ? !state.more : +button.getAttribute('data-np-' + key)
      if (key === 'egg' || key === 'more') {
        const y = key === 'egg' ? find('.npCandidates').scrollTop : 0
        if (key === 'egg') update('.npNext', hero())
        update('.npResults', choices())
        find('.npCandidates').scrollTop = y
      } else if (key === 'xp') update('.npXP', xpPlan())
      else update('.npCalcBody', calc())
      if (!e.detail)
        find(`[data-np-${key}${key === 'more' ? '' : `="${state[key]}"`}]`)?.focus({ preventScroll: true })
      if (
        key === 'egg' &&
        find('.npNext').getBoundingClientRect().top <
          (root.closest('.page')?.getBoundingClientRect().top || 0)
      )
        find('.npNext').scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }
  window.NurseryPlan = Object.freeze({ mount })
})()
