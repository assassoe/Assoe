import { emailAddressOrUndefined } from '../../shared/url.ts';

/** Punto unico di integrazione del servizio di invio; i campi restano indipendenti. */
export function formSubmitAction(recipientEmail: string): string {
  const email = emailAddressOrUndefined(recipientEmail);
  if (!email) throw new Error('Email destinataria del modulo non valida.');
  return `https://formsubmit.co/${encodeURIComponent(email)}`;
}
