import { Icon } from '../atoms/Icon';
import { IconButton } from '../atoms/IconButton';

export type FavoriteButtonProps = {
  isFavorite: boolean;
  onToggle: () => void;
};

/** Heart toggle for marking a garment as favorite. */
export function FavoriteButton({ isFavorite, onToggle }: FavoriteButtonProps) {
  return (
    <IconButton
      icon={
        <Icon
          name={isFavorite ? 'heart' : 'heart-outline'}
          className={isFavorite ? 'text-primary' : 'text-on-surface'}
        />
      }
      accessibilityLabel={isFavorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}
      onPress={onToggle}
    />
  );
}
