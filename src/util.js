// upload.js
import {t} from './i18n';

const MAX_SIZE = 20 * 1024 * 1024; // 20MB
const SHARE_DB_NAME = 'photo-anteater';
const SHARE_DB_VERSION = 1;
const SHARE_STORE_NAME = 'sharedUploads';
const SHARE_QUEUE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function openShareDatabase() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(SHARE_DB_NAME, SHARE_DB_VERSION);

        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(SHARE_STORE_NAME)) {
                db.createObjectStore(SHARE_STORE_NAME, {keyPath: 'id'});
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error(t('error.localStorageOpen')));
    });
}

function runShareTransaction(mode, operation) {
    return openShareDatabase().then(db => new Promise((resolve, reject) => {
        const transaction = db.transaction(SHARE_STORE_NAME, mode);
        const store = transaction.objectStore(SHARE_STORE_NAME);
        let result;
        let operationError;

        transaction.oncomplete = () => {
            db.close();
            resolve(result);
        };
        transaction.onerror = () => {
            db.close();
            reject(operationError || transaction.error || new Error(t('error.localStorageFailed')));
        };
        transaction.onabort = () => {
            db.close();
            reject(operationError || transaction.error || new Error(t('error.localStorageInterrupted')));
        };

        try {
            result = operation(store, transaction, value => { result = value; });
        } catch (error) {
            operationError = error;
            transaction.abort();
        }
    }));
}

function makeShareUploadId() {
    if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

export function storeSharedFiles(files) {
    const id = makeShareUploadId();
    const now = Date.now();
    const entries = Array.from(files, file => ({
        blob: file,
        name: file.name || 'shared-image',
        type: file.type || 'application/octet-stream',
        lastModified: file.lastModified || now,
        size: file.size
    }));

    if (entries.length === 0) return Promise.reject(new Error(t('error.noSharedImages')));

    return runShareTransaction('readwrite', (store, transaction) => {
        const cursorRequest = store.openCursor();
        cursorRequest.onsuccess = () => {
            const cursor = cursorRequest.result;
            if (!cursor) {
                store.put({id, createdAt: now, files: entries, results: entries.map(() => null)});
                return;
            }
            if (now - cursor.value.createdAt > SHARE_QUEUE_MAX_AGE) cursor.delete();
            cursor.continue();
        };
        cursorRequest.onerror = () => transaction.abort();
        return id;
    });
}

export function getSharedUpload(id) {
    return runShareTransaction('readonly', (store, _transaction, setResult) => {
        const request = store.get(id);
        request.onsuccess = () => setResult(request.result || null);
        return null;
    });
}

export function cleanupExpiredSharedUploads() {
    const cutoff = Date.now() - SHARE_QUEUE_MAX_AGE;
    return runShareTransaction('readwrite', (store, transaction) => {
        const request = store.openCursor();
        request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            if (cursor.value.createdAt < cutoff) cursor.delete();
            cursor.continue();
        };
        request.onerror = () => transaction.abort();
    });
}

export function setSharedFileResult(id, index, result) {
    return runShareTransaction('readwrite', (store, transaction) => {
        const request = store.get(id);
        request.onsuccess = () => {
            const record = request.result;
            if (!record || index < 0 || index >= record.files.length) {
                transaction.abort();
                return;
            }
            record.results[index] = result;
            store.put(record);
        };
        request.onerror = () => transaction.abort();
    });
}

export function deleteSharedUpload(id) {
    return runShareTransaction('readwrite', store => store.delete(id));
}

export function makeFileFromSharedEntry(entry) {
    return new File([entry.blob], entry.name, {
        type: entry.type,
        lastModified: entry.lastModified
    });
}

// Upload a single file, reporting progress via onProgress callback (0..100).
// Returns a Promise that resolves with the fetch/XHR result or rejects on error.
export function uploadFile(file, { url = 'upload.php', onProgress } = {}) {
    return new Promise((resolve, reject) => {
        // Warn for large files but continue (or you can reject to skip)
        if (file.size > MAX_SIZE) {
            const err = new Error(t('error.fileTooLarge', {
                file: file.name,
                size: Math.round(file.size / 1024 / 1024)
            }));
            reject(err)
            return
        }

        const xhr = new XMLHttpRequest();
        xhr.open('POST', url, true);

        xhr.upload.onprogress = evt => {
            if (!evt.lengthComputable) return;
            const percent = Math.round((evt.loaded / evt.total) * 100);
            if (typeof onProgress === 'function') onProgress(percent, evt.loaded, evt.total);
        };

        xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve(xhr);
            } else {
                const err = new Error(t('error.uploadFailed', {status: xhr.status}));
                err.xhr = xhr;
                reject(err);
            }
        };

        xhr.onerror = () => reject(new Error(t('error.network')));
        xhr.onabort = () => reject(new Error(t('error.uploadAborted')));

        const fd = new FormData();
        fd.append('images[]', file, file.name);
        xhr.send(fd);
    });
}

// Upload files sequentially, giving per-file progress and overall progress.
// options:
// - onFileStart(index, file)
// - onFileProgress(index, file, percent, loaded, total)
// - onFileComplete(index, file, result)
// - onFileError(index, file, error)
// - onAllComplete(results)
export async function uploadFilesSequential(files, options = {}) {
    const results = [];
    const totalBytes = Array.from(files).reduce((s, f) => s + f.size, 0);
    let uploadedBytes = 0;

    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        if (typeof options.onFileStart === 'function') options.onFileStart(i, file);

        let res;
        try {
            res = await uploadFile(file, {
                url: options.url || 'upload.php',
                onProgress: (percent, loaded, total) => {
                    // per-file progress
                    if (typeof options.onFileProgress === 'function') {
                        options.onFileProgress(i, file, percent, loaded, total);
                    }
                    // overall progress: combine uploadedBytes (finished files) + current loaded
                    const overallLoaded = uploadedBytes + loaded;
                    const overallPercent = totalBytes ? Math.round((overallLoaded / totalBytes) * 100) : 0;
                    if (typeof options.onOverallProgress === 'function') {
                        options.onOverallProgress(overallPercent, overallLoaded, totalBytes);
                    }
                }
            });

        } catch (err) {
            if (typeof options.onFileError === 'function') await options.onFileError(i, file, err);
            results.push({ file, success: false, error: err });
            // Decide: continue with next file or abort on first error. We'll continue.
            continue;
        }

        // Persist a successful result before moving on, so a page reload won't re-upload it.
        uploadedBytes += file.size;
        if (typeof options.onFileComplete === 'function') await options.onFileComplete(i, file, res);
        results.push({ file, success: true, response: res });
    }

    if (typeof options.onAllComplete === 'function') await options.onAllComplete(results);
    return results;
}
