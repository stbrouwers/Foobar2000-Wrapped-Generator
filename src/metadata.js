import fs from 'fs';
import path from 'path';
import * as mm from 'music-metadata';
import { CONFIG } from './config.js';

// ... (Keep findBestImageInDir, copyImage, writeBufferImage helpers from previous step) ...
// RE-ADD THOSE HELPERS HERE (Hidden for brevity, use the ones from the previous step)

function findBestImageInDir(dir) {
    if (!fs.existsSync(dir)) return null;
    try {
        const files = fs.readdirSync(dir);
        const images = files.filter(f => /\.(jpg|jpeg|png|webp|bmp)$/i.test(f));
        if (images.length === 0) return null;
        const scored = images.map(name => {
            const lower = name.toLowerCase();
            let score = 10;
            if (lower.includes('folder')) score = 100;
            else if (lower.includes('cover')) score = 90;
            else if (lower.includes('front')) score = 80;
            else if (lower.includes('artist')) score = 70;
            return { name, score, fullPath: path.join(dir, name) };
        });
        scored.sort((a, b) => b.score - a.score);
        return scored[0].fullPath;
    } catch (e) { return null; }
}

function copyImage(sourcePath, destNameHint) {
    try {
        const ext = path.extname(sourcePath);
        const safeName = destNameHint.replace(/[^a-z0-9]/gi, '_').substring(0, 50) || 'unknown';
        const uniqueName = `art_${safeName}_${Math.floor(Math.random() * 100000)}${ext}`;
        const destPath = path.join(CONFIG.IMG_DIR, uniqueName);
        fs.copyFileSync(sourcePath, destPath);
        return `images/${uniqueName}`;
    } catch (e) { return null; }
}

function writeBufferImage(picture, destNameHint) {
    try {
        const ext = picture.format === 'image/jpeg' ? '.jpg' : '.png';
        const safeName = destNameHint.replace(/[^a-z0-9]/gi, '_').substring(0, 50);
        const uniqueName = `embedded_${safeName}_${Math.floor(Math.random() * 100000)}${ext}`;
        const destPath = path.join(CONFIG.IMG_DIR, uniqueName);
        fs.writeFileSync(destPath, picture.data);
        return `images/${uniqueName}`;
    } catch (e) { return null; }
}

export async function getEnhancedMetadata(filePath, count, knownMeta = {}) {
    const result = {
        artist: knownMeta.artist || "Unknown Artist",
        title: knownMeta.title || path.basename(filePath),
        album: "Unknown Album",
        imagePath: null,
        count: count,
        // NEW FIELDS
        format: 'Unknown',
        bitrate: 0,
        year: null
    };

    if (!fs.existsSync(filePath)) return result;

    // 1. Read Tags
    let metadata;
    try {
        metadata = await mm.parseFile(filePath);
        if (metadata.common.artist) result.artist = metadata.common.artist;
        if (metadata.common.title) result.title = metadata.common.title;
        if (metadata.common.album) result.album = metadata.common.album;
        if (metadata.common.year) result.year = metadata.common.year;

        // Technical Stats
        if (metadata.format.container) result.format = metadata.format.container;
        if (metadata.format.bitrate) result.bitrate = Math.round(metadata.format.bitrate / 1000); // kbps
    } catch (e) { /* ignore */ }

    // 2. Find Image (Same 3-layer logic)
    const dir = path.dirname(filePath);
    const parentDir = path.dirname(dir);
    const grandParentDir = path.dirname(parentDir);

    let coverSource = findBestImageInDir(dir);
    if (!coverSource) coverSource = findBestImageInDir(parentDir);
    if (!coverSource) coverSource = findBestImageInDir(grandParentDir);

    if (coverSource) {
        result.imagePath = copyImage(coverSource, result.album || result.artist);
    } else if (metadata && metadata.common.picture && metadata.common.picture.length > 0) {
        result.imagePath = writeBufferImage(metadata.common.picture[0], result.album || result.title);
    }

    return result;
}