/**
 * Foobar2000 Wrapped Generator
 * Reads "playback backup.xml" and generates a "foobar_wrapped.html" report.
 * * Author: Gemini
 * Usage: node generate_wrapped.js
 */

const fs = require('fs');
const path = require('path');

const INPUT_FILE = 'playback backup.xml';
const OUTPUT_FILE = 'foobar_wrapped.html';

// --- Configuration ---
// Set this to a specific year (e.g., '2025') or leave null to detect the most recent year in your data.
const TARGET_YEAR = null;

function parseXML(content) {
    const stats = {
        totalPlays: 0,
        totalTracks: 0,
        topArtists: {},
        topTracks: {},
        topGenres: {}, // Based on [Genre] folder if present
        hourlyActivity: new Array(24).fill(0),
        mostActiveYear: 0,
        yearCounts: {}
    };

    // Simple regex to grab Entries.
    // Note: This assumes a standard foobar2000 playback stats export format.
    const entryRegex = /<Entry ([^>]+)>(.*?)<\/Entry>/gs;
    const itemRegex = /Path="([^"]+)"/;

    let match;

    console.log("Parsing XML...");

    while ((match = entryRegex.exec(content)) !== null) {
        const attributes = match[1];
        const body = match[2];

        // Extract Play Count
        const countMatch = attributes.match(/Count="(\d+)"/);
        const playCount = countMatch ? parseInt(countMatch[1], 10) : 0;

        if (playCount === 0) continue;

        // Extract Dates
        const lastPlayedMatch = attributes.match(/LastPlayedFriendly="([^"]+)"/);
        const lastPlayedStr = lastPlayedMatch ? lastPlayedMatch[1] : null;

        // Extract Path (Filename)
        const pathMatch = body.match(itemRegex);
        if (!pathMatch) continue;

        const fullPath = pathMatch[1];

        // --- Analysis Logic ---

        // 1. Identify Year
        let recordYear = 0;
        if (lastPlayedStr) {
            recordYear = parseInt(lastPlayedStr.substring(0, 4));
            stats.yearCounts[recordYear] = (stats.yearCounts[recordYear] || 0) + playCount;
        }

        // 2. Path Parsing Heuristics
        const pathParts = fullPath.split(/[\\\/]/); // Split by \ or /
        let artist = "Unknown Artist";
        let title = path.basename(fullPath);
        let genre = null;

        // Heuristic A: Look for [Artists] folder
        const artistIndex = pathParts.findIndex(p => p.toLowerCase() === '[artists]');
        if (artistIndex !== -1 && artistIndex + 1 < pathParts.length) {
            artist = pathParts[artistIndex + 1];
        }
        // Heuristic B: Look for [Genre] folder
        else {
            const genreIndex = pathParts.findIndex(p => p.toLowerCase() === '[genre]');
            if (genreIndex !== -1 && genreIndex + 1 < pathParts.length) {
                genre = pathParts[genreIndex + 1];
                // Try to guess artist from filename if not in [Artists] folder
                // Common format: "Artist - Title.ext"
                const nameParts = title.split(' - ');
                if (nameParts.length > 1) {
                    artist = nameParts[0];
                    title = nameParts.slice(1).join(' - ');
                }
            } else {
                // Heuristic C: Standard "Artist - Title" filename fallback
                const nameParts = title.split(' - ');
                if (nameParts.length > 1) {
                    artist = nameParts[0];
                    title = nameParts.slice(1).join(' - ');
                }
            }
        }

        // Cleanup Title (Remove leading numbers like "01. " or "1-02 ")
        title = title.replace(/^\d+[\.\-]?\s*/, '').replace(/\.[^/.]+$/, ""); // remove extension

        // Accumulate Data
        // We filter by year if the user is asking for a "Wrapped" of a specific year
        // But Playback Stats XML usually gives TOTAL count, not count per year.
        // The "Count" attribute is LIFETIME plays.
        // To make a true "Yearly Wrapped" from this specific XML is hard because it doesn't log every single play timestamp,
        // it only logs "First Played", "Last Played" and "Total Count".
        // **Compromise:** We will generate an "All Time" report, or check if 'LastPlayed' was in the target year
        // to determine "active" songs for that year, though the count will be lifetime.

        // For the purpose of this script, we'll treat it as "Your Library Stats"

        stats.totalPlays += playCount;
        stats.totalTracks += 1;

        // Top Artists
        stats.topArtists[artist] = (stats.topArtists[artist] || 0) + playCount;

        // Top Tracks (Key = Artist - Title to avoid dupes)
        const trackKey = `${artist} - ${title}`;
        stats.topTracks[trackKey] = (stats.topTracks[trackKey] || 0) + playCount;

        // Top Genres
        if (genre) {
            stats.topGenres[genre] = (stats.topGenres[genre] || 0) + playCount;
        }

        // Hourly (approximate using LastPlayed time as a sample)
        if (lastPlayedStr) {
            // Format: 2025-05-11 16:34:02
            const hour = parseInt(lastPlayedStr.split(' ')[1].split(':')[0]);
            if (!isNaN(hour)) stats.hourlyActivity[hour]++;
        }
    }

    // Determine most active year for display title
    let maxYear = 0;
    let maxVal = 0;
    for (const [yr, count] of Object.entries(stats.yearCounts)) {
        if (count > maxVal) {
            maxVal = count;
            maxYear = yr;
        }
    }
    stats.mostActiveYear = maxYear;

    return stats;
}

