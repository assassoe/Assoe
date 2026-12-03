import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, parse } from 'groq-js';
import { legacyAidFormSections } from '../shared/legacyAidForm.ts';
import { parseAidForm } from '../shared/aidForm.ts';
import { aidFormQuery } from '../src/content/providers/sanityQueries.ts';
import { legacyAidForm } from './helpers/legacy-aid-form.mjs';

test('copia i campi precedenti nelle sezioni conservando le personalizzazioni e i dati originali', () => {
  const raw = legacyAidForm();
  const before = structuredClone(raw);
  const sections = legacyAidFormSections(raw);
  assert.deepEqual(sections.map(({ title }) => title), ['Offro beni (manuale)', 'Cerco un bene', 'Aiuto alimentare']);
  assert.deepEqual(sections.map(({ fields }) => fields.length), [5, 5, 4]);
  assert.deepEqual(sections[0].fields.map(({ _key }) => _key), ['categoria-dono', 'descrizione-dono', 'comune', 'nome', 'recapito']);
  assert.deepEqual(sections[0].fields[0].options, raw.fields[0].options);
  assert.equal(sections[0].fields[0].required, false);
  assert.equal(sections[0].fields[1].help, 'Suggerimento manuale');
  assert.ok(sections.every(({ fields }) => fields.every((field) => !Object.hasOwn(field, 'showFor'))));
  assert.deepEqual(raw, before);
  assert.ok(!Object.hasOwn(raw, 'sections'));
  const normalized = parseAidForm({ ...raw, enabled: true });
  assert.equal(normalized.sections[0].title, 'Offro beni (manuale)');
  assert.equal(normalized.sections[0].fields[0].required, false);
});

test('non sostituisce sezioni esistenti o intenzionalmente vuote e ignora documenti senza vecchi campi', () => {
  for (const sections of [[], [{ _key: 'manuale', title: 'Sezione manuale' }], 'dato da correggere']) {
    const raw = { ...legacyAidForm(), sections };
    const before = structuredClone(raw);
    assert.equal(legacyAidFormSections(raw), undefined);
    assert.deepEqual(raw, before);
  }
  for (const value of [undefined, null, false, 'testo', [], {}, { fields: [] }, { fields: 'non valido' }]) {
    assert.equal(legacyAidFormSections(value), undefined);
  }
  const raw = legacyAidForm();
  raw.requestLabels = null;
  assert.equal(legacyAidFormSections(raw)[0].title, 'Ho qualcosa da donare');
});

test('se dati o condizioni precedenti sono corrotti non scarta campi e non modifica il documento', () => {
  for (const bad of [null, [], 42, { ...legacyAidForm().fields[0], showFor: 'donation' }, { ...legacyAidForm().fields[0], showFor: ['sconosciuta'] }]) {
    const raw = { ...legacyAidForm(), fields: [bad] };
    const before = structuredClone(raw);
    assert.throws(() => legacyAidFormSections(raw), /conservati/);
    assert.deepEqual(raw, before);
  }
  for (const requestLabels of ['non valido', []]) {
    assert.throws(() => legacyAidFormSections({ ...legacyAidForm(), requestLabels }), /etichette precedenti/i);
  }
});

test('la query conserva il modello precedente quando le sezioni non sono ancora state importate', async () => {
  const raw = { ...legacyAidForm(), _id: 'aidForm', enabled: true };
  const projected = await (await evaluate(parse(aidFormQuery), { dataset: [raw] })).get();
  assert.equal(projected.sections, null);
  assert.deepEqual(parseAidForm(projected), parseAidForm(raw));
});
