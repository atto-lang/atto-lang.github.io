import { setTimeout as sleep } from 'node:timers/promises';

export async function waitForProjectZip(read, attempts = 100) {
  // Chromium can create the destination before writing its contents.
  // projectZip ends every archive with a 22-byte, comment-free directory record.
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (attempt) await sleep(100);
    try {
      const zip = await read();
      const end = zip.length - 22;
      if (end >= 0 && zip.readUInt32LE(end) === 0x06054b50 &&
          zip.readUInt32LE(end + 16) + zip.readUInt32LE(end + 12) === end) return zip;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  throw new Error('ZIP download did not complete before timeout');
}
