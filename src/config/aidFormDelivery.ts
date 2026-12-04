import type { FormDeliveryAdapter } from '../utils/aidFormDelivery.ts';
import { formSubmitAdapter } from '../utils/formSubmit.ts';

/** Punto unico in cui collegare al modulo l'adapter del servizio scelto. */
export const aidFormDeliveryAdapter: FormDeliveryAdapter = formSubmitAdapter;
