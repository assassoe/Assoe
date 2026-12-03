import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { INITIAL_AID_FORM } from '../shared/aidForm.ts';
import { legacyAidForm } from './helpers/legacy-aid-form.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const requireStudio = createRequire(`${root}studio/package.json`);
const sanityUrl = pathToFileURL(requireStudio.resolve('sanity')).href;
const { createSchema } = await import(sanityUrl);
const { validateDocument, validateDocumentWithWorkspace } = await import(requireStudio.resolve('@sanity/validation'));
const source = fs.readFileSync(`${root}studio/schemaTypes/aidForm.ts`, 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText
  .replace("from 'sanity'", `from ${JSON.stringify(sanityUrl)}`)
  .replace("from '../../shared/aidForm'", `from ${JSON.stringify(pathToFileURL(`${root}shared/aidForm.ts`).href)}`)
  .replace("from '../../shared/aidFormDelivery'", `from ${JSON.stringify(pathToFileURL(`${root}shared/aidFormDelivery.ts`).href)}`)
  .replace("import { AidFormInput } from './AidFormInput';", 'const AidFormInput = () => null;');
const { aidForm, aidFormField } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`);
const schema = createSchema({ name: 'aid-form', types: [aidForm, aidFormField] });
const document = (extra = {}) => ({ _id: 'aidForm', _type: 'aidForm', ...structuredClone(INITIAL_AID_FORM), ...extra });
// Riproduce il contesto Studio: il validatore CLI converte in warning le regole degli oggetti.
const validate = async (value) => ({ markers: await validateDocumentWithWorkspace({
  document: value, workspace: { schema }, environment: 'studio', customValidation: true,
  getClient: () => { throw new Error('La validazione locale non deve accedere alla rete.'); },
  getDocumentExists: async () => true,
}) });

test('lo schema reale prepara campi e percorsi senza attivare il modulo o inventare il destinatario', async () => {
  assert.equal(aidForm.initialValue.enabled, false);
  assert.equal(aidForm.initialValue.recipientEmail, undefined);
  assert.equal((await validate(document())).markers.some(({ level }) => level === 'error'), false);
  const active = await validate(document({ enabled: true, recipientEmail: 'segreteria@example.org' }));
  assert.equal(active.markers.some(({ level }) => level === 'error'), false);
  const sections = aidForm.fields.find(({ name }) => name === 'sections');
  assert.equal(sections.of[0].title, 'Sezione');
  assert.equal(sections.of[0].fields.find(({ name }) => name === 'fields').of[0].type, 'aidFormField');
  const fields = aidFormField.fields;
  assert.equal(fields.find(({ name }) => name === 'showFor').hidden, true);
  const options = fields.find(({ name }) => name === 'options');
  assert.equal(options.hidden({ parent: { kind: 'text' } }), true);
  assert.equal(options.hidden({ parent: { kind: 'select' } }), false);
});

test('lo schema ammette una sezione creata dall’editor e rifiuta sezioni o destinatari non validi', async () => {
  const custom = { _key: 'nuova-richiesta', _type: 'aidFormSection', title: 'Nuova richiesta', fields: [{ _key: 'dettagli', _type: 'aidFormField', label: 'Dettagli', kind: 'textarea', required: true }] };
  const valid = await validate(document({ enabled: true, recipientEmail: 'segreteria@example.org', sections: [custom] }));
  assert.equal(valid.markers.some(({ level }) => level === 'error'), false);
  for (const extra of [
    { recipientEmail: '' },
    { recipientEmail: 'non-email' },
    { sections: [] },
    { sections: [{ ...custom, title: '' }] },
    { sections: [{ ...custom, fields: [] }] },
    { sections: [{ ...custom, fields: [{ ...custom.fields[0], kind: 'file' }] }] },
  ]) {
    const result = await validate(document({ enabled: true, recipientEmail: 'segreteria@example.org', ...extra }));
    assert.ok(result.markers.some(({ level }) => level === 'error'), JSON.stringify({ extra, markers: result.markers }));
  }
});

test('i vecchi fields, requestLabels e showFor sono riconosciuti e conservati senza avvisi unknown', async () => {
  for (const name of ['fields', 'requestLabels']) {
    const field = aidForm.fields.find((item) => item.name === name);
    assert.equal(field.hidden, true);
    assert.equal(field.readOnly, true);
  }
  const visibility = aidFormField.fields.find(({ name }) => name === 'showFor');
  assert.equal(visibility.hidden, true);
  assert.equal(visibility.readOnly, true);
  const result = await validateDocument({ document: legacyAidForm(), schema, customValidation: true });
  assert.deepEqual(result.markers, []);
});

test('il servizio di invio nasce su FormSubmit e Google richiede un endpoint pubblico valido', async () => {
  assert.equal(aidForm.initialValue.delivery.provider, 'formsubmit');
  const delivery = aidForm.fields.find(({ name }) => name === 'delivery');
  const url = delivery.fields.find(({ name }) => name === 'appsScriptUrl');
  assert.equal(url.hidden({ parent: { provider: 'formsubmit' } }), true);
  assert.equal(url.hidden({ parent: { provider: 'googleAppsScript' } }), false);
  for (const appsScriptUrl of [undefined, 'https://evil.example/exec', 'https://script.google.com/macros/s/example/dev']) {
    const result = await validate(document({ enabled: true, recipientEmail: 'segreteria@example.org', delivery: { provider: 'googleAppsScript', appsScriptUrl } }));
    assert.ok(result.markers.some(({ level }) => level === 'error'));
  }
  const valid = await validate(document({ enabled: true, recipientEmail: 'segreteria@example.org', delivery: { provider: 'googleAppsScript', appsScriptUrl: 'https://script.google.com/macros/s/example-deployment/exec' } }));
  assert.equal(valid.markers.some(({ level }) => level === 'error'), false);
});
