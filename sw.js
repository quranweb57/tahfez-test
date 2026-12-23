/* يخدّم التطبيق من الذاكرة عند انقطاع الشبكة بعد أول زيارة.
   ملفات التطبيق تحمل بصمة في اسمها، فالتخزين المؤقت الآمن لها؛ وصفحة البداية تُجلب من الشبكة أولًا. */
const CACHE = 'manhaj-2026-12-23-r10';
/* ملفات ثابتة الاسم فقط. ملفات assets تحمل بصمة في اسمها وتتغير مع كل بناء،
   فوضعها هنا كان يُفشل التخزين كله ويترك التطبيق بلا عمل دون شبكة. */
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './splash.jpg', './favicon.svg', './privacy.html'];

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
                /* no-store: صفحة البداية لا تُؤخذ من كاش HTTP، وإلا ظل الجهاز على index قديم
                   يشير إلى حزمة رُفعت وحُذفت، فتظهر صفحة بيضاء لا تُصلَح بإعادة الفتح. */
                const fresh = await fetch(request, { cache: 'no-store' });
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
        /* الشبكة أولًا: عشان أي بناء جديد يوصل للجهاز فورًا. الكاش بديل بس لما النت يقطع.
           ده اللي كان بيخلّي جهاز المستخدم يفضل على حزمة قديمة بعد النشر. */
        const cache = await caches.open(CACHE);
        try {
            const fresh = await fetch(request);
            if (fresh && fresh.ok && fresh.type === 'basic') cache.put(request, fresh.clone());
            return fresh;
        } catch (e) {
            const hit = await cache.match(request);
            if (hit) return hit;
            return Response.error();
        }
    })());
});

// إشعارات الهاتف: تصل والتطبيق مغلق. العنوان والنص يأتيان من الخادم جاهزين،
// والوسم (tag) واحد لكل صلاة ونوعها فلا يظهر الإشعار مرتين.
self.addEventListener('push', (event) => {
    let data = { title: 'منهاج – حياة المسلم', body: '', tag: 'manhaj', url: './' };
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
