// Percentages in the UI are converted to [0, 1] before entering these models.
const Models = (() => {
  function check(n, min = 0, max = 1, whole = false) {
    if (!Number.isFinite(n) || n < min || n > max || (whole && !Number.isSafeInteger(n)))
      throw RangeError('请检查数字范围和单位')
    return n
  }
  const count = (n) => check(n, 0, Number.MAX_SAFE_INTEGER, true)
  function cdf(p, n) {
    check(p)
    count(n)
    if (!n || !p) return 0
    return -Math.expm1(n * Math.log1p(-p))
  }
  function threshold(p, goal) {
    check(p)
    check(goal)
    if (goal === 0) return 0
    if (!p) return Infinity
    if (p === 1) return 1
    if (goal === 1) return Infinity
    let n = Math.ceil(Math.log1p(-goal) / Math.log1p(-p))
    if (!Number.isSafeInteger(n)) return Infinity
    if (n > 1 && cdf(p, n - 1) >= goal) n--
    if (cdf(p, n) < goal) n++
    return n
  }
  function predict(win, ball, n) {
    const p = check(win) * check(ball)
    return {
      p,
      chance: cdf(p, n),
      mean: p ? 1 / p : Infinity,
      goals: [0.5, 0.9, 0.95, 0.99].map((g) => threshold(p, g)),
    }
  }
  function volume(hours, rate, cap) {
    check(hours, 0, 100000)
    check(rate, 0, 100000)
    if (cap != null) check(cap, 0, 100000)
    return Math.floor(Math.min(hours, cap ?? Infinity) * rate + 1e-10)
  }
  function wilson(k, n) {
    count(n)
    check(k, 0, n, true)
    if (!n) return null
    const p = k / n,
      z = 1.96,
      den = 1 + (z * z) / n,
      m = (p + (z * z) / (2 * n)) / den,
      e = (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / den
    return [k ? m - e : 0, k === n ? 1 : m + e]
  }
  // Static normal encounters only. Sum survival forward, then close the geometric tail.
  function normal(misses, win = 1) {
    count(misses)
    check(win)
    const odds = (k) => Math.min(0.6, 1 / 85 + 0.001 * Math.max(0, k - 249))
    let survival = 1,
      mean = 0
    for (let i = misses; i < 838; i++) {
      mean += survival
      survival *= 1 - odds(i)
    }
    return {
      next: odds(misses),
      throws: mean + survival / 0.6,
      attempts: win ? (mean + survival / 0.6) / win : Infinity,
    }
  }
  function aura(members, active, tier) {
    check(tier, 0, 5, true)
    if (!members.length || members.length > 6) throw RangeError('选 1 至 6 名成员')
    let sum = 0
    const effective = members.map(({ level, rank, shiny }) => {
      check(level, 1, 100, true)
      check(rank, 0, 5, true)
      sum += active && !shiny ? Math.max(1, level * 0.01 * 1.15 ** rank) : 1
      return tier ? Math.min(tier, rank) + Math.max(0, rank - tier) * 0.1 : rank
    })
    const hp = sum / members.length
    return { hp, damage: hp * hp, effective }
  }
  function slots(gold, mult) {
    count(gold)
    check(mult, 1, 100000, true)
    const bet = 2500 * mult,
      spins = Math.floor(gold / bet)
    return { spins, left: gold % bet, coins: spins * mult * 2.3106 }
  }
  function honey(data, date) {
    const start = Date.parse(date + 'T00:00:00Z') / 86400000 - data.firstDay
    if (!Number.isInteger(start) || start < 0 || start >= data.days.length) return []
    const seen = new Set(),
      rows = []
    for (let i = start; i < data.days.length && seen.size < data.locations.length; i++) {
      const id = data.days[i]
      if (seen.has(id)) continue
      seen.add(id)
      rows.push({
        id,
        ...data.locations[id],
        date: new Date((data.firstDay + i) * 86400000).toISOString().slice(0, 10),
      })
    }
    return rows
  }
  function waveMinutes(trips) {
    const peaks = new Map()
    for (const t of trips) peaks.set(t.wave, Math.max(peaks.get(t.wave) || 0, check(t.minutes, 0, 1e6)))
    return [...peaks.values()].reduce((a, b) => a + b, 0)
  }
  return { predict, cdf, threshold, volume, wilson, normal, aura, slots, honey, waveMinutes }
})()
if (typeof module !== 'undefined') module.exports = Models
