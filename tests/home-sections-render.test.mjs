import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'astro';
import { JSDOM } from 'jsdom';
import { resolveHomeSectionOrder } from '../shared/homeSections.ts';
import { toAssociationInfo } from '../src/content/providers/sanityMappers.ts';
import { INITIAL_AID_FORM, AID_FIELD_TYPES, parseAidForm } from '../shared/aidForm.ts';
import { initAidForms } from '../src/scripts/aidForm.ts';

test('la homepage genera le sezioni nell’ordine editoriale conservando contenuti e visibilità', async (t) => {
  const project = fileURLToPath(new URL('../', import.meta.url));
  const fixture = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'assoe-home-render-')));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.cpSync(path.join(project, 'src'), path.join(fixture, 'src'), {
    recursive: true,
    filter: (source) => source !== path.join(project, 'src/pages'),
  });
  fs.cpSync(path.join(project, 'shared'), path.join(fixture, 'shared'), { recursive: true });
  fs.mkdirSync(path.join(fixture, 'src/pages'), { recursive: true });
  fs.symlinkSync(path.join(project, 'node_modules'), path.join(fixture, 'node_modules'), 'dir');
  const defaults = resolveHomeSectionOrder(undefined);
  const reversed = defaults.toReversed();
  const content = {
    homeSections: defaults,
    aidForm: parseAidForm({ ...INITIAL_AID_FORM, enabled: true, recipientEmail: 'modulo@example.org' }),
    notices: [{ id: 'notice', title: 'Avviso visibile', text: 'Testo dell’avviso' }],
    initiatives: ['social', 'volunteering'].flatMap((area) => [1, 2, 3].map((index) => ({
      id: `${area}-${index}`, slug: `${area}-${index}`, name: `${area} ${index}`, area,
    }))),
    articles: [1, 2, 3, 4, 5, 6, 7].map((index) => ({
      id: `article-${index}`, slug: `2026-11-0${index}-articolo-${index}`, title: `Articolo ${index}`, publishedAt: `2026-11-0${index}T10:00:00Z`, featured: index <= 6,
    })),
    featuredEvent: { id: 'event', slug: 'evento', title: 'Prossimo evento', date: '2026-12-08T16:00:00Z', status: 'scheduled' },
  };
  for (const [name, props] of Object.entries({
    default: content,
    reordered: { ...content, homeSections: reversed },
    historical: { ...content, articles: [{ ...content.articles[0], slug: 'ricordo', historicalUndated: true }] },
    empty: { homeSections: reversed, notices: [], initiatives: [], articles: [] },
    noFeatured: { ...content, articles: content.articles.map(({ featured, ...article }) => article) },
    mixed: { ...content, articles: content.articles.map((article, index) => ({ ...article, featured: index < 2 })) },
  })) {
    fs.writeFileSync(path.join(fixture, 'src/pages', `${name}.astro`), `---
import HomeSections from '../components/HomeSections.astro';
const props = ${JSON.stringify(props)};
---
<html lang="it"><head><title>Homepage</title></head><body><main>
  <section class="hero"><h1>Presentazione</h1></section>
  <HomeSections {...props} />
</main></body></html>`);
  }
  fs.writeFileSync(path.join(fixture, 'src/pages/archive.astro'), `---
import ArticleList from '../components/ArticleList.astro';
---
<ArticleList articles={${JSON.stringify(content.articles)}} />`);
  for (const [name, association] of Object.entries({
    membership: { name: 'Associazione', contacts: { email: 'info@assoe.it' }, socialLinks: [], documents: [], membershipFormUrl: 'https://cdn.sanity.io/files/project/production/form.pdf' },
    contact: { name: 'Associazione', contacts: { email: 'info@assoe.it' }, socialLinks: [], documents: [] },
  })) {
    fs.writeFileSync(path.join(fixture, 'src/pages', `${name}.astro`), `---
import JoinUsCta from '../components/JoinUsCta.astro';
const association = ${JSON.stringify(association)};
---
<html lang="it"><head><title>Adesione</title></head><body><JoinUsCta association={association} href="#contatti" /></body></html>`);
  }
  const association = toAssociationInfo({
    associationName: 'Vecchio nome', associationShortName: 'Nome dal CMS', associationSubtitle: 'Seconda parte ODV',
    aboutText: 'Il nostro impegno.', taxCode: '01234567890', registryInfo: 'RUNTS n. 12345',
    contacts: { email: 'contatti-cms@example.org', phone: '+39 333 123 4567', address: 'Via del CMS 42', postalCode: '00100', city: 'Roma', province: 'RM' },
  });
  fs.writeFileSync(path.join(fixture, 'src/content/index.ts'), `export const contentRepository = {
    getAidForm: async () => (${JSON.stringify(parseAidForm({ ...INITIAL_AID_FORM, enabled: true, recipientEmail: 'modulo@example.org' }))}),
    getAssociationInfo: async () => (${JSON.stringify(association)}), listPeople: async () => [],
    listHomeSections: async () => ${JSON.stringify(defaults)}, listHomeNotices: async () => [],
    listInitiatives: async () => [], listArticles: async () => [], listEvents: async () => [],
  };`);
  fs.copyFileSync(path.join(project, 'src/pages/chi-siamo.astro'), path.join(fixture, 'src/pages/chi-siamo.astro'));
  const suspendedContacts = fs.readFileSync(path.join(project, 'src/pages/chi-siamo.astro'), 'utf8')
    .replace('contentRepository.getAidForm()', 'Promise.resolve(null)');
  fs.writeFileSync(path.join(fixture, 'src/pages/contatti-sospesi.astro'), suspendedContacts);
  fs.copyFileSync(path.join(project, 'src/pages/index.astro'), path.join(fixture, 'src/pages/index.astro'));
  fs.cpSync(path.join(project, 'src/pages/privacy'), path.join(fixture, 'src/pages/privacy'), { recursive: true });
  fs.cpSync(path.join(project, 'src/pages/dona-o-chiedi'), path.join(fixture, 'src/pages/dona-o-chiedi'), { recursive: true });
  fs.writeFileSync(path.join(fixture, 'src/pages/modulo-sospeso.astro'), `---
import AidFormContent from '../components/AidFormContent.astro';
---
<AidFormContent settings={null} />`);
  const customAid = parseAidForm({ ...INITIAL_AID_FORM, enabled: true, recipientEmail: 'modulo@example.org', sections: [{
    _key: 'sezione-editoriale', title: 'Una sezione nuova <script>testo</script>',
    fields: AID_FIELD_TYPES.map(({ value }, index) => ({
      _key: `campo-${index}`, label: index === 0 ? '_cc' : `Campo ${index}`, kind: value,
      options: ['Prima scelta', '<img src=x onerror=alert(1)>'],
    })),
  }] });
  fs.writeFileSync(path.join(fixture, 'src/pages/modulo-personalizzato.astro'), `---
import AidForm from '../components/AidForm.astro';
---
<AidForm settings={${JSON.stringify(customAid)}} />`);
  fs.writeFileSync(path.join(fixture, 'src/pages/home-aiuto-sospeso.astro'), `---
import HomeAidSection from '../components/HomeAidSection.astro';
---
<HomeAidSection settings={null} />`);
  fs.writeFileSync(path.join(fixture, 'src/pages/home-aiuto-personalizzato.astro'), `---
import HomeAidSection from '../components/HomeAidSection.astro';
---
<HomeAidSection settings={${JSON.stringify(customAid)}} />`);
  const manyAid = { ...content.aidForm, sections: [customAid.sections[0], ...content.aidForm.sections].toReversed() };
  fs.writeFileSync(path.join(fixture, 'src/pages/home-aiuto-multipli.astro'), `---
import HomeSections from '../components/HomeSections.astro';
---
<main><HomeSections {...${JSON.stringify({ ...content, aidForm: manyAid, homeSections: reversed })}} /></main>`);
  fs.writeFileSync(path.join(fixture, 'src/pages/modulo-multiplo.astro'), `---
import AidFormContent from '../components/AidFormContent.astro';
---
<AidFormContent settings={${JSON.stringify(manyAid)}} />`);
  fs.cpSync(path.join(project, 'src/pages/.well-known'), path.join(fixture, 'src/pages/.well-known'), { recursive: true });
  fs.copyFileSync(path.join(project, 'src/pages/humans.txt.ts'), path.join(fixture, 'src/pages/humans.txt.ts'));
  fs.copyFileSync(path.join(project, 'src/pages/404.astro'), path.join(fixture, 'src/pages/404.astro'));
  for (const name of ['associati', 'sostienici']) {
    fs.mkdirSync(path.join(fixture, 'src/pages', name), { recursive: true });
    fs.copyFileSync(path.join(project, 'src/pages', name, 'index.astro'), path.join(fixture, 'src/pages', name, 'index.astro'));
  }
  const identities = {
    'brand-first': toAssociationInfo({ associationShortName: 'Prima parte nuova', associationSubtitle: 'Seconda parte ODV' }),
    'brand-second': toAssociationInfo({ associationShortName: 'Nome dal CMS', associationSubtitle: 'Seconda parte nuova ODV' }),
    'brand-legacy': toAssociationInfo({ associationName: 'Nome precedente intero' }),
    'brand-missing': null,
    'brand-escaped': toAssociationInfo({ associationShortName: '<script>nome</script>', associationSubtitle: 'Nome & ODV' }),
  };
  for (const [name, identity] of Object.entries(identities)) {
    fs.writeFileSync(path.join(fixture, 'src/pages', `${name}.astro`), `---
import BaseLayout from '../layouts/BaseLayout.astro';
import BrandEyebrow from '../components/BrandEyebrow.astro';
import HomeSupport from '../components/HomeSupport.astro';
import EventFeature from '../components/EventFeature.astro';
Astro.locals.associationInfo = Promise.resolve(${JSON.stringify(identity)});
---
<BaseLayout title="Pagina prova"><main id="contenuto"><BrandEyebrow /><HomeSupport /><EventFeature event={${JSON.stringify(content.featuredEvent)}} /></main></BaseLayout>`);
  }
  fs.mkdirSync(path.join(fixture, 'src/pages/iniziative'), { recursive: true });
  fs.copyFileSync(path.join(project, 'src/pages/iniziative/index.astro'), path.join(fixture, 'src/pages/iniziative/index.astro'));
  await build({
    root: fixture,
    configFile: false,
    site: 'https://example.org',
    base: '/Assoe/',
    logLevel: 'silent',
    vite: { resolve: { alias: { '@': path.join(fixture, 'src') } } },
  });
  const document = (name) => new JSDOM(fs.readFileSync(path.join(fixture, 'dist', ...(name === 'index' ? ['index.html'] : [name, 'index.html'])), 'utf8')).window.document;
  const sectionIds = (doc) => [...doc.querySelectorAll('main > section')]
    .map((section) => section.getAttribute('aria-labelledby') ?? section.className);
  const expected = ['aiuto-home', 'avvisi-home', 'eventi-home', 'iniziative-social', 'iniziative-volunteering', 'articoli-home', 'cinque-per-mille-home'];
  assert.deepEqual(sectionIds(document('default')), ['hero', ...expected]);
  const historical = document('historical');
  assert.equal(historical.querySelector('[aria-labelledby="articoli-home"] time'), null);
  assert.equal(historical.querySelector('[aria-labelledby="articoli-home"] .article-list__link').getAttribute('href'), '/Assoe/articoli/ricordo/');
  assert.ok(document('membership').querySelector('a[href="https://cdn.sanity.io/files/project/production/form.pdf"]'));
  assert.match(document('membership').body.textContent, /esaminata dal direttivo/);
  assert.equal(document('contact').querySelector('a[href*="form.pdf"]'), null);
  for (const [name, selector] of [['chi-siamo', '[aria-labelledby="storia-associazione"]'], ['index', '.hero__actions']]) {
    const area = document(name).querySelector(selector);
    assert.ok(area.querySelector('a[href="/Assoe/volontariato/"]'));
    assert.ok(area.querySelector('a[href="/Assoe/iniziative-sociali/"]'));
    assert.equal(area.querySelector('a[href="/Assoe/iniziative/"]'), null);
  }
  assert.equal(document('iniziative').querySelector('meta[http-equiv="refresh"]').content, '0;url=/Assoe/');
  const fullName = 'Nome dal CMS Seconda parte ODV';
  const home = document('index');
  const homeAid = home.querySelector('[aria-labelledby="aiuto-home"]');
  assert.ok(homeAid);
  assert.equal(home.querySelector('.hero + .home-aid'), homeAid);
  assert.deepEqual([...homeAid.querySelectorAll('.home-aid__choice')].map((link) => link.getAttribute('href')), INITIAL_AID_FORM.sections.map(({ _key }) => `/Assoe/dona-o-chiedi/?sezione=${_key}#modulo-aiuto`));
  assert.equal(homeAid.querySelector('a[href^="https://wa.me/"]'), null);
  assert.doesNotMatch(homeAid.textContent, /Preferisci WhatsApp|333 123 4567/);
  assert.equal(document('home-aiuto-sospeso').querySelector('.home-aid'), null);
  const customHomeAid = document('home-aiuto-personalizzato');
  assert.equal(customHomeAid.querySelectorAll('.home-aid__choice').length, 1);
  assert.equal(customHomeAid.querySelector('.home-aid__choice').getAttribute('href'), '/Assoe/dona-o-chiedi/?sezione=sezione-editoriale#modulo-aiuto');
  assert.equal(customHomeAid.querySelector('a[href^="https://wa.me/"]'), null);
  assert.equal(customHomeAid.querySelector('script'), null);
  const manyHome = document('home-aiuto-multipli');
  assert.deepEqual(sectionIds(manyHome), expected.toReversed());
  assert.deepEqual([...manyHome.querySelectorAll('.home-aid__choice h3')].map(({ textContent }) => textContent), manyAid.sections.slice(0, 3).map(({ title }) => title));
  assert.equal(manyHome.querySelector('.home-aid__footer > a').getAttribute('href'), '/Assoe/dona-o-chiedi/');
  assert.deepEqual([...document('modulo-multiplo').querySelectorAll('[data-aid-request]')].map(({ value }) => value), manyAid.sections.map(({ id }) => id));
  assert.equal(manyAid.sections.length, 4);
  assert.equal(home.querySelector('.brand__main').textContent, association.shortName);
  assert.equal(home.querySelector('.brand__sub').textContent, association.subtitle);
  assert.equal(home.querySelector('.brand').getAttribute('aria-label'), `${fullName}, pagina iniziale`);
  assert.equal(home.querySelector('h1').textContent, fullName);
  assert.equal(home.title, fullName);
  assert.equal(home.querySelector('meta[name="description"]').content, `Volontariato, iniziative sociali, eventi e racconti di ${fullName}.`);
  assert.equal(home.querySelector('link[rel="canonical"]').href, 'https://example.org/Assoe/');
  assert.equal(home.querySelector('meta[property="og:url"]').content, 'https://example.org/Assoe/');
  assert.equal(home.querySelector('meta[property="og:title"]').content, fullName);
  assert.equal(home.querySelector('meta[property="og:description"]').content, home.querySelector('meta[name="description"]').content);
  assert.equal(home.querySelector('footer a[href="/Assoe/privacy/"]').textContent, 'Privacy');
  assert.equal(home.querySelector('footer .site-footer__bottom-links--contact-only'), null);
  const contactPanel = document('chi-siamo').querySelector('#contatti');
  assert.equal(contactPanel.querySelector('.about-contact__channels a[href*="dona-o-chiedi"]'), null);
  assert.equal(contactPanel.querySelector('.about-contact__aid a').textContent, 'Apri il modulo');
  assert.equal(document('contatti-sospesi').querySelector('.about-contact__aid, a[href*="/dona-o-chiedi/"]'), null);
  const privacy = document('privacy');
  assert.match(privacy.body.textContent, /Il titolare è Nome dal CMS Seconda parte ODV/);
  assert.match(privacy.body.textContent, /Via del CMS 42, 00100 Roma RM/);
  assert.match(privacy.body.textContent, /01234567890/);
  assert.match(privacy.body.textContent, /RUNTS n\. 12345/);
  assert.equal(privacy.querySelectorAll('a[href="mailto:contatti-cms@example.org"]').length, 2);
  assert.match(privacy.querySelector('meta[name="description"]').content, /Nome dal CMS Seconda parte ODV/);
  assert.doesNotMatch(privacy.body.textContent, /93038190638|info@assoe\.it|Via Ponti Rossi/);
  assert.equal(privacy.querySelector('time').getAttribute('datetime'), '2026-12-04');
  assert.ok(privacy.querySelector('#modulo-aiuto'));
  assert.equal(privacy.querySelectorAll('.privacy-sections > section[aria-labelledby]').length, 8);
  assert.match(privacy.body.textContent, /30 giorni/);
  const aid = document('dona-o-chiedi');
  const form = aid.querySelector('form');
  assert.equal(form.action, 'https://formsubmit.co/ajax/modulo%40example.org');
  assert.equal(form.method, 'post');
  assert.equal(form.dataset.aidConfirmation, 'https://example.org/Assoe/dona-o-chiedi/grazie/');
  assert.equal(form.querySelector('[name="_next"]'), null);
  assert.ok(form.querySelector('[data-aid-delivery-status][aria-live="polite"]'));
  assert.equal(form.querySelector('[name="_captcha"]'), null);
  assert.ok(form.querySelector('[name="_honey"]'));
  assert.equal(form.querySelector('[name="_cc"], [type="file"]'), null);
  assert.equal(aid.querySelector('iframe, script[src^="https:"]'), null);
  assert.equal(form.querySelector('[type="submit"]').disabled, true);
  assert.equal(form.checkValidity(), false);
  assert.deepEqual([...form.querySelectorAll('.aid-form__field legend, .aid-form__control > label')].map((node) => node.textContent.replace(/ \*$/, '')), INITIAL_AID_FORM.sections.flatMap(({ fields }) => fields.map(({ label }) => label)));
  const ids = [...form.querySelectorAll('[id]')].map(({ id }) => id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(form.querySelectorAll('[data-aid-request]').length, 3);
  assert.equal(aid.querySelector('.aid-page__whatsapp a').href, 'https://wa.me/393331234567');
  assert.equal(aid.querySelector('.aid-page__phone'), null);
  assert.doesNotMatch(aid.querySelector('.aid-page__whatsapp').textContent, /333 123 4567/);
  assert.doesNotMatch(form.textContent, /comune/i);
  initAidForms(aid);
  const donationChoice = form.querySelector('[data-aid-request][value="donation"]');
  donationChoice.checked = true;
  donationChoice.dispatchEvent(new aid.defaultView.Event('change', { bubbles: true }));
  assert.equal(form.querySelector('[type="submit"]').disabled, false);
  for (const control of form.querySelectorAll('[data-aid-section]:not([disabled]) textarea, [data-aid-section]:not([disabled]) select, [data-aid-section]:not([disabled]) input, [type="checkbox"]')) {
    if (control.type === 'checkbox' || control.type === 'radio') control.checked = true;
    else if (control.tagName === 'SELECT') control.value = control.options[1].value;
    else control.value = 'Informazione della segnalazione';
    if (control.getAttribute('aria-describedby')) assert.ok(aid.getElementById(control.getAttribute('aria-describedby')));
  }
  assert.equal(form.checkValidity(), true);
  const foodChoice = form.querySelector('[data-aid-request][value="food"]');
  foodChoice.checked = true;
  foodChoice.dispatchEvent(new aid.defaultView.Event('change', { bubbles: true }));
  const foodData = new aid.defaultView.FormData(form);
  assert.equal(foodData.get('Tipo di richiesta'), 'Sostegno alimentare');
  assert.equal(foodData.has('Campo: Ho qualcosa da donare · Cosa vorresti donare?'), false);
  assert.equal(foodData.has('Campo: Ho bisogno di qualcosa · Di cosa hai bisogno?'), false);
  assert.equal(form.querySelector('[data-section-id="food"]').hidden, false);
  assert.match(form.querySelector('[data-section-id="food"] .aid-form__section-description').textContent, /primo contatto/);
  const customForm = document('modulo-personalizzato').querySelector('form');
  assert.equal(customForm.querySelector('[data-aid-request]').value, 'sezione-editoriale');
  assert.equal(customForm.querySelectorAll('.aid-form__field').length, AID_FIELD_TYPES.length);
  assert.equal(customForm.querySelector('img, iframe, script, [name="_cc"]'), null);
  assert.match(customForm.textContent, /<img src=x onerror=alert\(1\)>/);
  assert.equal(document('modulo-sospeso').querySelector('form'), null);
  assert.ok(document('modulo-sospeso').querySelector('a[href="/Assoe/chi-siamo/#contatti"]'));
  const thanks = document('dona-o-chiedi/grazie');
  assert.equal(thanks.querySelector('meta[name="robots"]').content, 'noindex,nofollow');
  assert.match(thanks.body.textContent, /Tra 5 secondi/);
  const redirectScript = [...thanks.querySelectorAll('script')].find(({ textContent }) => textContent.includes('location.replace'));
  let destination;
  let delay;
  const runRedirect = new Function('window', redirectScript.textContent);
  runRedirect({ setTimeout(callback, milliseconds) { delay = milliseconds; callback(); }, location: { replace(value) { destination = value; } } });
  assert.equal(delay, 5000);
  assert.equal(destination, '/Assoe/');
  assert.equal(thanks.querySelector('.button').getAttribute('href'), '/Assoe/');
  const security = fs.readFileSync(path.join(fixture, 'dist/.well-known/security.txt'), 'utf8');
  assert.match(security, /^Contact: mailto:contatti-cms@example.org\nExpires: /);
  assert.ok(new Date(security.match(/^Expires: (.+)$/m)[1]).getTime() > Date.now());
  const humans = fs.readFileSync(path.join(fixture, 'dist/humans.txt'), 'utf8');
  assert.match(humans, /Contenuti: Nome dal CMS Seconda parte ODV\nContatto associazione: contatti-cms@example.org/);
  assert.equal(privacy.querySelector('iframe, form, script[src^="https:"]'), null);
  const missing = new JSDOM(fs.readFileSync(path.join(fixture, 'dist/404.html'), 'utf8')).window.document;
  assert.equal(missing.querySelector('meta[http-equiv="refresh"]').content, '0;url=/Assoe/');
  assert.equal(missing.querySelector('a').getAttribute('href'), '/Assoe/');
  assert.doesNotMatch(missing.body.textContent, /404|not found/i);
  assert.equal(home.querySelector('.site-footer__identity > strong').textContent, fullName);
  assert.match(home.querySelector('.five-per-mille').textContent, /Nome dal CMS Seconda parte ODV/);
  assert.equal(document('chi-siamo').title, `Chi siamo | ${fullName}`);
  assert.equal(document('chi-siamo').querySelector('.brand-eyebrow').textContent, association.shortName);
  assert.equal(document('associati').querySelector('h1').textContent, `Le persone di ${fullName}`);
  assert.equal(document('sostienici').querySelector('.support-method__name').textContent, fullName);
  assert.match(document('sostienici').querySelector('meta[name="description"]').content, /Nome dal CMS Seconda parte ODV/);
  for (const [name, identity] of Object.entries(identities)) {
    const page = document(name);
    const complete = identity?.name ?? 'Asso è… La Strada ci Insegna ODV';
    const short = identity?.shortName ?? 'Asso è…';
    assert.equal(page.title, `Pagina prova | ${complete}`);
    assert.equal(page.querySelector('.brand__main').textContent, short);
    assert.equal(page.querySelector('.brand__sub')?.textContent, identity ? identity.subtitle : 'La Strada ci Insegna ODV');
    assert.equal(page.querySelector('.brand-eyebrow').textContent, short);
    assert.equal(page.querySelector('.event-feature__placeholder').textContent, short);
    assert.equal(page.querySelector('.site-footer__identity > strong').textContent, complete);
    assert.ok(page.querySelector('.five-per-mille').textContent.includes(complete));
    assert.equal(page.querySelector('header script'), null);
  }
  const reordered = document('reordered');
  assert.deepEqual(sectionIds(reordered), ['hero', ...expected.toReversed()]);
  assert.deepEqual([...reordered.querySelectorAll('[aria-labelledby="iniziative-social"] h3')].map((node) => node.textContent), ['social 1', 'social 2']);
  assert.deepEqual([...reordered.querySelectorAll('[aria-labelledby="articoli-home"] h3')].map((node) => node.textContent), ['Articolo 6', 'Articolo 5', 'Articolo 4', 'Articolo 3']);
  assert.equal(reordered.querySelectorAll('.article-list__star[aria-hidden="true"]').length, 4);
  assert.deepEqual([...document('noFeatured').querySelectorAll('[aria-labelledby="articoli-home"] h3')].map(node => node.textContent), ['Articolo 7', 'Articolo 6', 'Articolo 5', 'Articolo 4']);
  const mixed = document('mixed').querySelector('[aria-labelledby="articoli-home"]');
  assert.deepEqual([...mixed.querySelectorAll('h3')].map(node => node.textContent), ['Articolo 2', 'Articolo 1', 'Articolo 7', 'Articolo 6']);
  assert.equal(mixed.querySelectorAll('.article-list__star').length, 2);
  assert.equal(mixed.querySelectorAll('.article-list__item:not(.article-list__item--featured)').length, 2);
  assert.equal(document('noFeatured').querySelector('.article-list__star'), null);
  assert.equal(document('noFeatured').querySelector('.home-articles__eyebrow').textContent, 'Ultimi articoli');
  assert.match(document('empty').querySelector('[aria-labelledby="articoli-home"] .notice').textContent, /Non ci sono ancora articoli/);
  const archive = document('archive');
  assert.equal(archive.querySelectorAll('.article-list__item').length, 7);
  assert.equal(archive.querySelector('.article-list--featured, .article-list__star'), null);
  assert.equal(reordered.querySelector('[aria-labelledby="eventi-home"] h3').textContent, 'Prossimo evento');
  assert.deepEqual(sectionIds(document('empty')), ['hero', 'cinque-per-mille-home', 'articoli-home', 'iniziative-volunteering', 'iniziative-social']);
});
