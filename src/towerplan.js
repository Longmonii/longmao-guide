'use strict'
;(() => {
  const TYPE_FALLBACK = {
    normal: ['一般', '#a8a878'],
    fire: ['火', '#e86d46'],
    water: ['水', '#6498eb'],
    grass: ['草', '#69b874'],
    electric: ['电', '#e6b537'],
    ice: ['冰', '#62c7ca'],
    fighting: ['格斗', '#c75859'],
    poison: ['毒', '#ab66b0'],
    ground: ['地面', '#cb994d'],
    flying: ['飞行', '#8aa8e3'],
    psychic: ['超能力', '#e96591'],
    bug: ['虫', '#99b550'],
    rock: ['岩石', '#b59e5e'],
    ghost: ['幽灵', '#7568ac'],
    dragon: ['龙', '#7863ce'],
    dark: ['恶', '#736760'],
    steel: ['钢', '#8595ae'],
    fairy: ['妖精', '#d982b2'],
  }
  const STAT_ZH = { atk: '物攻', def: '物防', spa: '特攻', spd: '特防', spe: '速度' }
  const KIND_META = {
    level: ['纯升满级', 'twKindLevel'],
    rank: ['升阶培养', 'twKindRank'],
    taste: ['口味调整', 'twKindTaste'],
  }

  function weekKey(now = new Date()) {
    const d = new Date(now)
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
    return d.toISOString().slice(0, 10)
  }
  function best(t, now = new Date()) {
    return t?.week === weekKey(now) ? t.best || 0 : 0
  }
  function paid(t, now = new Date()) {
    return t?.paid?.[weekKey(now)] || 0
  }
  function summary(r) {
    if (!r?.checkpoint) return r?.plan?.status === 'limit' ? '已达模拟上限' : '需要本周进度'
    if (r.combo) {
      return `均 ${Math.round(r.baseline.mean)} → ${Math.round(r.combo.mean)} 层 · 练 ${r.combo.steps.length} 只`
    }
    const { status, choice, boost } = r.plan
    const label = {
      free: r.baseline.stable ? '无需培养' : '先试一轮',
      ready: '练 ' + choice?.changes.length + ' 只',
      short: '还缺材料',
      recruit: '先补抓',
      missing: '缺少库存',
      unmet: boost ? '可提层' : '暂无提升方案',
    }
    return '第 ' + r.checkpoint.floor + ' 层 · ' + label[status]
  }
  function typeBadge(key, esc) {
    const lexD = typeof D !== 'undefined' ? D : globalThis.D
    const meta = lexD?.meta?.types?.[key]
    if (meta) return `<i class="type twType" style="--t:${meta.color}">${meta.zh}</i>`
    const fb = TYPE_FALLBACK[key]
    if (fb) return `<i class="type twType" style="--t:${fb[1]}">${fb[0]}</i>`
    const zh = typeof Book !== 'undefined' && Book.type ? Book.type(key) : key
    return `<i class="type twType">${esc ? esc(zh) : zh}</i>`
  }
  function tasteText(m, pct) {
    if (typeof Book !== 'undefined' && Book.taste) {
      const s = Book.taste(m)
      if (s) return s
    }
    const ups = Object.entries(m?.up || {}).filter(([k, v]) => STAT_ZH[k] && v > 0)
    if (!ups.length && !m?.h) return '无口味'
    const parts = ups.map(([k, v]) => {
      const b = typeof Live !== 'undefined' && Live.bonus ? Live.bonus(v) : Math.min(0.2, (v / 25) * 0.2)
      return STAT_ZH[k] + '+' + pct(b)
    })
    if (m?.h && STAT_ZH[m.h]) parts.push(STAT_ZH[m.h] + '−20%')
    return parts.join(' ')
  }
  function efficiencyHint(row, fmt) {
    const b = row.bill
    if (!b) return ''
    if (row.kind === 'rank' && b.stones > 0) {
      return '每颗宝石 +' + fmt(row.delta / b.stones, 2) + ' 层'
    }
    if (row.kind === 'taste') {
      const blocksCount = Object.values(row.blocks || {}).reduce((s, v) => s + v, 0)
      if (blocksCount > 0) return '每块方块 +' + fmt(row.delta / blocksCount, 2) + ' 层'
    }
    if (b.totalXP > 0) {
      return '每 10 万经验 +' + fmt((row.delta * 100000) / b.totalXP, 2) + ' 层'
    }
    return ''
  }

  function show(r, ui, state = {}) {
    const { esc, pct, sprite, name, ic, fmt } = ui
    const filter = state.towerFilter || 'all'
    const hasBoard = Array.isArray(r.singles)
    const { checkpoint: c, baseline: base } = r
    const plan = r.plan || {
      status: base?.prob >= 0.8 ? 'free' : 'unmet',
      choice: null,
      boost: null,
      optional: null,
      entryLevel: 40,
      targetLevel: c ? Math.min(100, Math.floor(40 + (c.floor - 1) * 0.35) - 10) : 40,
    }
    const { status, choice: q, optional, entryLevel, targetLevel } = plan
    if (!c)
      return `<section class="towerPlan"><div class="twMain">${status === 'limit' ? '本周已领至 ' + plan.cap + ' 层模拟上限' : '请同步完整存档，确认本周已领进度。'}</div></section>`

    // Legacy unit-test compatibility mode (when r.singles is not requested)
    if (!hasBoard) {
      const free = status === 'free'
      const tag = {
        free: '无需培养',
        ready: '材料够用',
        short: '还缺材料',
        recruit: '需要补抓',
        missing: '缺少库存',
        unmet: '暂未达标',
      }[status]
      const goal = `<div class="twGoal">
        <div class="twTitle"><span>下一档奖励</span><strong>第 ${c.floor} 层</strong><b>${esc(c.reward)}</b></div>
        <div class="twRate"><span>当前过关率</span><strong>${pct(c.prob)}</strong><b>本周最高 ${r.best || 0} 层</b></div>
        ${q ? `<div class="twRate"><span>培养后</span><strong>${pct(q.prob)}</strong><b>${q.wins} / ${q.n} 次过关</b></div>` : ''}
      </div>`
      const change = ({ before: m, to: t, i }) => `<div class="twEdit">${sprite(t.id, 48, !!t.shiny)}
        <div><b>${i < 0 ? '补抓 ' : ''}${t.shiny ? '异色' : ''}${esc(name(t.id))}</b>
        <div><span>${m.rank} 阶 Lv.${m.level}</span> → <strong>${t.rank} 阶 Lv.${t.level}</strong></div>
        ${t.level < targetLevel ? '<small>仅参与前段轮换</small>' : ''}</div></div>`
      const training = ({ bill, changes, captures }) => {
        const recruit = captures?.length
          ? `<p>${captures.some((x) => x.special) ? '含传说或幻之宝可梦，仅作备选。' : '普通种可从进化链补齐。'}补抓按非异色 0 阶 Lv.5、无口味估算，不含获取、解锁与进化成本。</p>`
          : ''
        return `${recruit}<div class="twEdits">${changes.map(change).join('')}</div>
          <div class="twBill"><div><span>用掉</span><b>${esc(Book.cost(bill.used) || '无需消耗库存')}</b></div>
          ${!bill.affordable ? `<div class="twLack"><span>还缺</span><b>${esc(Book.cost(bill.missing))}</b></div>` : ''}</div>
          ${DuelPlans.feeding(bill, changes, ui)}`
      }
      const advice = free
        ? `<p>当前模拟 ${base.n} 次，${base.wins} 次通过第 ${c.floor} 层。${base.stable ? '先省下糖果和进阶石。' : '结果仍有波动，建议先用现有成员挑战。'}</p>`
        : status === 'missing'
          ? '<p>同步完整库存后再计算用料。</p>'
          : status === 'unmet'
            ? '<p>本轮没有找到通过复测的培养组合。</p>'
            : ''
      const extra = optional
        ? `<details class="twOption">
        <summary>可选加练 · ${pct(c.prob)} → ${pct(optional.prob)}</summary>
        <p>同样 ${optional.n} 次模拟，培养后多通过 ${optional.wins - base.wins} 次。</p>
        ${training(optional)}</details>`
        : ''
      const eligibility = !r.eligible
        ? `当前没有符合首层条件的成员，模拟从 0 层计。首层至少 Lv.${entryLevel}。`
        : !base.best
          ? `已满足首层等级，但这 ${base.n} 次都未通过第 1 层。`
          : ''
      return `<section class="towerPlan">${goal}
        ${plan.active ? `<div class="twNotice">正在挑战第 ${plan.active} 层。本轮名单已锁定，以下按重新开塔计算。</div>` : ''}
        <section class="twMain">
          <div class="twHead"><h3>${q ? '省料方案' : free ? '先试一轮 · 0 投入' : '培养建议'}</h3><b class="${free || status === 'ready' ? 'twOk' : 'twWait'}">${tag}</b></div>
          ${eligibility ? `<p>${eligibility}</p>` : ''}${advice}${q ? training(q) : ''}${extra}
        </section>
        <div class="twMeta">${ic('tower', 16)} 首层 Lv.${entryLevel}+ · 第 ${c.floor} 层 Lv.${targetLevel}+ · 平均通过 ${fmt(base.mean, 1)} 层</div>
      </section>`
    }

    // Streamlined, unified floor-centric view for the live guide
    const combo = r.combo || null
    const themeChips = Array.isArray(c.theme) ? c.theme.map((t) => typeBadge(t, esc)).join('') : ''
    const upcoming = Array.isArray(r.checkpoints)
      ? r.checkpoints.filter((m) => !m.claimed && m.floor > c.floor).slice(0, 3)
      : []
    const upcomingStrip = upcoming.length
      ? `<div class="twUpcoming"><span>后续奖励</span>${upcoming
          .map((m) => `<b>第 ${m.floor} 层 · ${esc(m.reward)}</b>`)
          .join('')}</div>`
      : ''

    const hero = `<div class="twHeroWrap"><div class="twGoal">
      <div class="twTitle">
        <span>下一档奖励</span>
        <strong>第 ${c.floor} 层</strong>
        <b>${esc(c.reward)}</b>
        ${themeChips ? `<div class="twGoalTypes">${themeChips}</div>` : ''}
      </div>
      <div class="twRate">
        <span>当前模拟推进</span>
        <strong>${fmt(base.mean, 1)} 层</strong>
        <b>本周最高 ${r.best || 0} 层${Number.isFinite(base.lo) ? ' · 保底 ' + base.lo + ' 层' : ''}</b>
      </div>
      ${
        combo
          ? `<div class="twRate">
              <span>推荐练 ${combo.steps.length} 只后</span>
              <strong>${fmt(combo.mean, 1)} 层</strong>
              <b>合计 +${fmt(combo.gain, 1)} 层</b>
            </div>`
          : `<div class="twRate">
              <span>波动区间</span>
              <strong>${Number.isFinite(base.lo) ? base.lo + '–' + base.best : base.best} 层</strong>
              <b>已领至 ${r.paid || 0} 层</b>
            </div>`
      }
    </div>${upcomingStrip}</div>`

    const daycareHeld = r.roster?.daycareHeld || 0
    const daycareBanner = daycareHeld
      ? `<div class="twDaycareWarn">培育屋中寄放着 ${daycareHeld} 只达门槛主力（寄放期间不参与对战塔），冲层前可先领回。</div>`
      : ''

    const stepSummary = (s) =>
      s.kind === 'taste'
        ? `<span>${esc(tasteText(s.before, pct))}</span> → <strong>${esc(tasteText(s.to, pct))}</strong>`
        : `<span>${s.before.rank} 阶 Lv.${s.before.level}</span> → <strong>${s.to.rank} 阶 Lv.${s.to.level}</strong>`

    const comboBlock = (() => {
      if (!r.eligible) {
        return `<div class="twComboNote">当前没有达到首层 Lv.${entryLevel} 的可参战成员，请先从下方挑选精灵升级。</div>`
      }
      if (base.prob >= 0.8) {
        return `<div class="twComboReady"><b>当前实力已够拿第 ${c.floor} 层奖励（零投入先打即可）</b><small>想继续往上冲更高层，可按下方提升榜挑选性价比高的单只培养。</small></div>`
      }
      if (!combo) {
        return status === 'missing'
          ? `<div class="twComboNote">同步完整库存后即可按背包道具计算可执行的提层方案。</div>`
          : `<div class="twComboNote">当前背包剩余糖果/宝石暂不足以继续推高平均层数。</div>`
      }
      const pureLvl = (combo.bill.stones || 0) === 0 && !combo.steps.some((s) => s.kind === 'taste')
      return `<div class="twCombo">
        <div class="twHead">
          <div>
            <h3>冲过第 ${c.floor} 层 · 推荐先练这 ${combo.steps.length} 只</h3>
            <small>${pureLvl ? '仅需用现有糖果升满级，不消耗进阶宝石' : '仅使用背包现有材料，按提层幅度依次累加'}</small>
          </div>
          <b class="twOk">合计 +${fmt(combo.gain, 1)} 层 → ${fmt(combo.mean, 1)} 层</b>
        </div>
        <div class="twEdits">${combo.steps
          .map((s) => {
            const [kindName, kindCls] = KIND_META[s.kind] || ['培养', 'twKindLevel']
            return `<div class="twEdit">
              ${sprite(s.id, 46, !!s.to.shiny)}
              <div>
                <div class="twStepTitle"><b>${s.to.shiny ? '✦ ' : ''}${esc(name(s.id))}</b><i class="twKind ${kindCls}">${kindName}</i></div>
                <div class="twStepChange">${stepSummary(s)}</div>
                <small class="twComboStepGain">+${fmt(s.stepGain, 1)} 层（推至 ${fmt(s.meanAfter, 1)} 层）</small>
              </div>
            </div>`
          })
          .join('')}</div>
        <div class="twBill"><div><span>合计消耗</span><b>${esc(Book.cost(combo.bill.used) || '无消耗')}</b></div></div>
        ${DuelPlans.feeding(combo.bill, combo.steps, ui)}
      </div>`
    })()

    const allRows = r.singles
    const counts = {
      all: allRows.length,
      level: allRows.filter((x) => x.kind === 'level').length,
      rank: allRows.filter((x) => x.kind === 'rank').length,
      taste: allRows.filter((x) => x.kind === 'taste').length,
    }
    const shown = filter === 'all' ? allRows : allRows.filter((x) => x.kind === filter)
    const filterTabs = ui.b
      ? `<div class="twFilters" role="tablist" aria-label="培养方式筛选">
          ${[
            ['all', '全部', counts.all],
            ['level', '纯升满级', counts.level],
            ['rank', '升阶', counts.rank],
            ['taste', '口味调整', counts.taste],
          ]
            .map(
              ([k, label, cnt]) =>
                `<button type="button" data-do="wk:twFilter:${k}" aria-pressed="${filter === k}">${label}<i>${cnt}</i></button>`,
            )
            .join('')}
        </div>`
      : ''

    const listHtml = shown.length
      ? `<div class="twRouteList">${shown
          .map((s, idx) => {
            const [kindName, kindCls] = KIND_META[s.kind] || ['培养', 'twKindLevel']
            const eff = efficiencyHint(s, fmt)
            return `<article class="twStep">
              <div class="twStepHead">
                <span class="twRank">#${idx + 1}</span>
                ${sprite(s.id, 44, !!s.to.shiny)}
                <div class="twStepWho">
                  <div class="twStepTitle">
                    <b>${s.to.shiny ? '✦ ' : ''}${esc(name(s.id))}</b>
                    <i class="twKind ${kindCls}">${kindName}</i>
                  </div>
                  <div class="twStepChange">${stepSummary(s)}</div>
                </div>
                <div class="twStepGain">
                  <strong>+${fmt(s.delta, 1)} 层</strong>
                  <small>推至 ${fmt(s.mean, 1)} 层</small>
                </div>
              </div>
              <div class="twStepCost">
                <span>消耗</span>
                <b>${esc(Book.cost(s.bill.used) || '无消耗')}</b>
                <small>${eff ? esc(eff) : '出场 ' + s.appearances + '/' + s.n}</small>
              </div>
              ${DuelPlans.feeding(s.bill, [s], ui)}
            </article>`
          })
          .join('')}</div>`
      : `<p class="twEmpty">当前库存材料下暂无符合「${{ all: '全部', level: '纯升满级', rank: '升阶', taste: '口味调整' }[filter]}」且模拟后能增加层数的单只方案。</p>`

    const rosterHtml = (() => {
      const anchors = r.roster?.anchors || []
      const vanguard = base?.team || []
      if (!anchors.length && !vanguard.length) return ''
      const shares = globalThis.DuelPlans?.damageShares ? DuelPlans.damageShares(base) : null
      return `<details class="twCard twRosterFold">
        <summary>查看当前压阵主力与首层首发轮换</summary>
        ${
          anchors.length
            ? `<div class="twSubHead"><b>高层压阵主力（战力前 ${anchors.length} 名）</b><small>前段由低等级成员开路，高层按综合能力压阵</small></div>
               <div class="twAnchors">${anchors
                 .map((m) => {
                   const t = typeof Book !== 'undefined' && Book.taste ? Book.taste(m) : ''
                   const cell = `${sprite(m.id, 38, !!m.shiny)}<div><b>${m.shiny ? '✦ ' : ''}${esc(name(m.id))}</b><small>${m.rank} 阶 · Lv.${m.level}</small>${t ? `<em>${esc(t)}</em>` : ''}</div>`
                   return ui.b
                     ? `<button type="button" class="twAnchor" data-do="mon:${m.id}">${cell}</button>`
                     : `<div class="twAnchor">${cell}</div>`
                 })
                 .join('')}</div>`
            : ''
        }
        ${
          vanguard.length
            ? `<div class="twSubHead"><b>首层开路前锋（第 1 层首发 ${vanguard.length} 只）</b></div>
               <div class="twAnchors">${vanguard
                 .map((m, idx) => {
                   const share = shares && Number.isFinite(shares[idx]) ? ` · 伤害 ${shares[idx]}%` : ''
                   const cell = `${sprite(m.id, 36, !!m.shiny)}<div><b>${m.shiny ? '✦ ' : ''}${esc(name(m.id))}</b><small>${m.rank} 阶 · Lv.${m.level}${share}</small></div>`
                   return ui.b
                     ? `<button type="button" class="twAnchor" data-do="mon:${m.id}">${cell}</button>`
                     : `<div class="twAnchor">${cell}</div>`
                 })
                 .join('')}</div>`
            : ''
        }
      </details>`
    })()

    return `<section class="towerPlan">
      ${hero}
      ${plan.active ? `<div class="twNotice">正在挑战第 ${plan.active} 层。本轮名单已锁定，以下按重新开塔计算。</div>` : ''}
      ${daycareBanner}
      <section class="twMain twUnified">
        ${comboBlock}
        <div class="twDivider"></div>
        <div class="twLine">
          <div>
            <h4>单只培养提升榜</h4>
            <small>仅列背包道具够用的单只方案（纯满级 / 升阶 / 口味），统一按增加层数排序</small>
          </div>
          ${filterTabs}
        </div>
        ${listHtml}
      </section>
      ${rosterHtml}
      <div class="twMeta">${ic('tower', 16)} 首层 Lv.${entryLevel}+ · 第 ${c.floor} 层需 Lv.${targetLevel}+ · 正在地下探险的自有精灵照常参战</div>
    </section>`
  }
  window.TowerPlan = { show, summary, best, paid }
})()
