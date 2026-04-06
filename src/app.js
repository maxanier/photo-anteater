import {upload_files} from "./util";

document.getElementById('uploadButton').addEventListener('click', () => {
    document.getElementById('fileInput').click();
});

document.getElementById('fileInput').addEventListener('change', async (event) => {
    const files = event.target.files;
    const messageElement = document.getElementById('message');
    const buttonTextElement = document.getElementById('buttonText');

    if (files.length === 0) {
        messageElement.textContent = "Please select at least one image.";
        return;
    }

    // Change button text to "Uploading..."
    buttonTextElement.textContent = "Uploading...";


    try {
        const response = await upload_files(files);
        // Log the response body to the console
        const responseBody = await response.text();
        console.log(responseBody); // Print the response body

        if (response.ok) {
            // Change button text to success message
            buttonTextElement.textContent = "Successfully uploaded!";
            buttonTextElement.style.color = "green"; // Change text color to green
            messageElement.textContent = ""; // Clear any previous messages
        } else {
            throw new Error('Upload failed.');
        }
    } catch (error) {
        messageElement.textContent = `Error: ${error.message}`;
        buttonTextElement.textContent = "Upload Images"; // Reset to original text
        buttonTextElement.style.color = "white"; // Reset text color
    }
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
