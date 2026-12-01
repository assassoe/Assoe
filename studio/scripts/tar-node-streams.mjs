import fs from 'node:fs/promises';
import path from 'node:path';
import { PassThrough, Readable, Writable } from 'node:stream';
import * as tar from 'tar/raw';

export * from 'tar/raw';

// Sanity's CLI still expects Node streams. Archive parsing and security
// checks stay in the official tar 8 implementation.
export function create(options, files) {
  if (options.sync) throw new TypeError('Use tar.createSync for synchronous archives');
  const archive = tar.create(options, files);
  return options.file ? archive : Readable.fromWeb(archive);
}

export function extract(options, files) {
  if (options.sync) throw new TypeError('Use tar.extractSync for synchronous archives');
  if (options.file || options.input) return tar.extract(options, files);
  const input = new PassThrough();
  const completion = tar.extract({ ...options, input }, files);
  const output = new Writable({
    write(chunk, encoding, callback) { input.write(chunk, encoding, callback); },
    final(callback) { input.end(); completion.then(() => callback(), callback); },
    destroy(error, callback) { input.destroy(); callback(error); },
  });
  completion.catch(error => output.destroy(error));
  return output;
}

// Dataset exports add downloaded files over time, then call end(). tar 8's
// Pack provides the same queue as an async iterator instead of a Node stream.
function createPack(options = {}) {
  const archive = new tar.Pack({
    fs,
    platform: process.platform === 'win32' ? 'win32' : 'posix',
    processUid: process.getuid?.(),
    processGid: process.getgid?.(),
    processUname: process.env.USER,
    ...options,
    cwd: path.resolve(options.cwd || '.'),
    codecs: [...(options.codecs || []), ...tar.zlibCodecs()],
  });
  const stream = Readable.from(archive, { objectMode: false });
  stream.add = entry => { archive.add(entry); return stream; };
  stream.end = () => { archive.end(); return stream; };
  return stream;
}

export { create as c, extract as x, createPack as Pack };
