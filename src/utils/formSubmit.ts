import { emailAddressOrUndefined } from '../../shared/url.ts';
import type { FormDeliveryAdapter } from './aidFormDelivery.ts';

export const formSubmitAdapter: FormDeliveryAdapter = {
  createConfig({ recipientEmail, confirmationUrl }) {
    const email = emailAddressOrUndefined(recipientEmail);
    if (!email) throw new Error('Email destinataria del modulo non valida.');

    return {
      action: `https://formsubmit.co/${encodeURIComponent(email)}`,
      honeypotName: '_honey',
      hiddenFields: [
        { name: '_subject', value: 'Nuova segnalazione · Dona o chiedi un aiuto' },
        { name: '_template', value: 'table' },
        { name: '_next', value: confirmationUrl },
      ],
      notice: 'L’invio passa da FormSubmit, che può chiederti una verifica antispam prima di riportarti sul sito. Le segnalazioni sono inoltrate via email all’associazione e non vengono pubblicate.',
    };
  },
};
