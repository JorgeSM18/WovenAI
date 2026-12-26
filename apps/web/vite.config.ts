import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { fixProductionDeps } from '@woven/config/vite-fix-production-deps';
import { defineConfig, loadEnv } from 'vite';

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
        { find: /^node:async_hooks$/, replacement: '@woven/config/async-hooks.shim' },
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
