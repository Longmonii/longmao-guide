'use strict'
;(() => {
  const duration = (n) => {
    const hours = Math.floor(n / 60)
    const mins = n % 60
    return (hours ? hours + ' 小时' : '') + (mins ? ' ' + mins + ' 分' : '')
  }

  SnapshotTools.register('eggs', async (root, api) => {
    const data = await api.run()
    if (!api.active()) return
    const { esc, name, sprite, fmt } = api
    const { current, forecast, note } = data
    if (!data.slots) {
      root.innerHTML = `<div class="egg-desk"><p class="egg-note">${esc(note)}</p></div>`
      return
    }

    const facts = [
      ['孵化槽', current.length + ' / ' + data.slots],
      ['单蛋孵化', duration(data.hatchMinutes)],
      ['百变怪异色加成', '×' + fmt(data.ditto, 2)],
      ['双蛋概率', data.twin + '%'],
    ]
    const pet = (m) => (m.shiny ? '异色' : '') + esc(name(m.id))
    const child = (c) => {
      const label = c.shiny === null ? '未定' : c.shiny ? '异色' : '普通'
      const effect =
        c.rate === null ? '固定结果' : c.rate === 0 ? '锁闪' : '异色率 ' + fmt(c.rate * 100, 2) + '%'
      return `<div class="egg-child${c.shiny ? ' is-bright' : ''}">
        ${sprite(c.id, 44, !!c.shiny)}
        <div><strong>${esc(name(c.id))}</strong><small>${effect}${c.berry ? ' · 靛莓果' : ''}</small></div>
        <span>${label}</span>
      </div>`
    }
    const card = (row, i, existing) => {
      const status =
        row.minutes === null ? '' : row.minutes === 0 ? '可孵化' : '还需 ' + duration(row.minutes)
      const heading = existing ? '槽位 ' + (i + 1) : '第 ' + (i + 1) + ' 批'
      return `<li>
        <div class="egg-cap"><b>${heading}${row.children.length > 1 ? ' · 双蛋' : ''}</b>
          ${existing ? `<span>${status}</span>` : `<small>亲本 ${pet(row.parent)}</small>`}
        </div>
        ${row.children.map(child).join('')}
      </li>`
    }
    const list = (rows, title, hint, existing) =>
      !rows.length
        ? ''
        : `
      <div>
        <div class="egg-heading"><h3>${title}</h3><small>${hint}</small></div>
        <ol>${rows.map((row, i) => card(row, i, existing)).join('')}</ol>
      </div>`
    const conditional = [...current, ...forecast].some((r) =>
      r.children.some((c) => [351, 592].includes(c.id)),
    )
    root.innerHTML = `<div class="egg-desk">
      <dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
      ${list(current, '孵化中', '剩余时间按同步时刻计算', true)}
      ${note ? `<p class="egg-note">${esc(note)}</p>` : ''}
      ${list(forecast, '接下来 ' + forecast.length + ' 批', '每批 ' + duration(data.layMinutes) + ' · 已投靛莓果 ' + data.berries + ' 份', false)}
      ${forecast.length ? '<small>假设亲本和辅助不变、及时腾位，不再投果或领取赠蛋。</small>' : ''}
      ${conditional ? '<small>仅显示蛋的物种，天气和性别形态以孵化时为准。</small>' : ''}
    </div>`
  })
})()
