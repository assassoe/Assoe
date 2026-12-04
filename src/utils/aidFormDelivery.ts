import { httpsUrlOrUndefined } from '../../shared/url.ts';

export interface FormDeliveryInput {
  recipientEmail: string;
  confirmationUrl: string;
}

/** Configurazione comune consumata dal modulo per un normale POST HTML. */
export interface FormDeliveryConfig {
  action: string;
  honeypotName: string;
  hiddenFields: ReadonlyArray<{ name: string; value: string }>;
  notice: string;
}

/** Ogni servizio traduce le proprie convenzioni nel contratto del modulo. */
export interface FormDeliveryAdapter {
  createConfig(input: FormDeliveryInput): FormDeliveryConfig;
}

export function createFormDeliveryConfig(adapter: FormDeliveryAdapter, input: FormDeliveryInput): FormDeliveryConfig {
  const confirmationUrl = httpsUrlOrUndefined(input.confirmationUrl);
  if (!confirmationUrl) throw new Error('URL di conferma del modulo non valido.');
  return adapter.createConfig({ ...input, confirmationUrl });
}
