// Public entry for the Woven domain (packages/core). Pure, no framework/infra.
export { assertNever } from './assertNever';
export type {
  Profile,
  ProfileUpdate,
  ThemePreference,
  UnitsPreference,
  ViewDensity,
} from './profile';
export type { StylePreference } from './stylePreference';
export type { Category, Color, Season } from './reference';
export { generateUsername } from './username';
export {
  validateTripDraft,
  enumerateDates,
  TRIP_STATUS_LABELS,
  formatTripDay,
  formatTripRange,
  formatForecast,
} from './trip';
export type { Trip, TripStatus, TripDraft } from './trip';
export { aiServiceStub, backgroundRemovalServiceStub } from './ports';
export type {
  AiService,
  BackgroundRemovalService,
  ImageService,
  Classification,
  OutfitRecommendation,
  ProcessedImage,
} from './ports';
export {
  SEASONS,
  STATUS_LABELS,
  seasonLabel,
  categoryLabel,
  colorLabel,
  matchesWardrobeQuery,
  formatLastWorn,
} from './garmentLabels';
export { greeting } from './greeting';
export { validateProfileEdit, MIN_PASSWORD_LENGTH } from './profileEdit';
export { fitWithin, MAX_IMAGE_EDGE } from './imageSize';
export { monthGrid, shiftMonth, toIsoDate, MONTH_NAMES_ES, WEEKDAYS_ES } from './calendar';
export { matchLabel, autoLayoutOutfit } from './outfit';
export { sanitizeTripPlan, type TripPlan, type TripPlanDay } from './tripPlan';
