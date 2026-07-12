const apiUrl = document.querySelector('#apiUrl'), userId = document.querySelector('#userId'), saved = document.querySelector('#saved')
chrome.storage.sync.get({ apiUrl: 'http://localhost:3000', userId: '' }).then(data => { apiUrl.value = data.apiUrl; userId.value = data.userId })
document.querySelector('#save').addEventListener('click', async () => { await chrome.storage.sync.set({ apiUrl: apiUrl.value.trim().replace(/\/$/, ''), userId: userId.value.trim() }); saved.textContent = 'Saved'; setTimeout(() => { saved.textContent = '' }, 1500) })
