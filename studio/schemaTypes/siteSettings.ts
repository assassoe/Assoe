import { legacyAssociationDocuments } from '../../shared/associationDocuments';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { validIbanOrUndefined } from '../../shared/iban';
import { validateEditorialImageSize } from './editorialImage';
import { imageDescription } from './imageDescriptions';
import { validateAssociationNamePart } from '../../shared/associationName';
import { SiteSettingsInput } from './SiteSettingsInput';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Informazioni associazione',
  type: 'document',
  components: { input: SiteSettingsInput },
  fields: [
    defineField({
      name: 'associationName',
      title: 'Nome completo precedente',
      description: 'Campo di compatibilità per le versioni precedenti del sito.',
      type: 'string',
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: 'associationShortName',
      title: 'Nome breve',
      description: 'Prima riga del nome nell’header e richiami brevi nel sito. Per esempio: Asso è…',
      type: 'string',
      validation: (rule) => rule.required().custom(validateAssociationNamePart),
    }),
    defineField({
      name: 'associationSubtitle',
      title: 'Seconda parte del nome',
      description: 'Seconda riga nell’header. Per esempio: La Strada Ci Insegna ODV. Il nome completo unisce questa parte al nome breve.',
      type: 'string',
      validation: (rule) => rule.required().custom(validateAssociationNamePart),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Home · testo breve',
      description: 'Frase sotto il nome dell’associazione nella sezione iniziale della homepage. Puoi spiegare in breve il vostro impegno nel volontariato. Se vuota, non viene mostrata.',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.max(200),
    }),
    defineField({ name: 'logo', title: 'Logo principale', type: 'image', description: 'Usato in tutto il sito. Se lo sostituisci o lo rimuovi, le varianti nelle opzioni avanzate vengono azzerate. Nessun limite di 5 MB.' }),
    defineField({
      name: 'logoOverrides',
      title: 'Opzioni avanzate del logo',
      description: 'Facoltative: carica una versione diversa solo dove serve. I campi vuoti usano il logo principale. Cambiando il principale, tutte queste personalizzazioni vengono azzerate.',
      type: 'object',
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({ name: 'home', title: 'Logo nella homepage', type: 'image', description: 'Versione per la presentazione iniziale della home.' }),
        defineField({ name: 'header', title: 'Logo nell’header', type: 'image', description: 'Versione per la barra di navigazione, anche su mobile.' }),
        defineField({ name: 'favicon', title: 'Icona del sito (favicon)', type: 'image', description: 'Versione per la scheda del browser. Preferisci un’immagine quadrata, leggibile anche molto piccola.' }),
      ],
    }),
    defineField({
      name: 'aboutText',
      title: 'Chi siamo · testo',
      description: 'Racconta in breve cosa fa l’associazione. Separa i paragrafi con una riga vuota; non serve copiare il testo dello statuto.',
      type: 'text',
      rows: 8,
      validation: (rule) => rule.max(2500),
    }),
    defineField({
      name: 'aboutImage',
      title: 'Chi siamo · foto',
      description: imageDescription('Facoltativa. Usa una foto rappresentativa dell’associazione e verifica il consenso delle persone riconoscibili.'),
      type: 'image',
      validation: (rule) => rule.custom(validateEditorialImageSize),
    }),
    defineField({ name: 'taxCode', title: 'Codice fiscale', type: 'string' }),
    defineField({
      name: 'bankDetails',
      title: 'Donazioni con bonifico',
      description: 'Pubblica le coordinate solo dopo averle verificate con l’associazione. Servono IBAN e intestatario; la banca è facoltativa.',
      type: 'object',
      fields: [
        defineField({
          name: 'iban',
          title: 'IBAN',
          type: 'string',
          validation: (rule) => rule.required().custom((value) =>
            !value || validIbanOrUndefined(value) ? true : 'Controlla l’IBAN: formato o cifre di controllo non validi.',
          ),
        }),
        defineField({
          name: 'accountHolder',
          title: 'Intestatario del conto',
          type: 'string',
          validation: (rule) => rule.required(),
        }),
        defineField({ name: 'bankName', title: 'Banca', type: 'string' }),
      ],
    }),
    defineField({ name: 'registryInfo', title: 'Dati del registro', type: 'string' }),
    defineField({ name: 'copyright', title: 'Copyright', type: 'string' }),
    defineField({
      name: 'contacts',
      title: 'Contatti',
      type: 'siteContacts',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'socialLinks',
      title: 'Social',
      type: 'array',
      of: [{ type: 'socialLink' }],
    }),
    defineField({
      name: 'documents', title: 'Documenti', type: 'array',
      description: 'Aggiungi i PDF pubblici dell’associazione e trascinali nell’ordine da mostrare in Chi siamo.',
      of: [defineArrayMember({
        name: 'associationDocument', title: 'Documento', type: 'object',
        fields: [
          defineField({ name: 'title', title: 'Nome documento', type: 'string', validation: (rule) => rule.required() }),
          defineField({ name: 'file', title: 'File PDF', type: 'file', options: { accept: 'application/pdf' }, validation: (rule) => rule.required().assetRequired() }),
          defineField({ name: 'membership', title: 'Usa come domanda di iscrizione', type: 'boolean', description: 'Collega questo PDF anche all’invito ad associarsi.' }),
        ],
        preview: { select: { title: 'title' } },
      })],
      validation: (rule) => rule.custom((items) => (items ?? []).filter((item) => item && typeof item === 'object' && 'membership' in item && item.membership === true).length <= 1 || 'Scegli una sola domanda di iscrizione.'),
    }),
    defineField({ name: 'documentsMigrated', title: 'Elenco documenti migrato', type: 'boolean', hidden: true, readOnly: true }),
    ...legacyAssociationDocuments.map(({ field, title }) => defineField({
      name: field, title, type: 'file', hidden: true, readOnly: true,
    })),
  ],
  preview: {
    select: {
      shortName: 'associationShortName',
      subtitle: 'associationSubtitle',
      legacyName: 'associationName',
    },
    prepare({ shortName, subtitle, legacyName }) {
      return { title: shortName || legacyName || 'Informazioni associazione', subtitle };
    },
  },
});
