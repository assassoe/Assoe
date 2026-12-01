import type { Template } from 'sanity';
import type { ListItemBuilder, StructureBuilder } from 'sanity/structure';

interface InitiativeContentDefinition {
  schemaType: 'article' | 'event';
  title: string;
  documentTitle: string;
  dateField: 'publishedAt' | 'date';
}

const publishedInitiativeId = (id: string) => id.replace(/^drafts\./, '');

/** Articoli ed eventi condividono navigazione, filtro e creazione per iniziativa. */
export function initiativeContent({ schemaType, title, documentTitle, dateField }: InitiativeContentDefinition) {
  const filter = `_type == "${schemaType}" && $initiativeId in initiatives[]._ref`;
  const template: Template = {
    id: `${schemaType}-by-initiative`,
    title: `${documentTitle} per iniziativa`,
    schemaType,
    parameters: [{ name: 'initiativeId', title: 'Iniziativa', type: 'string' }],
    value: ({ initiativeId }: { initiativeId: string }) => ({
      initiatives: [{ _key: 'initiative', _type: 'reference', _ref: publishedInitiativeId(initiativeId) }],
    }),
  };

  return {
    filter,
    template,
    list(S: StructureBuilder): ListItemBuilder {
      return S.listItem()
        .id(`${schemaType}s-by-initiative`)
        .title('Per iniziativa')
        .schemaType('initiative')
        .child(
          S.documentTypeList('initiative')
            .id(`${schemaType}-initiatives`)
            .title('Scegli un’iniziativa')
            .defaultOrdering([{ field: 'name', direction: 'asc' }])
            .initialValueTemplates([])
            .canHandleIntent(() => false)
            .child((id) => {
              const initiativeId = publishedInitiativeId(id);
              return S.documentTypeList(schemaType)
                .id(`initiative-${schemaType}s`)
                .title(`${title} dell’iniziativa`)
                .apiVersion('2026-03-01')
                .filter(filter)
                .params({ initiativeId })
                .defaultOrdering([{ field: dateField, direction: 'desc' }])
                .initialValueTemplates([
                  S.initialValueTemplateItem(template.id, { initiativeId }),
                ]);
            }),
        );
    },
  };
}
