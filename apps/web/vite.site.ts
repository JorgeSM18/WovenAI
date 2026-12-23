import type { Plugin } from 'vite';

/** El armario de cada persona: nunca en buscadores (solo son públicas `/` y `/login`). */
const PRIVATE_PATHS = [
  '/home',
  '/inventory',
  '/garment/*',
  '/collection/*',
  '/onboarding',
  '/outfits',
  '/outfit/*',
  '/studio',
  '/trips',
  '/trips/*',
  '/trip/*',
  '/profile',
];

/** Cabeceras de seguridad de todas las respuestas de la web. */
export function securityHeaders(supabaseUrl: string): Record<string, string> {
  const api = new URL(supabaseUrl).origin;
  const csp = {
    'default-src': "'none'",
    'script-src': "'self'",
    // react-native-web inserta sus estilos en una etiqueta <style>.
    'style-src': "'self' 'unsafe-inline'",
    'img-src': `'self' blob: data: ${api}`,
    'font-src': "'self'",
    'connect-src': `'self' blob: ${api}`,
    'manifest-src': "'self'",
    'base-uri': "'none'",
    'form-action': "'self'",
    'frame-ancestors': "'none'",
    ...(api.startsWith('https:') ? { 'upgrade-insecure-requests': '' } : {}),
  };
  return {
    'Content-Security-Policy': Object.entries(csp)
      .map(([directive, value]) => `${directive} ${value}`.trim())
      .join('; '),
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    // Las rutas llevan ids de prendas: que no salgan en el Referer.
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
}

/**
 * Ficheros que dependen del despliegue: `_headers` y `_redirects` (formato de Cloudflare
 * Pages y Netlify; en otro hosting hay que trasladarlos), robots.txt y, si se conoce el
 * dominio (VITE_SITE_URL), canonical, Open Graph absoluto y sitemap.xml.
 */
export function sitePlugin({
  supabaseUrl,
  siteUrl,
}: {
  supabaseUrl: string;
  siteUrl?: string;
}): Plugin {
  const site = siteUrl ? new URL(siteUrl).origin : null;
  const lines = (headers: Record<string, string>) =>
    Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`);
  return {
    name: 'woven-site',
    config: () => ({ preview: { headers: securityHeaders(supabaseUrl) } }),
    transformIndexHtml: () =>
      site
        ? [
            { tag: 'link', attrs: { rel: 'canonical', href: `${site}/login` }, injectTo: 'head' },
            { tag: 'meta', attrs: { property: 'og:url', content: `${site}/` }, injectTo: 'head' },
            {
              tag: 'meta',
              attrs: { property: 'og:image', content: `${site}/icon.png` },
              injectTo: 'head',
            },
          ]
        : [],
    generateBundle() {
      const emit = (fileName: string, content: string[]) =>
        this.emitFile({ type: 'asset', fileName, source: `${content.join('\n')}\n` });
      emit('_headers', [
        '/*',
        ...lines(securityHeaders(supabaseUrl)),
        '/assets/*',
        '  Cache-Control: public, max-age=31536000, immutable',
        ...PRIVATE_PATHS.flatMap((path) => [path, '  X-Robots-Tag: noindex, nofollow']),
      ]);
      emit('_redirects', ['/* /index.html 200']);
      // Sin Disallow de lo privado: bloquear el rastreo impediría ver el noindex.
      emit('robots.txt', [
        'User-agent: *',
        'Allow: /',
        ...(site ? ['', `Sitemap: ${site}/sitemap.xml`] : []),
      ]);
      if (site) {
        emit('sitemap.xml', [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          `  <url><loc>${site}/login</loc></url>`,
          '</urlset>',
        ]);
      }
    },
  };
}
