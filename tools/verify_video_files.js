// verify_video_files.js
// Checks videos in SQLite DB (server/database/appchat.sqlite) and verifies
// that their files exist in server/uploads/statuses and thumbnails exist.

const fs = require('fs');
const path = require('path');

(async function() {
  try {
    const initSqlJs = require('sql.js');
    const SQL = await initSqlJs();
    const dbPath = path.join(__dirname, '..', 'database', 'appchat.sqlite');
    if (!fs.existsSync(dbPath)) {
      console.error('SQLite DB not found at', dbPath);
      process.exit(2);
    }
    const UPLOAD_DIR = path.join(__dirname, '..', 'uploads', 'statuses');
    const THUMB_DIR = path.join(__dirname, '..', 'uploads', 'thumbnails');

    const buf = fs.readFileSync(dbPath);
    const db = new SQL.Database(new Uint8Array(buf));

    const q = `SELECT id, userId, url, title, thumbnailUrl, metadata, createdAt FROM videos ORDER BY createdAt DESC`;
    const res = db.exec(q);
    if (!res || !res[0]) {
      console.log('No videos found in DB.');
      process.exit(0);
    }

    const cols = res[0].columns;
    const rows = res[0].values;

    console.log('Videos found:', rows.length);

    let okCount = 0;
    let missingCount = 0;

    rows.forEach(r => {
      const obj = {};
      for (let i = 0; i < cols.length; i++) obj[cols[i]] = r[i];
      const url = obj.url || '';
      let transcoded = '';
      if (obj.transcodedUrl) transcoded = obj.transcodedUrl;
      if (!transcoded && obj.metadata) {
        try { const m = JSON.parse(obj.metadata || '{}'); transcoded = m.transcodedUrl || m.transcodedURL || m.transcoded || ''; } catch (_) { }
      }
      const thumb = obj.thumbnailUrl || '';
      const id = obj.id;
      const title = obj.title || '';

      const fileRel = url.startsWith('/') ? url.replace(/^\//, '') : url;
      const filePath = path.join(__dirname, '..', fileRel);
      const exists = fs.existsSync(filePath);

      const transRel = transcoded.startsWith('/') ? transcoded.replace(/^\//, '') : transcoded;
      const transPath = transcoded ? path.join(__dirname, '..', transRel) : null;
      const transExists = transPath ? fs.existsSync(transPath) : false;

      const thumbRel = thumb.startsWith('/') ? thumb.replace(/^\//, '') : thumb;
      const thumbPath = thumb ? path.join(__dirname, '..', thumbRel) : null;
      const thumbExists = thumbPath ? fs.existsSync(thumbPath) : false;

      console.log('---');
      console.log('id:', id);
      console.log('title:', title);
      console.log('url:', url, '->', filePath, 'exists=', exists);
      if (exists) {
        const s = fs.statSync(filePath);
        console.log('size:', s.size, 'bytes, mtime:', s.mtime);
      }
      if (transcoded) console.log('transcoded:', transcoded, 'exists=', transExists);
      if (thumb) console.log('thumbnail:', thumb, 'exists=', thumbExists);

      if (exists) okCount++; else missingCount++;
    });

    console.log('\nSummary:\n  OK videos:', okCount, '\n  Missing videos:', missingCount);
    if (missingCount > 0) process.exit(1);
    process.exit(0);
  } catch (e) {
    console.error('verify_video_files failed:', e && e.message ? e.message : e);
    process.exit(1);
  }
})();