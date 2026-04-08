import {uploadFilesSequential} from "./util";

self.addEventListener('install', (event) => {
    console.log('Service Worker: Installed');
});

self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activated');
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    console.log('Service Worker: Fetching '+ url.pathname);

    if (event.request.method === 'POST' && (url.pathname === '/upload_share' || url.pathname.endsWith("/upload_share"))) { //TODO check what pathname is actually passed here and remove one check
        console.log("Starting upload from share")
        event.respondWith((async () => {
            const formData = await event.request.formData();
            const mediaFiles = formData.getAll('media');
            let results = await uploadFilesSequential(mediaFiles);
            const successCount = results.filter(r => r.success).length;
            const failCount = results.length - successCount;

            const redirectUrl = new URL('index.html', self.location); // base is the service worker scope
            redirectUrl.searchParams.set('upload_complete', 'true');
            return Response.redirect(redirectUrl.toString(), 303);
        })());
    }
    else{
        event.respondWith(fetch(event.request));
    }
});
