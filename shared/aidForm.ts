import { emailAddressOrUndefined } from './url.ts';
import { legacyAidFormSections } from './legacyAidForm.ts';
import { parseAidFormDelivery, type AidFormDelivery } from './aidFormDelivery.ts';

export const AID_FIELD_TYPES = [
  { value: 'radio', title: 'Scelta singola con pulsanti' },
  { value: 'select', title: 'Menu di scelta' },
  { value: 'text', title: 'Testo breve' },
  { value: 'textarea', title: 'Testo lungo' },
  { value: 'email', title: 'Email' },
  { value: 'tel', title: 'Telefono' },
] as const;

export interface AidFormField {
  id: string;
  label: string;
  kind: typeof AID_FIELD_TYPES[number]['value'];
  required: boolean;
  help: string;
  options: string[];
}

export interface AidFormSection {
  id: string;
  title: string;
  description: string;
  fields: AidFormField[];
}

export interface AidFormSettings {
  title: string;
  introduction: string;
  recipientEmail: string;
  submitLabel: string;
  delivery: AidFormDelivery;
  sections: AidFormSection[];
}

function initialContactFields() {
  return [
    { _key: 'comune', _type: 'aidFormField', label: 'Comune', kind: 'text', required: true },
    { _key: 'nome', _type: 'aidFormField', label: 'Come ti chiami?', kind: 'text', required: true },
    { _key: 'recapito', _type: 'aidFormField', label: 'Telefono o email', kind: 'text', required: true, help: 'Lascia un recapito a cui i volontari possano contattarti.' },
  ];
}

/** Sezioni iniziali modificabili: nessun percorso è imposto al modulo pubblicato. */
export const INITIAL_AID_FORM = {
  enabled: false,
  title: 'Dona o chiedi un aiuto',
  introduction: 'Vuoi donare un bene, cerchi qualcosa o vorresti un aiuto alimentare? Scrivi ad Asso è… La Strada Ci Insegna ODV: i volontari valuteranno la segnalazione e ti ricontatteranno.',
  submitLabel: 'Invia la segnalazione',
  delivery: { provider: 'formsubmit' },
  sections: [
    {
      _key: 'donation', _type: 'aidFormSection', title: 'Ho qualcosa da donare',
      description: 'Indica cosa vorresti donare. Prima di portare o spedire un bene, concorda la consegna con i volontari.',
      fields: [
        { _key: 'categoria', _type: 'aidFormField', label: 'Cosa vorresti donare?', kind: 'select', required: true, options: ['Coperte e biancheria', 'Vestiti e scarpe', 'Ausili e dispositivi medicali', 'Altro'] },
        { _key: 'descrizione', _type: 'aidFormField', label: 'Raccontaci cosa vuoi donare', kind: 'textarea', required: true, help: 'Indica quantità e condizioni del bene.' },
        ...initialContactFields(),
      ],
    },
    {
      _key: 'need', _type: 'aidFormSection', title: 'Ho bisogno di qualcosa',
      description: 'Descrivi il bene che ti serve. I volontari potranno ricontattarti per approfondire la richiesta.',
      fields: [
        { _key: 'categoria', _type: 'aidFormField', label: 'Di cosa hai bisogno?', kind: 'select', required: true, options: ['Coperte e biancheria', 'Vestiti e scarpe', 'Ausili e dispositivi medicali', 'Altro'] },
        { _key: 'descrizione', _type: 'aidFormField', label: 'Descrivi quello che ti serve', kind: 'textarea', required: true, help: 'Indica il bene e la quantità. Non inserire diagnosi, referti o informazioni sulla salute.' },
        ...initialContactFields(),
      ],
    },
    {
      _key: 'food', _type: 'aidFormSection', title: 'Vorrei aiuto dal Banco Alimentare',
      description: 'Lascia nome, comune e recapito: i volontari potranno ricontattarti e spiegarti come procedere. Questo è un primo contatto e non conferma l’accesso al sostegno alimentare.',
      fields: [
        ...initialContactFields(),
        { _key: 'messaggio', _type: 'aidFormField', label: 'Vuoi aggiungere un messaggio per i volontari?', kind: 'textarea', required: false, help: 'Facoltativo. Non inserire documenti o dettagli sanitari ed economici.' },
      ],
    },
  ],
};

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Configurazione del modulo non valida.');
  return value as Record<string, unknown>;
}

