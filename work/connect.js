export function download() {
  const link = document.createElement('a')
  link.href = new URL('../Longmao-Box.zip',import.meta.url).href
  link.download = 'Longmao-Box.zip'
  link.click()
}
