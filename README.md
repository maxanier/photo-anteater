# Photo Anteater
<img src="src/static/logo.png" alt="Logo"/>

## Description

### Functionality
The local PWA webapp sends the selected images one by one to the webserver via HTTP POST.
The `upload.php` on the webserver receives the file and uploads it to the Nextcloud via DAV, under a `YYYY-MM` folder based on the webserver's upload month. The folder is created when needed.

When images are shared to the PWA, they are temporarily stored in the browser so the app page can upload them with visible progress. After a successful upload, supported browsers can share the same files to another app. Local copies can be cleared from the success screen and are removed on a later app launch once they are more than seven days old.

## Setup
Copy `.env.example` to `.env` and adjust variables. Set `APP_LANGUAGE` to the
default language included in the deployed build (`en` or `de`). The locale is
selected at build time and defaults to English if an unsupported value is used.

`npm install`  
`npm run build`
