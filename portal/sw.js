// Lets the app open quickly and show its shell offline. It never stores anyone's data:
// only this site's own code files are kept, and requests to the database pass straight through.
const C = 'shell-2', HOME = new URL(self.registration.scope).pathname
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HOME)) return
  const keep = r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request.mode === 'navigate' ? HOME : e.request, k)) } return r }
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request).then(keep).catch(() => caches.match(HOME)))
  else if (u.pathname.startsWith(HOME + 'assets/')) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(keep)))
})
