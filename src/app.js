import {
    cleanupExpiredSharedUploads,
    deleteSharedUpload,
    getSharedUpload,
    makeFileFromSharedEntry,
    setSharedFileResult,
    uploadFilesSequential
} from './util';
import {applyTranslations, t} from './i18n';

applyTranslations();

const uploadButton = document.getElementById('uploadButton');
const fileInput = document.getElementById('fileInput');
const messageElement = document.getElementById('message');
const buttonTextElement = document.getElementById('buttonText');
const progressElement = document.getElementById('uploadProgress');
const shareActionsElement = document.getElementById('shareActions');
const retryShareButton = document.getElementById('retryShareButton');
const discardShareButton = document.getElementById('discardShareButton');
const shareToAppButton = document.getElementById('shareToAppButton');
const closeAppButton = document.getElementById('closeAppButton');

let activeShareUploadId = null;
let shareableFiles = [];

function setMessage(text, color = '') {
    messageElement.textContent = text;
    messageElement.style.color = color;
}

function clearShareQuery() {
    const url = new URL(window.location.href);
    url.searchParams.delete('share_upload_id');
    url.searchParams.delete('share_error');
    window.history.replaceState({}, '', url);
}

function hideShareActions() {
    shareActionsElement.hidden = true;
    retryShareButton.hidden = true;
    discardShareButton.hidden = true;
    shareToAppButton.hidden = true;
    closeAppButton.hidden = true;
}

function showRetryActions() {
    shareActionsElement.hidden = false;
    retryShareButton.hidden = false;
    discardShareButton.hidden = false;
    shareToAppButton.hidden = true;
    closeAppButton.hidden = true;
}

function canShareFiles(files) {
    if (!navigator.share || !navigator.canShare) return false;
    try {
        return navigator.canShare({files});
    } catch (_error) {
        return false;
    }
}

function showShareReady(id, record) {
    activeShareUploadId = id;
    shareableFiles = record.files.map(makeFileFromSharedEntry);
    const fileSharingSupported = canShareFiles(shareableFiles);

    shareActionsElement.hidden = false;
    retryShareButton.hidden = true;
    discardShareButton.hidden = true;
    shareToAppButton.hidden = !fileSharingSupported;
    closeAppButton.hidden = false;
    buttonTextElement.textContent = t('upload.button');
    showUploadProgress(100);
    setMessage(t('upload.sharedSuccess', {
        count: shareableFiles.length,
        photos: t(shareableFiles.length === 1 ? 'common.photo' : 'common.photos')
    }), 'green');

    if (!fileSharingSupported) {
        setMessage(t('upload.sharedSuccessUnsupported'), '#555');
    }
}

function showUploadProgress(percent) {
    progressElement.hidden = false;
    progressElement.value = percent;
    progressElement.setAttribute('aria-valuenow', String(percent));
}

async function uploadFiles(files, {shareUploadId = null, fileIndices = []} = {}) {
    const warnings = [];
    const totalFiles = files.length;
    uploadButton.disabled = true;
    hideShareActions();
    setMessage('');
    showUploadProgress(0);

    try {
        const results = await uploadFilesSequential(files, {
            onFileStart: (index, file) => {
                buttonTextElement.textContent = t('upload.fileProgress', {current: index + 1, total: totalFiles});
                setMessage(t('upload.fileStatus', {file: file.name}));
            },
            onFileProgress: (index, file, percent) => {
                console.log(`File ${index} ${file.name}: ${percent}%`);
            },
            onOverallProgress: percent => {
                showUploadProgress(percent);
                setMessage(t('upload.progress', {percent}));
            },
            onFileComplete: async (index, file, xhr) => {
                console.log('Uploaded', file.name, xhr.status);
                if (shareUploadId) {
                    await setSharedFileResult(shareUploadId, fileIndices[index], {success: true});
                }
            },
            onFileError: async (index, file, error) => {
                console.error('Error', file.name, error);
                warnings.push(`Failed to upload ${file.name}: ${error.message || error}`);
                if (shareUploadId) {
                    await setSharedFileResult(shareUploadId, fileIndices[index], {
                        success: false,
                        error: error.message || String(error)
                    });
                }
            }
        });

        const successCount = results.filter(result => result.success).length;
        const failCount = results.length - successCount;

        if (shareUploadId) {
            const record = await getSharedUpload(shareUploadId);
            const completedCount = record?.results.filter(result => result?.success).length || 0;
            const failedCount = record ? record.files.length - completedCount : failCount;

            if (record && failedCount === 0) {
                showShareReady(shareUploadId, record);
            } else if (record) {
                buttonTextElement.textContent = t('upload.button');
                setMessage(t('upload.partial', {
                    completed: completedCount,
                    total: record.files.length,
                    failed: failedCount
                }), '#a15c00');
                if (warnings.length) setMessage(`${messageElement.textContent}\n${warnings.join('\n')}`, '#a15c00');
                showRetryActions();
            } else {
                buttonTextElement.textContent = t('upload.button');
                setMessage(t('upload.missingShare'), 'red');
            }
        } else {
            buttonTextElement.textContent = t('upload.button');
            if (failCount === 0) {
                showUploadProgress(100);
                setMessage(t(successCount === 1 ? 'upload.successSingle' : 'upload.successMultiple', {count: successCount}), 'green');
            } else {
                const failureMessage = t(failCount === 1 ? 'upload.failedSingle' : 'upload.failedMultiple', {count: failCount});
                setMessage(`${failureMessage}\n${warnings.join('\n')}`, 'red');
            }
        }

        return results;
    } catch (error) {
        console.error('Upload flow failed:', error);
        buttonTextElement.textContent = t('upload.button');
        setMessage(t('upload.couldNotFinish', {error: error.message || error}), 'red');
        if (shareUploadId) showRetryActions();
        return [];
    } finally {
        uploadButton.disabled = false;
    }
}

