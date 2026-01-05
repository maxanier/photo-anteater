self.addEventListener('install', (event) => {
    console.log('Service Worker: Installed');
});

self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activated');
});

self.addEventListener('fetch', (event) => {
    console.log('Service Worker: Fetching');
    if (event.request.method === 'POST' && event.request.url.pathname === 'upload') {
        event.respondWith((async () => {
            const formData = await event.request.formData();
            const mediaFiles = formData.getAll('media');
            await upload_files(mediaFiles)
            return Response.redirect("", 303);
        })());
    }
    else{
        event.respondWith(fetch(event.request));
    }
});
