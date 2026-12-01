import type { ListItemBuilder, StructureBuilder } from 'sanity/structure';
import { initiativeContent } from './initiativeContent.ts';

const eventInitiatives = initiativeContent({
  schemaType: 'event', title: 'Eventi', documentTitle: 'Evento', dateField: 'date',
});

export const eventsByInitiativeFilter = eventInitiatives.filter;
export const eventInitiativeTemplate = eventInitiatives.template;

/** Le iniziative sono categorie di navigazione; il collegamento usa i riferimenti esistenti. */
export function createEventsStructure(S: StructureBuilder): ListItemBuilder {
  return S.listItem()
    .id('events')
    .title('Eventi')
    .schemaType('event')
    .child(
      S.list()
        .id('event-tools')
        .title('Eventi')
        .items([
          S.documentTypeListItem('event').title('Tutti gli eventi'),
          eventInitiatives.list(S),
        ]),
    );
}
