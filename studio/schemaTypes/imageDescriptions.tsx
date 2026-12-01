import { MAX_GALLERY_IMAGES } from '../../shared/imageSize';

const SQUOOSH_URL = 'https://squoosh.app/';

export function imageDescription(context?: string) {
  return [
    context,
    'Prima di caricare, riduci l’immagine a circa 2000 px sul lato lungo e salvala in JPG o WebP.',
    `Puoi usare Squoosh: ${SQUOOSH_URL}.`,
    'Massimo 5 MB per immagine.',
  ].filter(Boolean).join(' ');
}

export function galleryDescription(context?: string) {
  return imageDescription(`${context ? `${context} ` : ''}Per caricare più foto insieme usa “Seleziona più foto” nella galleria. Massimo ${MAX_GALLERY_IMAGES} foto in totale.`);
}