function text(value: unknown, maximum: number, label: string, optional = false): string {
  if (optional && (value === undefined || value === null)) return '';
  if (typeof value !== 'string' || value.trim().length > maximum || (!optional && !value.trim()) || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(value)) {
    throw new Error(`${label}: inserisci un testo valido, fino a ${maximum} caratteri.`);
  }
  return value.trim();
}

function identifier(value: unknown): string {
  const id = text(value, 80, 'Identificativo');
  if (!/^[a-zA-Z0-9-]+$/.test(id)) throw new Error('Ogni elemento deve avere un identificativo valido.');
  return id;
}

function label(value: unknown, name: string): string {
  const result = text(value, 120, name);
  if (/[\r\n]/.test(result)) throw new Error(`${name}: usa una sola riga.`);
  return result;
}

function parseOptions(value: unknown, kind: AidFormField['kind']): string[] {
  if (kind !== 'select' && kind !== 'radio') return [];
  if (!Array.isArray(value) || value.length < 2 || value.length > 30) throw new Error('I campi di scelta richiedono da 2 a 30 opzioni.');
  const options = value.map((option) => text(option, 120, 'Opzione'));
  if (new Set(options.map((option) => option.toLocaleLowerCase('it'))).size !== options.length) throw new Error('Le opzioni di scelta devono essere diverse.');
  return options;
}

function parseField(raw: unknown): AidFormField {
  const field = record(raw);
  const kind = AID_FIELD_TYPES.find(({ value }) => value === field.kind)?.value;
  if (!kind) throw new Error('Scegli un tipo di campo supportato.');
  if (field.required != null && typeof field.required !== 'boolean') throw new Error('L’obbligatorietà del campo deve essere sì o no.');
  return {
    id: identifier(field._key), label: label(field.label, 'Etichetta del campo'), kind,
    required: field.required === true, help: text(field.help, 300, 'Suggerimento', true),
    options: parseOptions(field.options, kind),
  };
}

function parseFields(value: unknown): AidFormField[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 20) throw new Error('Ogni sezione deve contenere da 1 a 20 campi.');
  const fields = value.map(parseField);
  if (new Set(fields.map(({ id }) => id)).size !== fields.length) throw new Error('Gli identificativi dei campi nella stessa sezione devono essere univoci.');
  if (new Set(fields.map(({ label }) => label.toLocaleLowerCase('it'))).size !== fields.length) throw new Error('Le etichette dei campi nella stessa sezione devono essere diverse.');
  return fields;
}

function parseSections(value: unknown): AidFormSection[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > 20) throw new Error('Il modulo deve contenere da 1 a 20 sezioni.');
  const sections = value.map((raw): AidFormSection => {
    const section = record(raw);
    return {
      id: identifier(section._key), title: label(section.title, 'Titolo della sezione'),
      description: text(section.description, 1500, 'Testo della sezione', true),
      fields: parseFields(section.fields),
    };
  });
  if (new Set(sections.map(({ id }) => id)).size !== sections.length) throw new Error('Gli identificativi delle sezioni devono essere univoci.');
  if (new Set(sections.map(({ title }) => title.toLocaleLowerCase('it'))).size !== sections.length) throw new Error('I titoli delle sezioni devono essere diversi.');
  return sections;
}

/** Valida tutto il modulo, senza scartare silenziosamente sezioni o campi errati. */
export function parseAidForm(value: unknown): AidFormSettings | null {
  if (value === undefined || value === null) return null;
  const form = record(value);
  if (form.enabled !== true) return null;
  const title = text(form.title, 100, 'Titolo');
  const introduction = text(form.introduction, 1500, 'Introduzione');
  const submitLabel = text(form.submitLabel, 60, 'Pulsante di invio');
  const recipientEmail = emailAddressOrUndefined(text(form.recipientEmail, 254, 'Email destinataria'));
  if (!recipientEmail) throw new Error('Inserisci un’email destinataria valida.');
  return {
    title, introduction, recipientEmail, submitLabel,
    delivery: parseAidFormDelivery(form.delivery),
    sections: parseSections(form.sections ?? legacyAidFormSections(form)),
  };
}

/** Lo Studio e il provider applicano la stessa validazione. */
export function aidFormError(value: unknown): true | string {
  try {
    parseAidForm(value);
    return true;
  } catch (error) {
    return (error as Error).message;
  }
}
