import { phoneNumberOrUndefined } from '../../shared/url.ts';

/** Contatto dell'associazione italiana: i numeri nazionali usano il prefisso +39. */
export function whatsappHrefOrUndefined(value: string | null | undefined): string | undefined {
  const phone = phoneNumberOrUndefined(value);
  if (!phone) return undefined;
  const compact = phone.replace(/[^+\d]/g, '');
  let international: string;
  if (compact.startsWith('+')) international = compact.slice(1);
  else if (compact.startsWith('00')) international = compact.slice(2);
  else if (compact.startsWith('39') && compact.length > 10) international = compact;
  else international = `39${compact}`;
  return /^[1-9]\d{6,14}$/.test(international) ? `https://wa.me/${international}` : undefined;
}
