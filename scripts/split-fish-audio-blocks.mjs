import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const sourcePath = path.join(projectRoot, 'tts', 'bankei-yuki-sensei-readaloud.txt');
const outputPath = path.join(projectRoot, 'tts', 'fish-audio-copy-blocks-500bytes.md');
const plainDir = path.join(projectRoot, 'tts', 'fish-audio-byte-blocks');

const MAX_BYTES = 450;

const source = (await readFile(sourcePath, 'utf8'))
  .replace(/\r\n/g, '\n')
  .trim();

const length = (text) => Buffer.byteLength(text, 'utf8');

function splitLongUnit(text) {
  if (length(text) <= MAX_BYTES) return [text];

    const sentences = text.match(/[^。！？…\n]+[。！？…]+[）」』”"]*|[^。！？…\n]+$/g) ?? [text];
  const units = [];

  for (const sentence of sentences.map((item) => item.trim()).filter(Boolean)) {
    if (length(sentence) <= MAX_BYTES) {
      units.push(sentence);
      continue;
    }

    let remaining = sentence;
    while (length(remaining) > MAX_BYTES) {
      const chars = [...remaining];
      let end = 0;
      let bytes = 0;
      while (end < chars.length && bytes + length(chars[end]) <= MAX_BYTES) {
        bytes += length(chars[end]);
        end += 1;
      }
      const slice = chars.slice(0, end).join('');
      const breakPoint = Math.max(
        slice.lastIndexOf('、'),
        slice.lastIndexOf(' '),
        slice.lastIndexOf('　'),
      );
      const cutAt = breakPoint > 40 ? breakPoint + 1 : end;
      units.push(chars.slice(0, cutAt).join('').trim());
      remaining = chars.slice(cutAt).join('').trim();
    }
    if (remaining) units.push(remaining);
  }

  return units;
}

const speechText = source
  .replace(/^あっ結城先生\s+ー校長先生とよばれなかった校長先生ー/, 'あっ、結城先生。校長先生とよばれなかった校長先生。')
  .replace(/[ \t]*\n+[ \t]*/g, '')
  .replace(/されていることと思います盤渓小学校/g, 'されていることと思います。盤渓小学校')
  .replace(/ですよねそんな/g, 'ですよね。そんな')
  .replace(/\.{3}/g, '…')
  .replace(/言って…/g, '言って、')
  .replace(/だろうなあ…と/g, 'だろうなあ、と')
  .replace(/ました）何から/g, 'ました）。何から')
  .replace(/もしかしたら… と/g, 'もしかしたら、と')
  .trim();

const paragraphs = speechText
  .split(/\n{2,}/)
  .map((paragraph) => paragraph.trim())
  .filter(Boolean);

const units = paragraphs.flatMap(splitLongUnit);
const blocks = [];
let current = '';

for (const unit of units) {
  const candidate = current ? `${current}\n\n${unit}` : unit;
  if (length(candidate) <= MAX_BYTES) {
    current = candidate;
  } else {
    blocks.push(current);
    current = unit;
  }
}
if (current) blocks.push(current);

const overLimit = blocks.filter((block) => length(block) > 500);
if (overLimit.length > 0) {
  throw new Error(`500バイトを超えるブロックがあります: ${overLimit.map(length).join(', ')}`);
}

await mkdir(plainDir, { recursive: true });

const markdown = [
  '# Fish Audio コピペ用本文ブロック（500バイト制限対応）',
  '',
  '各ブロックはFish Audioの500バイト制限に収まるように分けています。',
  '安全のため、1ブロックあたり450バイト以内を目安にしています。',
  '番号順に1つずつ貼り付けて生成してください。',
  '',
  ...blocks.flatMap((block, index) => {
    const number = String(index + 1).padStart(2, '0');
    return [
      `## ${number}（${length(block)}バイト）`,
      '',
      '```text',
      block,
      '```',
      '',
    ];
  }),
].join('\n');

await writeFile(outputPath, `${markdown}\n`, 'utf8');

await Promise.all(
  blocks.map((block, index) => {
    const number = String(index + 1).padStart(2, '0');
    return writeFile(path.join(plainDir, `${number}.txt`), `${block}\n`, 'utf8');
  }),
);

console.log(`Created ${blocks.length} blocks.`);
console.log(`Max block length: ${Math.max(...blocks.map(length))} bytes.`);
console.log(outputPath);
