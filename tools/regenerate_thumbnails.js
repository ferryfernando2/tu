// regenerate_thumbnails.js
// Finds videos with missing thumbnails and requests server endpoint to create thumbnails
const fs = require('fs');
const path = require('path');
const SQL = require('sql.js');
const { spawnSync } = require('child_process');
const http = require('http');
const https = require('https');

(async function() {
  try {
    const initSqlJs = require('sql.js');
    const SQL = await initSqlJs();
    const dbPath = path.join(__dirname, '..', 'database', 'appchat.sqlite');
    if (!fs.existsSync(dbPath)) {
      console.error('DB not found at', dbPath);
      process.exit(2);
    }
    const buf = fs.readFileSync(dbPath);
    const db = new SQL.Database(new Uint8Array(buf));

    const rows = db.exec("SELECT id, thumbnailUrl FROM videos ORDER BY createdAt DESC");
    if (!rows || !rows[0]) { console.log('No videos found'); process.exit(0); }
    const vals = rows[0].values;
    // base URL can be passed as first argument or via env REGEN_BASE_URL
    const base = process.argv[2] || process.env.REGEN_BASE_URL || 'http://localhost:8080';
    console.log('Using base URL for regenerate thumbnails:', base);

    for (let i = 0; i < vals.length; i++) {
      const id = vals[i][0];
      const thumb = vals[i][1] || '';
      if (!thumb) {
        console.log('Missing thumbnail for', id, '— requesting regen');
        // Build URL
        const url = new URL(`/videos/${id}/generate-thumbnail`, base).toString();
        // Perform a simple POST using http/https
        try {
          await new Promise((resolve, reject) => {
            const client = url.startsWith('https://') ? https : http;
            const u = new URL(url);
            const opts = {
              hostname: u.hostname,
              port: u.port || (u.protocol === 'https:' ? 443 : 80),
              path: u.pathname + (u.search || ''),
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
            };
            const req = client.request(opts, (res) => {
              let body = '';
              res.on('data', (chunk) => body += chunk);
              res.on('end', () => {
                console.log(`-> ${id} status=${res.statusCode}`);
                resolve();
              });
            });
            req.on('error', (err) => { console.error('HTTP request failed', err); resolve(); });
            req.end();
          });
        } catch (e) {
          console.error('Failed to request generate-thumbnail for', id, e);
        }
        await new Promise(r => setTimeout(r, 1000));
      }
    }
    console.log('Done');
  } catch (e) {
    console.error('regenerate_thumbnails failed:', e && e.message ? e.message : e);
  }
})();