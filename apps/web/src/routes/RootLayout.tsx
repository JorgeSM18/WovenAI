import { Button, EmptyStateTemplate } from '@woven/ui';
import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';

const DEFAULT_TITLE = 'Woven — Tu armario digital';
const PUBLIC = ['', 'login'];
const TITLES: Record<string, string> = {
  home: 'Inicio',
  inventory: 'Tu armario',
  garment: 'Prenda',
  collection: 'Colección',
  onboarding: 'Bienvenida',
  outfits: 'Tus looks',
  outfit: 'Look',
  studio: 'Studio',
  trips: 'Tus viajes',
  trip: 'Viaje',
  profile: 'Tu perfil',
};

/** Page title per route (WCAG 2.4.2), and only the login may be indexed. */
export function RootLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    const segment = pathname.split('/')[1] ?? '';
    const isPublic = PUBLIC.includes(segment);
    const title = TITLES[segment] ?? 'Página no encontrada';
    document.title = isPublic ? DEFAULT_TITLE : `${title} · Woven`;
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.append(robots);
    }
    robots.content = isPublic ? 'index, follow' : 'noindex, nofollow';
  }, [pathname]);
  return <Outlet />;
}

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <EmptyStateTemplate
      title="Esta página no existe"
      description="Puede que el enlace esté mal escrito o que ya no esté disponible."
      action={<Button label="Ir al inicio" onPress={() => void navigate('/home')} />}
    />
  );
}

/** A page that failed to render, or whose code is gone after a new deployment. */
export function RouteError() {
  return (
    <EmptyStateTemplate
      title="Algo ha fallado"
      description="Tus prendas y looks están a salvo. Vuelve a cargar la página."
      action={<Button label="Recargar" onPress={() => window.location.reload()} />}
    />
  );
}
