import assert from 'node:assert/strict';
import { test } from 'node:test';
import { appsScriptUrlOrUndefined, parseAidFormDelivery } from '../shared/aidFormDelivery.ts';
import { INITIAL_AID_FORM, parseAidForm } from '../shared/aidForm.ts';
import { aidFormDelivery, AID_DELIVERY_PROTOCOL } from '../src/utils/aidFormDelivery.ts';

const endpoint = 'https://script.google.com/macros/s/example-deployment_123/exec';
const confirmation = 'https://assoe.it/dona-o-chiedi/grazie/';
const settings = () => parseAidForm({ ...INITIAL_AID_FORM, enabled: true, recipientEmail: 'segreteria@example.org' });

test('le configurazioni precedenti e quelle FormSubmit mantengono lo stesso invio', () => {
  for (const value of [undefined, null, {}, { provider: null }, { provider: 'formsubmit', appsScriptUrl: endpoint }]) {
    assert.deepEqual(parseAidFormDelivery(value), { provider: 'formsubmit' });
  }
  const result = aidFormDelivery(settings(), confirmation);
  assert.equal(result.action, 'https://formsubmit.co/segreteria%40example.org');
  assert.equal(result.honeypotName, '_honey');
  assert.deepEqual(result.hiddenFields, [
    { name: '_subject', value: 'Nuova segnalazione · Dona o chiedi un aiuto' },
    { name: '_template', value: 'table' },
    { name: '_next', value: confirmation },
  ]);
  assert.match(result.notice, /FormSubmit/);
});

test('Google usa un contratto distinto senza inoltrare destinatari o comandi FormSubmit dal browser', () => {
  const before = settings();
  const configured = { ...before, delivery: { provider: 'googleAppsScript', appsScriptUrl: endpoint } };
  const result = aidFormDelivery(configured, confirmation);
  assert.equal(result.action, endpoint);
  assert.equal(result.honeypotName, 'aid_website');
  assert.deepEqual(result.hiddenFields, [
    { name: 'aid_protocol', value: AID_DELIVERY_PROTOCOL },
    { name: 'aid_return_url', value: confirmation },
  ]);
  assert.ok(result.hiddenFields.every(({ name, value }) => !name.startsWith('_') && value !== configured.recipientEmail));
  assert.match(result.notice, /Google/);
  assert.deepEqual(configured.sections, before.sections);
  assert.deepEqual(before.delivery, { provider: 'formsubmit' });
});

test('accetta soltanto URL pubblici Apps Script sul dominio e percorso previsti', () => {
  assert.equal(appsScriptUrlOrUndefined(` ${endpoint} `), endpoint);
  for (const value of [undefined, null, 42, '', ' ', 'non-url', 'javascript:alert(1)',
    endpoint.replace('https:', 'http:'), endpoint.replace('script.google.com', 'evil.example'),
    endpoint.replace('script.google.com', 'script.google.com.evil.example'),
    endpoint.replace('script.google.com', 'user:password@script.google.com'),
    endpoint.replace('script.google.com', 'script.google.com:8443'),
    endpoint.replace('/exec', '/dev'), `${endpoint}?to=altri@example.org`, `${endpoint}#extra`,
    endpoint.replace('/example-deployment_123/', '/%2Fetc/'),
  ]) assert.equal(appsScriptUrlOrUndefined(value), undefined);
});

test('servizi, endpoint o URL di conferma non validi impediscono l’invio', () => {
  for (const value of [[], false, 'google', { provider: 'altro' }, { provider: 'googleAppsScript' }, { provider: 'googleAppsScript', appsScriptUrl: 'https://evil.example/' }]) {
    assert.throws(() => parseAidFormDelivery(value), Error);
  }
  for (const url of ['', 'javascript:alert(1)', 'http://assoe.it/grazie/', 'https://user:password@assoe.it/grazie/']) {
    assert.throws(() => aidFormDelivery(settings(), url), /URL di conferma/);
  }
  assert.throws(() => parseAidForm({ ...INITIAL_AID_FORM, enabled: true, recipientEmail: 'segreteria@example.org', delivery: { provider: 'googleAppsScript' } }), /Google Apps Script/);
});
