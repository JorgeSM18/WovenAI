// Same presets as the design system (packages/ui) so web and mobile share tokens.
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset'), require('@woven/config/tailwind-preset')],
  darkMode: 'class',
};
