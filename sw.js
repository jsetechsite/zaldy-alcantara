/* ==============================================================
   Zaldy Alcantara — Life Beyond the Horizon
   Service worker: app-shell precache + runtime caching

   Bump CACHE_VERSION whenever css/js/json change so old
   caches are dropped and fresh files are fetched.
   ============================================================== */

const CACHE_VERSION = 'v1'

const SHELL_CACHE  = `zaldy-shell-${CACHE_VERSION}`
const ASSET_CACHE  = `zaldy-assets-${CACHE_VERSION}`
const IMAGE_CACHE  = `zaldy-images-${CACHE_VERSION}`
const VENDOR_CACHE = `zaldy-vendor-${CACHE_VERSION}`

const RUNTIME_LIMIT = 80

// Same-origin files required for the page to work offline.
const PRECACHE_SHELL = [
  './',
  './index.html',
  './css/main.css',
  './js/main.js',
  './data/zaldy.json'
]

// Local photographs referenced by data/zaldy.json and index.html.
// Add new photos here when the archive grows.
const PRECACHE_PHOTOS = [
  './photos/716551303_27293589786932879_1435707416584364602_n.jpg',
  './photos/817903881_28604378362520675_7351367997867084520_n.jpg',
  './photos/515505168_24124663117158911_5639363287019671953_n.jpg',
  './photos/746878561_27740080472283806_299173393005546396_n.jpg',
  './photos/877579501_29174735032151669_5132274467219778395_n.jpg',
  './photos/670928886_26637024319256099_8720558193631898750_n.jpg',
  './photos/515493394_24126046443687245_8367207976009883689_n.jpg',
  './photos/515070993_24119279974363892_8467683792042322251_n.jpg',
  './photos/558394374_24879773384981210_6396306056121073541_n.jpg',
  './photos/539219306_24551354341156451_1866528938177054281_n.jpg',
  './photos/515938111_24126046377020585_2858962369026434612_n.jpg'
]

/* ------------------------------------------------------------
   Lifecycle
   ------------------------------------------------------------ */

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const shell = await caches.open(SHELL_CACHE)
    const photos = await caches.open(ASSET_CACHE)

    // Cache entries one by one so a single missing file cannot abort install.
    await Promise.all([
      ...PRECACHE_SHELL.map(async url => {
        try {
          await shell.add(new Request(url, { cache: 'reload' }))
        } catch (err) {
          console.warn('[sw] precache skipped:', url, err)
        }
      }),
      ...PRECACHE_PHOTOS.map(async url => {
        try {
          await photos.add(new Request(url, { cache: 'reload' }))
        } catch (err) {
          console.warn('[sw] precache skipped:', url, err)
        }
      })
    ])

    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = new Set([SHELL_CACHE, ASSET_CACHE, IMAGE_CACHE, VENDOR_CACHE])
    const keys = await caches.keys()
    await Promise.all(
      keys.filter(key => !keep.has(key)).map(key => caches.delete(key))
    )
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => {
  if(event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

/* ------------------------------------------------------------
   Fetch routing
   ------------------------------------------------------------ */

self.addEventListener('fetch', event => {
  const request = event.request

  if(request.method !== 'GET') return
  if(request.headers.has('range')) return

  const url = new URL(request.url)
  if(!url.protocol.startsWith('http')) return

  // Page navigations: fresh HTML when online, cached shell when offline.
  if(request.mode === 'navigate'){
    event.respondWith(networkFirst(request, SHELL_CACHE, './index.html'))
    return
  }

  const sameOrigin = url.origin === self.location.origin

  if(sameOrigin){
    if(/\/photos\//.test(url.pathname) || /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(url.pathname)){
      event.respondWith(cacheFirst(request, IMAGE_CACHE, RUNTIME_LIMIT))
    } else if(/\.(css|js|json)$/i.test(url.pathname)){
      // Fresh files when online, cached copies when offline.
      event.respondWith(networkFirst(request, ASSET_CACHE))
    }
    return
  }

  // Third-party images, fonts, and CDN scripts.
  const cacheableHost = /(^|\.)(unsplash\.com|gstatic\.com|googleapis\.com|jsdelivr\.net)$/i.test(url.hostname)
  const cacheableType = ['image', 'font', 'style', 'script'].includes(request.destination)

  if(cacheableHost || cacheableType){
    event.respondWith(cacheFirst(request, VENDOR_CACHE, RUNTIME_LIMIT))
  }
})

/* ------------------------------------------------------------
   Strategies
   ------------------------------------------------------------ */

async function networkFirst(request, cacheName, fallbackUrl){
  const cache = await caches.open(cacheName)
  try {
    const response = await fetch(request)
    if(response && response.ok) await cache.put(request, response.clone())
    return response
  } catch (err) {
    const cached = await cache.match(request)
    if(cached) return cached

    if(fallbackUrl){
      const shell = await caches.open(SHELL_CACHE)
      const fallback = await shell.match(fallbackUrl)
      if(fallback) return fallback
    }
    throw err
  }
}

async function cacheFirst(request, cacheName, maxEntries){
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request)
  if(cached) return cached

  const response = await fetch(request)
  const storable = response && (response.ok || response.type === 'opaque')

  if(storable){
    await cache.put(request, response.clone())
    if(maxEntries) trimCache(cacheName, maxEntries)
  }
  return response
}

/* Keep runtime caches bounded (oldest entries are dropped first). */
async function trimCache(cacheName, maxEntries){
  const cache = await caches.open(cacheName)
  const keys = await cache.keys()
  if(keys.length <= maxEntries) return

  const excess = keys.length - maxEntries
  await Promise.all(keys.slice(0, excess).map(key => cache.delete(key)))
}
