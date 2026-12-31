// Shared by the first paint, the full site and the two localhost entry points.
;(() => {
  const key = 'tide.syncNotice.v1'
  let acknowledged = false
  let active = null
  function seen() {
    if (acknowledged) return true
    try { return localStorage.getItem(key) === '1' } catch { return false }
  }
  function accept() {
    acknowledged = true
    try { localStorage.setItem(key, '1') } catch { /* Tab only when storage is disabled. */ }
    active.close('continue')
  }
  function ask(mode) {
    if (active?.open) return Promise.resolve(false)
    const importing = mode === 'import'
    const dialog = document.createElement('dialog')
    dialog.className = 'syncNotice'
    // Escape dismisses this notice without also navigating the mobile sheet.
    dialog.onkeydown = event => event.stopPropagation()
    dialog.setAttribute('aria-labelledby', 'syncNoticeTitle')
    dialog.setAttribute('aria-describedby', 'syncNoticeBody')
    dialog.innerHTML = `<h2 id="syncNoticeTitle">首次同步说明</h2>
      <div id="syncNoticeBody">
        <p>手册只在本机分析存档，不修改、不上传。精简 Box 和进度会保存在当前浏览器。</p>
        <p>同步完整存档时会预读部分抽选结果。游戏规则禁止这类预读，可能导致进度重置或封号。</p>
      </div>
      <div class="noticeActions"><button type="button" class="chip" autofocus>取消</button>
      <button type="button" class="primary">${importing ? '继续导入' : '继续同步'}</button></div>`
    const [cancel, proceed] = dialog.querySelectorAll('button')
    cancel.onclick = () => dialog.close()
    // The extension requires a genuine click on a sync button. The dialog
    // contains exactly one such button, and only for an extension request.
    if (mode === 'reader') proceed.dataset.do = 'sync'
    proceed.onclick = event => {
      if (event.isTrusted) accept()
    }
    active = dialog
    document.body.append(dialog)
    return new Promise(resolve => {
      dialog.onclose = () => {
        dialog.remove()
        if (active === dialog) active = null
        resolve(dialog.returnValue === 'continue')
      }
      dialog.showModal()
    })
  }
  window.syncNotice = {
    async allowImport() { return seen() || ask('import') },
    // Return without acknowledging the original click. It then reaches the
    // normal capture listener below, before the extension can read the game.
    allowReader() {
      if (active?.open && active.querySelector('[data-do="sync"]')) accept()
      return seen()
    },
  }
  document.addEventListener('click', async event => {
    const trigger = event.target.closest?.('button:is([data-do="sync"],[data-do="localSync"],[data-pm="sync"],.syncBtn)')
    if (!trigger || active?.contains(trigger) || seen()) return
    const local = location.hostname === '127.0.0.1' && ['18762', '18763'].includes(location.port)
    if (!local && !window.handbookReader?.installed) return // Open installation help as usual.
    event.preventDefault()
    event.stopImmediatePropagation()
    if (!event.isTrusted) return
    if (await ask(local ? 'local' : 'reader') && local) {
      // The streamed homepage may have been replaced while the dialog was open.
      const target = trigger.isConnected ? trigger : document.querySelector('.syncBtn')
      target?.click()
    }
  }, true)
})()
