// Public entry for the Woven design system (packages/ui).
export { cn } from './utils/cn';

export { Text, type TextProps, type TextVariant } from './atoms/Text';
export { Button, type ButtonProps, type ButtonVariant } from './atoms/Button';
export { Icon, type IconProps, type IconName } from './atoms/Icon';
export { IconButton, type IconButtonProps } from './atoms/IconButton';
export { Chip, type ChipProps } from './atoms/Chip';
export { Input, type InputProps } from './atoms/Input';
export { Select, type SelectProps } from './atoms/Select';
export { ColorSwatch, type ColorSwatchProps } from './atoms/ColorSwatch';
export { Avatar, type AvatarProps } from './atoms/Avatar';
export { Badge, type BadgeProps, type BadgeVariant } from './atoms/Badge';
export { ProgressBar, type ProgressBarProps } from './atoms/ProgressBar';
export { Skeleton, type SkeletonProps } from './atoms/Skeleton';
export { GarmentPhoto, type GarmentPhotoProps } from './atoms/GarmentPhoto';
export { Fab, type FabProps } from './atoms/Fab';

export { AppHeader, type AppHeaderProps } from './molecules/AppHeader';
export { ScreenHeader, type ScreenHeaderProps } from './molecules/ScreenHeader';
export { FlowHeader, type FlowHeaderProps } from './molecules/FlowHeader';
export { SearchBar, type SearchBarProps } from './molecules/SearchBar';
export {
  ViewModeToggle,
  type ViewModeToggleProps,
  type ViewModeOption,
} from './molecules/ViewModeToggle';
export {
  CollectionChipRow,
  type ChipRowItem,
  type CollectionChipRowProps,
} from './molecules/CollectionChipRow';
export { StatCard, type StatCardProps } from './molecules/StatCard';
export { GarmentCard, type GarmentCardProps } from './molecules/GarmentCard';
export { WeatherPill, type WeatherPillProps } from './molecules/WeatherPill';
export { SettingRow, type SettingRowProps } from './molecules/SettingRow';

export { BottomNavBar, type BottomNavBarProps, type BottomNavItem } from './organisms/BottomNavBar';
export { TopNavBar, type TopNavBarProps, type TopNavItem } from './organisms/TopNavBar';
export { AuthForm, NewPasswordForm, type AuthFormProps } from './organisms/AuthForm';
export { ConfirmDialog, type ConfirmDialogProps } from './organisms/ConfirmDialog';
export { Calendar, type CalendarProps } from './organisms/Calendar';
export {
  DraftStageNotice,
  GarmentForm,
  type GarmentFormFields,
  type GarmentFormProps,
} from './organisms/GarmentForm';
export { GarmentPicker, type PickableGarment } from './organisms/GarmentPicker';
export {
  NoMatches,
  WardrobeControls,
  WardrobeRow,
  type WardrobeControlsProps,
} from './organisms/WardrobeControls';
export { CollectionForm, type CollectionFormProps } from './organisms/CollectionForm';
export { InsightBanner, type InsightBannerProps } from './molecules/InsightBanner';
export { OnboardingView, type OnboardingViewProps } from './organisms/OnboardingView';
export { StylePreferencesPicker, WardrobeWhispers } from './organisms/WardrobeProfile';
export {
  LookBuilder,
  OutfitMatchPanel,
  type LookBuilderProps,
  type LookReview,
} from './organisms/LookBuilder';
export { MAIN_NAV_ITEMS } from './organisms/mainNavItems';
export {
  GarmentDetailView,
  type GarmentDetailViewProps,
  type GarmentPhotoState,
} from './organisms/GarmentDetailView';
export { FavoriteButton, type FavoriteButtonProps } from './molecules/FavoriteButton';
export { TodayLookCard, type TodayLookCardProps } from './organisms/TodayLookCard';
export {
  OutfitCanvas,
  type OutfitCanvasItem,
  type OutfitCanvasProps,
} from './organisms/OutfitCanvas';
export { OutfitCard, type OutfitCardProps } from './organisms/OutfitCard';
export { DateField, type DateFieldProps } from './atoms/DateField';
export { TripCard, type TripCardProps } from './molecules/TripCard';
export { TripForm, type TripFormProps } from './organisms/TripForm';
export {
  TripPackingSection,
  TripDayRow,
  TripPlanSection,
  type TripPlanSectionProps,
  type TripPlanSectionView,
  type TripPackingSectionProps,
  type TripDayRowProps,
} from './organisms/TripPlanner';
export { ProfileIdentity, type ProfileIdentityProps } from './organisms/ProfileIdentity';
export { ProfileEditForm, type ProfileEditFormProps } from './organisms/ProfileEditForm';
export {
  PreferencesSettings,
  type PreferencesSettingsProps,
} from './organisms/PreferencesSettings';
export { DeleteAccountPanel, type DeleteAccountPanelProps } from './organisms/DeleteAccountPanel';
export {
  GarmentRowSection,
  type GarmentRowItem,
  type GarmentRowSectionProps,
} from './organisms/GarmentRowSection';

export {
  ThemeProvider,
  useTheme,
  useApplyRemoteTheme,
  type ThemeProviderProps,
  type ThemeContextValue,
  type ThemeMode,
  type ResolvedScheme,
} from './theme/ThemeProvider';

export { TabScreenTemplate, type TabScreenTemplateProps } from './templates/TabScreenTemplate';
export {
  FullScreenFlowTemplate,
  type FullScreenFlowTemplateProps,
} from './templates/FullScreenFlowTemplate';
export { ErrorBoundary } from './templates/ErrorBoundary';
export { EmptyStateTemplate, type EmptyStateTemplateProps } from './templates/EmptyStateTemplate';
export {
  ListSkeleton,
  ErrorState,
  type ListSkeletonProps,
  type ErrorStateProps,
} from './templates/ListStates';
export { TwoColumnTemplate, type TwoColumnTemplateProps } from './templates/TwoColumnTemplate';
