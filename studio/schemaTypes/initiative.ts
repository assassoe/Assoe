import { defineField, defineType } from 'sanity';
import { orderRankField } from '@sanity/orderable-document-list';
import { CONTENT_SLUG_MAX_LENGTH, slugError } from '../../shared/slug';
import { validateEditorialImageSize } from './editorialImage';
import { imageDescription } from './imageDescriptions';
import { validateUniqueSlug } from './slugValidation';
import { INITIATIVE_AREAS, initiativeAreaError, initiativeAreaLabel } from '../../shared/initiativeAreas';
import { SPECIAL_SECTION_TYPES } from '../../shared/initiativeSpecialSections';
import { InitiativeSpecialSectionsField } from './InitiativeSpecialSectionsEditor';

export const initiative = defineType({
  name: 'initiative',
  title: 'Iniziativa',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Nome',
      type: 'string',
      description: 'Usa il nome riconoscibile del progetto. Gli articoli raccontano le singole attività; questa scheda presenta l’iniziativa nel suo insieme.',
      options: { search: { weight: 10 } },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'area',
      title: 'Ambito',
      description: 'Scegli l’ambito pertinente. L’ordine delle schede si gestisce da “Ordina”; le prime due di ciascun ambito compaiono anche in home. Conserva l’ordine concordato con l’associazione.',
      type: 'string',
      options: {
        list: INITIATIVE_AREAS.map(({ title, value }) => ({ title, value })),
        layout: 'radio',
        direction: 'horizontal',
      },
      validation: (rule) => rule.required().custom((value) => initiativeAreaError(value) ?? true),
    }),
    defineField({
      name: 'slug',
      title: 'Parte breve dell’URL',
      type: 'slug',
      description: 'Usa poche parole separate da trattini. Conserva l’indirizzo dopo la pubblicazione, anche quando aggiorni la descrizione del progetto.',
      options: { source: 'name', maxLength: CONTENT_SLUG_MAX_LENGTH },
      validation: (rule) => rule.required()
        .custom((value) => slugError(value?.current) ?? true)
        .custom(validateUniqueSlug),
    }),
    defineField({ name: 'description', title: 'Descrizione', type: 'richText', description: 'Spiega a chi si rivolge il progetto, che cosa fa e come partecipare o chiedere informazioni. I racconti delle singole giornate vanno negli articoli collegati. Usa dati attuali e verificati.' }),
    defineField({
      name: 'image',
      title: 'Immagine',
      type: 'image',
      description: imageDescription('Se il file ha bordi bianchi, ritagliali nell’editor dell’immagine prima di pubblicare.'),
      options: { hotspot: true },
      validation: (rule) => rule.custom(validateEditorialImageSize),
    }),
    orderRankField({ type: 'initiative' }),
    defineField({ name: 'active', title: 'Visibile sul sito', type: 'boolean', initialValue: true, description: 'Mostra la scheda negli elenchi del sito. Disattivarla non cancella l’iniziativa né i collegamenti con articoli ed eventi.' }),
    defineField({
      name: 'specialSections',
      title: 'Sezioni istituzionali',
      type: 'array',
      of: SPECIAL_SECTION_TYPES.map(({ name }) => ({ type: name })),
      components: { field: InitiativeSpecialSectionsField },
    }),
  ],
  preview: {
    select: {
      title: 'name',
      media: 'image',
      area: 'area',
      active: 'active',
    },
    prepare({ title, media, area, active }) {
      return {
        title,
        subtitle: `${initiativeAreaLabel(area)}${active === true ? '' : ' · Non visibile sul sito'}`,
        media,
      };
    },
  },
});
