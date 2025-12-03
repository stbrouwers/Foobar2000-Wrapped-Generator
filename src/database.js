import Database from 'better-sqlite3';
import path from 'path';
import { cleanPath } from './utils.js';

export function getLibraryStats(dbPath) {
    console.log(`📚 Reading Library (${path.basename(dbPath)})...`);

    try {
        const db = new Database(dbPath, { readonly: true });
        // Get all files from the 'media' table
        const rows = db.prepare('SELECT name FROM media').all();
        db.close();

        // Convert to Set of clean paths
        const libraryFiles = new Set();
        rows.forEach(row => {
            if (row.name && row.name.includes("file://")) {
                libraryFiles.add(cleanPath(row.name));
            }
        });

        return libraryFiles.size;
    } catch (e) {
        console.error("⚠️ SQLite Read Error:", e.message);
        return 0;
    }
}