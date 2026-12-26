import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dev-dist',
      'coverage',
      'playwright-report',
      'test-results',
      'android',
      'ios',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    // Layout belongs in CSS classes, never in inline style={{}}: an inline `display` / `flex` / `grid`
    // always beats src/styles/desktop.css, so the computer layout silently skips that screen
    // (the Nối từ online bug). Sizes that are computed at run time (width, left, top...) are fine.
    files: ['src/**/*.tsx'],
    ignores: ['src/**/*.test.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "JSXAttribute[name.name='style'] Property[key.name=/^(display|flex|flexDirection|flexWrap|flexGrow|flexShrink|gridTemplateColumns|gridTemplateRows|gridColumn|gridRow|justifyContent|alignItems|alignSelf|justifySelf|order|position)$/]",
          message:
            'Do not set layout (display/flex/grid/position) in an inline style: move it to a CSS class so src/styles/desktop.css can override it.',
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'qa/**/*.mjs'],
    languageOptions: {
      globals: {
        URL: 'readonly',
        process: 'readonly',
        console: 'readonly',
        setTimeout: 'readonly',
        navigator: 'readonly',
        fetch: 'readonly',
        // inside page.evaluate() callbacks (they run in the browser)
        window: 'readonly',
        document: 'readonly',
        localStorage: 'readonly',
        getComputedStyle: 'readonly',
      },
    },
  },
);
