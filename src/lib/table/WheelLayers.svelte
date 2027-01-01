<svelte:options namespace="svg" />

<script module lang="ts">
	import type { Layer, Sector } from './wheelLayers';

	export interface LayerRing {
		layer: Layer;
		/** A color token, as a CSS value. */
		tone: string;
		/** Radii in the units of polar(). */
		inner: number;
		outer: number;
		sectors: Sector[];
		/** The sector under the followed planet, or -1. */
		current: number;
		/** The sector the reader picked instead, or -1. */
		picked: number;
	}
</script>

<script lang="ts">
	import { axisNameTurn, polar } from '$lib/wheel/geometry';

	interface Props {
		rings: LayerRing[];
		asc: number;
		/** Wheel units in one CSS pixel. */
		unit: number;
		/** The followed planet's longitude, marked just inside the first ring. */
		pointer: number | null;
		/** Where the wheel inside ends. */
		edge: number;
	}
	let { rings, asc, unit, pointer, edge }: Props = $props();

	/** The smallest lettering, in CSS pixels. Where it would not fit, the ring shows its segments alone. */
	const SMALLEST = 9;

	const spot = $derived((lon: number, r: number) =>
		polar(lon, r, asc)
			.map((n) => n.toFixed(1))
			.join(' ')
	);

	/** Each edge is drawn in two halves, so that a sector of the whole circle still has a shape. */
	function outline({ start, span }: Sector, inner: number, outer: number) {
		const mid = start + span / 2;
		const end = start + span;
		return (
			`M ${spot(start, outer)} A ${outer} ${outer} 0 0 0 ${spot(mid, outer)}` +
			` A ${outer} ${outer} 0 0 0 ${spot(end, outer)} L ${spot(end, inner)}` +
			` A ${inner} ${inner} 0 0 1 ${spot(mid, inner)} A ${inner} ${inner} 0 0 1 ${spot(start, inner)} Z`
		);
	}

	/** An estimate: CJK characters are about square, the others narrower. */
	const widthOf = (text: string, font: number) =>
		[...text].reduce((sum, char) => sum + ((char.codePointAt(0) ?? 0) >= 0x2e80 ? 1 : 0.64), 0) * font;

	const drawn = $derived(
		rings.map(({ layer, inner, outer, sectors }) => {
			const band = outer - inner;
			const middle = (inner + outer) / 2;
			const font = Math.max(24, SMALLEST * unit);
			const sized = sectors.map((sector) => ({
				width: widthOf(sector.short, font),
				room: (middle * sector.span * Math.PI) / 180
			}));
			// Upright only if the whole ring can be: a mix of both directions is hard to read.
			const upright = sized.every(({ width, room }) => Math.hypot(width, font) <= Math.min(band, room));
			return {
				layer,
				font,
				shapes: sectors.map((sector, i) => {
					const mid = sector.start + sector.span / 2;
					const [x, y] = polar(mid, middle, asc);
					return {
						path: outline(sector, inner, outer),
						label: sector.label,
						short: font <= band * 0.86 && sized[i].width <= sized[i].room * 0.9 ? sector.short : '',
						x: x.toFixed(1),
						y: y.toFixed(1),
						turn: upright ? 0 : axisNameTurn(mid, asc)
					};
				})
			};
		})
	);
</script>

<!-- The menus beside the wheel give the same sectors to the keyboard and to screen readers. -->
<g aria-hidden="true">
	{#each rings as ring, n (ring.layer)}
		{@const { font, shapes } = drawn[n]}
		<g style:color={ring.tone}>
			{#each shapes as shape, i (i)}
				<path class="sector" class:odd={i % 2 === 1} class:current={i === ring.current} d={shape.path}>
					<title>{shape.label}</title>
				</path>
			{/each}
			<!-- Outlined again over the neighbours, so that they do not cover half of the line. -->
			{#if shapes[ring.current]}
				<path class="frame" d={shapes[ring.current].path} />
			{/if}
			{#if shapes[ring.picked]}
				<path class="frame picked" d={shapes[ring.picked].path} />
			{/if}
			{#each shapes as shape, i (i)}
				{#if shape.short}
					<text
						class:strong={i === ring.current || i === ring.picked}
						x={shape.x}
						y={shape.y}
						font-size={font.toFixed(1)}
						transform="rotate({shape.turn.toFixed(1)} {shape.x} {shape.y})"
					>
						{shape.short}
					</text>
				{/if}
			{/each}
		</g>
	{/each}
	{#if pointer !== null && rings.length}
		<path
			class="pointer"
			d="M {spot(pointer - 1.4, edge + 1)} L {spot(pointer, rings[0].inner - 1)} L {spot(
				pointer + 1.4,
				edge + 1
			)} Z"
		/>
	{/if}
</g>

<style>
	path {
		vector-effect: non-scaling-stroke;
	}
	.sector {
		fill: currentcolor;
		fill-opacity: 0.2;
		stroke: currentcolor;
		stroke-opacity: 0.55;
		stroke-width: 0.75px;
	}
	.odd {
		fill-opacity: 0.07;
	}
	.sector:hover {
		fill-opacity: 0.3;
	}
	.current,
	.current:hover {
		fill-opacity: 0.42;
	}
	.frame {
		fill: none;
		stroke: currentcolor;
		stroke-linejoin: round;
		stroke-width: 2.25px;
		pointer-events: none;
	}
	.picked {
		stroke: var(--ink);
	}
	.pointer {
		fill: var(--metal);
	}
	text {
		fill: var(--ink);
		font-family: var(--sans);
		font-weight: 500;
		text-anchor: middle;
		dominant-baseline: central;
		pointer-events: none;
	}
	.strong {
		font-weight: 600;
	}
</style>
