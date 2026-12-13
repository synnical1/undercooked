// npm install runs this in both the QA checkout and the VPS release directory.
// Keep the published video byte-identical to the approved fast-start master.
import {createHash} from 'node:crypto';
import {createReadStream, createWriteStream} from 'node:fs';
import {rename, rm} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';

const expected = '643146293e562054d87fcb6040945aba52c87a99cc48c91e5d0068173b7e3815';
const output = new URL('../assets/Native-Glasshouse-II-1080p.mp4', import.meta.url);
const temporary = new URL(output.href + '.' + process.pid + '.tmp');
async function* parts() {
  const hash = createHash('sha256');
  for (let i = 0; i < 24; i++) {
    const file = new URL('./loom/loom-' + String(i).padStart(2, '0'), import.meta.url);
    for await (const chunk of createReadStream(file)) {
      hash.update(chunk);
      yield chunk;
    }
  }
  if (hash.digest('hex') !== expected) throw new Error('Glasshouse II video checksum mismatch');
}

try {
  await pipeline(parts(), createWriteStream(temporary, {flags: 'wx'}));
  await rename(temporary, output);
} finally {
  await rm(temporary, {force: true});
}
