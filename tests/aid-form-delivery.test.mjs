import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aidFormDeliveryAdapter } from '../src/config/aidFormDelivery.ts';
import { createFormDeliveryConfig } from '../src/utils/aidFormDelivery.ts';
import { formSubmitAdapter } from '../src/utils/formSubmit.ts';

const input = {
  recipient: ' segreteria+aiuto@example.org ',
  confirmationUrl: 'https://assoe.it/dona-o-chiedi/grazie/',
};

test('FormSubmit è l’adapter collegato al modulo e conserva il contratto di invio', () => {
  assert.equal(aidFormDeliveryAdapter, formSubmitAdapter);
  const result = createFormDeliveryConfig(aidFormDeliveryAdapter, input);
  assert.equal(result.action, 'https://formsubmit.co/ajax/segreteria%2Baiuto%40example.org');
  assert.equal(result.confirmationUrl, input.confirmationUrl);
  assert.equal(result.honeypotName, '_honey');
  assert.deepEqual(result.hiddenFields, [
    { name: '_subject', value: 'Nuova segnalazione · Dona o chiedi un aiuto' },
    { name: '_template', value: 'table' },
  ]);
  assert.match(result.notice, /FormSubmit/);
});

test('il codice di attivazione funziona anche con l’endpoint AJAX', () => {
  const recipient = 'abcd1234'.repeat(4);
  assert.equal(formSubmitAdapter.createConfig({ ...input, recipient }).action, 'https://formsubmit.co/ajax/' + recipient);
});

test('l’adapter codifica il destinatario in un solo segmento e rifiuta indirizzi non validi', () => {
  const email = 'a/b?c#d@example.org';
  const { action } = formSubmitAdapter.createConfig({ ...input, recipient: email });
  const url = new URL(action);
  assert.equal(url.origin, 'https://formsubmit.co');
  assert.equal(url.pathname, `/ajax/${encodeURIComponent(email)}`);
  assert.equal(url.search, '');
  assert.equal(url.hash, '');
  for (const recipient of ['', ' ', 'non-email', 'a@example.org\nBCC:altri@example.org']) {
    assert.throws(() => formSubmitAdapter.createConfig({ ...input, recipient }), /Email destinataria/);
  }
});

test('il contratto delega a un adapter sostituibile, normalizzando la conferma senza mutare l’input', () => {
  const original = Object.freeze({ ...input, confirmationUrl: ' https://ASSOE.IT/grazie/ ' });
  const expected = { action: 'https://example.org/invio', confirmationUrl: input.confirmationUrl, honeypotName: 'website', hiddenFields: [], notice: 'Invio della richiesta.' };
  const calls = [];
  const adapter = { createConfig(value) { calls.push(value); return expected; } };
  assert.equal(createFormDeliveryConfig(adapter, original), expected);
  assert.deepEqual(calls, [{ ...input, confirmationUrl: 'https://assoe.it/grazie/' }]);
  assert.equal(original.confirmationUrl, ' https://ASSOE.IT/grazie/ ');
});

test('una conferma non valida blocca la delega al servizio', () => {
  let calls = 0;
  const adapter = { createConfig() { calls += 1; throw new Error('Non deve essere chiamato'); } };
  for (const confirmationUrl of ['', ' ', 'non-url', 'javascript:alert(1)', 'http://assoe.it/grazie/', 'https://user:password@assoe.it/grazie/']) {
    assert.throws(() => createFormDeliveryConfig(adapter, { ...input, confirmationUrl }), /URL di conferma/);
  }
  assert.equal(calls, 0);
});

test('configurazioni successive mantengono destinatari e ritorni indipendenti', () => {
  const first = createFormDeliveryConfig(formSubmitAdapter, input);
  const second = createFormDeliveryConfig(formSubmitAdapter, {
    recipient: 'altra@example.org', confirmationUrl: 'https://assoe.it/altra-conferma/',
  });
  assert.equal(first.action, 'https://formsubmit.co/ajax/segreteria%2Baiuto%40example.org');
  assert.equal(first.confirmationUrl, input.confirmationUrl);
  assert.equal(second.action, 'https://formsubmit.co/ajax/altra%40example.org');
  assert.equal(second.confirmationUrl, 'https://assoe.it/altra-conferma/');
});

test('l’invio AJAX trasmette i campi e richiede una conferma esplicita del servizio', async (t) => {
  const data = new FormData();
  data.set('Campo: Richiesta', 'Coperte');
  const action = formSubmitAdapter.createConfig(input).action;
  const calls = [];
  const fetchMock = t.mock.method(globalThis, 'fetch', async (...args) => {
    calls.push(args);
    return Response.json({ success: 'true' });
  });
  await formSubmitAdapter.submit(action, data);
  const [url, options] = calls[0];
  assert.equal(url, action);
  assert.equal(options.method, 'POST');
  assert.equal(options.headers.Accept, 'application/json');
  assert.equal(options.body, data);
  assert.equal(options.credentials, 'omit');
  assert.equal(options.redirect, 'error');
  assert.equal(options.signal.aborted, false);
  fetchMock.mock.mockImplementation(async () => Response.json({ success: true }));
  await formSubmitAdapter.submit(action, data);
});

test('errori HTTP, risposte non confermate, HTML, rete e timeout non risultano invii riusciti', async (t) => {
  const action = formSubmitAdapter.createConfig(input).action;
  const fetchMock = t.mock.method(globalThis, 'fetch');
  for (const response of [
    Response.json({ success: true }, { status: 500 }),
    Response.json({ success: false }), Response.json({ success: 'false' }),
    Response.json({}), Response.json(null),
    new Response('<html>Verifica antispam</html>'),
  ]) {
    fetchMock.mock.mockImplementation(async () => response);
    await assert.rejects(formSubmitAdapter.submit(action, new FormData()));
  }
  for (const error of [new TypeError('Rete non disponibile'), new DOMException('Timeout', 'TimeoutError')]) {
    fetchMock.mock.mockImplementation(async () => { throw error; });
    await assert.rejects(formSubmitAdapter.submit(action, new FormData()), error);
  }
});
