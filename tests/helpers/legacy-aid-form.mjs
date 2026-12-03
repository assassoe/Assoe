import { INITIAL_AID_FORM } from '../../shared/aidForm.ts';

/** Documento della prima versione, con personalizzazioni editoriali da preservare. */
export function legacyAidForm() {
  const base = structuredClone(INITIAL_AID_FORM);
  delete base.sections;
  delete base.delivery;
  return structuredClone({
    ...base, _id: 'drafts.aidForm', _type: 'aidForm', recipientEmail: 'segreteria@example.org',
    requestLabels: { donation: 'Offro beni (manuale)', need: 'Cerco un bene', food: 'Aiuto alimentare' },
    fields: [
      { _key: 'categoria-dono', _type: 'aidFormField', label: 'Cosa offro', kind: 'select', required: false, options: ['Coperte', 'Vestiti', 'Altro'], showFor: ['donation'] },
      { _key: 'descrizione-dono', _type: 'aidFormField', label: 'Dettagli della donazione', kind: 'textarea', required: true, help: 'Suggerimento manuale', showFor: ['donation'] },
      { _key: 'categoria-bisogno', _type: 'aidFormField', label: 'Di cosa hai bisogno?', kind: 'select', required: true, options: ['Vestiti', 'Coperte'], showFor: ['need'] },
      { _key: 'descrizione-bisogno', _type: 'aidFormField', label: 'Descrivi cosa serve', kind: 'textarea', required: true, showFor: ['need'] },
      { _key: 'messaggio-banco', _type: 'aidFormField', label: 'Messaggio per i volontari', kind: 'textarea', required: false, showFor: ['food'] },
      { _key: 'comune', _type: 'aidFormField', label: 'Comune', kind: 'text', required: true, showFor: [] },
      { _key: 'nome', _type: 'aidFormField', label: 'Nome', kind: 'text', required: true, showFor: null },
      { _key: 'recapito', _type: 'aidFormField', label: 'Recapito', kind: 'text', required: true },
    ],
  });
}
