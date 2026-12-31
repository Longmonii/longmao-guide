'use strict'
;(() => {
  const store = 'mine-route14'
  const names = {
    supreme: '至尊均值',
    legend: '传说优先',
    high: '传说＋至尊',
    candy: '神奇糖果',
    both: '晶洞和糖果',
    eq: '碎片折价',
    premium: '今日至尊 · 存档推演',
  }
  let last
  function get(info) {
    if (!info) return null
    const owner = info.trips?.user
    const p = owner
      ? Book.read(store, last?.info === info ? last.value : null)
      : last?.info === info
        ? last.value
        : null
    return p && p.owner === owner && p.day === Book.day() && Object.hasOwn(names, p.key) ? p : null
  }
  function set(info, key, loan, follow, timeSave) {
    if (!info || !Object.hasOwn(names, key)) return
    const owner = info.trips?.user
    const prev = get(info)
    const value = {
      owner,
      day: Book.day(),
      key,
      loan,
      timeSave: timeSave === undefined ? !!prev?.timeSave : !!timeSave,
      follow: key === 'premium' ? undefined : follow,
    }
    last = { info, value }
    if (owner)
      try {
        Book.save(store, value)
      } catch {}
  }
  function clear() {
    last = null
    try {
      Book.save(store, null)
    } catch {}
  }
  function options(info, loan, timeSave = false) {
    const p = get(info)
    return {
      preferred: p?.key === 'premium' ? undefined : p?.key,
      resumeByGoal:
        p?.loan === loan && !!p?.timeSave === !!timeSave && p.follow ? { [p.key]: p.follow } : {},
    }
  }
  function summary(r) {
    const s = r?.schedule
    return s ? { ...s, ...s.review } : null
  }
  const num = (x, n = 0) =>
    Number.isFinite(x) ? x.toLocaleString('zh-CN', { maximumFractionDigits: n }) : '—'
  function range(a, b) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) return '待定'
    return a === b ? num(a) : num(a) + '–' + num(b)
  }
  const measures = [
    ['至尊', (m) => m.geodes?.[4]],
    ['传说', (m) => m.geodes?.[3]],
    ['神奇糖果', (m) => m.candy],
    ['直接碎片', (m) => m.shards],
    ['Ⅲ 档晶洞', (m) => m.geodes?.[2]],
    ['Ⅱ 档晶洞', (m) => m.geodes?.[1]],
    ['Ⅰ 档晶洞', (m) => m.geodes?.[0]],
    ['金币', (m) => m.money],
    ['石板', (m) => m.plates],
    ['化石', (m) => m.fossils],
  ]
  const show = (pair, fn) => (pair?.min && pair.max ? range(fn(pair.min), fn(pair.max)) : '待定')
  function shortLoot(pair) {
    if (!pair) return '材料待定'
    return measures
      .slice(1, 4)
      .map(([label, fn]) => label + ' ' + show(pair, fn))
      .join(' · ')
  }
  function fullLoot(materials) {
    if (!materials) return ''
    const { known, total, pending } = materials
    const m = total || known
    if (!m) return '<div class="mrNote">材料待定，刷新后再同步。</div>'
    const items = Object.keys({ ...m.min.items, ...m.max.items })
      .filter((x) => /^[a-z0-9_-]+$/i.test(x))
      .sort()
    const titles = Object.create(null)
    if (typeof D !== 'undefined')
      for (const mon of D.dex)
        for (const evo of mon.evoTo || []) {
          if (evo.itemSource?.id && evo.cond?.startsWith('道具：'))
            titles[evo.itemSource.id] = evo.cond.slice(3).replace(/[<>&]/g, '')
        }
    const rest = items.map((x) => [
      titles[x] || Book.cost?.({ [x]: 1 })?.replace(/ × 1$/, '') || x,
      (v) => v.items?.[x] ?? 0,
    ])
    const strip = (list, pair) =>
      list.map(([name, fn]) => `<div><small>${name}</small><b>${show(pair, fn)}</b></div>`).join('')
    return `<section class="mrExtra"><h4>${total ? '已排各趟合计' : '仅已知洞窟 · 后续待定'}</h4>
   <div class="mrGems">${strip(measures, m)}</div>
   ${rest.length ? '<details><summary>其他道具</summary><div class="mrGems">' + strip(rest, m) + '</div></details>' : ''}
   ${pending && known && Object.entries(pending.max).some(([k, v]) => (k === 'geodes' ? v.some((n) => n > 0) : typeof v === 'number' && v > 0)) ? '<small>已知洞窟　' + shortLoot(known) + '<br>待刷新　' + shortLoot(pending) + '</small>' : ''}</section>`
  }
  const time = (t) =>
    Number.isFinite(t)
      ? (Math.floor(Math.ceil(t) / 60) ? Math.floor(Math.ceil(t) / 60) + '时' : '') +
        (Math.ceil(t) % 60) +
        '分'
      : '—'
  function report(r) {
    if (!r?.rows?.length) return ''
    const pair = r.materials?.total || r.materials?.known
    const partial = pair && !r.materials?.total
    const duration = Math.max(...r.rows.map((x) => x.end ?? x.at + x.minutes))
    return `<div class="mrPreview"><strong>存档推演 · 已排 ${num(r.covered)} 趟</strong><span>预计至尊 <b>${range(r.total, r.high)}</b></span>${partial ? '<strong>其余仅计已知洞窟</strong>' : ''}${measures
      .slice(1, 4)
      .map(([n, f]) => '<span>' + n + ' <b>' + show(pair, f) + '</b></span>')
      .join(
        '',
      )}<span>首批 <b>${num(r.parallel)} 队</b></span><span>预计用时 <b>${time(duration)}</b></span></div>`
  }
  function grid(plans, key, ready, timeSave = false) {
    const columns = ['常规路线', '平均至尊', '平均传说', '神奇糖果', '直接碎片', '含晶洞折价', '总用时', '']
    const list = Object.keys(names).filter((k) => k !== 'premium')
    const rows = list.map((k) => [k, summary(plans?.[k])])

    const vals = (s) => [s?.geodes?.[4], s?.geodes?.[3], s?.candy, s?.shards, s?.eq, s?.minutes]
    const nums = vals().map((_, i) => rows.map(([, s]) => vals(s)[i]).filter(Number.isFinite))
    return (
      `<div class="mrTable"><div class="mrRow mrTh">${columns.map((n) => '<span>' + n + '</span>').join('')}</div>` +
      rows
        .map(([k, s]) => {
          const picked = k === key,
            enabled = ready && s && plans[k]?.rows?.length > 0
          const label = picked
            ? '今日路线'
            : !ready
              ? s
                ? '复核中'
                : '计算中'
              : enabled
                ? key === 'premium'
                  ? '改用均值'
                  : key
                    ? '换这条'
                    : '选这条'
                : '暂无队伍'
          const cells = vals(s)
            .map((v, i) => {
              const text = i === 5 ? time(v) : num(v, [3, 2, 1, 0, 0][i])
              const best =
                ready &&
                (i < 5
                  ? v === Math.max(...nums[i]) && v > Math.min(...nums[i])
                  : timeSave && v === Math.min(...nums[i]) && v < Math.max(...nums[i]))
              return `<span data-label="${columns[i + 1]}" class="mrVal ${best ? 'best' : ''}">${text}</span>`
            })
            .join('')
          return `<button type="button" class="mrRow ${picked ? 'mrOn' : ''}" data-do="chooseMine:${k}" aria-pressed="${picked}" ${enabled && !picked ? '' : 'disabled'}><b>${names[k]}</b>${cells}<em>${label}</em></button>`
        })
        .join('') +
      '</div>'
    )
  }
  window.MinePlans = { get, set, clear, names, options, summary, shortLoot, fullLoot, grid, report }
})()
