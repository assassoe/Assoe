import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, parse } from 'groq-js';
import { toAssociationInfo } from '../src/content/providers/sanityMappers.ts';
import { isSanityAssociation } from '../src/content/providers/sanityValidation.ts';
import { associationQuery } from '../src/content/providers/sanityQueries.ts';

test('il modulo di iscrizione ammette soltanto URL di asset Sanity', () => {
  const base = { associationName: 'Associazione' };
  const url = 'https://cdn.sanity.io/files/project/production/form.pdf';
  const docs = (url) => ({ ...base, documents: [{ title: 'Domanda', url, membership: true }] });
  assert.equal(toAssociationInfo(docs(url)).membershipFormUrl, url);
  for (const invalid of [undefined, null, '', 'javascript:alert(1)', 'https://example.org/form.pdf', url + '.png']) {
    assert.deepEqual(toAssociationInfo(docs(invalid)).documents, []);
  }
  for (const documents of ['bad', [42], [{ title: 42 }], [{ url: 42 }], [{ membership: 'yes' }]]) {
    assert.equal(isSanityAssociation({ ...base, documents }), false);
  }
  assert.equal(isSanityAssociation({ ...base, documents: [null, {}, ...docs(url).documents] }), true);
  assert.deepEqual(toAssociationInfo({ ...base, documents: [null, { title: ' ', url }] }).documents, []);
});

test('la query recupera il modulo dal riferimento al file senza richiedere il campo ai documenti esistenti', async () => {
  const url = 'https://cdn.sanity.io/files/project/production/form.pdf';
  for (const withForm of [true, false]) {
    const dataset = [{ _id: 'settings', _type: 'siteSettings', associationName: 'Associazione', ...(withForm ? { membershipForm: { asset: { _ref: 'pdf' } } } : {}) }, { _id: 'pdf', _type: 'sanity.fileAsset', url }];
    const record = await (await evaluate(parse(associationQuery), { dataset })).get();
    assert.equal(toAssociationInfo(record).membershipFormUrl, withForm ? url : undefined);
  }
});

test('i documenti editoriali rispettano ordine, nomi, sostituzioni e rimozione dell’ultimo file', async () => {
  const url = 'https://cdn.sanity.io/files/test/production/statuto.pdf';
  const file = { asset: { _ref: 'pdf' } };
  const entry = (title) => ({ title, file });
  for (const [changes, titles] of [
    [{}, ['Statuto']],
    [{ documents: [entry('Secondo'), entry('Primo')] }, ['Secondo', 'Primo']],
    [{ documents: [] }, []], [{ documentsMigrated: true }, []],
  ]) {
    const dataset = [{ _id: 'settings', _type: 'siteSettings', associationName: 'Asso', statute: file, ...changes }, { _id: 'pdf', _type: 'sanity.fileAsset', url }];
    const record = await (await evaluate(parse(associationQuery), { dataset })).get();
    assert.equal(isSanityAssociation(record), true);
    assert.deepEqual(toAssociationInfo(record).documents.map((doc) => doc.title), titles);
  }
});
