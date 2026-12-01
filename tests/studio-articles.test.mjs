import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluate, parse } from 'groq-js';
import {
  createArticlesStructure, articleInitiativeTemplate,
} from '../studio/structure/articles.ts';

function structureBuilder() {
  function builder(kind, initial = {}) {
    const spec = { kind, ...initial };
    const node = { spec };
    for (const method of ['id', 'title', 'schemaType', 'child', 'items', 'apiVersion', 'filter', 'params', 'defaultOrdering', 'initialValueTemplates', 'canHandleIntent']) {
      node[method] = (value) => { spec[method] = value; return node; };
    }
    return node;
  }
  return {
    listItem: () => builder('listItem'), list: () => builder('list'),
    documentTypeListItem: (schemaType) => builder('documentTypeListItem', { schemaType }),
    documentTypeList: (schemaType) => builder('documentTypeList', { schemaType }),
    initialValueTemplateItem: (templateId, parameters) => ({ templateId, parameters }),
  };
}

function panes() {
  const root = createArticlesStructure(structureBuilder()).spec;
  const [featured, all, byInitiative, unassigned] = root.child.spec.items;
  return {
    root, all: all.spec.child.spec, initiatives: byInitiative.spec.child.spec,
    unassigned: unassigned.spec.child.spec, featured: featured.spec.child.spec,
  };
}

async function ids(list, dataset) {
  const filter = list.filter ?? `_type == "${list.schemaType}"`;
  const ordering = list.defaultOrdering.map(({ field, direction }) => `${field} ${direction}`).join(', ');
  return (await evaluate(parse(`*[${filter}] | order(${ordering})._id`), { dataset, params: list.params })).get();
}

const reference = (_ref) => ({ _type: 'reference', _ref });
const article = (_id, initiatives = [], publishedAt = '2026-10-01T10:00:00Z') => ({
  _id, _type: 'article', publishedAt, initiatives: initiatives.map(reference),
});

test('Articoli mantiene in evidenza i preferiti e offre elenchi continui senza divisioni per anno', () => {
  const { root, all, initiatives, unassigned } = panes();
  assert.equal(root.id, 'articles');
  assert.equal(root.child.spec.id, 'article-tools');
  assert.equal(root.title, 'Articoli');
  assert.deepEqual(root.child.spec.items.map(item => item.spec.title), [
    'In evidenza', 'Tutti gli articoli', 'Per iniziativa', 'Senza iniziativa',
  ]);
  assert.equal(all.title, 'Tutti gli articoli');
  assert.equal(all.schemaType, 'article');
  assert.deepEqual(all.defaultOrdering, [{ field: 'publishedAt', direction: 'desc' }]);
  assert.equal(initiatives.schemaType, 'initiative');
  assert.equal(initiatives.id, 'article-initiatives');
  assert.deepEqual(initiatives.initialValueTemplates, []);
  assert.equal(initiatives.canHandleIntent('edit', { type: 'initiative' }), false);
  assert.equal(initiatives.canHandleIntent('create', { type: 'initiative' }), false);
  assert.equal(unassigned.title, 'Articoli senza iniziativa');
  assert.deepEqual(unassigned.defaultOrdering, all.defaultOrdering);
});

test('In evidenza mostra tutti i preferiti anche vecchi e li rimuove quando si disattiva la scelta', async () => {
  const { featured, all } = panes();
  assert.equal(featured.title, 'Articoli in evidenza');
  assert.deepEqual(featured.defaultOrdering, all.defaultOrdering);
  assert.deepEqual(featured.initialValueTemplates, []);
  assert.equal(featured.canHandleIntent('edit', { type: 'article' }), false);
  assert.equal(featured.canHandleIntent('create', { type: 'article' }), false);
  const dataset = [
    { ...article('vecchio', [], '2007-01-08T10:00:00Z'), featured: true },
    { ...article('recente'), featured: true },
    article('normale'), { ...article('non-piu'), featured: false },
    { ...article('testo'), featured: 'true' },
    { _id: 'evento', _type: 'event', featured: true },
  ];
  assert.deepEqual(await ids(featured, dataset), ['recente', 'vecchio']);
  assert.deepEqual(await ids(featured, []), []);
  const changed = dataset.map(d => d._id === 'vecchio' ? { ...d, featured: false } : d);
  assert.deepEqual(await ids(featured, changed), ['recente']);
});

