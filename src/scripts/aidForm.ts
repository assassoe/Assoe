import { aidFormDeliveryAdapter } from '../config/aidFormDelivery.ts';

/** I fieldset disabilitati escludono sia la validazione sia l'invio dei campi nascosti. */
export function initAidForms(root: ParentNode = document) {
  for (const form of root.querySelectorAll<HTMLFormElement>('[data-aid-form]')) {
    if (form.dataset.aidReady === 'true') continue;
    const details = form.querySelector<HTMLElement>('[data-aid-details]');
    const submit = form.querySelector<HTMLButtonElement>('[type="submit"]');
    const requestLabel = form.querySelector<HTMLInputElement>('[data-aid-request-label]');
    const announcement = form.querySelector<HTMLElement>('[data-aid-announcement]');
    const status = form.querySelector<HTMLElement>('[data-aid-delivery-status]');
    const confirmationUrl = form.dataset.aidConfirmation;
    const view = form.ownerDocument.defaultView;
    if (!details || !submit || !requestLabel || !announcement || !status || !confirmationUrl || !view) continue;
    const sections = [...form.querySelectorAll<HTMLFieldSetElement>('[data-aid-section]')];
    const submitLabel = submit.textContent;
    let sending = false;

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
      submit.disabled = sending || !active || form.dataset.aidPreview === 'true';
    };

    form.addEventListener('change', refresh);
    form.addEventListener('reset', () => window.setTimeout(refresh, 0));
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (form.dataset.aidPreview === 'true' || sending || submit.disabled || !form.reportValidity()) return;
      sending = true;
      form.setAttribute('aria-busy', 'true');
      submit.disabled = true;
      submit.textContent = 'Invio in corso…';
      status.textContent = 'Invio della segnalazione in corso…';
      try {
        await aidFormDeliveryAdapter.submit(form.action, new view.FormData(form));
        view.location.assign(confirmationUrl);
      } catch {
        sending = false;
        form.removeAttribute('aria-busy');
        submit.textContent = submitLabel;
        refresh();
        status.textContent = 'Non è stato possibile confermare l’invio. I dati sono ancora nel modulo: controlla la connessione e riprova, oppure usa i recapiti dell’associazione.';
      }
    });
    const requestedSection = new URLSearchParams(form.ownerDocument.defaultView?.location.search ?? '').get('sezione');
    const requestedChoice = [...form.querySelectorAll<HTMLInputElement>('[data-aid-request]')]
      .find((choice) => choice.value === requestedSection);
    if (requestedChoice && !form.querySelector('[data-aid-request]:checked')) requestedChoice.checked = true;
    refresh();
    form.dataset.aidReady = 'true';
  }
}
