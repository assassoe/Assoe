import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, parse } from 'groq-js';
import { INITIAL_AID_FORM, AID_FIELD_TYPES, parseAidForm, aidFormError } from '../shared/aidForm.ts';
import { createSanityRepository } from '../src/content/providers/sanity.ts';
import { aidFormQuery } from '../src/content/providers/sanityQueries.ts';

const valid = () => structuredClone({ ...INITIAL_AID_FORM, enabled: true, recipientEmail: ' segreteria@example.org ' });
const field = () => structuredClone(INITIAL_AID_FORM.sections[0].fields[0]);
const section = () => structuredClone(INITIAL_AID_FORM.sections[0]);

test('il modulo resta sospeso se assente o disattivato e richiede un recapito esplicito quando attivo', () => {
  for (const value of [undefined, null, {}, INITIAL_AID_FORM, { enabled: false, sections: 'bozza incompleta' }]) {
    assert.equal(parseAidForm(value), null);
    assert.equal(aidFormError(value), true);
  }
  assert.throws(() => parseAidForm({ ...INITIAL_AID_FORM, enabled: true }), /Email destinataria/);
  assert.equal(parseAidForm(valid()).recipient, 'segreteria@example.org');
});

test('il codice pubblico sostituisce la casella e rifiuta valori estranei', () => {
  const code = '0123456789abcdef'.repeat(2);
  for (const recipientEmail of [undefined, 'privata@example.org']) {
    const settings = parseAidForm({ ...valid(), recipientEmail, formSubmitCode: ' ' + code + ' ' });
    assert.equal(settings.recipient, code);
    assert.ok(!JSON.stringify(settings).includes('privata@example.org'));
  }
  for (const formSubmitCode of [42, '../' + code, code.slice(1), code + '0', 'z'.repeat(32)]) {
    assert.throws(() => parseAidForm({ ...valid(), formSubmitCode }), /codice FormSubmit/);
  }
});

test('crea nuove sezioni arbitrarie e conserva ordine, tipi e campi indipendenti', () => {
  const raw = valid();
  raw.sections.push({
    _key: 'richiesta-personalizzata', title: ' Nuova richiesta ',
    fields: AID_FIELD_TYPES.map(({ value }, index) => ({
      _key: `campo-${index}`, label: ` Campo ${index} `, kind: value,
      required: index === 0, help: ' Suggerimento ', options: [' Uno ', ' Due '],
    })),
  });
  raw.sections[3].fields[2].required = null;
  raw.sections[3].fields[2].help = null;
  const before = structuredClone(raw);
  const result = parseAidForm(raw);
  assert.equal(result.sections.length, 4);
  const custom = result.sections[3];
  assert.equal(custom.id, 'richiesta-personalizzata');
  assert.equal(custom.title, 'Nuova richiesta');
  assert.equal(custom.description, '');
  assert.deepEqual(custom.fields.map(({ kind }) => kind), AID_FIELD_TYPES.map(({ value }) => value));
  assert.equal(custom.fields[0].required, true);
  assert.equal(custom.fields[2].required, false);
  assert.equal(custom.fields[2].help, '');
  assert.equal(custom.fields[0].help, 'Suggerimento');
  assert.equal(custom.fields[0].label, 'Campo 0');
  assert.deepEqual(custom.fields[0].options, ['Uno', 'Due']);
  assert.deepEqual(custom.fields[2].options, []);
  assert.deepEqual(result.sections.slice(0, 3).map(({ id }) => id), ['donation', 'need', 'food']);
  assert.deepEqual(raw, before);
  raw.sections[0].fields.find(({ _key }) => _key === 'nome').label = 'Nome del donatore';
  assert.equal(raw.sections[1].fields.find(({ _key }) => _key === 'nome').label, 'Come ti chiami?');
});

