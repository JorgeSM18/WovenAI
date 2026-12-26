import type { Plugin } from 'vite';

// Two dependencies that only break in the production build (the page stays blank):
// - expo-modules-core installs `globalThis.expo` from a file its package.json lets Rollup drop.
// - NativeWind's doctor.js has JSX in CommonJS: compiling it adds an `import`, so Rollup no
//   longer converts its `exports`. The JSX is an installation check nobody calls.
export const fixProductionDeps: Plugin = {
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
