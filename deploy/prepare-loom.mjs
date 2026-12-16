// npm install runs this in both the QA checkout and the VPS release directory.
import {createHash} from 'node:crypto';
import {createReadStream, createWriteStream} from 'node:fs';
import {rename, rm} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';

async function assemble(prefix, digits, count, expected) {
  const output = new URL('../assets/Native-Glasshouse-III-R2.mp4', import.meta.url);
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
    if (hash.digest('hex') !== expected) throw new Error('Glasshouse III R2 checksum mismatch');
  }

  try {
    await pipeline(parts(), createWriteStream(temporary, {flags: 'wx'}));
    await rename(temporary, output);
  } finally {
    await rm(temporary, {force: true});
  }
}
await assemble('./glasshouse-iii-r2/part-', 3, 69,
  '349a5b362dd1fee8cec3d61850d88ec1cd8e91fe49e66ed30fd8692b814f0998');
