import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectDir = dirname(scriptDir);
const inputPath = join(projectDir, 'index.html');
const outputPath = join(projectDir, 'tts', 'bankei-yuki-sensei-readaloud.txt');

const sourceHtml = await readFile(inputPath, 'utf8');
const mainMatch = sourceHtml.match(/<main[\s\S]*?<\/main>/);

if (!mainMatch) {
  throw new Error('Could not find <main> content in index.html');
}

let readableHtml = mainMatch[0];

readableHtml = readableHtml
  .replace(/<div class="reader-toolbar"[\s\S]*?<div class="reader-status"[\s\S]*?<\/div>\s*<\/div>/g, ' ')
  .replace(/<div class="tree-decoration"[\s\S]*?<\/div>/g, ' ')
  .replace(/<div class="credits"[\s\S]*?<\/div>/g, ' ')
  .replace(/<div class="page-number"[\s\S]*?<\/div>/g, ' ')
  .replace(/<figure class="map-figure"[\s\S]*?<\/figure>/g, ' ')
  .replace(/<div class="author"[\s\S]*?<\/div>/g, ' ');

const text = readableHtml
  .replace(/<rt[\s\S]*?<\/rt>/g, '')
  .replace(/<br\s*\/?>/g, '\n')
  .replace(/<\/(h1|p|div)>/g, '\n\n')
  .replace(/<[^>]+>/g, '')
  .replace(/\[[0-9]+\]/g, ' ')
  .replace(/（ばんのさわ）/g, ' ')
  .replace(/（※）/g, ' ')
  .replace(/金剛石/g, 'コンゴウセキ')
  .replace(/村中/g, 'ムラジュウ')
  .replace(/[ \t]+\n/g, '\n')
  .replace(/\n[ \t]+/g, '\n')
  .replace(/\n{3,}/g, '\n\n')
  .replace(/[ \t]{2,}/g, ' ')
  .replace(/([。！？])\s+/g, '$1\n')
  .trim();

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${text}\n`, 'utf8');

console.log(outputPath);
