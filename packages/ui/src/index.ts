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
export { Fab, type FabProps } from './atoms/Fab';

export { AppHeader, type AppHeaderProps } from './molecules/AppHeader';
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
export { AuthForm, type AuthFormProps } from './organisms/AuthForm';
export { ConfirmDialog, type ConfirmDialogProps } from './organisms/ConfirmDialog';
export { Calendar, type CalendarProps } from './organisms/Calendar';
export { GarmentForm, type GarmentFormProps } from './organisms/GarmentForm';
export {
  LookBuilder,
  LookBoard,
  GarmentPicker,
  OutfitMatchPanel,
  type LookBuilderProps,
  type LookGarment,
  type LookMatch,
} from './organisms/LookBuilder';
export { MAIN_NAV_ITEMS } from './organisms/mainNavItems';
export { GarmentDetailView, type GarmentDetailViewProps } from './organisms/GarmentDetailView';
export { FavoriteButton, type FavoriteButtonProps } from './molecules/FavoriteButton';
export { TodayLookCard, type TodayLookCardProps } from './organisms/TodayLookCard';
export {
  OutfitCanvas,
  OUTFIT_ITEM_SIZE,
  type OutfitCanvasItem,
  type OutfitCanvasProps,
} from './organisms/OutfitCanvas';
export { OutfitCard, type OutfitCardProps } from './molecules/OutfitCard';
export { DateField, type DateFieldProps } from './atoms/DateField';
export { TripCard, type TripCardProps } from './molecules/TripCard';
export { TripForm, type TripFormProps } from './organisms/TripForm';
export {
  TripPackingSection,
  TripDayRow,
  TripPlanSection,
  type TripPlanSectionProps,
  type TripPlanSectionView,
  type PackableGarment,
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
  ForgottenPiecesSection,
  type ForgottenPiece,
  type ForgottenPiecesSectionProps,
} from './organisms/ForgottenPiecesSection';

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
export { EmptyStateTemplate, type EmptyStateTemplateProps } from './templates/EmptyStateTemplate';
export {
  ListSkeleton,
  ErrorState,
  type ListSkeletonProps,
  type ErrorStateProps,
} from './templates/ListStates';
export { TwoColumnTemplate, type TwoColumnTemplateProps } from './templates/TwoColumnTemplate';
