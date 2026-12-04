import { emailAddressOrUndefined } from '../../shared/url.ts';
import type { FormDeliveryAdapter } from './aidFormDelivery.ts';

export const formSubmitAdapter: FormDeliveryAdapter = {
  createConfig({ recipientEmail, confirmationUrl }) {
    const email = emailAddressOrUndefined(recipientEmail);
    if (!email) throw new Error('Email destinataria del modulo non valida.');

    return {
      action: `https://formsubmit.co/ajax/${encodeURIComponent(email)}`,
      confirmationUrl,
      honeypotName: '_honey',
      hiddenFields: [
        { name: '_subject', value: 'Nuova segnalazione · Dona o chiedi un aiuto' },
        { name: '_template', value: 'table' },
      ],
      notice: 'Le segnalazioni sono inoltrate via email all’associazione tramite FormSubmit e non vengono pubblicate. Dopo l’invio vedrai una conferma sul sito.',
    };
  },
  async submit(action, data) {
    const response = await fetch(action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: data,
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(30000),
    });
    if (!response.ok) throw new Error('Invio non confermato da FormSubmit.');
    const result = await response.json();
    if (result?.success !== true && result?.success !== 'true') {
      throw new Error('Invio non confermato da FormSubmit.');
    }
  },
};