function getTop(obj, n) {
    return Object.entries(obj)
        .sort((a, b) => b[1] - a[1])
        .slice(0, n);
}

function generateHTML(stats) {
    const topArtists = getTop(stats.topArtists, 10);
    const topTracks = getTop(stats.topTracks, 10);
    const topGenres = getTop(stats.topGenres, 5);

    // Find peak hour
    const peakHourVal = Math.max(...stats.hourlyActivity);
    const peakHourIdx = stats.hourlyActivity.indexOf(peakHourVal);
    const peakHourStr = `${peakHourIdx}:00 - ${peakHourIdx+1}:00`;

    const css = `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;700;900&display=swap');
        body { background-color: #121212; color: white; font-family: 'Inter', sans-serif; margin: 0; padding: 40px; }
        .container { max-width: 800px; margin: 0 auto; }
        h1 { font-size: 4rem; font-weight: 900; margin-bottom: 10px; background: linear-gradient(90deg, #1DB954, #1ed760); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        h2 { font-size: 1.5rem; color: #b3b3b3; margin-bottom: 40px; margin-top: 0;}
        .card { background: #181818; border-radius: 8px; padding: 30px; margin-bottom: 20px; transition: transform 0.2s; }
        .card:hover { transform: scale(1.02); background: #282828; }
        .stat-row { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #282828; padding: 12px 0; }
        .stat-row:last-child { border-bottom: none; }
        .rank { color: #1DB954; font-weight: bold; margin-right: 15px; width: 20px; }
        .name { flex-grow: 1; font-weight: 700; }
        .count { color: #b3b3b3; font-size: 0.9rem; }
        .big-stat { font-size: 3rem; font-weight: 900; color: #fff; }
        .big-label { color: #b3b3b3; text-transform: uppercase; font-size: 0.8rem; letter-spacing: 2px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        .footer { margin-top: 50px; text-align: center; color: #555; font-size: 0.8rem; }
        
        /* Gradient Bars */
        .bar-container { width: 100%; background: #333; height: 6px; border-radius: 3px; margin-top: 5px; }
        .bar-fill { height: 100%; background: #1DB954; border-radius: 3px; }
    `;

    let html = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Foobar2000 Wrapped</title>
        <style>${css}</style>
    </head>
    <body>
        <div class="container">
            <h1>Foobar2000 Wrapped</h1>
            <h2>Playback Statistics Overview</h2>

            <div class="grid">
                <div class="card" style="text-align: center;">
                    <div class="big-stat">${stats.totalPlays.toLocaleString()}</div>
                    <div class="big-label">Total Streams</div>
                </div>
                <div class="card" style="text-align: center;">
                    <div class="big-stat">${stats.totalTracks.toLocaleString()}</div>
                    <div class="big-label">Unique Tracks</div>
                </div>
            </div>

            <div class="card">
                <div class="big-label">Top Artists</div>
                <br>
                ${topArtists.map((a, i) => `
                    <div class="stat-row">
                        <span class="rank">#${i+1}</span>
                        <span class="name">${a[0]}</span>
                        <span class="count">${a[1].toLocaleString()} plays</span>
                    </div>
                    <div class="bar-container"><div class="bar-fill" style="width: ${(a[1]/topArtists[0][1])*100}%"></div></div>
                `).join('')}
            </div>

            <div class="card">
                <div class="big-label">Top Songs</div>
                <br>
                ${topTracks.map((t, i) => `
                    <div class="stat-row">
                        <span class="rank">#${i+1}</span>
                        <span class="name">${t[0]}</span>
                        <span class="count">${t[1].toLocaleString()} plays</span>
                    </div>
                `).join('')}
            </div>

            <div class="grid">
                <div class="card">
                    <div class="big-label">Top Genres</div>
                    <br>
                    ${topGenres.length > 0 ? topGenres.map((g, i) => `
                        <div class="stat-row">
                            <span class="rank">#${i+1}</span>
                            <span class="name">${g[0]}</span>
                            <span class="count">${g[1]}</span>
                        </div>
                    `).join('') : '<div style="color:#555">No [Genre] folder structure detected</div>'}
                </div>
                
                <div class="card" style="text-align:center; display:flex; flex-direction:column; justify-content:center;">
                    <div class="big-label">Peak Listening Time</div>
                    <div class="big-stat" style="font-size: 2rem; margin-top: 10px;">${peakHourStr}</div>
                    <div style="color:#555; margin-top:10px;">You listen most during this time.</div>
                </div>
            </div>

            <div class="footer">
                Generated from playback backup.xml • Includes data up to ${stats.mostActiveYear}
            </div>
        </div>
    </body>
    </html>
    `;
    return html;
}

// --- Main Execution ---

try {
    if (!fs.existsSync(INPUT_FILE)) {
        console.error(`Error: Could not find "${INPUT_FILE}". Make sure it is in the same folder as this script.`);
        process.exit(1);
    }

    const xmlContent = fs.readFileSync(INPUT_FILE, 'utf8');
    const stats = parseXML(xmlContent);
    const finalHtml = generateHTML(stats);

    fs.writeFileSync(OUTPUT_FILE, finalHtml);
    console.log(`Success! Report generated at: ${OUTPUT_FILE}`);
    console.log(`Found ${stats.totalPlays} plays across ${stats.totalTracks} tracks.`);
} catch (e) {
    console.error("An error occurred:", e);
}