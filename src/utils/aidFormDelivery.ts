import type { AidFormSettings } from '../content/types.ts';
import { parseAidFormDelivery } from '../../shared/aidFormDelivery.ts';
import { httpsUrlOrUndefined } from '../../shared/url.ts';
import { formSubmitAction } from './formSubmit.ts';

/** Contratto Apps Script: POST HTML, senza destinatari o credenziali scelti dal browser. */
export const AID_DELIVERY_PROTOCOL = 'assoe-aid-v1';

export function aidFormDelivery(settings: Pick<AidFormSettings, 'recipientEmail' | 'delivery'>, confirmationUrl: string) {
  const next = httpsUrlOrUndefined(confirmationUrl);
  if (!next) throw new Error('URL di conferma del modulo non valido.');
  const delivery = parseAidFormDelivery(settings.delivery);
  if (delivery.provider === 'googleAppsScript') {
    return {
      action: delivery.appsScriptUrl,
      honeypotName: 'aid_website',
      hiddenFields: [
        { name: 'aid_protocol', value: AID_DELIVERY_PROTOCOL },
        { name: 'aid_return_url', value: next },
      ],
      notice: 'La segnalazione viene inviata al servizio Google dell’associazione. Attendi la conferma di ricezione dopo l’invio. Le segnalazioni non vengono pubblicate sul sito.',
    };
  }
  return {
    action: formSubmitAction(settings.recipientEmail),
    honeypotName: '_honey',
    hiddenFields: [
      { name: '_subject', value: 'Nuova segnalazione · Dona o chiedi un aiuto' },
      { name: '_template', value: 'table' },
      { name: '_next', value: next },
    ],
    notice: 'L’invio passa da FormSubmit, che può chiederti una verifica antispam prima di riportarti sul sito. Le segnalazioni sono inoltrate via email all’associazione e non vengono pubblicate.',
  };
}
