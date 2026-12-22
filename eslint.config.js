import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import storybook from 'eslint-plugin-storybook';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// The plugin types its rules against typescript-eslint's RuleContext, which
// ESLint's own config types do not accept; the config is the plugin's own
// flat recommended config, unchanged.
const storybookRecommended = /** @type {import('eslint').Linter.Config[]} */ (
  /** @type {unknown} */ (storybook.configs['flat/recommended'])
);

const dateNow = {
  selector:
    "CallExpression[callee.object.name='Date'][callee.property.name='now']",
  message: 'Date.now() is not allowed in the domain: today is a parameter.',
};

const newDate = {
  selector: "NewExpression[callee.name='Date'][arguments.length=0]",
  message:
    'new Date() without an argument is not allowed in the domain: today is a parameter.',
};

// Money names: cents, a name ending in Cents, or one starting with amount,
// anchor, balance, budget, goal, payment or spent followed by nothing or an
// upper-case letter.
const MONEY_NAME =
  '/^(cents|.*Cents|(amount|anchor|balance|budget|goal|payment|spent)([A-Z].*)?)$/';

const castToCents = {
  selector:
    "TSAsExpression[typeAnnotation.typeName.name='Cents'], TSTypeAssertion[typeAnnotation.typeName.name='Cents']",
  message:
    'Money becomes Cents only through toCents() from the domain, never a cast.',
};

// A parameter or variable (an identifier with a type annotation), a property
// signature and a class property.
const moneyNameWithNumber = {
  selector: [
    `Identifier[name=${MONEY_NAME}] > TSTypeAnnotation > TSNumberKeyword`,
    `TSPropertySignature[key.name=${MONEY_NAME}] > TSTypeAnnotation > TSNumberKeyword`,
    `PropertyDefinition[key.name=${MONEY_NAME}] > TSTypeAnnotation > TSNumberKeyword`,
  ].join(', '),
  message: 'Money is Cents, never a plain number: use the Cents type.',
};

export default defineConfig(
  globalIgnores([
    'docs/',
    '**/node_modules/',
    '**/dist/',
    '**/out/',
    '**/release/',
    '**/.vite/',
    '**/storybook-static/',
    'coverage/',
    '**/playwright-report/',
    '**/test-results/',
    '**/.stryker-tmp/',
    '**/reports/',
  ]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  reactHooks.configs.flat.recommended,
  storybookRecommended,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': true, 'ts-ignore': true },
      ],
    },
  },
  {
    files: ['**/*.{test,spec}.{ts,tsx}'],
    plugins: { vitest },
    rules: {
      'vitest/no-focused-tests': 'error',
      'vitest/no-disabled-tests': 'error',
    },
  },
  {
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', castToCents, moneyNameWithNumber],
    },
  },
  {
    files: ['packages/domain/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        dateNow,
        newDate,
        castToCents,
        moneyNameWithNumber,
      ],
    },
  },
  {
    // The one place a number becomes Cents.
    files: ['packages/domain/src/money/cents/cents.ts'],
    rules: {
      'no-restricted-syntax': ['error', dateNow, newDate, moneyNameWithNumber],
    },
  },
  prettier,
);
