(() => {
  const status = document.getElementById('status')
  if (!status || document.getElementById('openProject')) return
  const folder = document.createElement('button')
  folder.id = 'openProject'
  folder.textContent = 'Open folder'
  folder.title = 'Start a new session with a project folder'
  folder.onclick = () => window.chrome.webview.postMessage('folder')
  status.before(folder)
  const badge = document.getElementById('updateBadge')
  if (!badge) return
  const restart = document.createElement('button')
  restart.textContent = 'Restart to update'
  restart.className = 'secondary'
  restart.onclick = () => window.chrome.webview.postMessage('restart')
  badge.closest('button').before(restart)
  const sync = () => { restart.hidden = badge.hidden }
  new MutationObserver(sync).observe(badge,{attributes:true,attributeFilter:['hidden']})
  sync()
})()
