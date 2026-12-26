import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';
import { expect, it } from 'vitest';

// The previous boundaries plugin never reported anything and nobody noticed: this lints
// code that breaks each rule.
const eslint = new ESLint({ cwd: fileURLToPath(new URL('../..', import.meta.url)) });

async function restricted(file: string, from: string): Promise<boolean> {
  const code = `import { x } from '${from}';\nexport const y = x;\n`;
  const [result] = await eslint.lintText(code, { filePath: file });
  return result!.messages.some(({ ruleId }) => ruleId === 'no-restricted-imports');
}

it.each([
  ['packages/core/src/a.ts', 'react'],
  ['packages/core/src/a.ts', '@woven/store'],
  ['packages/ui/src/atoms/a.tsx', '@woven/data'],
  ['packages/ui/src/atoms/a.tsx', 'zustand'],
  ['packages/api/src/a.ts', '@woven/data'],
  ['packages/store/src/a.ts', '@woven/api'],
  ['packages/data/src/a.ts', '@supabase/supabase-js'],
  ['packages/data/src/a.ts', '../../../ui/src/index'],
  ['apps/web/src/a.ts', '@supabase/supabase-js'],
  ['apps/mobile/app/a.tsx', '@supabase/supabase-js'],
])('%s cannot import %s', async (file, from) => {
  expect(await restricted(file, from)).toBe(true);
});

it.each([
  ['packages/ui/src/atoms/a.tsx', '@woven/core'],
  ['packages/api/src/a.ts', '@supabase/supabase-js'],
  ['packages/data/src/a.ts', '@woven/api'],
  ['apps/web/src/a.ts', '@woven/data'],
])('%s can import %s', async (file, from) => {
  expect(await restricted(file, from)).toBe(false);
});

it('rejects the state props that react-native-web drops', async () => {
  const code = 'export const x = <Pressable accessibilityState={{ selected: true }} />;\n';
  const [result] = await eslint.lintText(code, { filePath: 'packages/ui/src/atoms/a.tsx' });
  expect(result!.messages.map(({ ruleId }) => ruleId)).toContain('no-restricted-syntax');
});
