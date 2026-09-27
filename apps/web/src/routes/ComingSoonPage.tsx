import { EmptyStateTemplate } from '@woven/ui';

/** Placeholder for sections not yet built on the web (they exist on mobile). */
export function ComingSoonPage({ title }: { title: string }) {
  return (
    <EmptyStateTemplate
      title={title}
      description="Esta sección llegará pronto a la web. Mientras tanto, está disponible en la app móvil."
    />
  );
}
