import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { legacyAidForm } from './helpers/legacy-aid-form.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireStudio = createRequire(`${root}studio/package.json`);
const source = fs.readFileSync(`${root}studio/schemaTypes/AidFormInput.tsx`, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText
  .replace(/from ["']react\/jsx-runtime["']/, `from ${JSON.stringify(pathToFileURL(requireStudio.resolve('react/jsx-runtime')).href)}`)
  .replace("from '@sanity/ui'", `from ${JSON.stringify(pathToFileURL(requireStudio.resolve('@sanity/ui')).href)}`)
  .replace("from 'sanity'", `from ${JSON.stringify(pathToFileURL(requireStudio.resolve('sanity')).href)}`)
  .replace("from '../../shared/legacyAidForm'", `from ${JSON.stringify(pathToFileURL(`${root}shared/legacyAidForm.ts`).href)}`);
const { AidFormInput } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

function importButton(node) {
  if (!node?.props) return undefined;
  if (typeof node.props.onClick === 'function') return node;
  return [node.props.children].flat().map(importButton).find(Boolean);
}

test('aprire il modulo non scrive dati e l’importazione esplicita copia soltanto le sezioni', () => {
  const changes = [];
  const value = legacyAidForm();
  const before = structuredClone(value);
  const view = AidFormInput({ value, renderDefault: () => 'editor', onChange: (patch) => changes.push(patch) });
  assert.equal(changes.length, 0);
  const button = importButton(view);
  assert.equal(button.props.text, 'Importa i campi precedenti nelle sezioni');
  button.props.onClick();
  assert.equal(changes.length, 1);
  assert.equal(changes[0].type, 'set');
  assert.deepEqual(changes[0].path, ['sections']);
  assert.deepEqual(changes[0].value.map(({ fields }) => fields.length), [5, 5, 4]);
  assert.equal(changes[0].value[0].title, value.requestLabels.donation);
  assert.deepEqual(value, before);
});

test('le sezioni già modificate e i documenti nuovi non vengono sostituiti', () => {
  const editor = { id: 'editor' };
  for (const value of [undefined, {}, { ...legacyAidForm(), sections: [] }, { ...legacyAidForm(), sections: [{ title: 'Manuale' }] }]) {
    assert.equal(AidFormInput({ value, renderDefault: () => editor, onChange: () => assert.fail('Nessuna scrittura attesa') }), editor);
  }
});

test('i permessi di sola lettura impediscono la patch e i dati corrotti restano disponibili nell’editor', () => {
  const readonly = AidFormInput({ value: legacyAidForm(), readOnly: true, renderDefault: () => 'editor', onChange: () => assert.fail('Documento in sola lettura') });
  const button = importButton(readonly);
  assert.equal(button.props.disabled, true);
  button.props.onClick();
  const invalid = AidFormInput({ value: { ...legacyAidForm(), fields: [null] }, renderDefault: () => 'editor', onChange: () => assert.fail('Nessuna scrittura attesa') });
  assert.equal(importButton(invalid), undefined);
  assert.equal(invalid.props.children[1], 'editor');
});
