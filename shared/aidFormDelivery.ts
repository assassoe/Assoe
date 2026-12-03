export type AidFormDelivery =
  | { provider: 'formsubmit' }
  | { provider: 'googleAppsScript'; appsScriptUrl: string };

/** Solo URL pubblici di distribuzione Apps Script; non URL /dev, redirect o credenziali. */
export function appsScriptUrlOrUndefined(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && url.host === 'script.google.com'
      && !url.username && !url.password && !url.search && !url.hash
      && /^\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(url.pathname)
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

/** I documenti esistenti continuano a usare FormSubmit, senza migrazioni dei dati. */
export function parseAidFormDelivery(value: unknown): AidFormDelivery {
  if (value === undefined || value === null) return { provider: 'formsubmit' };
  if (typeof value !== 'object' || Array.isArray(value)) throw new Error('Configurazione del servizio di invio non valida.');
  const delivery = value as Record<string, unknown>;
  if (delivery.provider == null || delivery.provider === 'formsubmit') return { provider: 'formsubmit' };
  if (delivery.provider !== 'googleAppsScript') throw new Error('Scegli un servizio di invio supportato.');
  const appsScriptUrl = appsScriptUrlOrUndefined(delivery.appsScriptUrl);
  if (!appsScriptUrl) throw new Error('Google Apps Script: inserisci l’URL HTTPS della web app pubblicata, terminante con /exec.');
  return { provider: 'googleAppsScript', appsScriptUrl };
}
