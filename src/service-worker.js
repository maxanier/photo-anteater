import {storeSharedFiles} from "./util";

async function redirectToApp(params = {}) {
    const redirectUrl = new URL('index.html', self.registration.scope);
    Object.entries(params).forEach(([key, value]) => redirectUrl.searchParams.set(key, value));
    return Response.redirect(redirectUrl.toString(), 303);
}

async function receiveSharedFiles(request) {
    try {
        const formData = await request.formData();
        const mediaFiles = formData.getAll('media').filter(value =>
            value && typeof value !== 'string' && typeof value.size === 'number'
        );

        if (mediaFiles.length === 0) {
            return redirectToApp({share_error: 'no_images'});
        }

        const id = await storeSharedFiles(mediaFiles);
        return redirectToApp({share_upload_id: id});
    } catch (error) {
        console.error('Could not queue shared images:', error);
        return redirectToApp({share_error: 'storage'});
    }
}

self.addEventListener('install', (event) => {
    console.log('Service Worker: Installed');
});

self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activated');
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    console.log('Service Worker: Fetching '+ url.pathname);

    if (event.request.method === 'POST' && url.pathname.endsWith('/upload_share')) {
        console.log('Queueing images shared to the PWA');
        event.respondWith(receiveSharedFiles(event.request));
    }
    else{
        event.respondWith(fetch(event.request));
    }
});
