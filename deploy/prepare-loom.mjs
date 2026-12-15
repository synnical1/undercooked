// npm install runs this in both the QA checkout and the VPS release directory.
import {createHash} from 'node:crypto';
import {createReadStream, createWriteStream} from 'node:fs';
import {rename, rm} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';

async function assemble(size, prefix, digits, count, expected) {
  const output = new URL('../assets/Native-Glasshouse-II-' + size + '.mp4', import.meta.url);
  const temporary = new URL(output.href + '.' + process.pid + '.tmp');
  async function* parts() {
    const hash = createHash('sha256');
    for (let i = 0; i < count; i++) {
      const file = new URL(prefix + String(i).padStart(digits, '0'), import.meta.url);
      for await (const chunk of createReadStream(file)) {
        hash.update(chunk);
        yield chunk;
      }
    }
    if (hash.digest('hex') !== expected) throw new Error('Glasshouse II ' + size + ' checksum mismatch');
  }

  try {
    await pipeline(parts(), createWriteStream(temporary, {flags: 'wx'}));
    await rename(temporary, output);
  } finally {
    await rm(temporary, {force: true});
  }
}

await assemble('1080p', './loom/loom-', 2, 24,
  '643146293e562054d87fcb6040945aba52c87a99cc48c91e5d0068173b7e3815');
await assemble('4K', './glasshouse-4k/part-', 3, 56,
  '9dd052d4991fd241ff4bae594e033b353860dfc64678ac3b92f90f3ae1cef4c2');
