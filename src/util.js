export function upload_files(files) {
    console.log("Uploading "+files.length+ " files");

    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append("images[]", files[i]);
    }

    return fetch('upload.php', {
        method: 'POST',
        body: formData
    });


}