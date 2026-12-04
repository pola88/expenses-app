import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
      'react-hooks/incompatible-library': 'off',
    },
  },
  {
    // Rules from agents/builder.md. They start as warnings: older code doesn't comply yet.
    files: ['src/components/**/*.tsx', 'src/app/**/*.tsx', 'src/lib/hooks/**/*.tsx'],
    rules: {
      'no-restricted-imports': [
        'warn',
        {
          paths: [
            {
              name: '@tanstack/react-query',
              importNames: ['useQuery', 'useMutation', 'useQueryClient'],
              message: 'Creá o reutilizá un hook en src/actions/.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'warn',
        { name: 'fetch', message: 'Usá apiFetch desde un hook en src/actions/.' },
      ],
      'no-restricted-syntax': [
        'warn',
        {
          selector: "CallExpression[callee.name='parseFloat']",
          message: 'Para plata usá Decimal.',
        },
        {
          selector: "UnaryExpression[operator='+']",
          message: 'Para plata usá Decimal, no +valor.',
        },
        {
          selector: "CallExpression[callee.property.name='split'][arguments.0.value='T']",
          message: 'Usá un helper de src/lib/date.ts.',
        },
        {
          selector:
            "CallExpression[callee.property.name='replace'][arguments.0.regex.pattern=/ARS|USD/]",
          message: 'Usá formatAmount de src/lib/money.ts.',
        },
      ],
    },
  },
  prettier,
  {
    ignores: ['.next/', 'node_modules/', 'prisma/'],
  }
);
