const tideRaids = D.chapterRaids

// Evaluate public chapter windows from the game's hourly event and weather rules.
// Schedule inputs are bundled so a page never needs to send the Box anywhere.
const TideClock = (() => {
  const hour = 3600000
  function roll(text) {
    let n = 2166136261
    for (let i = 0; i < text.length; i++) n = Math.imul(16777619, n ^ text.charCodeAt(i))
    n = Math.imul(2246822507, n ^ (n >>> 16))
    n = Math.imul(3266489909, n ^ (n >>> 13))
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }
  function active(prefix, slot, p, depth) {
    let on = false
    for (let i = 0; i < depth && roll(prefix + '|' + (slot - i)) < p; i++) on = !on
    return on
  }
  function open(r, slot) {
    if (active('mraid:' + r.key, slot, r.threshold, 16)) return true
    const w = r.naturalWeather
    if (!w || !active(w.key, slot, w.chance, 64)) return false
    const h = new Date(slot * hour).getHours()
    const choices = h >= w.dawn && h < w.dusk ? w.day : w.night
    const total = choices.reduce((s, item) => s + item.weight, 0)
    const target = roll(slot + '|' + w.key) * total
    let weight = 0
    return (choices.find((item) => (weight += item.weight) >= target) || choices[0]).opens
  }
  function week(now = Date.now()) {
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    const list = []
    for (let slot = Math.ceil(+start / hour); slot * hour < +end; slot++) {
      const raids = tideRaids.filter((r) => open(r, slot))
      if (raids.length) list.push({ at: slot * hour, raids })
    }
    return list
  }
  return { week, hour, open }
})()
