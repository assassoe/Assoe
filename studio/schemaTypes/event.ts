import { defineArrayMember, defineField, defineType } from 'sanity';
import { CONTENT_SLUG_MAX_LENGTH, EVENT_RESERVED_SLUGS, slugError } from '../../shared/slug';
import { MAX_GALLERY_IMAGES } from '../../shared/imageSize';
import { validateEditorialImageSize } from './editorialImage';
import { validateUniqueSlug } from './slugValidation';
import { galleryDescription, imageDescription } from './imageDescriptions';
import { GalleryInput } from './GalleryInput';
import { facebookPostField } from './facebookPostField';

export const event = defineType({
  name: 'event',
  title: 'Evento',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Titolo',
      type: 'string',
      description: 'Usa il nome dell’appuntamento e l’anno o l’edizione quando servono a distinguerlo. Per il racconto di ciò che è successo crea o collega un articolo.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Parte breve dell’URL',
      type: 'slug',
      description: 'Scrivi poche parole separate da trattini. Mantieni l’indirizzo stabile dopo la pubblicazione.',
      options: { source: 'title', maxLength: CONTENT_SLUG_MAX_LENGTH },
      validation: (rule) => rule.required()
        .custom((value) => slugError(value?.current, { reserved: EVENT_RESERVED_SLUGS }) ?? true)
        .custom(validateUniqueSlug),
    }),
    defineField({
      name: 'description', title: 'Descrizione', type: 'richText',
      description: 'Spiega a chi è rivolto l’appuntamento, che cosa prevede il programma e come partecipare. Indica prenotazioni o contributi solo se confermati; il resoconto dell’esperienza va nell’articolo collegato.',
    }),
    facebookPostField,
    defineField({
      name: 'date',
      title: 'Data e ora',
      description: 'Inserisci giorno e ora reali dell’appuntamento. Dal giorno successivo l’evento passa nell’archivio del sito alla nuova build, anche se non aggiorni lo stato.',
      type: 'datetime',
      validation: (rule) => rule.required(),
    }),
    defineField({ name: 'place', title: 'Luogo', type: 'string', description: 'Indica il nome del luogo e l’indirizzo utili a chi vuole partecipare, scrivendoli per esteso.' }),
    defineField({
      name: 'poster',
      title: 'Locandina',
      type: 'image',
      description: imageDescription('Usa la locandina di questa edizione, se disponibile. Riporta anche nel testo le informazioni necessarie per partecipare.'),
      options: { hotspot: true },
      validation: (rule) => rule.custom(validateEditorialImageSize),
    }),
    defineField({
      name: 'gallery',
      title: 'Galleria',
      type: 'array',
      description: galleryDescription('Scegli immagini pertinenti a questo appuntamento; le fotografie del resoconto possono essere raccolte nell’articolo collegato.'),
      components: { input: GalleryInput },
      of: [defineArrayMember({ type: 'image', options: { hotspot: true }, validation: (rule) => rule.custom(validateEditorialImageSize) })],
      validation: (rule) => rule.max(MAX_GALLERY_IMAGES),
    }),
    defineField({
      name: 'status',
      title: 'Stato',
      description: 'Aggiorna lo stato effettivo dell’appuntamento e segnala eventuali annullamenti. Il passaggio nell’archivio dipende dalla data.',
      type: 'string',
      options: {
        list: [
          { title: 'Programmato', value: 'scheduled' },
          { title: 'In corso', value: 'ongoing' },
          { title: 'Concluso', value: 'completed' },
          { title: 'Annullato', value: 'cancelled' },
        ],
      },
      initialValue: 'scheduled',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'initiatives',
      title: 'Iniziative collegate',
      type: 'array',
      description: 'Scegli le iniziative a cui appartiene l’appuntamento. “Giochi senza barriere” è distinta da “La strada ci insegna”, anche quando propone il laboratorio di educazione stradale.',
      of: [{ type: 'reference', to: [{ type: 'initiative' }] }],
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'date',
      media: 'poster',
    },
  },
});
