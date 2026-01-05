<?php
// Specify the directory where to temporarily store uploaded files
$uploadDir = 'uploads/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!empty($_FILES['images'])) {
        $files = $_FILES['images'];
        $successMessages = [];
        $errorMessages = [];

        // Loop through each uploaded file
        for ($i = 0; $i < count($files['name']); $i++) {
            // Temporary file path
            $tmpName = $files['tmp_name'][$i];
            // Original file name
            $fileName = basename($files['name'][$i]);
            // Destination path for temporary storage
            $targetFilePath = $uploadDir . $fileName;

            // Move the uploaded file to the temporary directory
            if (move_uploaded_file($tmpName, $targetFilePath)) {
                // Upload to Nextcloud server
                $nextcloudUrl = '{BASE_URL}' . $fileName;
                $auth_token = '{AUTH_TOKEN}';

                // Initialize cURL
                $ch = curl_init();
                curl_setopt($ch, CURLOPT_URL, $nextcloudUrl);
                curl_setopt($ch, CURLOPT_UPLOAD, 1);
                curl_setopt($ch, CURLOPT_INFILE, fopen($targetFilePath, 'r'));
                curl_setopt($ch, CURLOPT_INFILESIZE, filesize($targetFilePath));
                curl_setopt($ch, CURLOPT_USERPWD, $auth_token);
                curl_setopt($ch, CURLOPT_RETURNTRANSFER, true); // To retrieve response

                // Execute cURL request
                $response = curl_exec($ch);
                $httpcode = curl_getinfo($ch, CURLINFO_HTTP_CODE);

                // Close cURL session
                curl_close($ch);

                // Check HTTP response code
                if ($httpcode == 201) {
                    $successMessages[] = "Successfully uploaded: " . $fileName;
                } else {
                    $errorMessages[] = "Failed to upload: " . $fileName . " (HTTP code: $httpcode)";
                }

                // Remove the temporary file
                unlink($targetFilePath);
            } else {
                $errorMessages[] = "Error moving file: " . $fileName;
            }
        }

        // Prepare response messages
        if (!empty($successMessages)) {
            echo implode("\n", $successMessages);
        }
        if (!empty($errorMessages)) {
            echo implode("\n", $errorMessages);
            http_response_code(500);
        }
    } else {
        http_response_code(400);
        echo "No files were uploaded.";
    }
} else {
    http_response_code(405);
    echo "Method not allowed.";
}
?>