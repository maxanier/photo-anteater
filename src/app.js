import {uploadFilesSequential} from "./util";

document.getElementById('uploadButton').addEventListener('click', () => {
    document.getElementById('fileInput').click();
});

document.getElementById('fileInput').addEventListener('change', async (event) => {
    const files = event.target.files;
    const messageElement = document.getElementById('message');
    const buttonTextElement = document.getElementById('buttonText');
    messageElement.textContent = ""; // Clear any previous messages

    if (files.length === 0) {
        messageElement.textContent = "Please select at least one image.";
        return;
    }

    // Change button text to "Uploading..."
    buttonTextElement.textContent = "Uploading...";

    function setBtn(text) {
        if (buttonTextElement) buttonTextElement.textContent = text;
    }

    function addWarning(text){
        if(messageElement) messageElement.textContent=messageElement.textContent+"\n"+text;
    }
    await uploadFilesSequential(files, {
        onFileStart: (i, file) => {
            console.log('Start', i, file.name)
            setBtn(`Uploading ${i + 1} from ${files.length} photos`);
        },
        onFileProgress: (i, file, percent) => {
            // update per-file progress bar
            console.log(`File ${i} ${file.name}: ${percent}%`);
        },
        onOverallProgress: (percent) => {
            // update overall progress bar
            console.log(`Overall: ${percent}%`);
        },
        onFileComplete: (i, file, xhr) => console.log('Uploaded', file.name, xhr.status),
        onFileError: (i, file, err) => {
            console.error('Error', file.name, err)
            addWarning("Failed to upload "+file.name+": "+err);
        },
        onAllComplete: results => {
            const successCount = results.filter(r => r.success).length;
            const failCount = results.length - successCount;
            if (failCount === 0) {
                setBtn(`Successfully uploaded ${successCount} files`);
            } else {
                setBtn(`Failed to upload ${failCount} files`);
            }
        }
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('upload_complete') === 'true') {
        const btn = document.getElementById('message');
        if (btn) {
            btn.textContent = "Erfolg. Bitte App schließen.";
            btn.style.color = "green";
        }
    }
});


if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register(new URL('service-worker.js', import.meta.url),{type: 'module'})
            .then((registration) => {
                console.log('Service Worker registered with scope:', registration.scope);
            })
            .catch((error) => {
                console.error('Service Worker registration failed:', error);
            });
    });
}
