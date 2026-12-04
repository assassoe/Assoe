import { legacyAssociationDocuments } from '../../../shared/associationDocuments.ts';
const initiativeImageProjection = `"image": image {
  "url": asset->url,
  "width": asset->metadata.dimensions.width,
  "height": asset->metadata.dimensions.height,
  crop
}`;

const initiativeFields = `_id,
  name,
  area,
  "slug": slug.current,
  ${initiativeImageProjection}`;

const relatedInitiativeFields = `_id,
  name,
  area,
  "slug": slug.current,
  active,
  ${initiativeImageProjection}`;

const articleFields = `_id,
  title,
  "slug": slug.current,
  summary,
  publishedAt,
  historicalUndated,
  featured,
  legacyEventSlug,
  legacyArticleSlugs,
  "imageUrl": mainImage.asset->url`;

const eventFields = `_id,
  title,
  "slug": slug.current,
  date,
  place,
  status,
  "imageUrl": poster.asset->url`;

export const initiativesQuery = `*[
  _type == "initiative" &&
  active == true &&
  defined(name) &&
  defined(slug.current)
] | order(defined(orderRank) desc, orderRank asc, order asc, name asc) {
  ${initiativeFields}
}`;

export const initiativeBySlugQuery = `*[
  _type == "initiative" &&
  active == true &&
  defined(name) &&
  slug.current == $slug
][0] {
  ${initiativeFields},
  description,
  specialSections[] {
    _type, title, body, period,
    logos[] { alt, url, "imageUrl": image.asset->url },
    documents[] { title, description, "url": file.asset->url },
    facts[] { label, value, unit }
  }
}`;

export const articlesByInitiativeQuery = `*[
  _type == "article" &&
  references($initiativeId) &&
  defined(title) &&
  defined(slug.current) &&
  defined(publishedAt)
] | order(coalesce(historicalUndated, false) asc, publishedAt desc) {
  ${articleFields}
}`;

export const eventsByInitiativeQuery = `*[
  _type == "event" &&
  references($initiativeId) &&
  defined(title) &&
  defined(slug.current) &&
  defined(date) &&
  defined(status)
] | order(date desc) {
  ${eventFields}
}`;

export const articlesQuery = `*[
  _type == "article" &&
  defined(title) &&
  defined(slug.current) &&
  defined(publishedAt)
] | order(coalesce(historicalUndated, false) asc, publishedAt desc) {
  ${articleFields}
}`;

export const articleByIdQuery = `*[
  _type == "article" &&
  defined(title) &&
  defined(publishedAt) &&
  _id == $id
][0] {
  ${articleFields},
  body,
  facebookPostUrl,
  "galleryImageUrls": gallery[].asset->url,
  "initiatives": initiatives[]-> {
    ${relatedInitiativeFields}
  },
  "event": event-> {
    ${eventFields}
  }
}`;

export const eventsQuery = `*[
  _type == "event" &&
  defined(title) &&
  defined(slug.current) &&
  defined(date) &&
  defined(status)
] | order(date desc) {
  ${eventFields}
}`;

export const eventBySlugQuery = `*[
  _type == "event" &&
  defined(title) &&
  defined(date) &&
  defined(status) &&
  slug.current == $slug
][0] {
  ${eventFields},
  description,
  facebookPostUrl,
  "galleryImageUrls": gallery[].asset->url,
  "initiatives": initiatives[]-> {
    ${relatedInitiativeFields}
  },
  "articles": *[
    _type == "article" && event._ref == ^._id &&
    defined(title) && defined(slug.current) && defined(publishedAt)
  ] | order(coalesce(historicalUndated, false) asc, publishedAt desc, _id asc) {
    ${articleFields}
  }
}`;

export const peopleQuery = `*[
  _type == "person" &&
  visible == true &&
  defined(firstName) &&
  defined(lastName) &&
  defined(role)
] | order(defined(orderRank) desc, orderRank asc, order asc, lastName asc, firstName asc) {
  _id,
  firstName,
  lastName,
  role,
  "photoUrl": photo.asset->url
}`;

export const homeSectionOrderQuery = `*[_type == "homeSettings"][0].sectionOrder[] { section }`;

export const homeNoticesQuery = `*[_type == "homeSettings"][0].notices[] {
  _key,
  title,
  text,
  "documentUrl": document.asset->url,
  linkUrl,
  linkLabel,
  expiresOn
}`;

export const aidFormQuery = `*[_type == "aidForm" && _id == "aidForm"][0] {
  enabled, title, introduction, recipientEmail, formSubmitCode, submitLabel,
  sections[] {
    _key, title, description,
    fields[] { _key, label, kind, required, help, options }
  },
  requestLabels { donation, need, food },
  fields[] { _key, _type, label, kind, required, help, options, showFor }
}`;

export const associationQuery = `*[_type == "siteSettings" && (defined(associationShortName) || defined(associationName))][0] {
  associationName,
  associationShortName,
  associationSubtitle,
  shortDescription,
  "logoUrl": logo.asset->url,
  "homeLogoUrl": logoOverrides.home.asset->url,
  "headerLogoUrl": logoOverrides.header.asset->url,
  "faviconUrl": logoOverrides.favicon.asset->url,
  aboutText,
  "aboutImageUrl": aboutImage.asset->url,
  taxCode,
  bankDetails { iban, accountHolder, bankName },
  registryInfo,
  copyright,
  contacts {
    email,
    phone,
    address,
    postalCode,
    city,
    province
  },
  socialLinks[] { platform, url },
  "documents": select(defined(documents) || documentsMigrated == true =>
    coalesce(documents[]{title, membership, "url": file.asset->url}, []),
    [${legacyAssociationDocuments.map(({ field, title }) =>
      `{"title": ${JSON.stringify(title)}, "membership": ${field === 'membershipForm'}, "url": ${field}.asset->url}`
    ).join(', ')}])
}`;
