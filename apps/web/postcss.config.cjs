/**
 * The token file (apps/mobile/global.css) switches to dark only through
 * `@media (prefers-color-scheme: dark) { :root { … } }`. On the web the user's
 * explicit choice must win over the OS, so — without copying any values — this
 * rewrites that block to:
 *   @media (dark) { :root:not(.light) { … } }   system dark unless forced light
 *   :root.dark { … }                            forced dark
 * The web app sets `html.light` / `html.dark` from the theme setting.
 */
function themeClassOverride() {
  return {
    postcssPlugin: 'woven-theme-class-override',
    AtRule: {
      media(atRule) {
        if (!/prefers-color-scheme:\s*dark/.test(atRule.params)) return;
        atRule.walkRules(':root', (rule) => {
          atRule.after(rule.clone({ selector: ':root.dark' }));
          rule.selector = ':root:not(.light)';
        });
      },
    },
  };
}
themeClassOverride.postcss = true;

module.exports = {
  plugins: [
    themeClassOverride(),
    require('tailwindcss')({ config: './tailwind.config.cjs' }),
    require('autoprefixer'),
  ],
};
