import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: ['.next/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**'] },
  // Apostrophes in JSX text are valid in React 19; escaping them hurts copy readability.
  { rules: { 'react/no-unescaped-entities': 'off' } },
];

export default config;
