const messages = {
    en: {
        'common.photo': 'photo',
        'common.photos': 'photos',
        'upload.button': 'Upload Images',
        'upload.retry': 'Retry failed uploads',
        'upload.discard': 'Discard remaining photos',
        'upload.shareToApp': 'Share images to another app',
        'upload.close': 'Close',
        'upload.preparing': 'Preparing shared photos…',
        'upload.fileProgress': 'Uploading {current} of {total} photos',
        'upload.fileStatus': 'Uploading {file}…',
        'upload.progress': 'Uploading photos: {percent}%',
        'upload.successSingle': 'Successfully uploaded {count} photo.',
        'upload.successMultiple': 'Successfully uploaded {count} photos.',
        'upload.sharedSuccess': 'Successfully uploaded {count} {photos}. Share them to another app or close the app below to clear local copies.',
        'upload.sharedSuccessUnsupported': 'Upload successful. This browser does not support sharing these files to another app. Close the app below to clear local copies.',
        'upload.partial': 'Uploaded {completed} of {total} photos. {failed} failed.',
        'upload.failedSingle': 'Failed to upload {count} photo.',
        'upload.failedMultiple': 'Failed to upload {count} photos.',
        'upload.missingShare': 'The shared upload could not be found. Please share the images again.',
        'upload.couldNotFinish': 'Upload could not finish: {error}',
        'upload.notFoundOnDevice': 'The shared photos were not found on this device. Please share them again.',
        'upload.couldNotLoad': 'Could not load the shared photos: {error}',
        'upload.selectImage': 'Please select at least one image.',
        'upload.discarded': 'Remaining local copies were discarded. Successfully uploaded photos remain in Nextcloud.',
        'upload.cannotShare': 'This browser cannot share these image files to another app.',
        'upload.sharedWithApp': 'Shared with another app. Local copies remain until you clear them.',
        'upload.shareCancelled': 'Sharing was cancelled. The uploaded photos are still available to share.',
        'upload.couldNotShare': 'Could not share the photos: {error}',
        'upload.localCopiesCleared': 'Local copies cleared. Closing the app…',
        'upload.closeUnavailable': 'Local copies cleared. This app could not close itself; you can close it now.',
        'upload.clearFailed': 'Could not clear the local copies: {error}',
        'upload.noImagesReceived': 'No images were received from the share action.',
        'upload.shareStorageFailed': 'The shared images could not be saved on this device. Check available storage and try again.',
        'progress.label': 'Upload progress',
        'error.localStorageOpen': 'Could not open local upload storage',
        'error.localStorageFailed': 'Local upload storage failed',
        'error.localStorageInterrupted': 'Local upload storage was interrupted',
        'error.noSharedImages': 'No shared images were received',
        'error.fileTooLarge': 'File "{file}" is larger than 20MB ({size} MB)',
        'error.uploadFailed': 'Upload failed: {status}',
        'error.network': 'Network error during upload',
        'error.uploadAborted': 'Upload aborted'
    },
    de: {
        'common.photo': 'Foto',
        'common.photos': 'Fotos',
        'upload.button': 'Bilder hochladen',
        'upload.retry': 'Fehlgeschlagene Uploads wiederholen',
        'upload.discard': 'Übrige Fotos verwerfen',
        'upload.shareToApp': 'Bilder mit einer anderen App teilen',
        'upload.close': 'Schließen',
        'upload.preparing': 'Geteilte Fotos werden vorbereitet …',
        'upload.fileProgress': 'Foto {current} von {total} wird hochgeladen',
        'upload.fileStatus': '{file} wird hochgeladen …',
        'upload.progress': 'Fotos werden hochgeladen: {percent} %',
        'upload.successSingle': '{count} Foto erfolgreich hochgeladen.',
        'upload.successMultiple': '{count} Fotos erfolgreich hochgeladen.',
        'upload.sharedSuccess': '{count} {photos} erfolgreich hochgeladen. Teile sie mit einer anderen App oder schließe unten die App, um lokale Kopien zu löschen.',
        'upload.sharedSuccessUnsupported': 'Upload erfolgreich. Dieser Browser unterstützt das Teilen dieser Dateien mit anderen Apps nicht. Schließe unten die App, um lokale Kopien zu löschen.',
        'upload.partial': '{completed} von {total} Fotos hochgeladen. {failed} fehlgeschlagen.',
        'upload.failedSingle': '{count} Foto konnte nicht hochgeladen werden.',
        'upload.failedMultiple': '{count} Fotos konnten nicht hochgeladen werden.',
        'upload.missingShare': 'Der geteilte Upload wurde nicht gefunden. Bitte teile die Bilder erneut.',
        'upload.couldNotFinish': 'Upload konnte nicht abgeschlossen werden: {error}',
        'upload.notFoundOnDevice': 'Die geteilten Fotos wurden auf diesem Gerät nicht gefunden. Bitte teile sie erneut.',
        'upload.couldNotLoad': 'Die geteilten Fotos konnten nicht geladen werden: {error}',
        'upload.selectImage': 'Bitte wähle mindestens ein Bild aus.',
        'upload.discarded': 'Die übrigen lokalen Kopien wurden verworfen. Erfolgreich hochgeladene Fotos bleiben in Nextcloud.',
        'upload.cannotShare': 'Dieser Browser kann diese Bilddateien nicht mit einer anderen App teilen.',
        'upload.sharedWithApp': 'Mit einer anderen App geteilt. Die lokalen Kopien bleiben erhalten, bis du sie löschst.',
        'upload.shareCancelled': 'Teilen abgebrochen. Die hochgeladenen Fotos können weiterhin geteilt werden.',
        'upload.couldNotShare': 'Die Fotos konnten nicht geteilt werden: {error}',
        'upload.localCopiesCleared': 'Lokale Kopien gelöscht. Die App wird geschlossen …',
        'upload.closeUnavailable': 'Lokale Kopien gelöscht. Die App konnte sich nicht selbst schließen; du kannst sie jetzt schließen.',
        'upload.clearFailed': 'Die lokalen Kopien konnten nicht gelöscht werden: {error}',
        'upload.noImagesReceived': 'Beim Teilen wurden keine Bilder empfangen.',
        'upload.shareStorageFailed': 'Die geteilten Bilder konnten nicht auf diesem Gerät gespeichert werden. Prüfe den verfügbaren Speicherplatz und versuche es erneut.',
        'progress.label': 'Upload-Fortschritt',
        'error.localStorageOpen': 'Der lokale Upload-Speicher konnte nicht geöffnet werden',
        'error.localStorageFailed': 'Fehler im lokalen Upload-Speicher',
        'error.localStorageInterrupted': 'Der lokale Upload-Speicher wurde unterbrochen',
        'error.noSharedImages': 'Es wurden keine geteilten Bilder empfangen',
        'error.fileTooLarge': 'Die Datei „{file}“ ist größer als 20 MB ({size} MB)',
        'error.uploadFailed': 'Upload fehlgeschlagen: {status}',
        'error.network': 'Netzwerkfehler beim Upload',
        'error.uploadAborted': 'Upload abgebrochen'
    }
};

function getLocale() {
    const language = typeof document === 'undefined' ? 'en' : document.documentElement.lang;
    return language.toLowerCase().startsWith('de') ? 'de' : 'en';
}

export function t(key, values = {}) {
    const locale = getLocale();
    const template = messages[locale][key] || messages.en[key] || key;
    return template.replace(/\{(\w+)\}/g, (_match, name) => String(values[name] ?? `{${name}}`));
}

export function applyTranslations() {
    document.documentElement.lang = getLocale();
    document.querySelectorAll('[data-i18n]').forEach(element => {
        element.textContent = t(element.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
        element.setAttribute('aria-label', t(element.dataset.i18nAriaLabel));
    });
}
