<script lang="ts">
	import { chinese } from '$lib/reading/chinese.svelte';
	import { i18n } from '$lib/i18n/locale.svelte';
</script>

{#if i18n.locale === 'zh'}
	<label>
		解读语言
		<select bind:value={chinese.style}>
			<option value="auto">自动（默认简体）</option>
			<option value="zh-Hans">简体中文</option>
			<option value="zh-Hant">繁體中文</option>
			<option value="yue">廣東話（粵語）</option>
		</select>
	</label>
{/if}

<style>
	label {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		color: var(--dim);
		margin: 0.5rem 0;
	}
	select {
		min-height: 44px;
		max-width: 100%;
		padding: 0.375rem;
		border-radius: var(--control-radius);
		background: var(--bg);
		color: var(--ink);
		border: 1px solid var(--line);
		font: inherit;
	}
	select:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
</style>
