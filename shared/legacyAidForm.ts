interface LegacySection {
  _key: string;
  _type: 'aidFormSection';
  title: unknown;
  fields: Record<string, unknown>[];
}

const legacyChoices = [
  { id: 'donation', title: 'Ho qualcosa da donare' },
  { id: 'need', title: 'Ho bisogno di qualcosa' },
  { id: 'food', title: 'Vorrei aiuto dal Banco Alimentare' },
];

function legacyField(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Un campo precedente non è valido: i dati originali sono conservati.');
  const field = value as Record<string, unknown>;
  const visibility = field.showFor ?? [];
  if (!Array.isArray(visibility) || visibility.some((id) => !legacyChoices.some((choice) => choice.id === id))) {
    throw new Error('Un campo precedente ha una condizione non riconosciuta: i dati originali sono conservati.');
  }
  return field;
}

/** Copia i campi precedenti senza modificare il documento o sostituire sezioni già presenti. */
export function legacyAidFormSections(value: unknown): LegacySection[] | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const form = value as Record<string, unknown>;
  if (form.sections != null || !Array.isArray(form.fields) || !form.fields.length) return undefined;
  const fields = form.fields.map(legacyField);
  const labels = form.requestLabels;
  if (labels != null && (typeof labels !== 'object' || Array.isArray(labels))) throw new Error('Le etichette precedenti non sono valide: i dati originali sono conservati.');
  const titles = (labels ?? {}) as Record<string, unknown>;
  return legacyChoices.map(({ id, title }) => ({
    _key: id,
    _type: 'aidFormSection',
    title: titles[id] ?? title,
    fields: fields.filter((field) => {
      const visibility = (field.showFor ?? []) as string[];
      return !visibility.length || visibility.includes(id);
    }).map((field) => {
      const copy = { ...field };
      delete copy.showFor;
      return copy;
    }),
  }));
}
