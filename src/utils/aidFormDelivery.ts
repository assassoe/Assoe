import { httpsUrlOrUndefined } from '../../shared/url.ts';

export interface FormDeliveryInput {
  recipientEmail: string;
  confirmationUrl: string;
}

/** Configurazione comune per l'invio in background e il ritorno al sito. */
export interface FormDeliveryConfig {
  action: string;
  confirmationUrl: string;
  honeypotName: string;
  hiddenFields: ReadonlyArray<{ name: string; value: string }>;
  notice: string;
}

/** Ogni servizio traduce le proprie convenzioni nel contratto del modulo. */
export interface FormDeliveryAdapter {
  createConfig(input: FormDeliveryInput): FormDeliveryConfig;
  submit(action: string, data: FormData): Promise<void>;
}

export function createFormDeliveryConfig(adapter: FormDeliveryAdapter, input: FormDeliveryInput): FormDeliveryConfig {
  const confirmationUrl = httpsUrlOrUndefined(input.confirmationUrl);
  if (!confirmationUrl) throw new Error('URL di conferma del modulo non valido.');
  return adapter.createConfig({ ...input, confirmationUrl });
}
