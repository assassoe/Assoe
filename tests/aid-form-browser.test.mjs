import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDom } from './helpers/dom.mjs';
import { initAidForms } from '../src/scripts/aidForm.ts';
import { aidFormDeliveryAdapter } from '../src/config/aidFormDelivery.ts';

const markup = (preview = false) => `<form data-aid-form data-aid-preview="${preview}" data-aid-confirmation="https://example.org/#inviato" action="https://formsubmit.co/ajax/modulo%40example.org">
  <input type="radio" name="Percorso" value="donation" data-aid-request data-label="Donare" required>
  <input type="radio" name="Percorso" value="need" data-aid-request data-label="Chiedere un bene" required>
  <input type="radio" name="Percorso" value="food" data-aid-request data-label="Banco Alimentare" required>
  <input type="radio" name="Percorso" value="nuova-sezione" data-aid-request data-label="Una nuova richiesta" required>
  <input type="hidden" name="Tipo di richiesta" data-aid-request-label disabled>
  <p data-aid-announcement></p>
  <div data-aid-details hidden>
    <fieldset data-aid-section data-section-id="donation" disabled hidden><input name="dono" required><input name="recapito" required><input name="quantita"></fieldset>
    <fieldset data-aid-section data-section-id="need" disabled hidden><input name="bisogno" required><input name="recapito-bisogno" required></fieldset>
    <fieldset data-aid-section data-section-id="food" disabled hidden><textarea name="messaggio"></textarea><input name="recapito-banco" required></fieldset>
    <fieldset data-aid-section data-section-id="nuova-sezione" disabled hidden><textarea name="richiesta-nuova" required></textarea></fieldset>
    <button type="submit" disabled>Invia</button>
    <p data-aid-delivery-status role="status"></p>
  </div>
</form>`;

function select(window, kind) {
  const input = window.document.querySelector(`[data-aid-request][value="${kind}"]`);
  input.checked = true;
  input.dispatchEvent(new window.Event('change', { bubbles: true }));
}

test('mostra i campi della sezione scelta ed esclude le altre sezioni da validazione e invio', (t) => {
  const window = createDom(t, markup());
  const form = window.document.querySelector('form');
  initAidForms();
  initAidForms();
  assert.equal(form.querySelector('[data-aid-details]').hidden, true);
  assert.equal(form.querySelector('button').disabled, true);
  select(window, 'donation');
  assert.equal(form.querySelector('[data-aid-details]').hidden, false);
  assert.equal(form.elements.dono.closest('fieldset').disabled, false);
  assert.equal(form.elements.bisogno.closest('fieldset').hidden, true);
  assert.equal(form.checkValidity(), false);
  form.elements.dono.value = 'Coperte';
  form.elements.recapito.value = 'Recapito di prova';
  assert.equal(form.checkValidity(), true);
  assert.equal(form.querySelector('button').disabled, false);
  select(window, 'need');
  assert.equal(form.elements.dono.closest('fieldset').hidden, true);
  assert.equal(form.checkValidity(), false);
  form.elements.bisogno.value = 'Vestiti';
  form.elements['recapito-bisogno'].value = 'Altro recapito';
  const need = new window.FormData(form);
  assert.equal(need.has('dono'), false);
  assert.equal(need.has('messaggio'), false);
  assert.equal(need.get('bisogno'), 'Vestiti');
  assert.equal(need.get('Tipo di richiesta'), 'Chiedere un bene');
  select(window, 'food');
  assert.equal(form.elements.messaggio.closest('fieldset').hidden, false);
  assert.equal(form.checkValidity(), false);
  form.elements['recapito-banco'].value = 'Recapito per il Banco';
  assert.equal(form.checkValidity(), true);
  const food = new window.FormData(form);
  assert.equal(food.has('dono'), false);
  assert.equal(food.has('bisogno'), false);
  assert.equal(food.has('quantita'), false);
  assert.equal(food.get('Percorso'), 'food');
  assert.equal(food.get('Tipo di richiesta'), 'Banco Alimentare');
  assert.match(form.querySelector('[data-aid-announcement]').textContent, /Banco Alimentare/);
  select(window, 'nuova-sezione');
  assert.equal(form.elements['richiesta-nuova'].closest('fieldset').disabled, false);
  assert.equal(form.checkValidity(), false);
  form.elements['richiesta-nuova'].value = 'Dettagli della nuova richiesta';
  assert.equal(form.checkValidity(), true);
  const custom = new window.FormData(form);
  assert.equal(custom.get('Tipo di richiesta'), 'Una nuova richiesta');
  assert.equal(custom.has('messaggio'), false);
  select(window, 'donation');
  assert.equal(form.elements.dono.value, 'Coperte');
});

test('il reset ripristina la scelta vuota e sospende l’invio', async (t) => {
  const window = createDom(t, markup());
  initAidForms();
  select(window, 'food');
  const form = window.document.querySelector('form');
  form.reset();
  await new Promise((resolve) => window.setTimeout(resolve, 5));
  assert.equal(form.querySelector('[data-aid-details]').hidden, true);
  assert.equal(form.querySelector('[data-aid-request-label]').disabled, true);
  assert.equal(form.querySelector('[data-aid-announcement]').textContent, '');
  assert.equal(form.querySelector('button').disabled, true);
});

test('l’anteprima resta non inviabile anche dopo la scelta o un submit implicito', (t) => {
  const window = createDom(t, markup(true));
  initAidForms();
  select(window, 'food');
  const form = window.document.querySelector('form');
  assert.equal(form.querySelector('button').disabled, true);
  assert.equal(form.dispatchEvent(new window.Event('submit', { cancelable: true })), false);
});

