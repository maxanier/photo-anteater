<?php
// Store incoming files briefly before forwarding them to Nextcloud.
$uploadDir = 'uploads/';
if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
    http_response_code(500);
    echo 'Could not create the temporary upload directory.';
    exit;
}

function nextcloudRequest($url, $method, $headers = []) {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_HTTPHEADER => $headers,
        CURLOPT_RETURNTRANSFER => true,
    ]);

    $response = curl_exec($ch);
    $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = $response === false ? curl_error($ch) : '';
    curl_close($ch);

    return [
        'status' => $httpCode,
        'error' => $curlError,
    ];
}

function ensureNextcloudFolder($folderUrl) {
    $createResult = nextcloudRequest($folderUrl, 'MKCOL');
    if ($createResult['status'] === 201) {
        return true;
    }

    // WebDAV returns 405 when MKCOL targets a collection that already exists.
    // Confirm it exists before treating that response as success.
    if ($createResult['status'] === 405) {
        $checkResult = nextcloudRequest($folderUrl, 'PROPFIND', ['Depth: 0']);
        return $checkResult['status'] === 207;
    }

    return false;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!empty($_FILES['images'])) {
        $files = $_FILES['images'];
        $successMessages = [];
        $errorMessages = [];

        // Use the web server's configured timezone to determine the upload month.
        $uploadMonth = date('Y-m');
        $shareRootUrl = rtrim('{BASE_URL}', '/') . '/' . rawurlencode('{SHARE_TOKEN}');
        $folderUrl = $shareRootUrl . '/' . rawurlencode($uploadMonth);

        for ($i = 0; $i < count($files['name']); $i++) {
            $tmpName = $files['tmp_name'][$i];
            $fileName = basename($files['name'][$i]);
            $targetFilePath = $uploadDir . $fileName;

            if (!move_uploaded_file($tmpName, $targetFilePath)) {
                $errorMessages[] = 'Error moving file: ' . $fileName;
                continue;
            }

            if (!ensureNextcloudFolder($folderUrl)) {
                $errorMessages[] = 'Failed to create or access the Nextcloud folder ' . $uploadMonth . ' for ' . $fileName;
                unlink($targetFilePath);
                continue;
            }

            $fileUrl = $folderUrl . '/' . rawurlencode($fileName);
            $input = fopen($targetFilePath, 'r');
            if ($input === false) {
                $errorMessages[] = 'Could not read temporary file: ' . $fileName;
                unlink($targetFilePath);
                continue;
            }

            $ch = curl_init($fileUrl);
            curl_setopt_array($ch, [
                CURLOPT_UPLOAD => true,
                CURLOPT_INFILE => $input,
                CURLOPT_INFILESIZE => filesize($targetFilePath),
                CURLOPT_RETURNTRANSFER => true,
            ]);

            $response = curl_exec($ch);
            $httpCode = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            $curlError = $response === false ? curl_error($ch) : '';
            curl_close($ch);
            fclose($input);

            // PUT normally returns 201 for a new file and 204 when replacing one.
            if (in_array($httpCode, [200, 201, 204], true)) {
                $successMessages[] = 'Successfully uploaded: ' . $fileName;
            } else {
                $detail = $curlError !== '' ? ' (' . $curlError . ')' : ' (HTTP code: ' . $httpCode . ')';
                $errorMessages[] = 'Failed to upload: ' . $fileName . $detail;
            }

            unlink($targetFilePath);
        }

        if (!empty($successMessages)) {
            echo implode("\n", $successMessages);
        }
        if (!empty($errorMessages)) {
            echo implode("\n", $errorMessages);
            http_response_code(500);
        }
    } else {
        http_response_code(400);
        echo 'No files were uploaded.';
    }
} else {
    http_response_code(405);
    echo 'Method not allowed.';
}
?>
