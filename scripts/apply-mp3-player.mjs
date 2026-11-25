import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const indexPath = path.join(projectRoot, 'index.html');

let html = await readFile(indexPath, 'utf8');

const oldToolbar = `  <div class="reader-toolbar" aria-label="本文読み上げ操作">
    <button class="reader-button" type="button" id="readerPlay">再生</button>
    <button class="reader-button" type="button" id="readerPause">一時停止</button>
    <button class="reader-button" type="button" id="readerStop">停止</button>
    <div class="reader-status" id="readerStatus" aria-live="polite">本文だけを読み上げます。</div>
  </div>`;

const newToolbar = `  <div class="reader-toolbar" aria-label="音声再生操作">
    <button class="reader-button reader-button-primary" type="button" id="readerPlayAll">最初から最後まで再生</button>
    <button class="reader-button" type="button" id="readerPause">一時停止</button>
    <button class="reader-button" type="button" id="readerStop">停止</button>
    <div class="reader-page-buttons" id="readerPageButtons" aria-label="ページごとの音声再生"></div>
    <div class="reader-status" id="readerStatus" aria-live="polite">音声を選んで再生できます。</div>
  </div>`;

if (!html.includes(oldToolbar)) {
  throw new Error('Toolbar block was not found.');
}
html = html.replace(oldToolbar, newToolbar);

const cssInsertionPoint = `.reader-button {
  min-width:88px;
  min-height:42px;
  border:1px solid #8da08e;
  border-radius:6px;
  background:#f7f8f0;
  color:#263832;
  font:inherit;
  line-height:1.2;
  cursor:pointer;
}`;

const cssAddition = `.reader-button {
  min-width:88px;
  min-height:42px;
  border:1px solid #8da08e;
  border-radius:6px;
  background:#f7f8f0;
  color:#263832;
  font:inherit;
  line-height:1.2;
  cursor:pointer;
}
.reader-button-primary {
  min-width:180px;
  background:#eaf1e6;
}
.reader-page-buttons {
  width:100%;
  display:flex;
  flex-wrap:wrap;
  gap:8px;
  justify-content:center;
}
.reader-page-buttons .reader-button {
  min-width:70px;
  min-height:36px;
  font-size:.92em;
}`;

if (!html.includes(cssInsertionPoint)) {
  throw new Error('Reader button CSS block was not found.');
}
html = html.replace(cssInsertionPoint, cssAddition);

const scriptStart = html.indexOf('<script>\n(() => {');
const scriptEnd = html.indexOf('</script>', scriptStart);
if (scriptStart === -1 || scriptEnd === -1) {
  throw new Error('Reader script block was not found.');
}

const newScript = `<script>
(() => {
  const playAllButton = document.getElementById('readerPlayAll');
  const pauseButton = document.getElementById('readerPause');
  const stopButton = document.getElementById('readerStop');
  const pageButtonsContainer = document.getElementById('readerPageButtons');
  const status = document.getElementById('readerStatus');

  const tracks = Array.from({ length: 24 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0');
    return \`mp3/\${number}.mp3\`;
  });

  const pageTracks = [
    { label: '1ページ', indexes: [0] },
    { label: '2ページ', indexes: [1, 2, 3, 4, 5] },
    { label: '3ページ', indexes: [6, 7, 8] },
    { label: '4ページ', indexes: [9, 10, 11] },
    { label: '5ページ', indexes: [12, 13, 14, 15] },
    { label: '6ページ', indexes: [15, 16, 17] },
    { label: '7ページ', indexes: [18, 19, 20] },
    { label: '8ページ', indexes: [21, 22, 23] },
  ];

  const audio = new Audio();
  let queue = [];
  let queuePosition = 0;
  let currentLabel = '';

  const setStatus = (message) => {
    status.textContent = message;
  };

  const setPlayingState = (isPlaying) => {
    playAllButton.disabled = isPlaying;
    pauseButton.disabled = !isPlaying;
  };

  const playCurrent = () => {
    if (queuePosition >= queue.length) {
      queue = [];
      setPlayingState(false);
      pauseButton.textContent = '一時停止';
      setStatus(\`\${currentLabel}の再生が終わりました。\`);
      return;
    }

    const trackIndex = queue[queuePosition];
    audio.src = tracks[trackIndex];
    setStatus(\`\${currentLabel}を再生中です（\${queuePosition + 1}/\${queue.length}）。\`);
    audio.play().catch(() => {
      setPlayingState(false);
      setStatus('音声を再生できませんでした。もう一度ボタンを押してください。');
    });
  };

  const startQueue = (indexes, label) => {
    audio.pause();
    queue = indexes;
    queuePosition = 0;
    currentLabel = label;
    pauseButton.textContent = '一時停止';
    setPlayingState(true);
    playCurrent();
  };

  const stopAudio = () => {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    queue = [];
    queuePosition = 0;
    currentLabel = '';
    pauseButton.textContent = '一時停止';
    setPlayingState(false);
    setStatus('停止しました。');
  };

  playAllButton.addEventListener('click', () => {
    startQueue(tracks.map((_, index) => index), '最初から最後まで');
  });

  pauseButton.addEventListener('click', () => {
    if (audio.paused) {
      audio.play().then(() => {
        pauseButton.textContent = '一時停止';
        setPlayingState(true);
        setStatus(\`\${currentLabel}を再開しました。\`);
      }).catch(() => setStatus('音声を再開できませんでした。'));
      return;
    }

    audio.pause();
    pauseButton.textContent = '再開';
    playAllButton.disabled = false;
    pauseButton.disabled = false;
    setStatus('一時停止しました。');
  });

  stopButton.addEventListener('click', stopAudio);

  audio.addEventListener('ended', () => {
    queuePosition += 1;
    playCurrent();
  });

  pageTracks.forEach((page) => {
    const button = document.createElement('button');
    button.className = 'reader-button';
    button.type = 'button';
    button.textContent = page.label;
    button.addEventListener('click', () => startQueue(page.indexes, page.label));
    pageButtonsContainer.appendChild(button);
  });

  pauseButton.disabled = true;
  window.addEventListener('beforeunload', stopAudio);
})();
</script>`;

html = `${html.slice(0, scriptStart)}${newScript}${html.slice(scriptEnd + '</script>'.length)}`;

await writeFile(indexPath, html, 'utf8');
