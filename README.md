# Photo Anteater
<img src="src/static/logo.png" alt="Logo"/>

## Description

### Functionality
The local PWA webapp sends the selected images one by one to the webserver via HTTP POST.
The `upload.php` on the webserver receives the file and immediately uploads it to the Nextcloud via DAV.

## Setup
Copy `.env.example` to `.env` and adjust variables.

`npm install`  
`npm run build`
