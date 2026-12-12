/* يخدّم التطبيق من الذاكرة عند انقطاع الشبكة بعد أول زيارة.
   ملفات التطبيق تحمل بصمة في اسمها، فالتخزين المؤقت الآمن لها؛ وصفحة البداية تُجلب من الشبكة أولًا. */
const CACHE = 'manhaj-pro-857394dd0d556965';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './splash.jpg', './favicon.svg', './assets/index-857394dd.js', './assets/index-C5MwgRRE.css', './assets/enhance-0d556965.css', './assets/enhance-0d556965.js', './assets/amiriquran-400-wRcqfVJx.woff2', './assets/plexarabic-400-CyU-ddYS.woff2', './assets/plexarabic-500-C4MQITzh.woff2', './assets/plexarabic-600-0pRdybE_.woff2', './privacy.html'];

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

// إشعارات الهاتف: تصل والتطبيق مغلق. العنوان والنص يأتيان من الخادم جاهزين،
// والوسم (tag) واحد لكل صلاة ونوعها فلا يظهر الإشعار مرتين.
self.addEventListener('push', (event) => {
    let data = { title: 'منهاج – طريقك إلى الجنة', body: '', tag: 'manhaj', url: './' };
    try {
        if (event.data) data = { ...data, ...event.data.json() };
    } catch (e) {
        /* نص عادي أو لا شيء */
    }
    event.waitUntil(self.registration.showNotification(data.title, {
        body: data.body,
        tag: data.tag,
        icon: './icon-192.png',
        badge: './icon-192.png',
        dir: 'rtl',
        lang: 'ar',
        data: { url: data.url || './' },
    }));
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    const url = (event.notification.data && event.notification.data.url) || './';
    event.waitUntil((async () => {
        const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const c of all) {
            if (c.url.includes(self.registration.scope)) {
                await c.focus();
                return;
            }
        }
        await self.clients.openWindow(url);
    })());
});
