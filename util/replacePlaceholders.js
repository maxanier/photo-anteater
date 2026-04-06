//This file is used to configure the App with name and theme and the upload script with the target path
require('dotenv').config();

const fs = require('fs');
const path = require('path');

// Server side config ------------------------------------------------------------
const placeholdersPHP = {
    '{SHARE_TOKEN}': process.env.SHARE_TOKEN,
    '{BASE_URL}': process.env.BASE_URL,
};

const inputPath = path.join( 'php/upload.php');
const outputPath = path.join('dist/upload.php');

let fileContent = fs.readFileSync(inputPath, 'utf8');

Object.keys(placeholdersPHP).forEach(placeholder => {
    fileContent = fileContent.replace(new RegExp(placeholder, 'g'), placeholdersPHP[placeholder]);
});

fs.writeFileSync(outputPath, fileContent);
console.log('Placeholders replaced and file written to dist/api.php');

