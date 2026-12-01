import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, parse } from 'groq-js';
import { logoAssetChanged } from '../shared/logoOverrides.ts';
import { associationQuery } from '../src/content/providers/sanityQueries.ts';
import { isSanityAssociation } from '../src/content/providers/sanityValidation.ts';
import { toAssociationInfo } from '../src/content/providers/sanityMappers.ts';

const image = (ref) => ({ _type: 'image', asset: { _type: 'reference', _ref: ref } });
const main = 'https://cdn.sanity.io/images/test/production/main.svg';
const variants = { homeLogoUrl: main.replace('main', 'home'), headerLogoUrl: main.replace('main', 'header'), faviconUrl: main.replace('main', 'favicon') };

test('ogni posizione usa la propria variante oppure il logo principale verificato', () => {
  for (const empty of [undefined, null, '', 'https://evil.example/logo.svg', 'javascript:alert(1)']) {
    const association = toAssociationInfo({ associationName: 'Asso è…', logoUrl: main, homeLogoUrl: empty, headerLogoUrl: empty, faviconUrl: empty });
    for (const field of Object.keys(variants)) assert.equal(association[field], main);
  }
  const customized = toAssociationInfo({ associationName: 'Asso è…', logoUrl: main, ...variants });
  for (const [field, url] of Object.entries(variants)) assert.equal(customized[field], url);
  const partial = toAssociationInfo({ associationName: 'Asso è…', logoUrl: main, homeLogoUrl: variants.homeLogoUrl });
  assert.equal(partial.homeLogoUrl, variants.homeLogoUrl);
  assert.equal(partial.headerLogoUrl, main);
  assert.equal(partial.faviconUrl, main);
  for (const logoUrl of [undefined, null, 'https://evil.example/logo.svg']) {
    const empty = toAssociationInfo({ logoUrl });
    for (const field of ['logoUrl', ...Object.keys(variants)]) assert.equal(empty[field], undefined);
    assert.equal(toAssociationInfo({ logoUrl, headerLogoUrl: variants.headerLogoUrl }).headerLogoUrl, variants.headerLogoUrl);
  }
});

test('la query legge gli asset indipendenti e resta compatibile con documenti senza opzioni avanzate', async () => {
  for (const overrides of [undefined, {}, { home: image('home') }, { home: image('home'), header: image('header'), favicon: image('favicon') }]) {
    const dataset = [
      { _id: 'settings', _type: 'siteSettings', associationShortName: 'Asso è…', logo: image('main'), logoOverrides: overrides },
      ...['main', 'home', 'header', 'favicon'].map((name) => ({ _id: name, _type: 'sanity.imageAsset', url: main.replace('main', name) })),
    ];
    const record = await (await evaluate(parse(associationQuery), { dataset })).get();
    assert.equal(isSanityAssociation(record), true);
    const association = toAssociationInfo(record);
    for (const [field, key] of [['homeLogoUrl', 'home'], ['headerLogoUrl', 'header'], ['faviconUrl', 'favicon']]) {
      assert.equal(association[field], overrides?.[key] ? variants[field] : main);
    }
  }
  for (const field of Object.keys(variants)) {
    for (const invalid of [42, {}, []]) assert.equal(isSanityAssociation({ associationName: 'Asso', [field]: invalid }), false);
  }
});

test('il reset segue il cambio effettivo dell’asset nelle patch Sanity', () => {
  const current = image('old');
  for (const patch of [
    { type: 'set', path: [], value: image('new') },
    { type: 'set', path: ['asset'], value: image('new').asset },
    { type: 'set', path: ['asset', '_ref'], value: 'new' },
    ...[[], ['asset'], ['asset', '_ref']].map((path) => ({ type: 'unset', path })),
  ]) assert.equal(logoAssetChanged(current, [patch]), true, JSON.stringify(patch));

  for (const value of [undefined, null, {}, [], 42, { asset: null }]) {
    assert.equal(logoAssetChanged(value, []), false);
    assert.equal(logoAssetChanged(value, [{ type: 'set', path: [], value: image('new') }]), true);
  }
  assert.equal(logoAssetChanged(undefined, [
    { type: 'setIfMissing', path: [], value: { _type: 'image' } },
    { type: 'setIfMissing', path: ['asset'], value: image('new').asset },
  ]), true);
  assert.equal(logoAssetChanged({ asset: {} }, [{ type: 'setIfMissing', path: ['asset', '_ref'], value: 'new' }]), true);
  assert.equal(logoAssetChanged(current, [
    { type: 'unset', path: ['asset'] },
    { type: 'set', path: ['asset'], value: current.asset },
  ]), false);
});

test('ritaglio, upload, altri campi e riuso dello stesso asset conservano le varianti', () => {
  const current = image('old');
  const patches = [
    { type: 'set', path: ['crop'], value: { top: 0.1 } },
    { type: 'set', path: ['hotspot'], value: { x: 0.5 } },
    { type: 'set', path: ['_upload', 'progress'], value: 100 },
    { type: 'set', path: ['asset', '_type'], value: 'reference' },
    { type: 'set', path: ['asset', 'metadata', 'size'], value: 100 },
    { type: 'inc', path: ['asset', '_ref'], value: 1 },
    { type: 'set', path: [], value: current },
    { type: 'set', path: ['asset'], value: current.asset },
    { type: 'set', path: ['asset', '_ref'], value: 'old' },
    ...[[], ['asset'], ['asset', '_ref']].map((path) => ({ type: 'setIfMissing', path, value: 'ignored' })),
  ];
  assert.equal(logoAssetChanged(current, patches), false);
  assert.equal(current.asset._ref, 'old');
});
