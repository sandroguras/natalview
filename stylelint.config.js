export default {
	overrides: [{ files: ['**/*.svelte'], customSyntax: 'postcss-html' }],
	rules: {
		'color-no-invalid-hex': true,
		'block-no-empty': true,
		'declaration-block-no-duplicate-properties': [
			true,
			{ ignore: ['consecutive-duplicates-with-different-values'] }
		],
		'declaration-block-no-duplicate-custom-properties': true,
		'declaration-property-value-disallowed-list': [
			{ 'border-radius': ['/(?:^|\\s)(?:[1-9]\\d{2,}px|[1-9]\\d+(?:\\.\\d+)?rem)\\b/'] },
			{ message: 'Use --control-radius, --menu-radius or --chip-radius instead of a pill radius.' }
		],
		'font-family-no-duplicate-names': true,
		'property-no-unknown': true,
		'unit-no-unknown': true
	}
};
