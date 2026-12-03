/** Dati che il sito usa, indipendenti dalla forma scelta dal CMS. */
export type InitiativeArea = import('../../shared/initiativeAreas').InitiativeArea;
export type HomeSectionId = import('../../shared/homeSections').HomeSectionId;
export type AidFormSettings = import('../../shared/aidForm').AidFormSettings;
export type AidFormField = import('../../shared/aidForm').AidFormField;

export interface InitiativeSummary {
  id: string;
  name: string;
  slug: string;
  area: InitiativeArea;
  imageUrl?: string;
}

export interface InitiativeDetail extends InitiativeSummary {
  /** HTML prodotto dal provider, senza formati specifici del CMS. */
  descriptionHtml?: string;
  specialSections: InitiativeSpecialSection[];
  relatedArticles: ArticleSummary[];
  relatedEvents: EventSummary[];
}

/** Sezioni pubbliche facoltative; non contengono regole normative specifiche. */
export type InitiativeSpecialSection = { id: string; title: string } & (
  | { kind: 'text' | 'institutional'; bodyHtml: string; period?: string }
  | { kind: 'logos'; logos: Array<{ imageUrl: string; alt: string; url?: string }> }
  | { kind: 'documents'; documents: Array<{ title: string; url: string; description?: string }> }
  | { kind: 'facts'; facts: Array<{ label: string; value: string; unit?: string }> }
);

export interface ArticleSummary {
  id: string;
  title: string;
  slug: string;
  summary?: string;
  publishedAt: string;
  historicalUndated?: boolean;
  featured?: boolean;
  imageUrl?: string;
  legacyEventSlug?: string;
  legacyArticleSlugs?: string[];
}

export interface ArticleDetail extends ArticleSummary {
  bodyHtml?: string;
  galleryImageUrls: string[];
  /** Link esterno facoltativo per continuare la conversazione. */
  discussionUrl?: string;
  relatedInitiatives: InitiativeSummary[];
  relatedEvent?: EventSummary;
}

export type EventStatus = 'scheduled' | 'ongoing' | 'completed' | 'cancelled';

export interface EventSummary {
  id: string;
  title: string;
  slug: string;
  date: string;
  place?: string;
  status: EventStatus;
  imageUrl?: string;
}

export interface EventDetail extends EventSummary {
  descriptionHtml?: string;
  galleryImageUrls: string[];
  discussionUrl?: string;
  relatedInitiatives: InitiativeSummary[];
  relatedArticles: ArticleSummary[];
}

export type PersonRole = import('../../shared/personRoles').PersonRole;

export interface PersonSummary {
  id: string;
  firstName: string;
  lastName: string;
  role: PersonRole;
  photoUrl?: string;
}

export interface ContactInfo {
  email?: string;
  phone?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  province?: string;
}

export interface AssociationInfo {
  /** Nome completo composto dalle due parti configurate nel CMS. */
  name: string;
  shortName: string;
  subtitle?: string;
  shortDescription?: string;
  logoUrl?: string;
  /** Varianti risolte dal provider: in assenza di personalizzazione usano il logo principale. */
  homeLogoUrl?: string;
  headerLogoUrl?: string;
  faviconUrl?: string;
  aboutText?: string;
  aboutImageUrl?: string;
  taxCode?: string;
  bankDetails?: {
    iban: string;
    accountHolder: string;
    bankName?: string;
  };
  registryInfo?: string;
  copyright?: string;
  contacts: ContactInfo;
  socialLinks: Array<{ name: string; url: string }>;
  documents: {
    statuteUrl?: string;
    membershipFormUrl?: string;
    regulationUrl?: string;
    privacyPolicyUrl?: string;
    cookiePolicyUrl?: string;
  };
}

export interface HomeNotice {
  id: string;
  title: string;
  text: string;
  documentUrl?: string;
  linkUrl?: string;
  linkLabel?: string;
  expiresOn?: string;
}

/** Le pagine dipendono da questo contratto, non da un client CMS. */
export interface ContentRepository {
  getAidForm(): Promise<AidFormSettings | null>;
  listHomeSections(): Promise<HomeSectionId[]>;
  listHomeNotices(): Promise<HomeNotice[]>;
  listInitiatives(): Promise<InitiativeSummary[]>;
  getInitiativeBySlug(slug: string): Promise<InitiativeDetail | null>;
  listArticles(): Promise<ArticleSummary[]>;
  getArticleBySlug(slug: string): Promise<ArticleDetail | null>;
  listEvents(): Promise<EventSummary[]>;
  getEventBySlug(slug: string): Promise<EventDetail | null>;
  listPeople(): Promise<PersonSummary[]>;
  getAssociationInfo(): Promise<AssociationInfo | null>;
}
