import fs from 'fs';
import path from 'path';
import { CONFIG } from './src/config.js';
import { getLibraryStats } from './src/database.js';
import { parseStats } from './src/stats.js';
import { getEnhancedMetadata } from './src/metadata.js';
import { generateHtml } from './src/report.js';
import { getFastMetadata } from './src/utils.js';

// Initialization
if (!fs.existsSync(CONFIG.INPUT_DIR)) fs.mkdirSync(CONFIG.INPUT_DIR);
if (!fs.existsSync(CONFIG.OUTPUT_DIR)) fs.mkdirSync(CONFIG.OUTPUT_DIR);
if (!fs.existsSync(CONFIG.IMG_DIR)) fs.mkdirSync(CONFIG.IMG_DIR);

async function main() {
    console.log("🚀 Starting Foobar2000 Wrapped Generator...");

    const files = fs.readdirSync(CONFIG.INPUT_DIR);
    const xmlFile = files.find(f => f.endsWith(CONFIG.XML_PATTERN));
    const dbFile = files.find(f => f.endsWith(CONFIG.DB_PATTERN));

    if (!xmlFile || !dbFile) return console.error("❌ Missing .xml or .sqlite file");

    // 1. Read Stats
    const { trackMap, totalPlays, hourlyActivity } = await parseStats(path.join(CONFIG.INPUT_DIR, xmlFile));
    console.log(`   Total Plays: ${totalPlays.toLocaleString()}`);

    // 2. Aggregate ALL Artists
    const artistAggregates = {};

    for (const [filePath, count] of trackMap.entries()) {
        const meta = getFastMetadata(filePath);

        if (!artistAggregates[meta.artist]) {
            artistAggregates[meta.artist] = { name: meta.artist, totalPlays: 0, tracks: [] };
        }
        artistAggregates[meta.artist].totalPlays += count;
        artistAggregates[meta.artist].tracks.push({ title: meta.title, count, path: filePath });
    }

    const unknownArtist = artistAggregates["Unknown Artist"] || null;
    if (unknownArtist) {
        delete artistAggregates["Unknown Artist"];
        unknownArtist.tracks.sort((a, b) => b.count - a.count);
    }

    // --- CHANGE 1: INCREASE LIMIT TO 50 ---
    const sortedArtists = Object.values(artistAggregates)
        .sort((a, b) => b.totalPlays - a.totalPlays)
        .slice(0, 50);

    // 3. Enhance Top Artists
    console.log("✨ Fetching artwork for Top Artists...");
    for (const artist of sortedArtists) {
        artist.tracks.sort((a, b) => b.count - a.count);
        const top10Raw = artist.tracks.slice(0, 10);
        artist.tracks = [];

        for (const track of top10Raw) {
            const enhanced = await getEnhancedMetadata(track.path, track.count, { artist: artist.name, title: track.title });
            artist.tracks.push(enhanced);
        }

        if (artist.tracks.length > 0) {
            artist.image = artist.tracks[0].imagePath;
        }
    }

    // 4. Enhance Top Tracks (Global)
    console.log("✨ Fetching artwork for Top Tracks...");
    const allTracks = [];
    for (const [p, c] of trackMap.entries()) {
        const fastMeta = getFastMetadata(p);
        if (fastMeta.artist !== "Unknown Artist") allTracks.push({ path: p, count: c, fastMeta });
    }

    // --- CHANGE 2: INCREASE LIMIT TO 50 ---
    const topTracksRaw = allTracks.sort((a, b) => b.count - a.count).slice(0, 50);

    const topTracks = [];
    for (const t of topTracksRaw) {
        const enhanced = await getEnhancedMetadata(t.path, t.count, t.fastMeta);
        topTracks.push(enhanced);
    }

    // 5. Generate Report
    const libraryCount = getLibraryStats(path.join(CONFIG.INPUT_DIR, dbFile));
    const html = generateHtml({
        topArtists: sortedArtists,
        topTracks,
        unknownArtist,
        totalPlays,
        libraryCount,
        discovery: ((trackMap.size / libraryCount) * 100).toFixed(1),
        hourlyActivity
    });

    const outName = xmlFile.replace(/\.xml$/i, '') + '_wrapped.html';
    const outPath = path.join(CONFIG.OUTPUT_DIR, outName);
    fs.writeFileSync(outPath, html);
    console.log(`✅ Done! Open: ${outPath}`);
}

main().catch(console.error);