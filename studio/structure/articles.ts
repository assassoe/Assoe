import type { Template } from 'sanity';
import type { ListItemBuilder, StructureBuilder } from 'sanity/structure';

const ARTICLE_INITIATIVE_TEMPLATE = 'article-by-initiative';
const newestFirst = [{ field: 'publishedAt', direction: 'desc' as const }];

export const articlesByInitiativeFilter = '_type == "article" && $initiativeId in initiatives[]._ref';
export const featuredArticlesFilter = '_type == "article" && featured == true';
// Anche un riferimento a un’iniziativa rimossa deve lasciare il racconto raggiungibile.
export const articlesWithoutInitiativeFilter = '_type == "article" && count(coalesce(initiatives[@->_type == "initiative"], [])) == 0';

export const articleInitiativeTemplate: Template = {
  id: ARTICLE_INITIATIVE_TEMPLATE,
  title: 'Articolo per iniziativa',
  schemaType: 'article',
  parameters: [{ name: 'initiativeId', title: 'Iniziativa', type: 'string' }],
  value: ({ initiativeId }: { initiativeId: string }) => ({
    initiatives: [{ _key: 'initiative', _type: 'reference', _ref: initiativeId.replace(/^drafts\./, '') }],
  }),
};

export function createArticlesStructure(S: StructureBuilder): ListItemBuilder {
  return S.listItem()
    .id('articles')
    .title('Articoli')
    .schemaType('article')
    .child(
      S.list()
        .id('article-tools')
        .title('Articoli')
        .items([
          S.listItem()
            .id('featured-articles')
            .title('In evidenza')
            .schemaType('article')
            .child(
              S.documentTypeList('article')
                .id('featured-article-list')
                .title('Articoli in evidenza')
                .apiVersion('2026-03-01')
                .filter(featuredArticlesFilter)
                .defaultOrdering(newestFirst)
                .initialValueTemplates([])
                .canHandleIntent(() => false),
            ),
          S.documentTypeListItem('article')
            .title('Tutti gli articoli')
            .child(S.documentTypeList('article').title('Tutti gli articoli').defaultOrdering(newestFirst)),
          S.listItem()
            .id('articles-by-initiative')
            .title('Per iniziativa')
            .schemaType('initiative')
            .child(
              S.documentTypeList('initiative')
                .id('article-initiatives')
                .title('Scegli un’iniziativa')
                .defaultOrdering([{ field: 'name', direction: 'asc' }])
                .initialValueTemplates([])
                .canHandleIntent(() => false)
                .child((id) => {
                  const initiativeId = id.replace(/^drafts\./, '');
                  return S.documentTypeList('article')
                    .id('initiative-articles')
                    .title('Articoli dell’iniziativa')
                    .apiVersion('2026-03-01')
                    .filter(articlesByInitiativeFilter)
                    .params({ initiativeId })
                    .defaultOrdering(newestFirst)
                    .initialValueTemplates([
                      S.initialValueTemplateItem(ARTICLE_INITIATIVE_TEMPLATE, { initiativeId }),
                    ]);
                }),
            ),
          S.listItem()
            .id('articles-without-initiative')
            .title('Senza iniziativa')
            .schemaType('article')
            .child(
              S.documentTypeList('article')
                .id('unassigned-articles')
                .title('Articoli senza iniziativa')
                .apiVersion('2026-03-01')
                .filter(articlesWithoutInitiativeFilter)
                .defaultOrdering(newestFirst),
            ),
        ]),
    );
}
