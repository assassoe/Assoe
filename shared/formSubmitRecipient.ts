import { emailAddressOrUndefined } from './url.ts';

export function isFormSubmitCode(value: string): boolean {
  return /^[a-f\d]{32}$/i.test(value);
}

/** Il codice pubblico di FormSubmit ha la precedenza sull'indirizzo di attivazione. */
export function formSubmitRecipient(email: unknown, code: unknown): string {
  if (code != null && code !== '') {
    if (typeof code !== 'string' || !isFormSubmitCode(code.trim())) {
      throw new Error('Il codice FormSubmit deve contenere 32 caratteri esadecimali.');
    }
    return code.trim();
  }
  const address = typeof email === 'string' && emailAddressOrUndefined(email);
  if (!address) throw new Error('Email destinataria non valida. Inserisci un indirizzo email o il codice FormSubmit.');
  return address;
}
