import { defineArrayMember, defineField, defineType } from 'sanity';
import { AID_FIELD_TYPES, INITIAL_AID_FORM, aidFormError } from '../../shared/aidForm';
import { AidFormInput } from './AidFormInput';

export const aidFormField = defineType({
  name: 'aidFormField', title: 'Campo', type: 'object', initialValue: { kind: 'text', required: false },
  fields: [
    defineField({ name: 'label', title: 'Etichetta', type: 'string', validation: (rule) => rule.required().max(120) }),
    defineField({ name: 'kind', title: 'Tipo di campo', type: 'string', options: { list: [...AID_FIELD_TYPES] }, validation: (rule) => rule.required() }),
    defineField({ name: 'required', title: 'Compilazione obbligatoria', type: 'boolean' }),
    defineField({ name: 'help', title: 'Suggerimento sotto il campo', type: 'string', validation: (rule) => rule.max(300) }),
    defineField({
      name: 'options', title: 'Opzioni di scelta', type: 'array',
      description: 'Da 2 a 30 opzioni diverse, nell’ordine da mostrare sul sito.',
      hidden: ({ parent }) => !['radio', 'select'].includes(parent?.kind),
      of: [defineArrayMember({ type: 'string' })],
    }),
    // Conserva i metadati dei campi della prima versione, senza esporli nell'editor nuovo.
    defineField({ name: 'showFor', title: 'Visibilità precedente', type: 'array', of: [{ type: 'string' }], hidden: true, readOnly: true }),
  ],
  preview: { select: { title: 'label', subtitle: 'kind' } },
});

export const aidForm = defineType({
  name: 'aidForm',
  title: 'Dona o chiedi · modulo',
  type: 'document',
  description: 'Crea le sezioni del modulo e aggiungi i campi dentro ciascuna. Ogni sezione diventa una scelta sul sito. Pubblica e ricostruisci il sito per applicare le modifiche. Le risposte arrivano via email e non vengono salvate in Sanity.',
  components: { input: AidFormInput },
  initialValue: INITIAL_AID_FORM,
  validation: (rule) => rule.custom(aidFormError).error(),
  fields: [
    defineField({ name: 'enabled', title: 'Modulo attivo', type: 'boolean', description: 'Attiva dopo aver controllato sezioni, campi, recapito e informativa. Se sospeso, il sito rimanda ai contatti dell’associazione.' }),
    defineField({ name: 'title', title: 'Titolo della pagina', type: 'string', validation: (rule) => rule.max(100) }),
    defineField({ name: 'introduction', title: 'Testo introduttivo', type: 'text', rows: 4, validation: (rule) => rule.max(1500) }),
    defineField({ name: 'formSubmitCode', title: 'Codice FormSubmit', type: 'string', description: 'Incolla il codice di 32 caratteri ricevuto dopo la conferma della casella. Con il codice, l’indirizzo destinatario non compare nel modulo pubblico.' }),
    defineField({ name: 'recipientEmail', title: 'Email che riceve le segnalazioni', type: 'string', hidden: ({ document }) => Boolean(document?.formSubmitCode), description: 'Per attivare una casella inserisci l’indirizzo e conferma l’email di FormSubmit. Puoi poi sostituirlo con il codice ricevuto.' }),
    defineField({ name: 'submitLabel', title: 'Testo del pulsante di invio', type: 'string', validation: (rule) => rule.max(60) }),
    defineField({
      name: 'sections', title: 'Sezioni del modulo', type: 'array',
      description: 'Aggiungi una sezione per ogni tipo di richiesta. Puoi riordinarle trascinandole: le prime tre compaiono anche in homepage, tutte sono disponibili nella pagina del modulo. Apri una sezione per creare i suoi campi.',
      validation: (rule) => rule.min(1).max(20),
      of: [defineArrayMember({
        name: 'aidFormSection', title: 'Sezione', type: 'object',
        fields: [
          defineField({ name: 'title', title: 'Titolo della sezione', description: 'È il testo della scelta che la persona seleziona sul sito.', type: 'string', validation: (rule) => rule.required().max(120) }),
          defineField({ name: 'description', title: 'Testo introduttivo della sezione', type: 'text', rows: 3, description: 'Facoltativo. Compare quando la persona seleziona questa sezione.', validation: (rule) => rule.max(1500) }),
          defineField({
            name: 'fields', title: 'Campi della sezione', type: 'array',
            description: 'Aggiungi e trascina i campi nell’ordine desiderato. Saranno mostrati e inviati solo per questa sezione. Inserisci anche nome e recapito se servono per rispondere. Non richiedere dati sanitari, documenti o informazioni su altre persone.',
            validation: (rule) => rule.required().min(1).max(20),
            of: [defineArrayMember({ type: 'aidFormField' })],
          }),
        ],
        preview: { select: { title: 'title', subtitle: 'description' } },
      })],
    }),
    // Compatibilità: i dati esistenti non vengono cancellati o resi "unknown" dal nuovo schema.
    defineField({ name: 'fields', title: 'Campi precedenti', type: 'array', of: [{ type: 'aidFormField' }], hidden: true, readOnly: true }),
    defineField({
      name: 'requestLabels', title: 'Scelte precedenti', type: 'object', hidden: true, readOnly: true,
      fields: [
        defineField({ name: 'donation', title: 'Donazione', type: 'string' }),
        defineField({ name: 'need', title: 'Richiesta di un bene', type: 'string' }),
        defineField({ name: 'food', title: 'Sostegno alimentare', type: 'string' }),
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Dona o chiedi · modulo' }) },
});