test('rifiuta sezioni e campi corrotti senza scartarli silenziosamente', () => {
  const invalidFields = [null, [], 42, {}, { ...field(), _key: '../altro' }, { ...field(), _key: 'x'.repeat(81) },
    { ...field(), label: '' }, { ...field(), label: 'Due\nrighe' }, { ...field(), label: 'x'.repeat(121) },
    { ...field(), kind: 'file' }, { ...field(), required: 'true' }, { ...field(), help: 42 },
    { ...field(), help: 'x'.repeat(301) }, { ...field(), options: null }, { ...field(), options: [] },
    { ...field(), options: ['Unica'] }, { ...field(), options: ['Sì', ' sì '] },
    { ...field(), options: ['Valida', ''] }, { ...field(), options: ['Valida', 'x'.repeat(121)] },
  ];
  const invalidSections = [null, [], 42, {}, { ...section(), _key: '../altra' },
    { ...section(), title: '' }, { ...section(), title: 'Due\nrighe' }, { ...section(), title: 'x'.repeat(121) },
    { ...section(), description: 42 }, { ...section(), description: 'x'.repeat(1501) },
    { ...section(), fields: [] }, { ...section(), fields: null },
    { ...section(), fields: [field(), field()] },
    { ...section(), fields: [field(), { ...field(), _key: 'altro', label: field().label.toUpperCase() }] },
    ...invalidFields.map((bad) => ({ ...section(), fields: [bad] })),
  ];
  for (const bad of [false, 'modulo', [], { ...valid(), title: '' }, { ...valid(), introduction: 42 },
    { ...valid(), submitLabel: 'x'.repeat(61) }, { ...valid(), title: 'Testo\u0000' },
    { ...valid(), sections: undefined }, { ...valid(), sections: [] },
    { ...valid(), sections: [section(), section()] },
    { ...valid(), sections: [section(), { ...section(), _key: 'altra', title: section().title.toUpperCase() }] },
    ...invalidSections.map((badSection) => ({ ...valid(), sections: [badSection] })),
  ]) {
    assert.throws(() => parseAidForm(bad), Error);
    assert.equal(typeof aidFormError(bad), 'string');
  }
  for (const recipientEmail of ['', ' ', 'a@@example.org', 'a@example.org\n_cc:b@example.org', 42]) {
    assert.throws(() => parseAidForm({ ...valid(), recipientEmail }), Error);
  }
});

test('rispetta i limiti di sezioni, campi, testi e opzioni', () => {
  const raw = valid();
  raw.title = 't'.repeat(100);
  raw.introduction = 'i'.repeat(1500);
  raw.submitLabel = 's'.repeat(60);
  raw.sections = Array.from({ length: 20 }, (_, i) => ({
    _key: `sezione-${i}`, title: `Sezione ${i}`, description: 'd'.repeat(1500),
    fields: Array.from({ length: 20 }, (_, j) => ({
      _key: `campo-${j}`, label: `Campo ${j}`, kind: 'select', help: 'h'.repeat(300),
      options: Array.from({ length: 30 }, (_, k) => `Opzione ${k}`),
    })),
  }));
  assert.equal(parseAidForm(raw).sections.length, 20);
  assert.equal(aidFormError(raw), true);
  assert.throws(() => parseAidForm({ ...raw, sections: [...raw.sections, { ...section(), _key: 'ultima', title: 'Ultima' }] }), /da 1 a 20 sezioni/);
  raw.sections[0].fields.push({ ...field(), _key: 'ultimo', label: 'Ultimo' });
  assert.throws(() => parseAidForm(raw), /da 1 a 20 campi/);
  raw.sections[0].fields.pop();
  raw.sections[0].fields[0].options.push('Trentunesima');
  assert.throws(() => parseAidForm(raw), /da 2 a 30/);
  assert.throws(() => parseAidForm({ ...valid(), introduction: 'i'.repeat(1501) }), /Introduzione/);
});

test('la query recupera sezioni e relativi campi dal singleton pubblicato, escludendo le bozze', async () => {
  const dataset = [
    { _id: 'drafts.aidForm', _type: 'aidForm', ...valid(), recipientEmail: 'bozza@example.org' },
    { _id: 'altro', _type: 'aidForm', ...valid(), recipientEmail: 'altro@example.org' },
    { _id: 'aidForm', _type: 'aidForm', ...valid() },
  ];
  const result = await (await evaluate(parse(aidFormQuery), { dataset })).get();
  assert.deepEqual(parseAidForm(result), parseAidForm(valid()));
  assert.equal(result.sections[0].fields[0]._key, 'categoria');
  assert.equal(result.sections[0].title, INITIAL_AID_FORM.sections[0].title);
  assert.equal(await (await evaluate(parse(aidFormQuery), { dataset: dataset.slice(0, 2) })).get(), null);
});

test('il provider condivide la lettura in build e rilegge nuove sezioni e sospensione in sviluppo', async () => {
  let current = valid();
  let calls = 0;
  const client = { fetch: async (query) => {
    assert.equal(query, aidFormQuery);
    calls++;
    return current;
  } };
  const config = { projectId: 'test123', dataset: 'production' };
  const repository = createSanityRepository(config, { client });
  const first = repository.getAidForm();
  assert.equal(repository.getAidForm(), first);
  assert.equal((await first).sections.length, 3);
  assert.equal(calls, 1);
  const development = createSanityRepository(config, { client, development: true });
  current.sections.push({ ...section(), _key: 'nuova', title: 'Nuova sezione' });
  assert.equal((await development.getAidForm()).sections.length, 4);
  current = { ...valid(), enabled: false };
  assert.equal(await development.getAidForm(), null);
  current = { ...valid(), recipientEmail: '' };
  await assert.rejects(development.getAidForm(), /Email destinataria/);
  current = valid();
  assert.equal((await development.getAidForm()).recipient, 'segreteria@example.org');
});
