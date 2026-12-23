import nextVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-config-prettier/flat';

const config = [
  {
    ignores: ['**/dist/**', '**/.next/**', '**/.turbo/**', '**/next-env.d.ts'],
  },
  ...nextVitals,
  prettier,
  {
    settings: { next: { rootDir: ['apps/frontend'] } },
    rules: {
      '@next/next/no-html-link-for-pages': 'off',
      // New React Compiler advice; the existing screens work, so it is a hint for now.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/immutability': 'warn',
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },
];

export default config;
