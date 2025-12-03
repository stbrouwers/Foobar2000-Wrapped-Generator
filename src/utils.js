import path from 'path';

export function cleanPath(rawPath) {
    if (!rawPath) return "";
    let clean = rawPath.replace(/^\d+\+file:\/\//, '');
    try { clean = decodeURIComponent(clean); } catch (e) { clean = clean.replace(/%20/g, ' '); }
    return path.normalize(clean);
}

// IMPROVED: Smarter parsing based on your specific folder structure
export function getFastMetadata(filePath) {
    const parts = filePath.split(path.sep);
    const filename = parts[parts.length - 1];

    // 1. Clean Title (Remove "01. ", "1-01 ", extensions)
    let title = filename.replace(/\.(flac|mp3|m4a|wav|ogg|opus|wma|aac)$/i, '');
    title = title.replace(/^\d+[\.\s-]+\s*/, ''); // Removes "01. " or "01 - "

    let artist = "Unknown Artist";

    // 2. Scan directories for clues
    // We look for [Artists] or [Genre] to anchor ourselves
    const artistTagIndex = parts.findIndex(p => p.toLowerCase() === '[artists]');
    const genreTagIndex = parts.findIndex(p => p.toLowerCase() === '[genre]');

    if (artistTagIndex !== -1 && parts[artistTagIndex + 1]) {
        // Case: .../[Artists]/Kobaryo/...
        artist = parts[artistTagIndex + 1];
    }
    else if (genreTagIndex !== -1 && parts[genreTagIndex + 1]) {
        // Case: .../[Genre]/Minecraft/... -> Artist = Minecraft
        artist = parts[genreTagIndex + 1];
    }
    else {
        // 3. Fallback: Check filename for "Artist - Title"
        const nameParts = filename.split(' - ');
        if (nameParts.length > 1) {
            artist = nameParts[0];
            // If filename was "Artist - Title", reset title part
            title = nameParts.slice(1).join(' - ').replace(/\.[^/.]+$/, "");
        } else {
            // 4. Last Resort: Use parent folder name, ignoring "CD 1" or "Albums"
            let parent = parts[parts.length - 2];
            if (parent.toLowerCase().includes('cd') || parent.toLowerCase().includes('album')) {
                parent = parts[parts.length - 3];
            }
            if (parent && !parent.includes('[')) artist = parent;
        }
    }

    return { artist, title, path: filePath };
}