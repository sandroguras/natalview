import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
	globalIgnores(['.*/**', 'build/**', 'static/**', 'reports/**', 'coverage/**']),
	js.configs.recommended,
	ts.configs.recommended,
	svelte.configs.recommended,
	{
		languageOptions: { globals: { ...globals.browser, ...globals.node } },
		rules: {
			// The app uses localized pagePath links and hash-only history entries.
			'svelte/no-navigation-without-resolve': 'off',
			'no-debugger': 'error',
			'no-empty': ['error', { allowEmptyCatch: true }],
			'no-irregular-whitespace': ['error', { skipTemplates: true, skipComments: true }],
			'no-console': ['error', { allow: ['warn', 'error'] }],
			eqeqeq: ['error', 'always', { null: 'ignore' }],
			'@typescript-eslint/no-unused-vars': [
				'error',
				{ varsIgnorePattern: '^_$', argsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true }
			]
		}
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts'],
		languageOptions: { parserOptions: { parser: ts.parser } },
		rules: {
			// Svelte checks local state and accessibility directives at compile time.
			'svelte/no-unused-svelte-ignore': 'off',
			// Static lists do not need a key. Key dynamic or reorderable lists.
			'svelte/require-each-key': 'off',
			'svelte/no-useless-mustaches': 'off',
			// Private caches and temporary copies are intentionally nonreactive.
			'svelte/prefer-svelte-reactivity': 'off'
		}
	},
	{
		files: ['**/*.svelte'],
		rules: {
			// Reactive $props destructuring requires let. TypeScript checks DOM names.
			'prefer-const': 'off',
			'no-undef': 'off'
		}
	},
	// These tests deliberately construct malformed payloads outside the request types.
	{ files: ['src/lib/server/reading/validate.test.ts'], rules: { '@typescript-eslint/no-explicit-any': 'off' } },
	{ files: ['scripts/**', 'tests/**'], rules: { 'no-console': 'off' } }
);
