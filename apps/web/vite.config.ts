import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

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
export default defineConfig({
  plugins: [react({ jsxImportSource: 'nativewind' })],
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
});
