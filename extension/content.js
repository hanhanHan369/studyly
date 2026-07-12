(() => {
  if (document.getElementById('study-agent-hud-host')) return
  const host = document.createElement('div')
  host.id = 'study-agent-hud-host'
  host.style.cssText = 'position:fixed;top:18px;left:18px;z-index:2147483647;'
  const shadow = host.attachShadow({ mode: 'open' })
  shadow.innerHTML = `
    <style>
      * { box-sizing:border-box } .hud { font-family:Inter,ui-sans-serif,system-ui,sans-serif; color:#E8E6FF; position:relative }
      .orb { width:42px;height:42px;border:1px solid #7B6FF0;border-radius:14px;background:#1E2438;color:#A89FF5;cursor:pointer;display:grid;place-items:center;box-shadow:0 12px 28px rgba(0,0,0,.25);font-size:19px;transition:transform .16s,background .16s }
      .orb:hover,.hud.open .orb { background:#3D3880;transform:translateY(-1px) }.badge { position:absolute;right:-5px;top:-5px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#34D399;color:#07120e;font-size:11px;font-weight:800;display:grid;place-items:center;border:2px solid #0B0F1A }
      .panel { position:absolute;left:0;top:52px;width:310px;padding:14px;border:1px solid #363D58;border-radius:16px;background:#141826;box-shadow:0 18px 45px rgba(0,0,0,.38);opacity:0;transform:translateY(-5px);pointer-events:none;transition:.16s ease }.hud.open .panel,.hud:hover .panel { opacity:1;transform:none;pointer-events:auto }
      .eyebrow { margin:0 0 3px;color:#A89FF5;text-transform:uppercase;letter-spacing:.12em;font-weight:700;font-size:10px }.title { margin:0 0 12px;font-weight:700;font-size:14px }.task { display:flex;align-items:flex-start;gap:9px;padding:8px 3px;font-size:13px;line-height:1.35;cursor:pointer }.task input { accent-color:#7B6FF0;margin-top:2px }.task.done span { color:#8B8DB0;text-decoration:line-through }.empty { color:#8B8DB0;font-size:13px;padding:7px 0 11px }.new { display:flex;gap:7px;border-top:1px solid #2A2F47;padding-top:11px;margin-top:5px }.new input { min-width:0;flex:1;border:1px solid #363D58;border-radius:8px;background:#252B41;color:#E8E6FF;padding:8px 9px;font:inherit;font-size:12px;outline:none }.new input:focus { border-color:#7B6FF0 }.new button { border:0;border-radius:8px;background:#7B6FF0;color:white;font-weight:700;padding:0 10px;cursor:pointer }.status { color:#F87171;font-size:12px;line-height:1.4 }.settings { display:block;text-align:right;color:#A89FF5;font-size:11px;margin-top:10px;text-decoration:none }
    </style>
    <div class="hud"><button class="orb" aria-label="Open Study Agent checklist">✓</button><span class="badge">0</span><section class="panel"><p class="eyebrow">Study Agent</p><p class="title">Today's checklist</p><div class="list"></div><form class="new"><input maxlength="160" placeholder="Add a study task" /><button>Add</button></form><a class="settings" href="#">HUD settings</a></section></div>`
  document.documentElement.appendChild(host)
  const root = shadow.querySelector('.hud'), list = shadow.querySelector('.list'), badge = shadow.querySelector('.badge'), form = shadow.querySelector('form'), input = shadow.querySelector('input')
  const send = message => new Promise(resolve => chrome.runtime.sendMessage(message, resolve))
  const render = async () => {
    list.innerHTML = '<div class="empty">Loading your tasks…</div>'
    const data = await send({ type: 'getTasks' })
    if (data.error) { list.innerHTML = `<div class="status">${data.error}</div>`; return }
    if (!data.configured) { list.innerHTML = '<div class="empty">Connect your Study Agent account in HUD settings first.</div>'; return }
    const remaining = data.tasks.filter(task => !task.completed).length; badge.textContent = remaining
    list.innerHTML = data.tasks.length ? data.tasks.map(task => `<label class="task ${task.completed ? 'done' : ''}"><input type="checkbox" data-id="${task.id}" ${task.completed ? 'checked' : ''}/><span>${escapeHtml(task.title)}</span></label>`).join('') : '<div class="empty">No tasks yet. Add one below.</div>'
    list.querySelectorAll('input').forEach(box => box.addEventListener('change', async event => { await send({ type: 'toggleTask', taskId: event.target.dataset.id, completed: event.target.checked }); render() }))
  }
  function escapeHtml(value) { const div = document.createElement('div'); div.textContent = value; return div.innerHTML }
  shadow.querySelector('.orb').addEventListener('click', () => { root.classList.toggle('open'); if (root.classList.contains('open')) render() })
  root.addEventListener('mouseenter', render)
  form.addEventListener('submit', async event => { event.preventDefault(); const title = input.value.trim(); if (!title) return; const result = await send({ type: 'createTask', title }); if (result.error) { list.innerHTML = `<div class="status">${result.error}</div>`; return } input.value = ''; render() })
  shadow.querySelector('.settings').addEventListener('click', event => { event.preventDefault(); chrome.runtime.sendMessage({ type: 'openOptions' }) })
  render()
})()
