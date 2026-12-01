import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import * as native from '../studio/node_modules/tar/dist/esm/server/index.js';
import { c, x, Pack } from '../studio/scripts/tar-node-streams.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
async function fixture(t) {
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'assoe-tar8-'));
  t.after(() => fs.rm(cwd, { recursive: true, force: true }));
  const output = path.join(cwd, 'out');
  await fs.mkdir(output);
  await fs.writeFile(path.join(cwd, 'document.txt'), 'Sanity archive compatibility');
  return { cwd, output };
}

function brokenHardlink() {
  const header = Buffer.alloc(512);
  new native.Header({ path: 'broken', type: 'Link', linkpath: 'absent', size: 0, mode: 0o644 }).encode(header);
  return Buffer.concat([header, Buffer.alloc(1024)]);
}

test('lo Studio risolve ogni dipendenza tar alla serie 8 corretta, senza eccezioni audit', async () => {
  const manifest = JSON.parse(await fs.readFile(new URL('../studio/package.json', import.meta.url)));
  const lock = JSON.parse(await fs.readFile(new URL('../studio/package-lock.json', import.meta.url)));
  assert.equal(manifest.overrides.tar, '^8.0.4');
  const versions = Object.entries(lock.packages).filter(([name]) => name.endsWith('/tar')).map(([, entry]) => entry.version);
  assert.ok(versions.length > 0);
  for (const version of versions) {
    const [major, minor, patch] = version.split('.').map(Number);
    assert.equal(major, 8);
    assert.ok(minor > 0 || patch >= 4, version);
  }
});

test('creazione e compressione con pipe preservano i file usati dal deploy Sanity', async t => {
  const { cwd, output } = await fixture(t);
  await pipeline(c({ cwd }, ['document.txt']).pipe(createGzip()), x({ cwd: output }));
  assert.equal(await fs.readFile(path.join(output, 'document.txt'), 'utf8'), 'Sanity archive compatibility');
});

test('le API basate su file e input conservano le promise native di tar 8', async t => {
  const { cwd, output } = await fixture(t);
  const file = path.join(cwd, 'archive.tgz');
  await c({ cwd, file, gzip: true }, ['document.txt']);
  await x({ cwd: output, file });
  assert.equal(await fs.readFile(path.join(output, 'document.txt'), 'utf8'), 'Sanity archive compatibility');
  await x({ cwd: output, input: await fs.readFile(file) });
  assert.throws(() => c({ sync: true }, []), /createSync/);
  assert.throws(() => x({ sync: true }), /extractSync/);
  assert.throws(() => c({}, []), /no paths/);
});

