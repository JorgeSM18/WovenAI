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
  formatTemperature,
  tripStatus,
  upcomingFirst,
  MAX_TRIP_DAYS,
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
  garmentAttributes,
  filterWardrobe,
  NO_FILTER,
  WARDROBE_SORTS,
  type WardrobeFilter,
  type WardrobeSort,
} from './garmentLabels';
export { greeting } from './greeting';
export { validateNewPassword, validateProfileEdit, MIN_PASSWORD_LENGTH } from './profileEdit';
export { authErrorMessage } from './authError';
export { wardrobeColumns, wardrobeRows, type WardrobeRow } from './wardrobeRows';
export { fitWithin, MAX_IMAGE_EDGE } from './imageSize';
export {
  localIsoDate,
  monthGrid,
  shiftMonth,
  toIsoDate,
  MONTH_NAMES_ES,
  WEEKDAYS_ES,
} from './calendar';
export {
  autoLayoutOutfit,
  LOOK_CANVAS,
  LOOK_ITEM,
  matchLabel,
  placeInLook,
  type LookPlacement,
} from './outfit';
export {
  PATTERNS,
  STYLES,
  describeItem,
  fabricLabel,
  patternLabel,
  styleLabel,
  toPattern,
  type Fabric,
  type GarmentTraits,
  type Pattern,
  type StyleTag,
} from './attributes';
export {
  reviewOutfit,
  suggestOutfit,
  planTripOutfits,
  missingForWeather,
  packingInsight,
  wardrobeWhispers,
  suggestCollections,
  type DayWeather,
  type TripPlan,
  type TripPlanDay,
  type OutfitReview,
  type StylistSuggestion,
} from './stylist';
