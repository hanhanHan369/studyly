const DEFAULT_API = 'http://localhost:3000'

async function settings() {
  const stored = await chrome.storage.sync.get({ apiUrl: DEFAULT_API, userId: '' })
  return { apiUrl: stored.apiUrl.replace(/\/$/, ''), userId: stored.userId }
}

async function api(path, options = {}) {
  const config = await settings()
  if (!config.userId) throw new Error('Open Study Agent HUD settings and add your connection code.')
  const response = await fetch(`${config.apiUrl}${path}`, options)
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Study Agent could not be reached.')
  return data
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  ;(async () => {
    try {
      if (message.type === 'openOptions') {
        await chrome.runtime.openOptionsPage()
        return sendResponse({ ok: true })
      }
      if (message.type === 'getTasks') {
        const config = await settings()
        if (!config.userId) return sendResponse({ configured: false, tasks: [] })
        const data = await api(`/api/tasks?userId=${encodeURIComponent(config.userId)}`)
        return sendResponse({ configured: true, tasks: data.tasks })
      }
      if (message.type === 'toggleTask') {
        await api('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: (await settings()).userId, action: 'toggle', taskId: message.taskId, completed: message.completed }) })
        return sendResponse({ ok: true })
      }
      if (message.type === 'createTask') {
        await api('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: (await settings()).userId, action: 'create', title: message.title }) })
        return sendResponse({ ok: true })
      }
    } catch (error) { sendResponse({ error: error instanceof Error ? error.message : 'Request failed' }) }
  })()
  return true
})
