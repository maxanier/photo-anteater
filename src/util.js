// upload.js

const MAX_SIZE = 20 * 1024 * 1024; // 20MB

// Upload a single file, reporting progress via onProgress callback (0..100).
// Returns a Promise that resolves with the fetch/XHR result or rejects on error.
export function uploadFile(file, { url = 'upload.php', onProgress } = {}) {
    return new Promise((resolve, reject) => {
        // Warn for large files but continue (or you can reject to skip)
        if (file.size > MAX_SIZE) {
            const err = new Error(`File "${file.name}" is larger than 20MB (${Math.round(file.size/1024/1024)} MB)`);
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
                const err = new Error(`Upload failed: ${xhr.status}`);
                err.xhr = xhr;
                reject(err);
            }
        };

        xhr.onerror = () => reject(new Error('Network error during upload'));
        xhr.onabort = () => reject(new Error('Upload aborted'));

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

        try {
            const res = await uploadFile(file, {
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

            // after success, increment uploadedBytes by file.size
            uploadedBytes += file.size;

            if (typeof options.onFileComplete === 'function') options.onFileComplete(i, file, res);
            results.push({ file, success: true, response: res });
        } catch (err) {
            if (typeof options.onFileError === 'function') options.onFileError(i, file, err);
            results.push({ file, success: false, error: err });
            // Decide: continue with next file or abort on first error. We'll continue.
        }
    }

    if (typeof options.onAllComplete === 'function') options.onAllComplete(results);
    return results;
}
