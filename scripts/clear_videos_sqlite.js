// clear_videos_sqlite.js
// Uses sql.js (the same library used by the server) to open the sql file and delete all rows from `videos`.
// Run: node scripts/clear_videos_sqlite.js

const fs = require('fs');
(async () => {
  try {
    const initSqlJs = require('sql.js');
    const SQL = await initSqlJs();
    const dbPath = require('path').join(__dirname, '..', 'database', 'appchat.sqlite');
    if (!fs.existsSync(dbPath)) {
      console.error('SQLite file not found at', dbPath);
      process.exit(1);
    }
    const buf = fs.readFileSync(dbPath);
    const u8 = new Uint8Array(buf);
    const db = new SQL.Database(u8);

    // Check if videos table exists
    try {
      const res = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='videos';");
      if (!res || !res.length) {
        console.log('No `videos` table found in', dbPath);
      } else {
        // Delete all rows from videos
        db.run('DELETE FROM videos;');
        // Also reset autoincrement sequence if table uses sqlite_sequence
        try { db.run("DELETE FROM sqlite_sequence WHERE name='videos';"); } catch(e) {}
        // Export DB back to file
        const data = db.export();
        const buffer = Buffer.from(data);
        fs.writeFileSync(dbPath, buffer);
        console.log('All rows deleted from `videos` table in', dbPath);
      }
    } catch (e) {
      console.error('Error querying DB:', e);
      process.exit(1);
    }

    db.close();
    process.exit(0);
  } catch (e) {
    console.error('Failed to run script. Ensure `sql.js` is installed as a dependency. Error:', e);
    process.exit(2);
  }
})();
