import { Icon, type IconName } from '../atoms/Icon';
import type { BottomNavItem } from './BottomNavBar';

const navIcon = (inactive: IconName, active: IconName) => (isActive: boolean) => (
  <Icon
    name={isActive ? active : inactive}
    size={26}
    className={isActive ? 'text-primary' : 'text-on-surface-variant'}
  />
);

/** Woven's five main destinations, shared by the mobile bottom nav and the web
 *  top/bottom nav. `key` is the route segment in both apps. */
export const MAIN_NAV_ITEMS: BottomNavItem[] = [
  { key: 'home', label: 'Inicio', icon: navIcon('home-variant-outline', 'home-variant') },
  { key: 'inventory', label: 'Armario', icon: navIcon('wardrobe-outline', 'wardrobe') },
  { key: 'outfits', label: 'Looks', icon: navIcon('star-four-points-outline', 'star-four-points') },
  { key: 'trips', label: 'Viajes', icon: navIcon('bag-suitcase-outline', 'bag-suitcase') },
  { key: 'profile', label: 'Perfil', icon: navIcon('account-outline', 'account') },
];
