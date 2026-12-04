import assert from 'node:assert/strict';
import { test } from 'node:test';
import { whatsappHrefOrUndefined } from '../src/utils/whatsapp.ts';

test('genera link WhatsApp dal contatto nazionale o internazionale preservando gli zeri italiani', () => {
  for (const value of ['+39 333 123 4567', '0039 333 123 4567', '393331234567', '3331234567']) {
    assert.equal(whatsappHrefOrUndefined(value), 'https://wa.me/393331234567');
  }
  assert.equal(whatsappHrefOrUndefined('081 1234567'), 'https://wa.me/390811234567');
  assert.equal(whatsappHrefOrUndefined('+44 (20) 1234-5678'), 'https://wa.me/442012345678');
});

test('non genera collegamenti con contatti assenti, non validi o URL inseriti al posto del numero', () => {
  for (const value of [undefined, null, '', ' ', 'javascript:alert(1)', 'https://evil.example', '123', '+00 3331234567', '++39 3331234567', '+1234567890123456']) {
    assert.equal(whatsappHrefOrUndefined(value), undefined);
  }
});
