import { defineArrayMember, defineField, defineType } from 'sanity';
import { ARTICLE_SLUG_MAX_LENGTH, articleSlugError, isArticlePublicSlug } from '../../shared/articleSlug';
import { MAX_GALLERY_IMAGES } from '../../shared/imageSize';
import { validateEditorialImageSize } from './editorialImage';
import { isArticleSlugUnique, validateUniqueSlug } from './slugValidation';
import { galleryDescription, imageDescription } from './imageDescriptions';
import { GalleryInput } from './GalleryInput';
import { facebookPostField } from './facebookPostField';
import { validateFeaturedArticle } from './featuredArticles';
import { MAX_FEATURED_ARTICLES, HOME_ARTICLE_COUNT } from '../../shared/featuredArticles';

export const article = defineType({
  name: 'article',
  title: 'Articolo',
  type: 'document',
  groups: [
    { name: 'story', title: 'Testo', default: true },
    { name: 'images', title: 'Fotografie' },
    { name: 'links', title: 'Collegamenti' },
    { name: 'publication', title: 'Pubblicazione' },
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Titolo',
      type: 'string',
      group: 'story',
      description: 'Scrivi un titolo breve e chiaro che faccia capire di che cosa parla l’articolo. Metti in risalto l’attività o il fatto principale ed evita formule generiche. Trovi altri suggerimenti nella Guida editoriale del menu Contenuti.',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Parte breve dell’URL',
      type: 'slug',
      group: 'publication',
      description: 'Usa poche parole separate da trattini, per esempio “letture-in-piazza”. La data viene aggiunta dal sito. Dopo la pubblicazione, concorda eventuali cambiamenti per conservare i vecchi collegamenti.',
      options: { source: 'title', maxLength: ARTICLE_SLUG_MAX_LENGTH, isUnique: isArticleSlugUnique },
      validation: (rule) => rule.required()
        .custom((value) => articleSlugError(value?.current) ?? true)
        .custom(validateUniqueSlug),
    }),
    defineField({
      name: 'summary', title: 'Sommario', type: 'text', rows: 3, group: 'story',
      description: 'Una frase autonoma, indicativamente di 15–30 parole: aggiungi al titolo l’azione principale, le persone coinvolte o un risultato verificato. Evita di ripetere l’apertura del testo.',
    }),
    defineField({
      name: 'featured',
      title: 'In evidenza nella homepage',
      type: 'boolean',
      group: 'publication',
      initialValue: false,
      description: `Scegli fino a ${MAX_FEATURED_ARTICLES} racconti da mettere in risalto. Li ritrovi sempre in Articoli → In evidenza, in cima al menu. La home mostra ${HOME_ARTICLE_COUNT} articoli: prima i preferiti più recenti, poi gli ultimi racconti per completare i posti. La selezione si aggiorna sul sito dopo la pubblicazione e una nuova build.`,
      validation: (rule) => rule.custom(validateFeaturedArticle),
    }),
    defineField({
      name: 'legacyArticleSlugs',
      title: 'Indirizzi precedenti dell’articolo',
      type: 'array',
      hidden: true,
      readOnly: true,
      of: [defineArrayMember({ type: 'string', validation: (rule) => rule.custom((value) => isArticlePublicSlug(value) || 'Indirizzo articolo non valido.') })],
      validation: (rule) => rule.unique(),
    }),
    defineField({
      name: 'legacyEventSlug',
      title: 'Slug dell’evento precedente',
      type: 'string',
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: 'body', title: 'Testo', type: 'richText', group: 'story',
      description: 'Racconta che cosa è successo, il contributo dei volontari e uno o due dettagli concreti, di norma in 2–4 paragrafi. Usa “Asso è… La Strada Ci Insegna ODV” almeno una volta, preferibilmente in apertura; poi “l’associazione” o “i volontari”. Chiudi con un fatto o un ringraziamento pertinente, senza inventare risultati.',
    }),
    { ...facebookPostField, group: 'links' },
    defineField({
      name: 'mainImage',
      title: 'Immagine principale',
      type: 'image',
      group: 'images',
      description: imageDescription('Scegli una foto dell’attività, chiara anche in piccolo. Verifica che le persone ritratte possano comparire sul sito.'),
      options: { hotspot: true },
      validation: (rule) => rule.custom(validateEditorialImageSize),
    }),
    defineField({
      name: 'gallery',
      title: 'Galleria',
      type: 'array',
      group: 'images',
      description: galleryDescription('Mostra momenti diversi del lavoro e della partecipazione; evita foto quasi identiche e immagini di altre edizioni.'),
      components: { input: GalleryInput },
      of: [defineArrayMember({ type: 'image', options: { hotspot: true }, validation: (rule) => rule.custom(validateEditorialImageSize) })],
      validation: (rule) => rule.max(MAX_GALLERY_IMAGES),
    }),
    defineField({
      name: 'historicalUndated',
      type: 'boolean',
      hidden: true,
      readOnly: true,
      initialValue: false,
      deprecated: { reason: 'I nuovi articoli hanno sempre una data di pubblicazione. Conservato solo per la compatibilità dei contenuti storici.' },
    }),
    defineField({
      name: 'publishedAt',
      title: 'Data pubblicazione',
      type: 'datetime',
      group: 'publication',
      description: 'Obbligatoria: compare sul sito e nell’indirizzo dell’articolo. Indica quando pubblichi il racconto; scrivi nel testo la data dell’attività, se diversa. Dopo la pubblicazione, concorda eventuali correzioni per conservare i vecchi collegamenti.',
      validation: (rule) => rule.required().error('Inserisci la data di pubblicazione dell’articolo.'),
    }),
    defineField({
      name: 'initiatives',
      title: 'Iniziative collegate',
      type: 'array',
      group: 'links',
      description: 'Scegli le iniziative effettivamente raccontate. L’articolo comparirà nei loro elenchi; senza collegamenti resta raggiungibile da “Senza iniziativa”. Per i percorsi CSV usa “Scuola e volontariato”, senza collegare “Banco Alimentare”.',
      of: [{ type: 'reference', to: [{ type: 'initiative' }] }],
    }),
    defineField({
      name: 'event',
      title: 'Evento raccontato',
      type: 'reference',
      group: 'links',
      description: 'Collega l’appuntamento pubblico di cui questo articolo è il racconto. Le attività interne e i servizi ordinari possono restare articoli senza evento.',
      to: [{ type: 'event' }],
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'publishedAt',
      media: 'mainImage',
    },
  },
});