async function processSharedUpload(id) {
    activeShareUploadId = id;
    hideShareActions();
    buttonTextElement.textContent = t('upload.preparing');
    setMessage(t('upload.preparing'));

    try {
        const record = await getSharedUpload(id);
        if (!record) {
            clearShareQuery();
            activeShareUploadId = null;
            buttonTextElement.textContent = t('upload.button');
            setMessage(t('upload.notFoundOnDevice'), 'red');
            return;
        }

        const pending = record.files
            .map((entry, index) => ({entry, index}))
            .filter(({index}) => !record.results[index]?.success);

        if (pending.length === 0) {
            showShareReady(id, record);
            return;
        }

        const files = pending.map(({entry}) => makeFileFromSharedEntry(entry));
        await uploadFiles(files, {
            shareUploadId: id,
            fileIndices: pending.map(({index}) => index)
        });
    } catch (error) {
        console.error('Could not load shared photos:', error);
        buttonTextElement.textContent = t('upload.button');
        setMessage(t('upload.couldNotLoad', {error: error.message || error}), 'red');
        showRetryActions();
    }
}

// Clicking upload button opens file input.
uploadButton.addEventListener('click', () => fileInput.click());

// Regular uploads run in the page, where XMLHttpRequest can report byte progress.
fileInput.addEventListener('change', async event => {
    const files = Array.from(event.target.files || []);
    fileInput.value = '';

    if (files.length === 0) {
        setMessage(t('upload.selectImage'));
        return;
    }

    await uploadFiles(files);
});

retryShareButton.addEventListener('click', () => {
    const id = activeShareUploadId || new URLSearchParams(window.location.search).get('share_upload_id');
    if (id) processSharedUpload(id);
});

discardShareButton.addEventListener('click', async () => {
    const id = activeShareUploadId || new URLSearchParams(window.location.search).get('share_upload_id');
    if (id) await deleteSharedUpload(id);
    clearShareQuery();
    activeShareUploadId = null;
    shareableFiles = [];
    hideShareActions();
    buttonTextElement.textContent = t('upload.button');
    setMessage(t('upload.discarded'));
});

// Web Share requires a user gesture, so invoke it directly from this button's click handler.
shareToAppButton.addEventListener('click', () => {
    if (!shareableFiles.length || !canShareFiles(shareableFiles)) {
        setMessage(t('upload.cannotShare'), 'red');
        return;
    }

    try {
        const sharePromise = navigator.share({
            files: shareableFiles,
            title: 'Photos'
        });
        sharePromise.then(() => {
            setMessage(t('upload.sharedWithApp'), 'green');
        }).catch(error => {
            if (error.name === 'AbortError') {
                setMessage(t('upload.shareCancelled'), '#555');
            } else {
                setMessage(t('upload.couldNotShare', {error: error.message || error}), 'red');
            }
        });
    } catch (error) {
        setMessage(t('upload.couldNotShare', {error: error.message || error}), 'red');
    }
});

closeAppButton.addEventListener('click', async () => {
    const id = activeShareUploadId || new URLSearchParams(window.location.search).get('share_upload_id');
    try {
        if (id) await deleteSharedUpload(id);
    } catch (error) {
        setMessage(t('upload.clearFailed', {error: error.message || error}), 'red');
        return;
    }

    clearShareQuery();
    activeShareUploadId = null;
    shareableFiles = [];
    hideShareActions();
    setMessage(t('upload.localCopiesCleared'), 'green');
    try {
        window.close();
    } catch (_error) {
        // Closing an installed PWA may be blocked by the browser.
    }
    window.setTimeout(() => {
        if (!window.closed) setMessage(t('upload.closeUnavailable'), '#555');
    }, 150);
});

// A share-target POST is queued by the service worker before this page is opened.
const pageParams = new URLSearchParams(window.location.search);
const shareUploadId = pageParams.get('share_upload_id');
const shareError = pageParams.get('share_error');

cleanupExpiredSharedUploads().catch(error => {
    console.warn('Could not clean up expired local share data:', error);
}).finally(() => {
    if (shareUploadId) {
        processSharedUpload(shareUploadId);
    } else if (shareError === 'no_images') {
        clearShareQuery();
        setMessage(t('upload.noImagesReceived'), 'red');
    } else if (shareError) {
        clearShareQuery();
        setMessage(t('upload.shareStorageFailed'), 'red');
    }
});

// Service worker registration.
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(new URL('service-worker.js', import.meta.url), {type: 'module'})
            .then(registration => {
                console.log('Service Worker registered with scope:', registration.scope);
            })
            .catch(error => {
                console.error('Service Worker registration failed:', error);
            });
    });

    window.addEventListener('appinstalled', () => {
        console.log('PWA was installed');
    });
}
