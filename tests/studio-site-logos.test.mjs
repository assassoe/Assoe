import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireStudio = createRequire(`${root}studio/package.json`);
const sanityUrl = pathToFileURL(requireStudio.resolve('sanity')).href;
const { PatchEvent, set, unset } = await import(sanityUrl);
const source = fs.readFileSync(`${root}studio/schemaTypes/SiteSettingsInput.tsx`, 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText
  .replace("from 'sanity'", `from ${JSON.stringify(sanityUrl)}`)
  .replace("from '../../shared/logoOverrides'", `from ${JSON.stringify(pathToFileURL(`${root}shared/logoOverrides.ts`).href)}`);
const { SiteSettingsInput } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);

test('lo Studio invia cambio principale e reset insieme senza mutazioni al montaggio', () => {
  const emitted = [];
  const doc = SiteSettingsInput({
    renderDefault: (props) => props,
    renderInput: (props) => props,
    onChange: (event) => emitted.push(event),
  });
  assert.equal(emitted.length, 0);
  const logo = doc.renderInput({ path: ['logo'], value: { asset: { _ref: 'old' } } });
  logo.onChange(PatchEvent.from(set('new', ['asset', '_ref'])));
  assert.equal(emitted.length, 1);
  assert.deepEqual(emitted[0].patches, [set('new', ['logo', 'asset', '_ref']), unset(['logoOverrides'])]);
  logo.onChange(unset());
  assert.deepEqual(emitted[1].patches, [unset(['logo']), unset(['logoOverrides'])]);
  logo.onChange([set({ top: 0.1 }, ['crop'])]);
  assert.deepEqual(emitted[2].patches, [set({ top: 0.1 }, ['logo', 'crop'])]);
  for (const path of [['associationShortName'], ['logoOverrides'], ['logoOverrides', 'home']]) {
    const props = { path, onChange: () => {} };
    assert.equal(doc.renderInput(props), props);
  }
});

test('le opzioni avanzate reali sono facoltative e chiuse per impostazione iniziale', async () => {
  const filename = `${root}studio/schemaTypes/siteSettings.ts`;
  const ast = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
  let definition;
  function visit(node) {
    if (ts.isCallExpression(node) && node.expression.getText(ast) === 'defineField') {
      const object = node.arguments[0];
      if (object.properties?.some((p) => p.name?.getText(ast) === 'name' && p.initializer?.text === 'logoOverrides')) definition = object.getText(ast);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(definition);
  const script = ts.transpileModule(`const defineField = value => value; export default ${definition}`, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
  const { default: field } = await import(`data:text/javascript;base64,${Buffer.from(script).toString('base64')}`);
  assert.deepEqual(field.options, { collapsible: true, collapsed: true });
  assert.deepEqual(field.fields.map(({ name, type }) => [name, type]), [['home', 'image'], ['header', 'image'], ['favicon', 'image']]);
  assert.equal(field.validation, undefined);
  assert(field.fields.every((item) => item.validation === undefined));
});
