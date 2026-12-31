;(() => {
  const view = document.getElementById('island').content
  const scripts = [...view.querySelectorAll('script')]
  scripts.forEach((source) => source.remove())
  document.body.append(view)
  for (const source of scripts) {
    const script = document.createElement('script')
    script.async = false
    script.src = source.getAttribute('src')
    script.onerror = () => {
      document.body.insertAdjacentHTML(
        'afterbegin',
        '<p>手册加载中断，请刷新页面重试。</p>',
      )
    }
    document.body.append(script)
  }
})()
