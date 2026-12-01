import type { ListItemBuilder, StructureBuilder } from 'sanity/structure';
import { initiativeContent } from './initiativeContent.ts';

const newestFirst = [{ field: 'publishedAt', direction: 'desc' as const }];
const articleInitiatives = initiativeContent({
  schemaType: 'article', title: 'Articoli', documentTitle: 'Articolo', dateField: 'publishedAt',
});

export const articlesByInitiativeFilter = articleInitiatives.filter;
export const featuredArticlesFilter = '_type == "article" && featured == true';
// Anche un riferimento a un’iniziativa rimossa deve lasciare il racconto raggiungibile.
export const articlesWithoutInitiativeFilter = '_type == "article" && count(coalesce(initiatives[@->_type == "initiative"], [])) == 0';

export const articleInitiativeTemplate = articleInitiatives.template;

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
          articleInitiatives.list(S),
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
