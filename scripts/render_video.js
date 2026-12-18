import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(__dirname);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { timeline: '', audio: '', outPath: '', quality: 'hd', stillOnly: false };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--timeline') out.timeline = args[++i];
    else if (args[i] === '--audio') out.audio = args[++i];
    else if (args[i] === '--out') out.outPath = args[++i];
    else if (args[i] === '--quality') out.quality = args[++i];
    else if (args[i] === '--still-only') out.stillOnly = true;
  }
  if (!out.timeline || !out.outPath) {
    throw new Error('Usage: node scripts/render_video.js --timeline <json> --out <mp4_or_dir> [--audio <wav>] [--quality preview|hd] [--still-only]');
  }
  return out;
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const safePath = path.normalize(path.join(rootDir, urlPath === '/' ? '/index.html' : urlPath));
      if (!safePath.startsWith(rootDir)) { res.writeHead(403); res.end('Forbidden'); return; }
      fs.readFile(safePath, (err, data) => {
        if (err) { res.writeHead(404); res.end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(safePath)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, url: `http://127.0.0.1:${server.address().port}` }));
  });
}

async function main() {
  const { timeline: tlPath, audio, outPath, quality, stillOnly } = parseArgs();
  const tl = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
  const fps = tl.meta.fps;
  const totalFrames = tl.meta.total_frames;

  const { server, url } = await startStaticServer(path.join(ROOT, 'src'));
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
  });

  try {
    const context = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.goto(`${url}/index.html`, { waitUntil: 'load' });
    await page.evaluate((data) => window.initTimeline(data), tl);
    await page.waitForFunction(() => window.__READY__ === true);

    if (stillOnly) {
      fs.mkdirSync(outPath, { recursive: true });
      const sampleIndices = [0, 3, 4, 7, 8, 9, 11, 14];
      for (const idx of sampleIndices) {
        const sh = tl.shots[idx];
        if (!sh) continue;
        const f = sh.start_frame + Math.floor(sh.frame_count * 0.65);
        await page.evaluate((frameIdx) => window.renderFrame(frameIdx), f);
        const dst = path.join(outPath, `preview_shot_${String(idx + 1).padStart(2, '0')}_${sh.scene}.png`);
        await page.screenshot({ path: dst, type: 'png' });
        console.log(`[preview] Saved ${dst}`);
      }
      return;
    }

    fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
    const scaleArgs = quality === 'preview' ? ['-vf', 'scale=540:960'] : [];
    const ffmpegArgs = [
      '-y',
      '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(fps), '-i', '-',
      ...(audio ? ['-i', audio] : []),
      ...scaleArgs,
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps),
      ...(audio ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : []),
      '-movflags', '+faststart',
      outPath,
    ];

    const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => {
      ffmpeg.on('error', rej);
      ffmpeg.on('close', (c) => (c === 0 ? res() : rej(new Error(`FFmpeg exited ${c}`))));
    });

    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate((frameIdx) => window.renderFrame(frameIdx), f);
      const buf = await page.screenshot({ type: 'png' });
      if (!ffmpeg.stdin.write(buf)) {
        await new Promise((r) => ffmpeg.stdin.once('drain', r));
      }
      if (f % 90 === 0 || f === totalFrames - 1) {
        console.log(`[render] Frame ${f + 1}/${totalFrames} (${(((f + 1) / totalFrames) * 100).toFixed(1)}%)`);
      }
    }
    ffmpeg.stdin.end();
    await done;
    console.log(`[render] Complete -> ${outPath}`);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
