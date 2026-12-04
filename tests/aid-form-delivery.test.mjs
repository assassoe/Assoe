import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aidFormDeliveryAdapter } from '../src/config/aidFormDelivery.ts';
import { createFormDeliveryConfig } from '../src/utils/aidFormDelivery.ts';
import { formSubmitAdapter } from '../src/utils/formSubmit.ts';

const input = {
  recipientEmail: ' segreteria+aiuto@example.org ',
  confirmationUrl: 'https://assoe.it/dona-o-chiedi/grazie/',
};

test('FormSubmit è l’adapter collegato al modulo e conserva il contratto di invio', () => {
  assert.equal(aidFormDeliveryAdapter, formSubmitAdapter);
  const result = createFormDeliveryConfig(aidFormDeliveryAdapter, input);
  assert.equal(result.action, 'https://formsubmit.co/segreteria%2Baiuto%40example.org');
  assert.equal(result.honeypotName, '_honey');
  assert.deepEqual(result.hiddenFields, [
    { name: '_subject', value: 'Nuova segnalazione · Dona o chiedi un aiuto' },
    { name: '_template', value: 'table' },
    { name: '_next', value: input.confirmationUrl },
  ]);
  assert.match(result.notice, /FormSubmit/);
});

test('l’adapter codifica il destinatario in un solo segmento e rifiuta indirizzi non validi', () => {
  const email = 'a/b?c#d@example.org';
  const { action } = formSubmitAdapter.createConfig({ ...input, recipientEmail: email });
  const url = new URL(action);
  assert.equal(url.origin, 'https://formsubmit.co');
  assert.equal(url.pathname, `/${encodeURIComponent(email)}`);
  assert.equal(url.search, '');
  assert.equal(url.hash, '');
  for (const recipientEmail of ['', ' ', 'non-email', 'a@example.org\nBCC:altri@example.org']) {
    assert.throws(() => formSubmitAdapter.createConfig({ ...input, recipientEmail }), /Email destinataria/);
  }
});

test('il contratto delega a un adapter sostituibile, normalizzando la conferma senza mutare l’input', () => {
  const original = Object.freeze({ ...input, confirmationUrl: ' https://ASSOE.IT/grazie/ ' });
  const expected = { action: 'https://example.org/invio', honeypotName: 'website', hiddenFields: [], notice: 'Invio della richiesta.' };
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
    recipientEmail: 'altra@example.org', confirmationUrl: 'https://assoe.it/altra-conferma/',
  });
  assert.equal(first.action, 'https://formsubmit.co/segreteria%2Baiuto%40example.org');
  assert.equal(first.hiddenFields.find(({ name }) => name === '_next').value, input.confirmationUrl);
  assert.equal(second.action, 'https://formsubmit.co/altra%40example.org');
  assert.equal(second.hiddenFields.find(({ name }) => name === '_next').value, 'https://assoe.it/altra-conferma/');
});
