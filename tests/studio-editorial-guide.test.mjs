import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { JSDOM } from 'jsdom';
import { editorialGuide } from '../studio/editorial/guide.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireStudio = createRequire(path.join(root, 'studio/package.json'));
const moduleUrl = (name) => pathToFileURL(requireStudio.resolve(name)).href;

async function guideComponent(t) {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'assoe-editorial-guide-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.writeFileSync(path.join(fixture, 'ui.mjs'), `
    import {createElement as h} from ${JSON.stringify(moduleUrl('react'))};
    export const Box=({as='div', children, id, className})=>h(as,{id,className},children);
    export const Card=Box; export const Container=Box; export const Stack=Box;
    export const Heading=({as='h2',children,id})=>h(as,{id},children);
    export const Text=({children})=>h('p',null,children);
  `);
  const source = fs.readFileSync(path.join(root, 'studio/editorial/EditorialGuidePane.tsx'), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const imports = {
    'react': moduleUrl('react'), 'react/jsx-runtime': moduleUrl('react/jsx-runtime'),
    '@sanity/ui': pathToFileURL(path.join(fixture, 'ui.mjs')).href,
    './guide': pathToFileURL(path.join(root, 'studio/editorial/guide.ts')).href,
  };
  fs.writeFileSync(path.join(fixture, 'guide.mjs'), compiled
    .replace(/import ['"]\.\/editorialGuide\.css['"];?/, '')
    .replace(/from (["'])([^"']+)\1/g, (_match, _quote, specifier) => `from ${JSON.stringify(imports[specifier] ?? specifier)}`));
  const { EditorialGuidePane } = await import(pathToFileURL(path.join(fixture, 'guide.mjs')).href);
  const React = await import(moduleUrl('react'));
  const { renderToStaticMarkup } = await import(moduleUrl('react-dom/server'));
  return () => new JSDOM(renderToStaticMarkup(React.createElement(EditorialGuidePane))).window.document;
}

test('la guida leggibile include indice, tutte le sezioni, tabelle, elenchi e la denominazione attuale', async (t) => {
  const render = await guideComponent(t);
  const doc = render();
  assert.equal(doc.querySelector('h1').textContent, editorialGuide.title);
  const index = doc.querySelector('nav[aria-label="Indice della guida editoriale"]');
  assert(index);
  const links = [...index.querySelectorAll('a')];
  assert.equal(links.length, editorialGuide.sections.length);
  for (const [i, section] of editorialGuide.sections.entries()) {
    assert.equal(links[i].textContent, section.title);
    assert.equal(doc.getElementById(links[i].getAttribute('href').slice(1)).textContent, section.title);
  }
  assert(doc.querySelectorAll('table').length >= 2);
  assert(doc.querySelector('ol'));
  assert(doc.querySelector('strong').textContent.includes('Asso è… La Strada Ci Insegna ODV'));
  assert.match(doc.body.textContent, /La data di pubblicazione è obbligatoria/);
  assert.match(doc.body.textContent, /Senza iniziativa/);
  assert.doesNotMatch(doc.body.textContent, /\*\*/);
});

test('i testi della guida vengono escapati anche dentro il grassetto e le celle', async (t) => {
  const render = await guideComponent(t);
  const originalIntro = [...editorialGuide.intro];
  const originalSections = [...editorialGuide.sections];
  t.after(() => { editorialGuide.intro = originalIntro; editorialGuide.sections = originalSections; });
  editorialGuide.intro = [{ type: 'paragraph', text: '**<script>alert(1)</script>** e <img src=x onerror=alert(1)>' }];
  editorialGuide.sections = [{ id: 'safety', title: 'Test', blocks: [
    { type: 'table', headers: ['<img src=x>'], rows: [['<script>test</script>']] },
    { type: 'list', items: ['<iframe src=x>'] },
    { type: 'orderedList', items: ['<a href=javascript:alert(1)>'] },
    { type: 'checklist', items: ['**Verifica**'] },
  ] }];
  const doc = render();
  assert.equal(doc.querySelectorAll('script,img,iframe').length, 0);
  assert.equal(doc.querySelector('strong').textContent, '<script>alert(1)</script>');
  assert.equal(doc.querySelector('td').textContent, '<script>test</script>');
  assert.match(doc.querySelector('ol').textContent, /javascript:/);
});