test('tutti gli elenchi mostrano prima le date più recenti anche attraversando anni diversi', async () => {
  const { all, featured, initiatives, unassigned } = panes();
  const dates = [
    ['vecchio', '2007-01-08T10:00:00Z'],
    ['anno-scorso', '2025-12-31T23:30:00Z'],
    ['piu-recente', '2026-11-25T10:00:00Z'],
    ['inizio-anno', '2026-01-06T09:00:00Z'],
  ];
  const expected = ['piu-recente', 'inizio-anno', 'anno-scorso', 'vecchio'];
  const dataset = dates.map(([id, date]) => ({ ...article(id, ['prima'], date), featured: true }));
  for (const list of [all, featured, initiatives.child('prima').spec]) {
    assert.deepEqual(await ids(list, dataset), expected);
    assert.deepEqual(await ids(list, dataset.toReversed()), expected);
    assert.deepEqual(await ids(list, []), []);
  }
  const withoutLinks = dataset.map(d => ({ ...d, initiatives: [] }));
  assert.deepEqual(await ids(unassigned, withoutLinks), expected);
});

test('le iniziative filtrano i riferimenti e non perdono articoli con più collegamenti o iniziative inattive', async () => {
  const { initiatives } = panes();
  const dataset = [
    { _id: 'prima', _type: 'initiative', active: false },
    { _id: 'seconda', _type: 'initiative' },
    article('vecchio', ['prima'], '2020-01-01T10:00:00Z'),
    article('nuovo', ['prima', 'seconda']), article('altro', ['seconda']),
    article('senza'), { ...article('falso'), title: 'prima', event: reference('prima') },
    { _id: 'evento', _type: 'event', initiatives: [reference('prima')] },
  ];
  const before = structuredClone(dataset);
  assert.deepEqual(await ids(initiatives.child('prima').spec, dataset), ['nuovo', 'vecchio']);
  assert.deepEqual(await ids(initiatives.child('seconda').spec, dataset), ['nuovo', 'altro']);
  assert.deepEqual(await ids(initiatives.child('assente').spec, dataset), []);
  assert.deepEqual(await ids(initiatives.child('prima').spec, []), []);
  assert.deepEqual(dataset, before);
});

test('Senza iniziativa include campi assenti, vuoti, nulli e riferimenti rimasti senza destinazione', async () => {
  const { unassigned } = panes();
  const dataset = [
    { _id: 'prima', _type: 'initiative' },
    { _id: 'evento', _type: 'event' },
    article('collegato', ['prima']),
    article('vuoto'),
    { _id: 'assente', _type: 'article' },
    { ...article('nullo'), initiatives: null },
    { ...article('elemento-nullo'), initiatives: [null] },
    { ...article('riferimento-vuoto'), initiatives: [{}] },
    article('destinazione-rimossa', ['rimossa']),
    article('tipo-errato', ['evento']),
  ];
  assert.deepEqual(new Set(await ids(unassigned, dataset)), new Set([
    'vuoto', 'assente', 'nullo', 'elemento-nullo', 'riferimento-vuoto', 'destinazione-rimossa', 'tipo-errato',
  ]));
  assert.deepEqual(await ids(unassigned, []), []);
  // Un nuovo collegamento toglie subito il racconto da questa vista, senza duplicarlo.
  const linked = dataset.map(d => d._id === 'vuoto' ? article('vuoto', ['prima']) : d);
  assert(!(await ids(unassigned, linked)).includes('vuoto'));
});

test('creare un articolo da un’iniziativa precompila un riferimento stabile anche dalla bozza', async () => {
  const { initiatives } = panes();
  for (const id of ['prima', 'drafts.prima']) {
    const list = initiatives.child(id).spec;
    assert.equal(list.id, 'initiative-articles');
    assert.equal(list.title, 'Articoli dell’iniziativa');
    assert.equal(list.schemaType, 'article');
    assert.equal(list.apiVersion, '2026-03-01');
    assert.deepEqual(list.defaultOrdering, [{ field: 'publishedAt', direction: 'desc' }]);
    const [template] = list.initialValueTemplates;
    assert.equal(template.templateId, articleInitiativeTemplate.id);
    assert.equal(articleInitiativeTemplate.schemaType, 'article');
    assert.equal(articleInitiativeTemplate.title, 'Articolo per iniziativa');
    const values = articleInitiativeTemplate.value(template.parameters);
    assert.deepEqual(values, { initiatives: [{ _key: 'initiative', _type: 'reference', _ref: 'prima' }] });
    assert.deepEqual(await ids(list, [{ ...article('nuovo'), ...values }]), ['nuovo']);
  }
});
