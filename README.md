# AppChat Server - Local development

This server can run using a local SQLite file (no external DB required) or Postgres when `DATABASE_URL` is set.

Quick start (SQLite, no Docker)

1) Install dependencies:

```powershell
cd .\server
npm install
```

2) Start the server using the built-in SQLite fallback:

```powershell
$env:USE_SQLITE = "true"
npm start
```

The server will create `server/database/appchat.sqlite` and the necessary tables automatically.

If you prefer Postgres, set `DATABASE_URL` in your environment before starting the server. The server will use Postgres when `DATABASE_URL` is present.

Security note: remove or rotate credentials in `.env` before publishing the repository and avoid committing DB files to VCS.

## ffmpeg and video transcoding

This server can optionally transcode uploaded videos (to H.264 + AAC) to
improve mobile compatibility. That requires `ffmpeg` (and `ffprobe`) to be installed on your host.

To check if `ffmpeg` is available, run:

```powershell
ffmpeg -version
ffprobe -version
```

Install ffmpeg:

Linux (Debian/Ubuntu):
```bash
sudo apt update
sudo apt install -y ffmpeg
```

macOS (Homebrew):
```bash
brew install ffmpeg
```

Windows (chocolatey):
```powershell
choco install ffmpeg
```

After installing, the server will detect ffmpeg at startup and enable auto-transcode by default. To disable it, set env var `AUTO_TRANSCODE=false`.

You can query the server programmatically to confirm:

```
curl http://localhost:8080/admin/ffmpeg-status

If thumbnails are missing for previously uploaded videos, you can regenerate them using an admin endpoint:

1) Manually trigger for a single video (server must be running):

```powershell
curl -X POST http://localhost:8080/videos/<videoId>/generate-thumbnail
```

2) Bulk regenerate for all videos that lack a thumbnail using the provided script (server must be running):

```powershell
node server/tools/regenerate_thumbnails.js
```

This runs `ffmpeg` to extract a frame (2s) and updates the video record `thumbnailUrl` in the DB.

Note when running in cloud environments:

- Ensure that `ffmpeg` is installed on your host and is available via the PATH. Some cloud build images do not include ffmpeg by default; install it using your environment's package manager.
- Make sure the `server/uploads/thumbnails` directory is mounted on persistent storage (e.g., an attached volume, S3-backed filesystem, or a writeable folder that remains after container restarts). Otherwise, regenerated thumbnails will be lost when containers are restarted.
- If the server uses Postgres, `thumbnailUrl` maps to the `thumbnailurl` column in the DB; use `db.updateVideo(videoId, { thumbnailUrl: '/uploads/thumbnails/xxx' })` or the `POST /videos/:id/generate-thumbnail` endpoint to update metadata.
- The `regenerate_thumbnails.js` script accepts the server base URL as the first argument or via env var `REGEN_BASE_URL` (e.g., `node server/tools/regenerate_thumbnails.js https://myserver.example.com`).
```

