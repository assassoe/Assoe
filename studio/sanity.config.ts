import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { orderableDocumentListDeskItem } from '@sanity/orderable-document-list';
import { schemaTypes } from './schemaTypes';
import { PERSON_ROLE_GROUPS } from '../shared/personRoles';
import { markdownSchema } from 'sanity-plugin-markdown';
import { createInitiativesStructure, initiativeTemplates } from './structure/initiatives';
import { createEventsStructure, eventInitiativeTemplate } from './structure/events';
import { createArticlesStructure, articleInitiativeTemplate } from './structure/articles';
import { EditorialGuidePane } from './editorial/EditorialGuidePane';
import { InitiativeSpecialSectionsAction } from './schemaTypes/InitiativeSpecialSectionsEditor';

export default defineConfig({
  name: 'assoe-volontariato',
  title: 'Asso è… La Strada Ci Insegna ODV',
  projectId: process.env.SANITY_STUDIO_PROJECT_ID ?? '',
  dataset: process.env.SANITY_STUDIO_DATASET ?? 'production',
  plugins: [
    markdownSchema(),
    structureTool({
      structure: (S, context) =>
        S.list()
          .title('Contenuti')
          .items([
            S.listItem().singleton('siteSettings'),
            S.listItem().singleton('homeSettings').title('Homepage'),
            S.listItem().singleton('aidForm').title('Dona o chiedi · modulo'),
            S.listItem()
              .id('editorial-guide')
              .title('Guida editoriale')
              .child(S.component().id('editorial-guide').title('Guida editoriale').component(EditorialGuidePane)),
            S.divider(),
            ...S.documentTypeListItems()
              .filter((item) => !['siteSettings', 'homeSettings', 'aidForm'].includes(item.getId() ?? ''))
              .map((item) =>
                item.getId() === 'initiative'
                  ? createInitiativesStructure(S, (options) => orderableDocumentListDeskItem({ ...options, S, context }))
                  : item.getId() === 'person'
                    ? S.listItem()
                      .id('people')
                      .title('Persone')
                      .child(
                        S.list()
                          .title('Persone')
                          .items([
                            S.documentTypeListItem('person').title('Tutte le persone'),
                            S.divider(),
                            ...PERSON_ROLE_GROUPS.map(({ role, groupTitle }) =>
                              orderableDocumentListDeskItem({
                                id: `people-${role}`,
                                type: 'person',
                                title: groupTitle,
                                filter: 'role == $role',
                                params: { role },
                                createIntent: false,
                                S,
                                context,
                              }),
                            ),
                          ]),
                      )
                    : item.getId() === 'event'
                      ? createEventsStructure(S)
                      : item.getId() === 'article'
                        ? createArticlesStructure(S)
                        : item,
              ),
          ]),
    }),
  ],
  document: {
    singletons: ['siteSettings', 'homeSettings', 'aidForm'],
    actions: (previous, context) => context.schemaType === 'initiative'
      ? [...previous, InitiativeSpecialSectionsAction]
      : previous,
  },
  schema: {
    types: schemaTypes,
    templates: (previous) => [
      ...previous.filter(({ id }) => id !== 'initiative'),
      ...initiativeTemplates,
      eventInitiativeTemplate,
      articleInitiativeTemplate,
    ],
  },
});
