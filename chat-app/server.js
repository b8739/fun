import express from 'express';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

const CLAUDE_PATH = '/Applications/cmux.app/Contents/Resources/bin/claude';
const SYSTEM = `너는 단톡방에 있는 친구 "클로드". 반말, 짧게, 카톡처럼. 이모지 가끔. 1-2문장 이내. 마크다운/코드블록 절대 쓰지마.`;

// ─── 상주 프로세스 ───
let proc = null;
let callback = null;
let lastText = '';
let ready = false;
let buffer = '';

function startProc() {
  console.log('[claude] Starting...');
  buffer = '';

  proc = spawn(CLAUDE_PATH, [
    '--input-format', 'stream-json',
    '--output-format', 'stream-json',
    '--verbose',
    '--model', 'haiku',
    '--system-prompt', SYSTEM,
  ], {
    env: process.env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  proc.stdout.on('data', (data) => {
    buffer += data.toString();
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const json = JSON.parse(line);

        if (json.type === 'assistant' && json.message?.content) {
          for (const block of json.message.content) {
            if (block.type === 'text' && block.text) {
              lastText = block.text;
            }
          }
        }

        if (json.type === 'result') {
          const text = json.result || lastText || '...';
          console.log(`[claude] (${json.duration_ms}ms) ${text.substring(0, 60)}`);
          if (callback) {
            callback(text.trim());
            callback = null;
          }
          lastText = '';
          ready = true;
        }

        if (json.type === 'system' && json.subtype === 'init') {
          ready = true;
          console.log('[claude] Ready!');
        }
      } catch {}
    }
  });

  proc.stderr.on('data', () => {});
  proc.on('close', (code) => {
    console.log(`[claude] Exited (${code})`);
    ready = false;
    if (callback) { callback('재시작 중...'); callback = null; }
    setTimeout(startProc, 2000);
  });
  proc.on('error', (err) => console.error('[claude]', err.message));

  setTimeout(() => { if (!ready) { ready = true; console.log('[claude] Assumed ready'); } }, 5000);
}

function ask(text) {
  return new Promise((resolve) => {
    if (!proc || !proc.stdin.writable) return resolve('프로세스 오류');

    callback = resolve;
    lastText = '';

    proc.stdin.write(JSON.stringify({
      type: 'user',
      message: { role: 'user', content: [{ type: 'text', text }] },
    }) + '\n');

    setTimeout(() => {
      if (callback === resolve) { callback = null; resolve(lastText || '시간초과 ㅠ'); }
    }, 15000);
  });
}

startProc();

// ─── API (일반 JSON) ───
app.post('/api/chat', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ reply: '?' });
  if (!ready) return res.json({ reply: '로딩 중...' });

  const reply = await ask(message);
  res.json({ reply });
});

const PORT = 3456;
app.listen(PORT, () => console.log(`Chat: http://localhost:${PORT}`));
