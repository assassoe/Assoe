import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'astro';
import { JSDOM } from 'jsdom';
import { toAssociationInfo } from '../src/content/providers/sanityMappers.ts';

test('homepage, header e favicon rendono varianti indipendenti e il ripiego sul principale', async (t) => {
  const project = fileURLToPath(new URL('../', import.meta.url));
  const fixture = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'assoe-logos-render-')));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.cpSync(path.join(project, 'src'), path.join(fixture, 'src'), {
    recursive: true, filter: (source) => source !== path.join(project, 'src/pages'),
  });
  fs.cpSync(path.join(project, 'shared'), path.join(fixture, 'shared'), { recursive: true });
  fs.symlinkSync(path.join(project, 'node_modules'), path.join(fixture, 'node_modules'), 'dir');
  fs.mkdirSync(path.join(fixture, 'src/pages'));
  // Sostituisce solo l'ottimizzazione delle immagini: nessuna rete o asset reali.
  fs.writeFileSync(path.join(fixture, 'src/components/ContentImage.astro'), `---
const { src, alt, variant } = Astro.props;
---
<img src={src} alt={alt} data-variant={variant} />`);
  const layout = path.join(fixture, 'src/layouts/BaseLayout.astro');
  fs.writeFileSync(layout, fs.readFileSync(layout, 'utf8').replace("from 'astro:assets'", "from '../test-image'"));
  fs.writeFileSync(path.join(fixture, 'src/test-image.ts'), `export async function getImage({src, format}) {
    return {src: '/favicon/' + encodeURIComponent(src) + '/' + format};
  }`);
  fs.writeFileSync(path.join(fixture, 'src/content/index.ts'), `export const contentRepository = {
    getAidForm: async () => null,
    listHomeSections: async () => [], listHomeNotices: async () => [], listInitiatives: async () => [],
    listArticles: async () => [], listEvents: async () => [],
  };`);
  const main = 'https://cdn.sanity.io/images/test/production/main.svg';
  const cases = {
    default: { logoUrl: main },
    variants: { logoUrl: main, homeLogoUrl: main.replace('main', 'home'), headerLogoUrl: main.replace('main', 'header'), faviconUrl: main.replace('main.svg', 'favicon.png') },
    partial: { logoUrl: main, headerLogoUrl: main.replace('main', 'header') },
    invalid: { logoUrl: main, homeLogoUrl: 'https://evil.example/logo.svg', faviconUrl: 'javascript:alert(1)' },
    missing: {},
    homeOnly: { homeLogoUrl: main.replace('main', 'home') },
  };
  const page = fs.readFileSync(path.join(project, 'src/pages/index.astro'), 'utf8');
  for (const [name, fields] of Object.entries(cases)) {
    const association = toAssociationInfo({ associationShortName: 'Asso è…', ...fields });
    fs.writeFileSync(path.join(fixture, 'src/pages', `${name}.astro`), page.replace('getPageAssociation(Astro.locals, contentRepository)', `Promise.resolve(${JSON.stringify(association)})`));
  }
  await build({ root: fixture, configFile: false, site: 'https://example.org', logLevel: 'silent', vite: { resolve: { alias: { '@': path.join(fixture, 'src') } } } });
  for (const [name, fields] of Object.entries(cases)) {
    const doc = new JSDOM(fs.readFileSync(path.join(fixture, 'dist', name, 'index.html'), 'utf8')).window.document;
    const expected = toAssociationInfo(fields);
    assert.equal(doc.querySelector('.brand img')?.getAttribute('src'), expected.headerLogoUrl);
    assert.equal(doc.querySelector('.hero__logo img')?.getAttribute('src'), expected.homeLogoUrl);
    assert.equal(doc.querySelector('.hero__logo img')?.alt, expected.homeLogoUrl ? 'Logo di Asso è…' : undefined);
    const icon = doc.querySelector('link[rel="icon"]');
    if (expected.faviconUrl) {
      const svg = expected.faviconUrl.endsWith('.svg');
      assert.equal(icon.getAttribute('href'), `/favicon/${encodeURIComponent(expected.faviconUrl)}/${svg ? 'svg' : 'png'}`);
      assert.equal(icon.type, svg ? 'image/svg+xml' : 'image/png');
    } else assert.equal(icon, null);
  }
});
