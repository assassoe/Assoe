import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// Carica le due definizioni reali senza montare gli input React degli altri campi.
const filename = fileURLToPath(new URL('../studio/schemaTypes/article.ts', import.meta.url));
const source = ts.createSourceFile(filename, fs.readFileSync(filename, 'utf8'), ts.ScriptTarget.Latest, true);
const definitions = [];
function visit(node) {
  if (ts.isCallExpression(node) && node.expression.getText(source) === 'defineField') {
    const object = node.arguments[0];
    const name = object.properties?.find(p => p.name?.getText(source) === 'name')?.initializer;
    if (name && ['publishedAt', 'historicalUndated'].includes(name.text)) definitions.push(object.getText(source));
  }
  ts.forEachChild(node, visit);
}
visit(source);
const compiled = ts.transpileModule(`const defineField = value => value; export const fields = [${definitions.join(',')}];`, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const { fields } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const requireStudio = createRequire(fileURLToPath(new URL('../studio/package.json', import.meta.url)));
const { createSchema } = await import(requireStudio.resolve('sanity'));
const { validateDocument } = await import(requireStudio.resolve('@sanity/validation'));
const schema = createSchema({ name: 'editorial-date', types: [{
  name: 'article', type: 'document', fields,
  groups: [{ name: 'publication', title: 'Pubblicazione' }],
}] });

async function validation(publishedAt, extra = {}) {
  return validateDocument({ document: { _id: 'article-test', _type: 'article', publishedAt, ...extra }, schema });
}

test('la data reale dello schema è obbligatoria e rifiuta valori vuoti o non validi', async () => {
  assert.equal(fields.length, 2);
  for (const value of [undefined, null, '', 'not-a-date']) {
    const result = await validation(value);
    assert(result.markers.some(m => m.path.includes('publishedAt') && m.level === 'error'), JSON.stringify(result));
  }
  const valid = await validation('2026-12-01T10:00:00Z');
  assert(!valid.markers.some(m => m.path.includes('publishedAt') && m.level === 'error'));
});

test('l’opzione senza data non è editabile e i metadati storici esistenti restano compatibili', async () => {
  const historical = fields.find(f => f.name === 'historicalUndated');
  assert.equal(historical.hidden, true);
  assert.equal(historical.readOnly, true);
  assert.equal(historical.initialValue, false);
  assert(historical.deprecated.reason);
  const date = fields.find(f => f.name === 'publishedAt');
  assert.notEqual(date.hidden, true);
  assert.equal(date.group, 'publication');
  const legacy = { historicalUndated: true };
  const result = await validation('2026-12-01T10:00:00Z', legacy);
  assert(!result.markers.some(m => m.level === 'error'));
  assert.deepEqual(legacy, { historicalUndated: true });
});
