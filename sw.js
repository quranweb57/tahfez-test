/* يخدّم التطبيق من الذاكرة عند انقطاع الشبكة بعد أول زيارة.
   ملفات التطبيق تحمل بصمة في اسمها، فالتخزين المؤقت الآمن لها؛ وصفحة البداية تُجلب من الشبكة أولًا. */
const CACHE = 'manhaj-2026-12-10-r3';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './splash.jpg'];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => undefined));
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
        await self.clients.claim();
    })());
});

function isPage(request, url) {
    return request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
}

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return; // التلاوات والصور من مواقع أخرى تبقى على الشبكة

    if (isPage(request, url)) {
        event.respondWith((async () => {
            try {
                const fresh = await fetch(request);
                const cache = await caches.open(CACHE);
                cache.put(request, fresh.clone());
                return fresh;
            } catch (e) {
                const cache = await caches.open(CACHE);
                return (await cache.match(request)) || (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
            }
        })());
        return;
    }

    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response && response.ok && response.type === 'basic') cache.put(request, response.clone());
        return response;
    })());
});
