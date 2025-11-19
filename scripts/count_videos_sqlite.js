// count_videos_sqlite.js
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
    try {
      const res = db.exec("SELECT COUNT(1) as cnt FROM videos;");
      if (!res || !res.length) {
        console.log('Could not query videos table or table missing');
      } else {
        const row = res[0];
        const cnt = row.values && row.values[0] && row.values[0][0] !== undefined ? row.values[0][0] : 0;
        console.log('videos count =', cnt);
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