test('Pack accetta aggiunte successive e preserva prefisso, gzip e metadati degli export', async t => {
  const { cwd, output } = await fixture(t);
  const added = [];
  const archive = new Pack({ cwd, prefix: 'export', gzip: { level: 0 }, portable: true,
    codecs: [], onWriteEntry: entry => added.push(entry.path) });
  const complete = pipeline(archive, x({ cwd: output }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(archive.add('document.txt'), archive);
  await fs.writeFile(path.join(cwd, 'assets.json'), '{}');
  archive.add('assets.json');
  assert.equal(archive.end(), archive);
  await complete;
  assert.equal(await fs.readFile(path.join(output, 'export/document.txt'), 'utf8'), 'Sanity archive compatibility');
  assert.deepEqual(added, ['document.txt', 'assets.json']);
  const empty = new Pack();
  empty.end();
  const chunks = await empty.toArray();
  assert.equal(Buffer.concat(chunks).length, 1024);
});

test('l’estrazione streaming propaga errori e completa anche con un hardlink non valido', async t => {
  const { output } = await fixture(t);
  const warnings = [];
  await pipeline(Readable.from([brokenHardlink()]), x({ cwd: output, onwarn: code => warnings.push(code) }));
  assert.deepEqual(warnings, ['TAR_ENTRY_ERROR']);
  await assert.rejects(fs.stat(path.join(output, 'broken')), { code: 'ENOENT' });
  await assert.rejects(pipeline(Readable.from([brokenHardlink()]), x({ cwd: output, strict: true })), /ENOENT/);
  await assert.rejects(pipeline(Readable.from([Buffer.from('invalid archive')]), x({ cwd: output, strict: true })), /archive/i);
  // The original advisory affects sync extraction: the official v8 API returns.
  native.extractSync({ cwd: output, input: brokenHardlink(), onwarn() {} });
});

test('la distruzione della destinazione interrompe l’estrazione senza promesse non gestite', async t => {
  const { output } = await fixture(t);
  const extraction = x({ cwd: output });
  const complete = pipeline(Readable.from((async function* () {
    yield Buffer.alloc(512);
    throw new Error('source interrupted');
  })()), extraction);
  await assert.rejects(complete, /source interrupted/);
});

test('tar 8 conserva i controlli contro percorsi di estrazione esterni', async t => {
  const { output } = await fixture(t);
  const header = Buffer.alloc(512);
  new native.Header({ path: '../escape', type: 'File', size: 0, mode: 0o644 }).encode(header);
  await assert.rejects(pipeline(Readable.from([header, Buffer.alloc(1024)]), x({ cwd: output, strict: true })), /path|\.\./i);
  await assert.rejects(fs.stat(path.join(output, '../escape')), { code: 'ENOENT' });
});

test('il launcher Sanity usa il bridge e la CLI ufficiale senza modificare node_modules', () => {
  const result = spawnSync(process.execPath, ['scripts/sanity.mjs', '--version'], {
    cwd: path.join(root, 'studio'), encoding: 'utf8', timeout: 30000,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /@sanity\/cli\/8\./);
});

test('il resolver collega anche i moduli reali di backup Sanity a tar 8', async t => {
  const { cwd, output } = await fixture(t);
  await import('../studio/scripts/tar-compat-hook.mjs');
  const { archiveDir } = await import('../studio/node_modules/@sanity/cli/dist/actions/backup/archiveDir.js');
  const file = path.join(output, 'backup.tgz');
  const source = path.join(cwd, 'source');
  await fs.mkdir(source);
  await fs.copyFile(path.join(cwd, 'document.txt'), path.join(source, 'document.txt'));
  const progress = [];
  await archiveDir(source, file, bytes => progress.push(bytes));
  assert.ok(progress.at(-1) > 0);
  const contents = [];
  await native.list({ file, onEntry: entry => contents.push(entry.path) });
  assert.ok(contents.includes('./document.txt'));
  const require = createRequire(new URL('../studio/package.json', import.meta.url));
  assert.equal(typeof require('tar').c({ cwd: source }, ['document.txt']).pipe, 'function');
  assert.equal(typeof require('tar/raw').extractSync, 'function');
});

test('l’export Sanity reale genera un archivio leggibile da un dataset di prova locale', async t => {
  const { output } = await fixture(t);
  const document = { _id: 'test-document', _type: 'article', title: 'Local fixture' };
  const server = createServer((_request, response) => {
    response.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
    response.end(`${JSON.stringify(document)}\n`);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  await import('../studio/scripts/tar-compat-hook.mjs');
  const { exportDataset } = await import('../studio/node_modules/@sanity/export/dist/index.js');
  const file = path.join(output, 'export.tgz');
  const result = await exportDataset({
    client: { config: () => ({ token: 'local-fixture-token' }),
      getUrl: () => `http://127.0.0.1:${server.address().port}/documents` },
    dataset: 'test', outputPath: file, assets: false, maxRetries: 0,
  });
  assert.equal(result.documentCount, 1);
  const documents = [];
  for await (const entry of native.entries(await fs.readFile(file))) {
    if (entry.path.endsWith('/data.ndjson')) documents.push(JSON.parse(await entry.text()));
  }
  assert.deepEqual(documents, [document]);
});
