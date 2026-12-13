<script lang="ts">
	import { AI_GUIDE, AI_GUIDE_SAMPLE, AI_GUIDE_TEST, articleJsonLd } from '$lib/content/guides';
	import { SITE_NAME, SITE_URL } from '$lib/site';
	import Footer from '$lib/ui/Footer.svelte';
	import SiteHeader from '$lib/ui/SiteHeader.svelte';

	const canonical = SITE_URL + AI_GUIDE.path;
	const jsonLd = articleJsonLd(AI_GUIDE, { name: SITE_NAME, url: SITE_URL });
</script>

<svelte:head>
	<title>{AI_GUIDE.title}</title>
	<meta name="description" content={AI_GUIDE.description} />
	<link rel="canonical" href={canonical} />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:type" content="article" />
	<meta property="og:title" content={AI_GUIDE.heading} />
	<meta property="og:description" content={AI_GUIDE.description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:locale" content="en_US" />
	<meta property="og:image" content="{SITE_URL}/brand/og.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={SITE_NAME} />
	<meta name="twitter:card" content="summary_large_image" />
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- built from our own texts, with "<" escaped -->
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
</svelte:head>

<SiteHeader guide />

<!-- Links to the tools load their page afresh, as the switch over the form does: the address alone decides its language. -->
<main class="guide" data-sveltekit-reload>
	<h1>{AI_GUIDE.heading}</h1>
	<p class="lede">
		ChatGPT and Claude can explain a birth chart well. What they can get wrong is the chart itself: where each
		planet was when you were born. So split the job. Let a calculator work out the chart, then give the chat the
		result as text. It’s free and takes about two minutes.
	</p>

	<section>
		<h2>The short version</h2>
		<ol>
			<li><a href="/">Make your chart</a> from your birth date, time and place. No signup.</li>
			<li>Pick a reading focus: personality, love or work.</li>
			<li>Press <b>Download</b>, then <b>Text for AI</b>.</li>
			<li>Start a new chat and add the file. Or open the file, copy everything and paste it in.</li>
			<li>Send it, read the answer and ask more.</li>
		</ol>
		<p>You don’t need to write a prompt. The file starts with instructions for the AI.</p>
	</section>

	<section>
		<h2>Why not just type in your birthday?</h2>
		<p>
			We tried it with an invented person, born on 3 June 1992 at 07:40 in Lisbon. We asked Claude Sonnet 5.5 for
			the chart from memory, with no tools. Then we compared its answer with the calculated chart.
		</p>
		<table>
			<caption>Rounded to whole degrees. Bold: the AI had a different sign.</caption>
			<thead>
				<tr><td></td><th scope="col">From memory</th><th scope="col">Calculated</th></tr>
			</thead>
			<tbody>
				{#each AI_GUIDE_TEST as row (row.point)}
					<tr>
						<th scope="row">{row.point}</th>
						<td>{row.memory}</td>
						<td>
							{#if row.wrong}<b>{row.calculated}</b>{:else}{row.calculated}{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
		<p>
			Five of the twelve placements were in the wrong sign, and it said it was fairly sure of three of those. The
			three not in the table, Uranus, Neptune and Pluto, were right, but they stay in one sign for years.
		</p>
		<p>
			The Rising sign is the interesting one. The math was fine. The clock was wrong: the AI thought Portugal was
			two hours ahead of UTC that summer, and it was one. That single hour turned a Cancer Rising into a Gemini
			Rising.
		</p>
		<p>
			To be fair, Claude also told us to use proper astronomy software for anything reliable. And this is one
			test, not a study. A chat that looks things up or runs code can do better, but the answer won’t always tell
			you whether it did.
		</p>
	</section>

	<section>
		<h2>What to give it instead</h2>
		<p>This is part of the file for the same person:</p>
		<pre>{AI_GUIDE_SAMPLE}</pre>
		<p>
			ASC is the Rising sign and MC is the Midheaven. Every planet comes with its sign, its house and its angles
			to the others. The AI has nothing left to calculate. It only has to explain.
		</p>
	</section>

	<section>
		<h2>What to ask next</h2>
		<p>The first answer is usually broad. These questions make it more useful:</p>
		<ul>
			<li>Which three things in my chart point to the same theme?</li>
			<li>Which placements pull against each other, and how might that feel on a normal day?</li>
			<li>Explain my Moon and my Rising sign as if I’ve never read about astrology.</li>
			<li>Pick the closest aspect in my chart and tell me what it could mean at work.</li>
			<li>Turn this reading into five questions for my journal.</li>
		</ul>
		<p>
			For our invented person we asked which three planets share a house, what that suggests, and what pulls the
			other way. Claude named the Sun, Mercury and Venus in house 12, the private part of a chart. Against them it
			put the Moon in house 1, where feelings show. All of that is in the file.
		</p>
	</section>

	<section>
		<h2>How to check the answer</h2>
		<p>Ask this:</p>
		<blockquote><p>List the placements you used, copied from my chart, with nothing added.</p></blockquote>
		<p>
			Then compare the list with your file. In our test Claude listed nine, and all nine matched. If you see
			something that isn’t in your file, say so and ask it to redo that part.
		</p>
		<p>
			Be careful with questions like “What will next month bring?” The file describes the day you were born. It
			says nothing about where the planets are now, so the AI may guess. To see today’s sky over your chart,
			switch on
			<b>With today’s sky</b> on {SITE_NAME}.
		</p>
	</section>

	<section>
		<h2>What to keep private</h2>
		<ul>
			<li>
				<b>Your birth details.</b> The file leaves out your birth date, time and place. The AI doesn’t need them,
				so don’t type them in.
			</li>
			<li><b>Your name.</b> It isn’t in the file. Don’t add it.</li>
			<li>
				<b>The chart itself.</b> The positions are exact, so someone who knows astrology could still work out your
				birth date from them, and come close to the time and place.
			</li>
			<li>
				<b>The chat.</b> ChatGPT has Temporary Chat and Claude has incognito chats. Neither is saved to your history
				or used for training. ChatGPT may keep them for up to 30 days, and Claude keeps them for 30 days.
			</li>
			<li>
				<b>Training.</b> If you want to keep the chat, you can switch training off. In ChatGPT: Settings, Data controls,
				“Improve the model for everyone”. In Claude: Settings, Privacy, “Help Improve our AI models”.
			</li>
		</ul>
		<p>We checked these settings on 13 December 2026. They do move around.</p>
	</section>

	<section>
		<h2>If you don’t know your birth time</h2>
		<p>
			Tick <b>I don’t know the birth time</b>. You still get the planets in their signs. The Rising sign and the
			houses are left out, and the file tells the AI not to use them. Be careful with the Moon: it can be off by
			up to 7°, so on some days even its sign may be wrong.
		</p>
	</section>

	<section>
		<h2>For two people, or a Vedic chart</h2>
		<p>
			<a href="/compatibility/">Match</a> has a Text for AI with both charts and the angles between them. Ask the
			other person before you share theirs. The <a href="/vedic/">Vedic chart</a> has one too, with your nakshatras
			and, if you know your birth time, the periods of your life.
		</p>
	</section>

	<section>
		<h2>Try it</h2>
		<p>
			Make your chart, save the text and start a chat. If you’d rather skip the chat, {SITE_NAME} can show you a free
			reading right on the page, also written by Claude.
		</p>
		<a class="start" href="/">Make my birth chart</a>
		<p class="note">Astrology here is for reflection and fun, not for medical, legal or money decisions.</p>
	</section>
</main>

<Footer />

<style>
	/* A plate like the home page's form card (as the bot's privacy page), so the moving sky never runs through the text. */
	.guide {
		position: relative;
		width: calc(100% - 3.5rem);
		max-width: 46rem;
		margin: 2.5rem auto 4rem;
		padding: 2.75rem 3rem 3rem;
		background: linear-gradient(
			160deg,
			color-mix(in srgb, var(--bg) 96%, transparent),
			color-mix(in srgb, var(--bg2) 94%, transparent)
		);
		border: 1px solid color-mix(in srgb, var(--line) 55%, transparent);
		border-radius: 1.125rem;
		box-shadow: 0 1.875rem 5.625rem -1.875rem color-mix(in srgb, var(--bg) 95%, transparent);
	}
	h1 {
		margin: 0 0 1.25rem;
		font: 400 clamp(2rem, 4vw, 2.75rem)/1.1 var(--serif);
		letter-spacing: -0.01em;
		text-wrap: balance;
	}
	.lede {
		font-size: 1.0625rem;
	}
	section {
		margin-top: 2.5rem;
	}
	h2 {
		margin: 0 0 0.875rem;
		font: 500 1.625rem/1.2 var(--serif);
		text-wrap: balance;
	}
	p,
	li {
		line-height: 1.65;
		text-wrap: pretty;
	}
	p {
		margin: 0 0 1rem;
	}
	ol,
	ul {
		display: grid;
		gap: 0.625rem;
		margin: 0 0 1.25rem;
		padding-left: 1.375rem;
	}
	li::marker {
		color: var(--metal);
	}
	b {
		font-weight: 600;
	}
	main a:not(.start) {
		color: var(--metal);
		text-underline-offset: 0.2em;
	}
	a:focus-visible {
		outline: 2px solid var(--metal);
		outline-offset: 2px;
	}
	table {
		width: 100%;
		margin: 1.25rem 0 1.5rem;
		border-collapse: collapse;
		font-size: 0.9375rem;
		font-variant-numeric: tabular-nums;
	}
	caption {
		caption-side: bottom;
		padding-top: 0.625rem;
		text-align: left;
		color: var(--dim);
		font-size: 0.8125rem;
	}
	th,
	td {
		padding: 0.5rem 0.75rem 0.5rem 0;
		border-bottom: 1px solid var(--line);
		text-align: left;
		line-height: 1.35;
	}
	thead th {
		color: var(--dim);
		font-weight: 500;
		font-size: 0.8125rem;
	}
	tbody th {
		font-weight: 500;
	}
	td b {
		color: var(--metal);
	}
	/* The file as it is: columns line up in the type face of code, and only the long settings line may wrap. */
	pre {
		margin: 0 0 1.25rem;
		padding: 1.125rem 1.25rem;
		border: 1px solid var(--line);
		border-radius: 0.5rem;
		background: var(--panel);
		font: 400 0.8125rem/1.6 var(--mono);
		white-space: pre-wrap;
	}
	blockquote {
		margin: 0 0 1.25rem;
		padding: 0.25rem 0 0.25rem 1.125rem;
		border-left: 2px solid var(--metal);
		font-size: 1.0625rem;
	}
	blockquote p {
		margin: 0;
	}
	/* The primary button, as on the 404 page. */
	.start {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 3.125rem;
		margin: 0.5rem 0 1.5rem;
		padding: 0.75rem 1.5rem;
		border: 1px solid var(--metal);
		border-radius: var(--control-radius);
		background: var(--metal);
		color: var(--btn-ink);
		font: 600 1rem var(--sans);
		text-decoration: none;
	}
	.note {
		margin: 0;
		color: var(--dim);
		font-size: 0.875rem;
	}
	@media (max-width: 53.75em), (pointer: coarse) and (max-height: 32em) {
		/* Edges in line with the header and footer (1rem), as the home page's form card. */
		.guide {
			width: auto;
			margin: 1.5rem 1rem 2.5rem;
			padding: 1.75rem 1.25rem 2rem;
		}
		section {
			margin-top: 2.25rem;
		}
	}
	@media (max-width: 30em) {
		.start {
			display: flex;
		}
		/* Degrees and sign on one line, down to 320 px. */
		table {
			font-size: clamp(0.8125rem, 4vw, 0.9375rem);
		}
		th,
		td {
			padding-right: 0.5rem;
		}
		thead th {
			font-size: 0.75rem;
		}
		th:last-child,
		td:last-child {
			padding-right: 0;
		}
		/* Room for the sample's longest lines (39 characters; the settings line wraps), down to 320 px. */
		pre {
			margin-inline: -0.75rem;
			padding: 0.875rem 0.5rem;
			font-size: clamp(0.65rem, 3.3vw, 0.8125rem);
		}
	}
</style>
