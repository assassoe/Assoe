/** I fieldset disabilitati escludono sia la validazione sia l'invio dei campi nascosti. */
export function initAidForms(root: ParentNode = document) {
  for (const form of root.querySelectorAll<HTMLFormElement>('[data-aid-form]')) {
    if (form.dataset.aidReady === 'true') continue;
    const details = form.querySelector<HTMLElement>('[data-aid-details]');
    const submit = form.querySelector<HTMLButtonElement>('[type="submit"]');
    const requestLabel = form.querySelector<HTMLInputElement>('[data-aid-request-label]');
    const announcement = form.querySelector<HTMLElement>('[data-aid-announcement]');
    if (!details || !submit || !requestLabel || !announcement) continue;
    const sections = [...form.querySelectorAll<HTMLFieldSetElement>('[data-aid-section]')];

    const refresh = () => {
      const selected = form.querySelector<HTMLInputElement>('[data-aid-request]:checked');
      const active = sections.find((section) => section.dataset.sectionId === selected?.value);
      details.hidden = !active;
      requestLabel.disabled = !active;
      requestLabel.value = active ? selected?.dataset.label ?? '' : '';
      for (const section of sections) {
        const visible = section === active;
        section.hidden = !visible;
        section.disabled = !visible;
      }
      announcement.textContent = active ? `Compila i campi per: ${selected?.dataset.label}.` : '';
      submit.disabled = !active || form.dataset.aidPreview === 'true';
    };

    form.addEventListener('change', refresh);
    form.addEventListener('reset', () => window.setTimeout(refresh, 0));
    // Impedisce anche gli invii impliciti nell'anteprima isolata.
    form.addEventListener('submit', (event) => {
      if (form.dataset.aidPreview === 'true') event.preventDefault();
    });
    const requestedSection = new URLSearchParams(form.ownerDocument.defaultView?.location.search ?? '').get('sezione');
    const requestedChoice = [...form.querySelectorAll<HTMLInputElement>('[data-aid-request]')]
      .find((choice) => choice.value === requestedSection);
    if (requestedChoice && !form.querySelector('[data-aid-request]:checked')) requestedChoice.checked = true;
    refresh();
    form.dataset.aidReady = 'true';
  }
}
