import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

import { sitePlugin } from './vite.site';

// Prefer web variants of React Native libraries so native-only code (codegen
// specs, native modules) stays out of the bundle.
const extensions = [
  '.web.tsx',
  '.web.ts',
  '.web.jsx',
  '.web.js',
  '.tsx',
  '.ts',
  '.jsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
];

// Two dependencies that only break in the production build (the page stays blank):
// - expo-modules-core installs `globalThis.expo` from a file its package.json lets Rollup drop.
// - NativeWind's doctor.js has JSX in CommonJS: compiling it adds an `import`, so Rollup no
//   longer converts its `exports`. The JSX is an installation check nobody calls.
const fixProductionDeps: Plugin = {
  name: 'woven-fix-production-deps',
  enforce: 'pre',
  apply: 'build',
  transform(code, id) {
    if (/expo-modules-core\/src\/index\.ts$/.test(id)) return { moduleSideEffects: true };
    if (/react-native-css-interop\/dist\/doctor\.js$/.test(id)) {
      return {
        code: code.replace('<react-native-css-interop-jsx-pragma-check />', 'false'),
        map: null,
      };
    }
    return null;
  },
};

// Renders the shared React Native design system (@woven/ui) on the web through
// react-native-web + NativeWind (same approach as packages/ui/.storybook/main.ts).
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, fileURLToPath(new URL('.', import.meta.url))), ...process.env };
  return {
    plugins: [
      react({ jsxImportSource: 'nativewind' }),
      fixProductionDeps,
      sitePlugin({
        // Sin configurar (CI) solo se comprueba que compila.
        supabaseUrl: env.VITE_SUPABASE_URL ?? 'https://sin-configurar.invalid',
        siteUrl: env.VITE_SITE_URL,
      }),
    ],
    // Nada incrustado como data: (la CSP no lo admite en fuentes).
    build: { assetsInlineLimit: 0 },
    resolve: {
      // Exact match only: deep `react-native/Libraries/...` imports must resolve to
      // the libraries' own `.web` files, not a rewritten path.
      alias: [
        { find: /^react-native$/, replacement: 'react-native-web' },
        {
          find: /^node:async_hooks$/,
          replacement: fileURLToPath(new URL('./src/shims/async_hooks.ts', import.meta.url)),
        },
      ],
      extensions,
      mainFields: ['browser', 'module', 'main'],
    },
    // Dependency pre-bundling (esbuild) needs the same rules, plus JSX in `.js`
    // (React Native libraries ship untranspiled JSX).
    optimizeDeps: {
      esbuildOptions: {
        resolveExtensions: extensions,
        mainFields: ['browser', 'module', 'main'],
        loader: { '.js': 'jsx' },
        jsx: 'automatic',
        define: { global: 'globalThis' },
      },
    },
    // Same for the production build: React Native libraries ship JSX in `.js`.
    esbuild: {
      include: /\.[jt]sx?$/,
      exclude: [],
      loader: 'tsx',
      jsx: 'automatic',
    },
    define: {
      'process.env.EXPO_OS': JSON.stringify('web'),
      __DEV__: JSON.stringify(process.env.NODE_ENV !== 'production'),
      // Expo/React Native libraries reference Node's `global`.
      global: 'globalThis',
    },
    server: {
      port: 3000,
    },
  };
});
