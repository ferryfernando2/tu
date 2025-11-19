const { spawn } = require('child_process');

// Simple in-process queue for ffmpeg jobs. Processes jobs sequentially to
// avoid spawning many ffmpeg processes concurrently from request handlers.
const queue = [];
let running = false;

function processNext() {
    if (running) return;
    const job = queue.shift();
    if (!job) return;
    running = true;
    try {
        const proc = spawn('ffmpeg', job.args);
        proc.stderr.on('data', (d) => {
            try { console.log(`[ffmpeg-${job.type}] ${d.toString()}`); } catch (e) {}
        });
        proc.on('close', async (code) => {
            try {
                if (typeof job.onClose === 'function') await job.onClose(code);
            } catch (e) {
                console.error('ffmpeg job onClose handler failed', e);
            }
            running = false;
            // process next job
            setImmediate(processNext);
        });
        proc.on('error', (e) => {
            console.error('ffmpeg job spawn error', e);
            running = false;
            setImmediate(processNext);
        });
    } catch (e) {
        console.error('ffmpeg job processing failed', e);
        running = false;
        setImmediate(processNext);
    }
}

function enqueueFFmpeg(args, type = 'job', onClose = null) {
    queue.push({ args, type, onClose });
    // kick the worker
    setImmediate(processNext);
    return true;
}

module.exports = { enqueueFFmpeg };