test('gestisce markup incompleto e non attiva sezioni mancanti o inventate nel DOM', (t) => {
  const window = createDom(t, '<form data-aid-form></form>');
  initAidForms(window.document);
  assert.equal(window.document.querySelector('form').dataset.aidReady, undefined);
  initAidForms(window.document.createDocumentFragment());
  window.document.body.innerHTML = markup().replace('data-label="Donare"', '');
  initAidForms();
  select(window, 'donation');
  const form = window.document.querySelector('form');
  assert.equal(form.querySelector('button').disabled, false);
  assert.equal(form.querySelector('[data-aid-request-label]').value, '');
  form.querySelector('[value="donation"]').value = 'non-configurata';
  select(window, 'non-configurata');
  assert.equal(form.querySelector('button').disabled, true);
  assert.equal(form.querySelector('[data-aid-details]').hidden, true);
});

test('il collegamento dalla home apre la sezione richiesta senza sovrascrivere una scelta esistente', (t) => {
  const window = createDom(t, markup());
  window.history.replaceState(null, '', '/dona-o-chiedi/?sezione=nuova-sezione#modulo-aiuto');
  initAidForms();
  const form = window.document.querySelector('form');
  assert.equal(form.querySelector('[data-aid-request]:checked').value, 'nuova-sezione');
  assert.equal(form.querySelector('[data-section-id="nuova-sezione"]').hidden, false);
  assert.equal(form.querySelector('[data-aid-request-label]').value, 'Una nuova richiesta');
  window.document.body.innerHTML = markup();
  select(window, 'donation');
  initAidForms();
  assert.equal(window.document.querySelector('[data-aid-request]:checked').value, 'donation');
});

test('un parametro di sezione non configurato non apre campi o abilita l’invio', (t) => {
  const window = createDom(t, markup());
  window.history.replaceState(null, '', '/dona-o-chiedi/?sezione=%3Cscript%3E');
  initAidForms();
  const form = window.document.querySelector('form');
  assert.equal(form.querySelector('[data-aid-request]:checked'), null);
  assert.equal(form.querySelector('[data-aid-details]').hidden, true);
  assert.equal(form.querySelector('button').disabled, true);
});

test('invia senza lasciare il sito del modulo e apre la conferma solo a invio confermato', async (t) => {
  const window = createDom(t, markup());
  let confirm;
  const delivery = t.mock.method(aidFormDeliveryAdapter, 'submit', () => new Promise((resolve) => { confirm = resolve; }));
  initAidForms();
  initAidForms();
  select(window, 'donation');
  const form = window.document.querySelector('form');
  form.elements.dono.value = 'Coperte';
  form.elements.recapito.value = 'Recapito di prova';
  const send = () => form.dispatchEvent(new window.Event('submit', { cancelable: true }));
  assert.equal(send(), false);
  assert.equal(form.getAttribute('aria-busy'), 'true');
  assert.equal(form.querySelector('button').disabled, true);
  assert.match(form.querySelector('[data-aid-delivery-status]').textContent, /in corso/);
  assert.equal(window.location.href, 'https://example.org/');
  assert.equal(send(), false);
  select(window, 'food');
  assert.equal(form.querySelector('button').disabled, true);
  assert.equal(delivery.mock.callCount(), 1);
  const [action, data] = delivery.mock.calls[0].arguments;
  assert.equal(action, form.action);
  assert.equal(data.get('dono'), 'Coperte');
  assert.equal(data.get('Tipo di richiesta'), 'Donare');
  assert.equal(data.has('bisogno'), false);
  assert.equal(data.has('messaggio'), false);
  confirm();
  await new Promise(setImmediate);
  assert.equal(window.location.href, 'https://example.org/#inviato');
});

test('un errore mantiene i dati, annuncia il problema e consente di riprovare', async (t) => {
  const window = createDom(t, markup());
  const delivery = t.mock.method(aidFormDeliveryAdapter, 'submit', async () => { throw new Error('Invio non confermato'); });
  initAidForms();
  select(window, 'donation');
  const form = window.document.querySelector('form');
  form.elements.dono.value = 'Coperte';
  form.elements.recapito.value = 'Recapito di prova';
  form.dispatchEvent(new window.Event('submit', { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(window.location.href, 'https://example.org/');
  assert.equal(form.hasAttribute('aria-busy'), false);
  assert.equal(form.querySelector('button').disabled, false);
  assert.equal(form.querySelector('button').textContent, 'Invia');
  assert.match(form.querySelector('[data-aid-delivery-status]').textContent, /Non è stato possibile confermare/);
  assert.equal(form.elements.dono.value, 'Coperte');
  assert.equal(form.elements.recapito.value, 'Recapito di prova');
  delivery.mock.mockImplementation(async () => {});
  form.dispatchEvent(new window.Event('submit', { cancelable: true }));
  await new Promise(setImmediate);
  assert.equal(delivery.mock.callCount(), 2);
  assert.equal(window.location.href, 'https://example.org/#inviato');
});

test('campi incompleti, scelta assente e anteprima non inviano richieste', (t) => {
  const window = createDom(t, markup());
  const delivery = t.mock.method(aidFormDeliveryAdapter, 'submit', async () => {});
  initAidForms();
  const form = window.document.querySelector('form');
  assert.equal(form.dispatchEvent(new window.Event('submit', { cancelable: true })), false);
  select(window, 'donation');
  assert.equal(form.dispatchEvent(new window.Event('submit', { cancelable: true })), false);
  form.elements.dono.value = 'Coperte';
  form.elements.recapito.value = 'Recapito di prova';
  form.dataset.aidPreview = 'true';
  assert.equal(form.dispatchEvent(new window.Event('submit', { cancelable: true })), false);
  assert.equal(delivery.mock.callCount(), 0);
});
