export type RegistrationStep = "races" | "participants" | "checkout" | "payment"

export type RegistrationPhase = "upcoming" | "open" | "closed"

/** The subset of a public race the registration wizard renders. */
export type RegistrationRace = {
  id: string
  name: string
  slug: string
  distanceKm: number
  startTime: string
  /** Maximum registrations; 0 means unlimited. */
  maxParticipants: number
  /** Pending and confirmed registrations currently in this race. */
  spotsTaken: number
}

export type RegistrationCategory = {
  id: string
  name: string
  code: string
  gender: string
  minAge: number
  maxAge: number
  /** Maximum registrations; 0 means unlimited. */
  quota: number
  /** Pending and confirmed registrations currently in this category. */
  spotsTaken: number
  price: number
}

export type RegistrationPricePhase = {
  name: string
  price: number
  startsAt: string
  endsAt: string
  /** Maximum registrations sold at this price; 0 means unlimited. */
  quota: number
  /** Entries still available at this price; null when unlimited. */
  remaining: number | null
  soldOut: boolean
}

export type PublicRaceConfig = {
  race: RegistrationRace
  categories: RegistrationCategory[]
  /** Effective price right now, after excluding sold-out phases. */
  fee: number
  /** The organizer's configured regular price. */
  baseFee: number
  /** The phase whose date window contains now, even when its quota is exhausted. */
  activePhase: RegistrationPricePhase | null
  /** The next phase still available for pricing, if any. */
  nextPhase: RegistrationPricePhase | null
}

export type RegistrationEvent = {
  slug: string
  name: string
  startDate: string
  endDate: string
  timezone: string
  location: string | null
  coverUrl: string | null
  registrationStartAt: string
  registrationEndAt: string
  phase: RegistrationPhase
}

/** Normalized shape of `PublicRegistrationConfigDto` used by the wizard. */
export type PublicRegistrationConfig = {
  event: RegistrationEvent
  races: PublicRaceConfig[]
  registrationOpen: boolean
  maxParticipantsPerOrder: number
  identityNumberRequired: boolean
  emergencyContactRequired: boolean
}

export type ParticipantValues = {
  raceId: string
  firstName: string
  lastName: string
  gender: "" | "male" | "female"
  birthDate: string
  nationality: string
  categoryId: string
  identityNumber: string
  bibName: string
  emergencyContactName: string
  emergencyContactPhone: string
}

export type ContactValues = {
  email: string
  phone: string
}

export type ConsentValues = {
  terms: boolean
  medical: boolean
  privacy: boolean
  updates: boolean
}

export type RegistrationValues = {
  participants: ParticipantValues[]
  contact: ContactValues
  consents: ConsentValues
}

export type OrderLine = {
  participantNumber: number
  name: string
  raceName: string
  categoryName: string
  fee: number
}

export type RegistrationWizardProps = {
  config: PublicRegistrationConfig
  eventSlug: string
  initialRaceId?: string
  initialCategoryId?: string
  /** Promo code from a campaign link; prefilled but still applied by the buyer. */
  initialPromoCode?: string
}
