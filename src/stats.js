import fs from 'fs';
import xml2js from 'xml2js';
import { cleanPath } from './utils.js';

export async function parseStats(xmlPath) {
    console.log(`📊 Parsing Stats (${xmlPath})...`);

    const xmlContent = fs.readFileSync(xmlPath, 'utf8');
    const parser = new xml2js.Parser();
    const xmlData = await parser.parseStringPromise(xmlContent);

    const trackMap = new Map();
    const hourlyActivity = new Array(24).fill(0); // [0, 0, ... 24 times]
    let totalPlays = 0;

    if (xmlData.PlaybackStatistics?.Entry) {
        xmlData.PlaybackStatistics.Entry.forEach(entry => {
            const count = parseInt(entry.$.Count || 0);

            // Capture Hour
            if (entry.$.LastPlayedFriendly) {
                // Format: "2025-04-05 16:42:05"
                const parts = entry.$.LastPlayedFriendly.split(' ');
                if (parts.length > 1) {
                    const timeParts = parts[1].split(':');
                    const hour = parseInt(timeParts[0]);
                    if (!isNaN(hour) && hour >= 0 && hour < 24) {
                        hourlyActivity[hour] += count; // Weight by play count
                    }
                }
            }

            if (count > 0 && entry.Item) {
                entry.Item.forEach(item => {
                    if (item.$.Path) {
                        const p = cleanPath(item.$.Path);
                        trackMap.set(p, count);
                        totalPlays += count;
                    }
                });
            }
        });
    }

    return { trackMap, totalPlays, hourlyActivity };
}