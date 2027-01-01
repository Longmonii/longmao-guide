'use strict'
;(() => {
  function inferIdea(q, pick, known) {
    const isRecruit = (q.captures?.length || 0) > 0
    const isReady = !isRecruit && (!known || !!q.bill?.affordable)
    const isSingle = (q.changes?.length || 0) <= 1
    const isPureLevel =
      !isRecruit &&
      q.changes?.length > 0 &&
      q.changes.every(
        (c) =>
          c.before?.rank === c.to?.rank &&
          !Object.keys(c.blocks || {}).length &&
          (c.to?.level || 0) > (c.before?.level || 0),
      )
    const isPureTaste =
      !isRecruit &&
      q.changes?.length > 0 &&
      q.changes.every(
        (c) =>
          c.before?.rank === c.to?.rank &&
          c.before?.level === c.to?.level &&
          Object.keys(c.blocks || {}).length > 0,
      )
    const bucket = isRecruit ? 'recruit' : isReady ? 'ready' : 'short'
    const tag = isRecruit
      ? q.captures.every((m) => !m.special)
        ? '补抓普通'
        : '补抓强力'
      : isPureLevel
        ? '纯升满级'
        : isPureTaste
          ? '调口味'
          : isSingle
            ? isReady
              ? '单只升阶'
              : '单只进阶'
            : q.met
              ? isReady
                ? '现成稳达'
                : '合练稳达'
              : isReady
                ? '现成合练'
                : '多只合练'
    const mode = q.wins <= (pick?.wins || 0) && q.mean > (pick?.mean || 0) ? 'mean' : 'prob'
    return { special: '', bucket, tag, isSingle, mode, row: q }
  }

  function show(r, selection, ui) {
    const { name, esc, fmt, cost, b, sprite, ic, register } = ui
    const g = r.growth,
      { checkpoint: c, recommended: pick, recommendedCurrent: current } = g
    const rate = (x) => esc(Duels.rate(x))
    const cardName = (m) => (m.shiny ? '✦ ' : '') + name(m.id)
    const memberName = (m) => (m.shiny ? '✦ 异色' : '普通') + name(m.id)
    const tag = (m) => esc(memberName(m))
    const cleanTag = (m) => esc(cardName(m))
    const level = (m) => (m.rank || 0) + ' 阶 · Lv.' + (m.level || 1)
    const factoryHeader = `<div class="fgTop"><div><b>推荐出战</b>
      <small>${current ? '稳达 ' + esc(current.label) + ' · ' : ''}平均 ${fmt(pick.mean, 1)} 层</small></div>
      <div><b>${esc(c.label)} · 到达率 <strong class="dgBase">${rate(pick.prob)}</strong></b>
      <small>${pick.wins} / ${pick.n} 次 · ${esc(c.reward)}</small></div></div>`
    const view = DuelPlans.view({ ...ui, factory: true, factoryHeader, memberName: cardName })
    const set = (q, now, caption) =>
      view.party({ ...q, value: q.prob }, now, caption, '<span class="dgFlag">' + esc(c.label) + '</span>')
    const known = g.inventoryKnown !== false

    function tasteNote(row) {
      const goal = row?.tasteGoal
      if (!goal) return ''
      return `<div class="fgTaste">若 ${tag(goal.member)} ${esc(ui.taste(goal.member))}，可达 <b>${rate(goal.prob)}</b><small>初始减项随机</small></div>`
    }
    function swaps(a, z, recruits = []) {
      if (!a?.length || !z?.length) return ''
      const key = (m) => m.i + '@' + m.id
      const diff = (x, y) => x.filter((m) => !y.some((t) => key(m) === key(t)))
      const enter = diff(z, a),
        out = diff(a, z)
      if (!enter.length && !out.length) {
        return z.some((m, i) => key(a[i]) !== key(m)) ? '<div class="fgSwap">仅调整站位顺序</div>' : ''
      }
      const row = (label, items) =>
        items.length ? '<span><b>' + label + '</b> ' + items.map(tag).join('、') + '</span>' : ''
      const owned = enter.filter(
        (m) => !recruits.some((x) => (x.i == null ? x.id === m.id : key(x) === key(m))),
      )
      const capture = recruits.length
        ? '<span><b>补抓换入</b> ' +
          recruits.map((m) => b(tag(m) + ' ↗', 'mon:' + m.id, 'chip')).join(' ') +
          '</span>'
        : ''
      return '<div class="fgSwap">' + row('换下', out) + row('换入', owned) + capture + '</div>'
    }
    function ladder(change) {
      if (!change.ranks || change.ranks.length < 2) return ''
      return `<div class="fgLadderWrap"><b>${cleanTag(change.to)} 逐阶对比</b><div class="fgLadderRows">${change.ranks
        .map((x) => {
          const v = x.best
          const bill = x.teamBill
          const step =
            x.current && change.before?.source === 'capture'
              ? '补抓前'
              : `${x.rank} 阶 Lv.${x.level}${x.chosen ? ' · 推荐' : x.current ? ' · 当前' : ''}`
          return `<div class="fgStep${x.chosen ? ' chosen' : ''}"><b>${step}</b><strong>${rate(v.prob ?? v.value)}</strong><span>${!known ? '库存待同步' : esc(cost(bill.used) || '0 消耗')}${!known || bill.affordable ? '' : ' · 缺 ' + esc(cost(bill.missing))}</span></div>`
        })
        .join('')}</div></div>`
    }
    function miniLineup(team, label, prob) {
      if (!team?.length) return ''
      const canCopy = register && team !== pick.team
      const ix = canCopy ? register(team, label, c.label, { ...pick, team, value: prob }) : -1
      const tools =
        canCopy && ic
          ? `<span class="fgMiniBtns">${b(ic('bolt', 12) + ' 试阵', 'tryTeam:' + ix, 'dgTryBtn', '带着这套阵容去自选测到达率')}${b(ic('save', 14), 'store:' + ix, 'round', '存入队伍夹')}${b(ic('copy', 14), 'copy:' + ix, 'round', '复制阵容')}</span>`
          : ''
      return `<div class="fgOrderBar"><span>出场顺序</span><div class="fgOrderMons">${team
        .map(
          (m, idx) =>
            `<button type="button" class="fgOrderMon" data-do="mon:${m.id}"><i>${idx + 1}</i>${sprite(m.id, 26, m.shiny)}<b>${cleanTag(m)}</b></button>`,
        )
        .join('')}</div>${tools}</div>`
    }
    function changeChip(ch) {
      const m = ch.before || ch.m,
        to = ch.to
      if (!m || !to) return ''
      const isCap = ch.recruit || ['recruit', 'capture'].includes(m.source)
      const train = m.rank !== to.rank || m.level !== to.level ? level(m) + ' → ' + level(to) : ''
      const blocks = cost(ch.blocks)
      const originLabel = isCap ? '先捕获' : m.source === 'under' ? '地下' : m.source === 'daycare' ? '寄放' : '自有'
      const steps = [originLabel, train, blocks ? blocks + ' → ' + ui.taste(to) : ''].filter(
        Boolean,
      )
      return `<button type="button" class="fgMonChip" data-do="mon:${to.id}">${sprite(to.id, 38, to.shiny)}<div><b>${cleanTag(to)}${isCap ? ' ↗' : ''}</b><small>${esc(steps.join(' · '))}</small></div></button>`
    }

    const rewards = `<details class="fgOption"><summary>推荐队沿途奖励 · 每趟预计 ${esc(pick.rewards)}</summary>
      ${g.recommendedCheckpoints.map((t) => `<div class="rewardRow"><b>${esc(t.label)}</b><span>${esc(t.reward)}</span><strong>${rate(t.prob)}</strong></div>`).join('')}
      <small class="fgFoot">稳达指两批模拟均 ≥ 80% 且 95% 置信下限 ≥ 80%。</small></details>`
    const recommendation = `<section class="fgFirst">${set(pick, true, c.label + ' · 推荐出战')}${rewards}</section>`

    const rawIdeas =
      Array.isArray(g.ideas) && g.ideas.length
        ? g.ideas
        : (g.path?.routes || []).map((q) => inferIdea(q, pick, known))

    function renderIdea(idea) {
      if (idea.special === 'moves') {
        const row = idea.row
        const restored = row.team.filter((m) => m.restore?.length)
        const chips = restored
          .map(
            (m) =>
              `<button type="button" class="fgMonChip" data-do="mon:${m.id}">${sprite(m.id, 38, m.shiny)}<div><b>${cleanTag(m)}</b><small>${esc(ui.moves(m) || '开启被禁招式')}</small></div></button>`,
          )
          .join('')
        const gain =
          idea.mode === 'mean'
            ? `<strong>均 ${fmt(pick.mean, 1)} → ${fmt(row.mean, 1)} 层</strong><small>+${fmt(row.mean - pick.mean, 1)} 层</small>`
            : `<strong>${rate(pick.prob)} → ${rate(row.prob)}</strong><small>${row.prob >= 0.8 ? '✓ 达标 · ' : ''}均 ${fmt(row.mean, 1)} 层</small>`
        return `<article class="fgIdea fgBucket-ready">
          <div class="fgIdeaMain">
            <div class="fgIdeaWho"><div class="fgBadges"><i class="fgBadge fg-free">0 消耗 · 恢复禁招</i></div><div class="fgMons">${chips}</div></div>
            <div class="fgIdeaGain">${gain}</div>
          </div>
          <div class="fgIdeaMeta"><span>去游戏内重新勾选被禁用的克制招式即可</span></div>
          ${row.team?.length ? `<details class="fgMore"><summary>查看出场顺序</summary>${miniLineup(row.team, c.label + ' · 恢复禁招', row.prob)}</details>` : ''}
        </article>`
      }
      if (idea.special === 'taste') {
        const goal = idea.goal,
          m = goal.member
        return `<article class="fgIdea fgBucket-taste">
          <div class="fgIdeaMain">
            <div class="fgIdeaWho"><div class="fgBadges"><i class="fgBadge fg-taste">口味潜力</i></div>
              <div class="fgMons"><button type="button" class="fgMonChip" data-do="mon:${m.id}">${sprite(m.id, 38, m.shiny)}<div><b>${tag(m)}</b><small>解锁 ${esc(ui.taste(m))}</small></div></button></div>
            </div>
            <div class="fgIdeaGain"><strong>${rate(pick.prob)} → ${rate(goal.prob)}</strong><small>配合对口性格</small></div>
          </div>
          <div class="fgIdeaMeta"><span>当前口味未定，喂首块方块解锁加项后上限更高（初始减项随机）</span></div>
        </article>`
      }
      const q = idea.row
      const isRecruit = idea.bucket === 'recruit'
      const stateLabel = !known
        ? '库存待同步'
        : isRecruit
          ? '需先补抓'
          : q.bill?.affordable
            ? '✓ 现成够用'
            : '差材料'
      const stateCls = !known ? 'pending' : isRecruit ? 'recruit' : q.bill?.affordable ? 'ok' : 'lack'
      const gain =
        idea.mode === 'mean'
          ? `<strong>均 ${fmt(pick.mean, 1)} → ${fmt(q.mean, 1)} 层</strong><small>+${fmt(q.mean - pick.mean, 1)} 层</small>`
          : `<strong>${rate(pick.prob)} → ${rate(q.prob)}</strong><small>${q.met ? '✓ 稳达本档' : '+' + fmt((q.prob - pick.prob) * 100, 1) + '%'} · 均 ${fmt(q.mean, 1)} 层</small>`
      const usedText = known ? cost(q.bill?.used) || '不消耗材料' : ''
      const missText = known && !q.bill?.affordable ? cost(q.bill?.missing) || '' : ''
      const costLine = !known
        ? '<span class="fgSyncHint">同步完整进度后核对材料和库存。</span>'
        : `<span class="fgCostUsed">用料：<b>${esc(usedText)}</b></span>${missText ? `<span class="fgCostLack">还缺 <b>${esc(missText)}</b></span>` : ''}`
      const swapHtml = swaps(pick.team, q.team, q.captures)
      const feedHtml = known ? DuelPlans.feeding(q.bill, q.changes, { ...ui, memberName }) : ''
      const ladderHtml = (q.changes || []).map(ladder).join('')
      const orderHtml = miniLineup(q.team, c.label + ' · ' + idea.tag, q.prob)
      const tasteBonus =
        q.tasteGoal && q.tasteGoal.prob > q.prob
          ? `<span class="fgTasteInline">若 ${tag(q.tasteGoal.member)} 对口口味可达 <b>${rate(q.tasteGoal.prob)}</b></span>`
          : ''
      return `<article class="fgIdea fgBucket-${idea.bucket}">
        <div class="fgIdeaMain">
          <div class="fgIdeaWho">
            <div class="fgBadges"><i class="fgBadge fg-${idea.bucket}">${esc(idea.tag)}</i><span class="fgState ${stateCls}">${stateLabel}</span></div>
            <div class="fgMons">${(q.changes || []).map(changeChip).join('')}</div>
          </div>
          <div class="fgIdeaGain">${gain}</div>
        </div>
        <div class="fgIdeaMeta">${costLine}${tasteBonus}</div>
        ${swapHtml}
        ${feedHtml || ladderHtml || orderHtml ? `<details class="fgMore"><summary>喂糖步骤与出场顺序</summary>${orderHtml}${feedHtml}${ladderHtml}</details>` : ''}
      </article>`
    }

    function planBoard() {
      const nextBtn =
        pick.met && g.next && g.next.stage > c.stage
          ? `<button type="button" class="chip fgNextBtn" data-do="candyStage:${g.next.stage}">看下一档 · ${esc(g.next.label)} →</button>`
          : ''
      if (!rawIdeas.length) {
        const peak = g.path?.peak
        const note = pick.met
          ? '当前阵容已稳达本档，零投入直接出战即可。'
          : !pick.wins && !peak?.wins && g.tested?.highest < c.stage
            ? `本轮复测${g.tested.count ? '了 ' + g.tested.count + ' 种培养方案，' : ''}最高到第 ${g.tested.highest} 层，未到第 ${c.stage} 层。建议先留材料。`
            : peak?.prob > pick.prob
              ? `本轮培养后最高 ${rate(peak.prob)}，两批模拟未能确认稳定提升，建议先留材料。`
              : `本轮复测中，${esc(c.label)} 最高 ${rate(pick.prob)}，暂不建议花材料。`
        return `<section class="fgPlan"><div class="fgHead"><div><b>${pick.met ? '已达标 · ' + esc(c.label) : '提升思路 · 冲' + esc(c.label)}</b></div>${nextBtn}</div><p class="fgMessage">${note}</p>${tasteNote(pick)}</section>`
      }
      const counts = {
        all: rawIdeas.length,
        ready: rawIdeas.filter((x) => x.bucket === 'ready').length,
        single: rawIdeas.filter((x) => x.isSingle && x.bucket !== 'taste').length,
        more: rawIdeas.filter((x) => x.bucket === 'short' || x.bucket === 'recruit').length,
      }
      const requested = ui.filter || 'all'
      const activeFilter = counts[requested] !== undefined ? requested : 'all'
      const matchFilter = (x) =>
        activeFilter === 'ready'
          ? x.bucket === 'ready'
          : activeFilter === 'single'
            ? x.isSingle && x.bucket !== 'taste'
            : activeFilter === 'more'
              ? x.bucket === 'short' || x.bucket === 'recruit'
              : true
      const filtered = rawIdeas.filter(matchFilter)
      const filterTabs =
        rawIdeas.length >= 2
          ? `<div class="fgFilters" role="tablist" aria-label="提升思路筛选">${[
              ['all', '全部', counts.all],
              ['ready', '现成可练', counts.ready],
              ['single', '单只微调', counts.single],
              ['more', '缺料 / 补抓', counts.more],
            ]
              .filter(([k, , cnt]) => k === 'all' || cnt > 0)
              .map(
                ([k, lb, cnt]) =>
                  `<button type="button" data-do="fgFilter:${k}" class="${activeFilter === k ? 'on' : ''}" aria-pressed="${activeFilter === k}">${lb}<i>${cnt}</i></button>`,
              )
              .join('')}</div>`
          : ''
      const body = filtered.length
        ? `<div class="fgIdeaList">${filtered.map(renderIdea).join('')}</div>`
        : `<p class="fgMessage">当前分类下暂无方案，可切回「全部」查看其他提升思路。</p>`
      return `<section class="fgPlan">
        <div class="fgHead">
          <div><b>${pick.met ? '已达标 · 继续提稳思路' : '提升思路 · 冲' + esc(c.label)}</b><small>按成本与收益整理 ${rawIdeas.length} 条方案 · 点精灵查图鉴</small></div>
          ${filterTabs || nextBtn}
        </div>
        ${body}
      </section>`
    }

    return `<div class="duDetail factoryGrowth">${recommendation}${planBoard()}</div>`
  }
  window.FactoryPlans = Object.freeze({ show })
})()
