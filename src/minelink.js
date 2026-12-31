'use strict'
// Bind the personal geode planner to the island's storage, labels and sheet.
// geodes.js extends syncNow and cavesPage in both editions.
let live,
  boxData,
  snap,
  lastError = '',
  checking = false,
  page = ''
const $ = (sel) => document.querySelector(sel)
const { fmt, pct, day: paris, prop: propNames, hm: caveClock, name: nameOf } = Book
const icon = () => '',
  colorNames = { atk: '辣', def: '酸', spa: '涩', spd: '苦', spe: '甜' }
const escapeText = (v) => islandBridge.esc(v)
const statsText = (m) => Book.taste(m)
const img = (...args) => islandBridge.sprite(...args)
const detail = (id) => islandBridge.open(id)
const moveList = (keys) => keys.map((k) => Live.moveNameZh(k, Book.type)).join('、')
const caveName = (key) => Live.caveNames[key] || '待刷新'
const passageDuration = (mins) => islandBridge.duration(mins)
function caveTime(s, m) {
  const end = s.startAt + Math.round(m * 60000)
  return (new Date(end).toDateString() === new Date(s.startAt).toDateString() ? '' : '次日 ') + caveClock(end)
}
function readMineState() {
  live = Book.S.info
  boxData = Book.S.box
  snap = { source: Book.read('live', null)?.source }
}
function mountMine(active) {
  page = active ? 'mine' : ''
  if (!active) return
  readMineState()
  cavesPage()
}
function cavesPage() {}
async function syncNow(local = false) {
  checking = true
  try {
    lastError = (await islandBridge.update(local)) ? '' : '同步未完成'
    readMineState()
  } finally {
    checking = false
  }
}

// Reuse only the in-memory snapshot chosen by the user.
function hasLocalRoute() {
  const s = Book.S
  return !!(
    s.info &&
    s.box &&
    window.personalCaves?.enabled() &&
    ['Chrome 本机', '本机存档'].includes(Book.read('live', null)?.source)
  )
}
function resumeRoute() {
  if (!hasLocalRoute() || checking) return
  readMineState()
  window.personalCaves.resume()
}
