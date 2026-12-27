import {
    deleteSharedUpload,
    getSharedUpload,
    makeFileFromSharedEntry,
    setSharedFileResult,
    uploadFilesSequential
} from './util';

const uploadButton = document.getElementById('uploadButton');
const fileInput = document.getElementById('fileInput');
const messageElement = document.getElementById('message');
const buttonTextElement = document.getElementById('buttonText');
const progressElement = document.getElementById('uploadProgress');
const shareActionsElement = document.getElementById('shareActions');
const retryShareButton = document.getElementById('retryShareButton');
const discardShareButton = document.getElementById('discardShareButton');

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

function setShareActionsVisible(visible) {
    shareActionsElement.hidden = !visible;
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
    setShareActionsVisible(false);
    setMessage('');
    showUploadProgress(0);

    try {
        const results = await uploadFilesSequential(files, {
            onFileStart: (index, file) => {
                buttonTextElement.textContent = `Uploading ${index + 1} of ${totalFiles} photos`;
                setMessage(`Uploading ${file.name}…`);
            },
            onFileProgress: (index, file, percent) => {
                console.log(`File ${index} ${file.name}: ${percent}%`);
            },
            onOverallProgress: percent => {
                showUploadProgress(percent);
                setMessage(`Uploading photos: ${percent}%`);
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
                await deleteSharedUpload(shareUploadId);
                clearShareQuery();
                showUploadProgress(100);
                buttonTextElement.textContent = 'Upload Images';
                setMessage(`Successfully uploaded ${completedCount} photos. You can close the app.`, 'green');
            } else if (record) {
                buttonTextElement.textContent = 'Upload Images';
                setMessage(`Uploaded ${completedCount} of ${record.files.length} photos. ${failedCount} failed.`, '#a15c00');
                if (warnings.length) setMessage(`${messageElement.textContent}\n${warnings.join('\n')}`, '#a15c00');
                setShareActionsVisible(true);
            } else {
                buttonTextElement.textContent = 'Upload Images';
                setMessage('The shared upload could not be found. Please share the images again.', 'red');
            }
        } else {
            buttonTextElement.textContent = 'Upload Images';
            if (failCount === 0) {
                showUploadProgress(100);
                setMessage(`Successfully uploaded ${successCount} photos.`, 'green');
            } else {
                setMessage(`Failed to upload ${failCount} photos.\n${warnings.join('\n')}`, 'red');
            }
        }

        return results;
    } catch (error) {
        console.error('Upload flow failed:', error);
        buttonTextElement.textContent = 'Upload Images';
        setMessage(`Upload could not finish: ${error.message || error}`, 'red');
        if (shareUploadId) setShareActionsVisible(true);
        return [];
    } finally {
        uploadButton.disabled = false;
    }
}

async function processSharedUpload(id) {
    setShareActionsVisible(false);
    buttonTextElement.textContent = 'Preparing shared photos…';
    setMessage('Preparing shared photos…');

    try {
        const record = await getSharedUpload(id);
        if (!record) {
            clearShareQuery();
            buttonTextElement.textContent = 'Upload Images';
            setMessage('The shared photos were not found on this device. Please share them again.', 'red');
            return;
        }

        const pending = record.files
            .map((entry, index) => ({entry, index}))
            .filter(({index}) => !record.results[index]?.success);

        if (pending.length === 0) {
            await deleteSharedUpload(id);
            clearShareQuery();
            buttonTextElement.textContent = 'Upload Images';
            showUploadProgress(100);
            setMessage(`Successfully uploaded ${record.files.length} photos. You can close the app.`, 'green');
            return;
        }

        const files = pending.map(({entry}) => makeFileFromSharedEntry(entry));
        await uploadFiles(files, {
            shareUploadId: id,
            fileIndices: pending.map(({index}) => index)
        });
    } catch (error) {
        console.error('Could not load shared photos:', error);
        buttonTextElement.textContent = 'Upload Images';
        setMessage(`Could not load the shared photos: ${error.message || error}`, 'red');
        setShareActionsVisible(true);
    }
}

// Clicking upload button opens file input.
uploadButton.addEventListener('click', () => fileInput.click());

// Regular uploads run in the page, where XMLHttpRequest can report byte progress.
fileInput.addEventListener('change', async event => {
    const files = Array.from(event.target.files || []);
    fileInput.value = '';

    if (files.length === 0) {
        setMessage('Please select at least one image.');
        return;
    }

    await uploadFiles(files);
});

retryShareButton.addEventListener('click', () => {
    const id = new URLSearchParams(window.location.search).get('share_upload_id');
    if (id) processSharedUpload(id);
});

discardShareButton.addEventListener('click', async () => {
    const id = new URLSearchParams(window.location.search).get('share_upload_id');
    if (id) await deleteSharedUpload(id);
    clearShareQuery();
    setShareActionsVisible(false);
    buttonTextElement.textContent = 'Upload Images';
    setMessage('The remaining shared photos were discarded.');
});

// A share-target POST is queued by the service worker before this page is opened.
const pageParams = new URLSearchParams(window.location.search);
const shareUploadId = pageParams.get('share_upload_id');
const shareError = pageParams.get('share_error');

if (shareUploadId) {
    processSharedUpload(shareUploadId);
} else if (shareError === 'no_images') {
    clearShareQuery();
    setMessage('No images were received from the share action.', 'red');
} else if (shareError) {
    clearShareQuery();
    setMessage('The shared images could not be saved on this device. Check available storage and try again.', 'red');
}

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
