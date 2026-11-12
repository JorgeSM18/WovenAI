export { SupabaseProvider, useSupabaseClient } from './supabaseContext';
export { AuthProvider, useAuth } from './auth/AuthProvider';
export { queryKeys } from './queryKeys';
export { createQueryClient } from './queryClient';
export {
  getProfile,
  updateProfile,
  rowToProfile,
  profileUpdateToRow,
} from './profile/profileRepository';
export {
  useProfile,
  useUpdateProfile,
  useImageUrl,
  useDeleteAccount,
  useEnsureUsername,
} from './profile/useProfile';
export {
  countGarments,
  createGarment,
  listGarments,
  listForgottenGarments,
  getGarment,
  setGarmentFavorite,
  deleteGarment,
  markGarmentWorn,
  setGarmentImage,
  linkProcessedImage,
} from './garment/garmentRepository';
export type { CreateGarmentInput, WardrobeItem, GarmentDetail } from './garment/garmentRepository';
export { useGarmentCount } from './garment/useGarmentCount';
export { useCreateGarment } from './garment/useCreateGarment';
export { usePendingCutouts } from './garment/usePendingCutouts';
export { useGarments, useGarment, useForgottenGarments } from './garment/useGarments';
export {
  useSetFavorite,
  useDeleteGarment,
  useMarkGarmentWorn,
  useGarmentDetailActions,
} from './garment/useGarmentActions';
export { saveOutfit, listOutfits, getOutfit } from './outfit/outfitRepository';
export type {
  CreateOutfitInput,
  OutfitItemInput,
  OutfitSummary,
  OutfitDetail,
  OutfitItemView,
} from './outfit/outfitRepository';
export { useSaveOutfit, useOutfits, useOutfit } from './outfit/useSaveOutfit';
export {
  listTrips,
  createTrip,
  getTrip,
  listTripGarments,
  addTripGarment,
  removeTripGarment,
  getTripDays,
  assignOutfitToDay,
} from './trip/tripRepository';
export type { TripGarment, TripDayAssignment } from './trip/tripRepository';
export {
  useTrips,
  useCreateTrip,
  useTrip,
  useTripGarments,
  useToggleTripGarment,
  useTripDays,
  useAssignOutfitToDay,
  usePlanTrip,
  useApplyTripPlan,
  type TripPlanResult,
} from './trip/useTrips';
export {
  useTripWeather,
  useClassifyGarment,
  useRemoveBackground,
  useEmbedGarment,
  useSemanticSearch,
  useRecommendOutfit,
} from './ai/useAi';
export type { GarmentMatch, OutfitRecommendation } from '@woven/api';
export { listCategories, listColors } from './reference/referenceRepository';
export { useCategories, useColors } from './reference/useReference';
export {
  listStylePreferences,
  addStylePreference,
  removeStylePreference,
  rowToStylePreference,
} from './stylePreference/stylePreferenceRepository';
export {
  useStylePreferences,
  useAddStylePreference,
  useRemoveStylePreference,
} from './stylePreference/useStylePreferences';
export { createImageAsset } from './image/imageAssetRepository';
export type { ImageType, NewImageAsset } from './image/imageAssetRepository';
export { uploadImage } from './image/uploadImage';
export type { UploadImageInput, UploadedImage } from './image/uploadImage';
export { useUploadImage } from './image/useUploadImage';
export { useGarmentDraft } from './garment/useGarmentDraft';
export { applyClassification, type GarmentSuggestion } from './garment/garmentSuggestion';
export { useStudioActions, useOutfitMatch, type OutfitMatch } from './outfit/useStudioActions';
export { useTripPlanner, type TripPlanView } from './trip/useTripPlanner';
