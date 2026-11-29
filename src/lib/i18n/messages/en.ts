// English source texts. Every other language has a file of exactly this shape (see Messages in ../index.ts).
// Functions are for texts with numbers or names inside; they let each language order words its own way.

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th, 21st. */
const ordinal = (n: number) => {
	const t = n % 100;
	return n + (t >= 11 && t <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
};

const en = {
	/** "Your 2027, month by month": the year ahead from the transits to the chart, January free, the rest paid. */
	year: {
		/** The button on the result panel, its price beside it. */
		button: 'Your 2027, month by month',
		price: '$9',
		title: 'Your 2027, month by month',
		lead: 'Twelve chapters from the exact transits to your own chart, with the dates each one begins, peaks and ends.',
		/** Over the free month. */
		free: 'Free',
		writing: 'Writing this month…',
		/** A month with no slow transit in orb. */
		quiet: 'No slow planet touches your chart this month: a quieter month for the long themes.',
		/** The dates under a transit's name: "begins 3 January", "exact 14 January", "until 9 March 2028". */
		begins: (date: string) => `begins ${date}`,
		exact: (date: string) => `exact ${date}`,
		since: (date: string) => `since ${date}`,
		until: (date: string) => `until ${date}`,
		newMoon: (date: string, sign: string, house: number | null) => `New Moon ${date}, in ${sign}${house ? `, your ${ordinal(house)} house` : ''}`,
		fullMoon: (date: string, sign: string, house: number | null) => `Full Moon ${date}, in ${sign}${house ? `, your ${ordinal(house)} house` : ''}`,
		inShort: 'In short',
		offerTitle: 'The whole year',
		points: [
			'Twelve chapters, one for each month, written for your chart',
			'Every transit with its exact dates, so you can check them on any chart site',
			'A calendar file with your key dates, for your phone',
			'One more person’s 2027 included, for a partner or a friend',
			'7-day refund, no questions asked'
		],
		buy: 'Get the whole year',
		buyNote: 'One payment through Stripe: card, Apple Pay or Google Pay. No account, no subscription. You come back here to read it.',
		opening: 'Opening the payment page…',
		closed: 'Payments are not open yet. Please try again later.',
		paidTitle: 'The whole year is yours',
		paidLead: 'Thank you. The months are written one by one, and you can read them as they arrive. They stay in this browser.',
		onePlus: 'One more person is included: open their chart (My people, or a new chart) and press “Your 2027” there.',
		full: 'This purchase already covers two people. Another person’s year is a new purchase.',
		unpaid: 'The payment could not be confirmed. If you were charged, write to privacy@natalview.com and we will sort it out.',
		failed: 'This month could not be written just now.',
		retry: 'Try again',
		saveCalendar: 'Calendar file',
		savePdf: 'Save as PDF',
		saveText: 'Save as text',
		/** Calendar entries. */
		calExact: (name: string) => `${name}: exact`,
		calBegins: (name: string) => `${name}: begins`,
		/** On Stripe's payment page. */
		product: 'Your 2027, month by month',
		productLine: 'Twelve chapters from the exact transits to your birth chart, with their dates, a calendar file, and one more person included.',
		privacy: 'Your chart (planet positions, never your birth date or name) and each month’s planets are sent to Anthropic’s Claude to write the chapters. We keep neither.'
	},
	/** The About page: what the site is, who makes it, how charts and readings are made, what stays private. */
	about: {
		head: {
			title: 'About NatalView: how your chart and reading are made',
			description: 'Who makes NatalView, how the chart is calculated with Swiss Ephemeris, how the AI reading is written from exact positions, and what never leaves your browser.'
		}
	},
	head: {
		title: 'NatalView: your exact birth chart, free and made for AI',
		description: 'Your exact natal chart, free and without signup. Get a free reading right here, or download it for your own AI.'
	},
	hero: {
		/** The heading is three parts: before, the highlighted phrase, after. */
		titleBefore: 'The sky,',
		titleAccent: 'the moment',
		titleAfter: 'you arrived.',
		lede: 'Your exact chart, with a free reading right here, or download it for your own AI.',
		/** The Compatibility tab's heading: the first line, then the highlighted phrase under it. */
		pairTitleBefore: 'Two skies,',
		pairTitleAccent: 'side by side.',
		pairLede: 'You and someone you care about: see where your charts meet.'
	},
	home: {
		/** The four pills over the home form; the label names the list for screen readers. */
		tabsLabel: 'Natal chart, compatibility, Vedic chart or astrocartography map',
		/** The visible pill texts: one short word each, so all four fit in one row on a phone. */
		single: 'Natal',
		pair: 'Match',
		vedic: 'Vedic',
		map: 'Map',
		/** Each pill's full name for screen readers. */
		singleFull: 'Natal chart',
		pairFull: 'Compatibility',
		vedicFull: 'Vedic chart (Jyotish)',
		mapFull: 'Astrocartography map'
	},
	header: {
		themeToggle: 'Switch between light and dark mode',
		light: 'Light',
		dark: 'Dark',
		language: 'Language'
	},
	form: {
		date: 'Date',
		dateFormatHint: 'DD.MM.YYYY',
		datePlaceholder: 'DD.MM.YYYY',
		noSuchDate: 'No such date',
		/** Under the date field when a digit no real day or month could have was not taken. */
		badDay: 'Day: 01 to 31',
		badMonth: 'Month: 01 to 12',
		calendar: 'Choose the date from a calendar',
		calendarTitle: 'Choose from a calendar',
		time: 'Time',
		unknownTime: 'I don’t know the birth time',
		future: 'That date is in the future. Enter a birth date up to today.',
		tooEarly: 'We calculate charts for births from 1900 onwards.',
		offsetLabel: 'UTC offset',
		offsetSave: 'save',
		offsetCancel: 'cancel',
		offsetEdit: 'edit',
		offsetReset: 'reset',
		offsetFormatError: 'Use a format like +04:00 or -05:30.',
		offsetSetByYou: 'set by you',
		offsetLmt: 'local mean time',
		offsetDst: 'DST',
		pre1970: 'Check the UTC offset for births before 1970',
		lmtNote: 'Before standard time zones, clocks followed the sun. We use local mean time for this place.',
		limitedTesting: 'This year has had limited testing. Positions should still be accurate.',
		overlap: (tz: string) => `This time happened twice in ${tz} because the clocks went back. Which one?`,
		overlapFirst: (offset: string) => `First (${offset})`,
		overlapSecond: (offset: string) => `Second (${offset})`,
		gap: 'Clocks jumped forward here, so this time didn’t exist.',
		gapUse: (time: string) => `Use ${time}`,
		outOfRange: 'We can calculate births between 1800 and 2399.',
		settings: 'Settings',
		zodiac: 'Zodiac',
		tropical: 'Tropical',
		sidereal: 'Sidereal (Lahiri)',
		houses: 'Houses',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Whole Sign', koch: 'Koch', equal: 'Equal',
			porphyry: 'Porphyry', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Lunar node',
		meanNode: 'Mean node',
		trueNode: 'True node',
		cast: 'Cast my chart',
		privacy: 'Calculated in your browser. Nothing is stored on a server.'
	},
	place: {
		label: 'Place of birth',
		placeholder: 'City, e.g. London or New York',
		formerly: (name: string) => `formerly ${name}`,
		also: (name: string) => `also ${name}`,
		noMatch: 'No match. Try another spelling, or enter coordinates.',
		useCoordinates: 'Enter coordinates instead',
		useCity: 'Search by city instead',
		latitude: 'Latitude',
		latitudePlaceholder: 'Latitude, e.g. 38.72',
		longitude: 'Longitude',
		longitudePlaceholder: 'Longitude, e.g. -9.14',
		timeZone: 'Time zone',
		useThese: 'Use these',
		loadError: 'Couldn’t load places. Check your connection, or enter coordinates.',
		rangeError: 'Latitude must be between −90 and 90, longitude between −180 and 180.'
	},
	blocker: {
		date: 'Enter your date of birth.',
		time: 'Enter your birth time, or tick “I don’t know the birth time”.',
		place: 'Choose your place of birth from the suggestions.'
	},
	errors: {
		engine: 'The calculation engine didn’t load. Please reload the page.',
		linkPlace: 'We couldn’t find the place from this link. Enter the details below.',
		timeZone: 'We couldn’t work out the time zone for this place. Try entering the UTC offset by hand.',
		calculation: 'Something went wrong while calculating this chart. Please try again.'
	},
	result: {
		sun: 'Sun',
		moon: 'Moon',
		rising: 'Rising',
		sharedChart: 'Shared chart',
		mismatch: 'Something looks off with this calculation',
		polarHouses: 'Placidus isn’t defined this far from the equator, so Porphyry houses are shown.',
		unknownTime: 'Birth time unknown: the Moon may be off by up to 7°, and houses and the Ascendant are hidden.',
		readingFocus: 'Reading focus',
		imageError: 'Couldn’t create the image. Try the text file instead.'
	},
	buttons: {
		download: 'Download',
		preparingImage: 'Preparing image…',
		share: 'Share',
		copyLink: 'Copy link',
		copied: 'Copied',
		deep: 'Deep reading, year ahead',
		makeOwn: 'Make your own chart',
		editDetails: 'Edit details',
		gotIt: 'Got it'
	},
	download: {
		image: 'Image',
		imageSub: 'PNG · wheel and table',
		text: 'Text for AI',
		textSub: '.txt · chart and prompt'
	},
	share: {
		on: (network: string) => `Share on ${network}`,
		moreApps: 'More apps',
		privacy: 'Anyone with the link sees this birth data.',
		saved: 'Image saved',
		savedDrop: 'Image saved. Drop it into your post',
		pasteNote: (keys: string) => `Image copied. Press ${keys} in the post`,
		sheetHint: 'Your phone’s share menu opens: pick the app there',
		desktopHint: (keys: string) => `The image is copied: press ${keys} in the post`,
		formatLabel: 'Image format',
		formatTall: 'Standard',
		formatInstagram: '4:5 for Instagram',
		downloadImage: 'Download image',
		nativeTitle: 'My natal chart',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Incognito',
		incognitoHint: 'No link, no birth date, time or place',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Incognito is on'
	},
	deep: {
		title: 'Deep reading',
		body: 'Coming soon. We’re checking whether people want this. Nothing was charged.',
		hint: 'Meanwhile, “Get my reading” writes a free reading for you right here.'
	},
	/** "Ask your chart": one question in the visitor's own words, answered on the page; 3 free a day. */
	question: {
		/** The button on the result panel, and on a saved person's chart. */
		button: 'Ask your chart a question',
		buttonOf: (name: string) => `Ask about ${name}’s chart`,
		/** How many free questions are left today (1 to 3), under the button and the field. */
		left: (n: number) => (n === 1 ? '1 free question left today' : `${n} free questions left today`),
		noneLeft: 'No free questions left today',
		title: 'Ask your chart',
		titleOf: (name: string) => `Ask about ${name}’s chart`,
		label: 'Your question',
		/** In the empty field: on your own chart, and on a saved person's. */
		placeholder: 'For example: Why do I find it hard to slow down?',
		placeholderOther: 'For example: What helps them feel at ease?',
		/** Tappable examples under the field, which they fill: on your own chart, and on a saved person's. */
		examplesLabel: 'Or pick one:',
		examples: ['What kind of work suits me?', 'What do I need in love?', 'How do I recharge best?'],
		examplesOther: ['What kind of work suits them?', 'What do they need in love?', 'How do they recharge best?'],
		ask: 'Ask',
		privacy: 'Your question and the chart (planet positions, never a name) are sent to Anthropic’s Claude to write the answer. They aren’t used for training, and we keep neither. Leave out anything you wouldn’t want to send.',
		notice: 'We don’t keep answers. Copy one before you leave if you want it.',
		/** Over the question above its answer, and the heading of the answer's last line. */
		asked: 'You asked',
		short: 'In short',
		writing: 'Writing the answer…',
		/** When today's free questions are used: the Telegram bot takes over. */
		limit: 'You’ve used today’s 3 free questions. Each one comes back 24 hours after its answer. Meanwhile you can keep asking in our Telegram bot.',
		limitBot: 'Ask in Telegram'
	},
	/** The chart bot on Telegram, offered on the result panel. */
	bot: {
		title: 'Your chart in Telegram',
		sub: 'Keep it in our bot and ask it questions',
		/** On the pair panel: the bot's compatibility reading. */
		pairTitle: 'Compatibility in Telegram',
		pairSub: 'A full compatibility reading in our bot'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Get my reading',
		open: 'Open my reading',
		getPair: 'Get compatibility reading',
		openPair: 'Open compatibility reading',
		sub: (topic: string) => `written here, just for you: ${topic}`,
		privacy: 'Your chart (planet positions, never your name) is sent to Anthropic’s Claude to write the reading. It isn’t used for training, and we don’t keep your chart or your reading.',
		title: (topic: string) => `Your reading · ${topic}`,
		titlePair: (topic: string) => `Your compatibility · ${topic}`,
		close: 'Close',
		notice: 'We don’t keep your reading. If you leave or refresh this page, it’s gone, so save it before you go.',
		writing: 'Writing your reading…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Looking at the Sun, the Moon and the planets…', 'Reading the aspects between the planets…', 'Seeing how the planets support each other…', 'Noticing where they pull against each other…', 'Finding the strongest themes…'],
		strengths: 'Strengths',
		watchOut: 'Watch out for',
		summary: 'In one paragraph',
		disclaimer: 'A chart is a symbolic language for reflection, not fate.',
		keep: 'This reading isn’t saved anywhere. Keep it:',
		copy: 'Copy text',
		copied: 'Copied',
		save: 'Save as .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copy',
		saveShort: 'Save',
		more: 'Read another side of your chart',
		morePair: 'Another side of the two of you',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Readings here are free. If this one was useful to you:',
		busy: 'You’ve had a lot of readings for now. Please come back later.',
		unavailable: 'Readings are resting right now. Please try again later.',
		stopped: 'The reading stopped early.',
		retry: 'Try again',
		orb: (orb: string) => `orb ${orb}`,
		house: (n: number) => `house ${n}`
	},
	headings: {
		chartData: 'Chart data',
		toTable: 'Scroll to the chart data table'
	},
	table: {
		calculating: 'calculating…',
		/** Read out for the small R after a planet's name (the R stays as it is). */
		retrograde: 'retrograde',
		counts: (points: number, aspects: number) =>
			`${points} ${points === 1 ? 'point' : 'points'} · ${aspects} ${aspects === 1 ? 'aspect' : 'aspects'}`,
		hint: 'Tap a planet’s name or an aspect for a short meaning.',
		inSign: (body: string, sign: string) => `${body} in ${sign}`,
		/** Heading of the house text under a planet's sign text. */
		house: (n: number) => `${ordinal(n)} house`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, orb ${orb}°, ${applying ? 'applying' : 'separating'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elements and modes',
		elements: { fire: 'FIR', air: 'AIR', earth: 'EAR', water: 'WAT' },
		modes: { cardinal: 'CAR', fixed: 'FIX', mutable: 'MUT' }
	},
	wheel: {
		label: 'Natal chart wheel',
		skipLabel: 'Natal chart wheel. Press to skip the animation.'
	},
	image: {
		title: 'Natal chart',
		chartData: 'Chart data',
		timeUnknown: 'time unknown',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Generated on',
		footer: 'Calculated with Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Open source (AGPL-3.0)',
		engine: 'Calculated with Swiss Ephemeris',
		places: 'Places: GeoNames (CC BY 4.0)',
		purpose: 'For entertainment and self-reflection',
		/** The site's chart bot on Telegram. */
		bot: 'Telegram bot',
		/** Link to the About page. */
		about: 'About'
	},
	/** The instructions part of the AI text. The chart data under it always stays in English. */
	ai: {
		intro: [
			'You are a thoughtful, experienced astrologer. Read the natal chart below and',
			'explain it in plain, warm language for someone with no astrology background.'
		],
		focus: (topic: string) => `Focus: ${topic}.`,
		guidelinesTitle: 'Guidelines:',
		guidelines: [
			'- Treat astrology as a tool for self-reflection, not a prediction of fate.',
			'- No medical, legal or financial advice. No predictions of death, illness or disaster.',
			'- Start with the big picture (Sun, Moon, Rising), then the strongest themes.',
			'- Mention the specific placements you base each point on.',
			'- End by inviting me to ask follow-up questions.'
		],
		unknownTime: 'Birth time is unknown: ignore houses, the Ascendant and the MC.',
		/** Empty in English: the prompt already is in English. Other languages ask for an answer in their language. */
		answerIn: ''
	},
	topics: {
		personality: 'Personality',
		love: 'Love & relationships',
		work: 'Work & purpose',
		year: 'The year ahead'
	},
	signs: ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'],
	bodies: {
		sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn',
		uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto', node: 'Node', lilith: 'Lilith', chiron: 'Chiron',
		fortune: 'Fortune', vertex: 'Vertex', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'conjunction', sextile: 'sextile', square: 'square', trine: 'trine', opposition: 'opposition' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Compatibility by birth date: free synastry chart for two | NatalView',
			description: 'Compare two birth charts for free, without signup: both wheels side by side, the aspects between you and a reading written right on the page.'
		},
		add: 'Compatibility: add a second person',
		firstPerson: 'First person',
		secondTitle: 'Second person',
		next: 'Next: second person',
		edit: 'Edit',
		secondLocal: 'Their chart is calculated in your browser. Nothing is stored on a server.',
		sameSettings: (s: string) => `Same settings as the first chart: ${s}`,
		show: 'Show compatibility',
		cancel: 'Cancel',
		blocker: {
			date: 'Enter their date of birth.',
			time: 'Enter their birth time, or tick “I don’t know the birth time”.',
			place: 'Choose their place of birth from the suggestions.'
		},
		and: (a: string, b: string) => `${a} and ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		/** A saved person's name after their sign: "Taurus (You)", "Gemini (Tanya)". */
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Shared compatibility',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${total === 1 ? 'aspect' : 'aspects'} between the two charts: ${harmonious} harmonious, ${tense} tense, ${conjunctions} ${conjunctions === 1 ? 'conjunction' : 'conjunctions'}.`,
		/** Over the list of the closest contacts, each with its line. */
		closestHead: 'The closest aspects',
		/** The two angles by name in the list of the closest contacts, as the lines under them write them. */
		angles: { asc: 'Ascendant', mc: 'Midheaven' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aLabel === null ? 'your' : `${aLabel}’s`} ${aBody} ${aspect} ${bLabel === null ? 'your' : `${bLabel}’s`} ${bBody}`,
		noContacts: 'No aspects between these charts within the orbs.',
		unknownTime: (label: string) =>
			`${label}: the birth time is unknown, so the Moon is approximate and the Rising and houses are left out.`,
		timeUnknownCell: 'time unknown',
		change: 'Change second person',
		back: 'Back to one chart',
		privacy: 'This link carries the birth data of two people.',
		crossTitle: 'Aspects between the charts',
		crossCount: (n: number) => `${n} ${n === 1 ? 'aspect' : 'aspects'}`,
		aspect: 'Aspect',
		orb: 'Orb',
		chartDataOf: (label: string) => `Chart data · ${label}`,
		linkPartial: 'We couldn’t open the second chart from this link.',
		imageTitle: 'Compatibility',
		nativeTitle: 'Our compatibility'
	},
	pairTopics: {
		love: 'Love & romance',
		friendship: 'Friendship',
		work: 'Working together'
	},
	aiPair: {
		intro: [
			'You are a thoughtful, experienced astrologer.',
			'Below are two natal charts, Person A and Person B, and the aspects between them. Explain in plain, warm language how these two people fit together.'
		],
		focus: (topic: string) => `Focus: ${topic}.`,
		guidelinesTitle: 'Guidelines:',
		guidelines: [
			'- Treat astrology as a tool for reflection, not fate. Never say a relationship is doomed or destined.',
			'- No medical, legal or financial advice.',
			'- Start with the big picture of both (Sun, Moon, Rising), then the strongest aspects between the charts.',
			'- Name the specific contacts behind each point.',
			'- Give both strengths and frictions, and how to work with the frictions.',
			'- End by inviting follow-up questions.'
		],
		unknownTime: (who: string) =>
			`${who}'s birth time is unknown: ignore ${who}'s houses, Ascendant and MC, and treat ${who}'s Moon as approximate.`
	},
	/** "My people": charts saved in this browser only. */
	people: {
		title: 'My people',
		/** The header button (layout B), with the count after it. */
		header: 'People',
		edit: 'Edit',
		done: 'Done',
		close: 'Close',
		save: 'Save to My people',
		saveAs: 'Save as',
		/** The name suggested for the first chart saved. */
		defaultMe: 'Me',
		/** The visitor's own chart in a pair: "Taurus (You)". */
		you: 'You',
		thisIsMe: 'This is me',
		notMe: 'Not me',
		meTag: 'me',
		local: 'Saved only in this browser. Nothing goes to a server.',
		cancel: 'Cancel',
		saveButton: 'Save',
		savedAs: (name: string) => `Saved as ${name}`,
		/** The reading button on a saved person's chart (not on your own). */
		getReading: (name: string) => `Get ${name}’s reading`,
		openReading: (name: string) => `Open ${name}’s reading`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `${name}’s reading · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Read another side of ${name}’s chart`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `Another side of ${pair}`,
		rename: 'Rename',
		forget: 'Forget',
		forgetAsk: (name: string) => `Forget ${name}?`,
		forgetAll: 'Forget everyone',
		forgetAllAsk: 'Forget everyone saved in this browser?',
		storage: 'Saved only in this browser on this device. Clearing the browser’s site data removes them too.',
		failed: 'This browser didn’t allow saving. Private windows often block it.',
		orSomeoneNew: 'or someone new',
		newChart: 'New chart',
		/** A person's line when the birth time is unknown. */
		timeUnknown: 'time unknown'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Vedic chart (Jyotish): free birth chart with nakshatras and dashas | NatalView',
			description: 'Your Vedic birth chart, free and without signup: the square chart, nakshatras, your current period and a reading written right on the page.'
		},
		/** The heading: the first line, then the highlighted phrase under it. */
		titleBefore: 'Your chart,',
		titleAccent: 'the Vedic way.',
		lede: 'Jyotish, also called Vedic astrology: the sidereal zodiac, the square chart, nakshatras and the periods of your life.',
		style: { label: 'Chart style', north: 'North Indian', south: 'South Indian' },
		d1: 'Birth chart',
		d9: 'Navamsa (D9)',
		d9Note: 'The ninth-division chart, read alongside the birth chart to show the inner side of each planet.',
		/** The grahas table's column heads and cell words. */
		table: {
			graha: 'Planet',
			sign: 'Sign',
			degree: 'Degree',
			house: 'House',
			nakshatra: 'Nakshatra',
			/** Before a degree that is only approximate (birth time unknown). */
			approx: 'about',
			pada: (n: number) => `pada ${n}`,
			/** Under the table: the names open a short meaning (the Vedic table has no aspects). */
			hint: 'Tap a planet’s name for a short meaning.',
			/** Two or three nakshatras a planet passes through on a day with no birth time. */
			or: (a: string, b: string) => `${a} or ${b}`
		},
		/** The rising sign's row: the Sanskrit term, with the everyday word beside it. */
		lagna: 'Lagna',
		lagnaPlain: 'rising sign',
		/** The grahas' Sanskrit names, in this language's usual spelling. */
		sanskrit: {
			sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru',
			venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu'
		},
		/** Two-letter labels in the square chart; unique within a language. */
		abbr: {
			lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju',
			venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke'
		},
		/** The 27 nakshatras in order from 0° sidereal Aries, in this language's usual spelling. */
		nakshatras: [
			'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
			'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
		],
		/** The Vimshottari periods: mahadasha is "period", antardasha "sub-period". */
		period: {
			now: 'Your period now',
			terms: 'period = mahadasha, sub-period = antardasha',
			timeline: 'The periods of your life',
			/** Marks the running period in the timeline. */
			current: 'now',
			subPeriods: 'Sub-periods',
			none: 'No current period: the 120-year cycle counted from this birth has ended.',
			/** "Ketu period, Moon sub-period"; the names are graha names. */
			line: (maha: string, antar: string) => `${maha} period, ${antar} sub-period`,
			/** "Ketu until Aug 2031"; the date comes already formatted. */
			until: (name: string, date: string) => `${name} until ${date}`
		},
		/** Notes for a chart without a birth time. */
		unknown: {
			chandra: 'Houses are counted from the Moon’s sign (Chandra lagna), because the birth time is unknown.',
			noHouses: 'The Moon changes sign on this day, so without a birth time the chart has no houses.',
			southOnly: 'Shown in the South Indian style: the North Indian one needs a first house.',
			noDasha: 'The periods and the navamsa need the birth time: one hour changes the dates by months. Add your birth time to see them.'
		},
		/** The square chart while it is being drawn: a click or Enter skips to the finished chart. */
		skipLabel: 'Vedic chart. Press to skip the animation.',
		sharedChart: 'A Vedic chart someone shared',
		/** The reading's "based on" lines. */
		basis: {
			/** "Mars aspects Moon": a graha's sign-based aspect on another. */
			aspects: (a: string, b: string) => `${a} aspects ${b}`,
			/** "Ketu / Moon period". */
			period: (maha: string, antar: string) => `${maha} / ${antar} period`
		},
		/** The Download menu's lines under "Image" and "Text for AI". */
		download: { imageSub: 'PNG · square chart and table', textSub: '.txt · chart, periods and prompt' },
		/** The title the share sheet gets with the pictures. */
		share: { nativeTitle: 'My Vedic chart' },
		/** The picture's title. */
		image: { title: 'Vedic chart' },
		/** The instructions in the text for your own AI (the Vedic counterpart of `ai`); the chart under them stays in English. */
		ai: {
			intro: [
				'You are a thoughtful, experienced Vedic astrologer. Read the Vedic chart (Jyotish) below and',
				'explain it in plain, warm language for someone with no astrology background.'
			],
			guidelines: [
				'- Treat astrology as a tool for self-reflection, not a prediction of fate.',
				'- No medical, legal or financial advice. No predictions of death, illness or disaster.',
				'- Start with the big picture (Lagna, Moon sign, Moon nakshatra), then the strongest themes and the current period.',
				'- Mention the specific placements you base each point on.',
				'- End by inviting me to ask follow-up questions.'
			],
			unknownTime: 'Birth time is unknown: there is no Lagna and there are no periods. Houses, if given, count from the Moon.'
		}
	},
	/** Transits: the sky of a chosen day over the birth chart (switch, slider, the Your sky block, the timeline). */
	sky: {
		birthChart: 'Birth chart',
		withSky: 'With today’s sky',
		date: 'Date',
		prevDay: 'Previous day',
		nextDay: 'Next day',
		play: 'Play',
		pause: 'Pause',
		today: 'Today',
		yourSky: 'Your sky',
		strongest: 'Strongest on this day',
		quiet: 'No big transits on this day. A quiet stretch.',
		next12: 'The next 12 months',
		moon: (sign: string) => `Moon in ${sign}`,
		moonHouse: (sign: string, house: number) => `Moon in ${sign}, your ${ordinal(house)} house`,
		span: (start: string, end: string) => `${start} to ${end}`,
		exact: (day: string) => `exact ${day}`,
		wasExact: (day: string) => `was exact ${day}`,
		/** A transit's name: the transit planet, then the natal point in the form `natal` gives. */
		name: {
			conjunction: (t: string, n: string) => `${t} on ${n}`,
			sextile: (t: string, n: string) => `${t} sextiles ${n}`,
			square: (t: string, n: string) => `${t} squares ${n}`,
			trine: (t: string, n: string) => `${t} trines ${n}`,
			opposition: (t: string, n: string) => `${t} opposes ${n}`
		},
		/** The natal points as the `name` patterns need them. */
		natal: {
			sun: 'your Sun', moon: 'your Moon', mercury: 'your Mercury', venus: 'your Venus', mars: 'your Mars',
			jupiter: 'your Jupiter', saturn: 'your Saturn', asc: 'your Ascendant', mc: 'your Midheaven'
		},
		/** What each slow planet brings. */
		theme: { jupiter: 'growth and luck', saturn: 'tests and structure', uranus: 'sudden change', neptune: 'dreams and fog', pluto: 'deep change' },
		/** The part of life each natal point stands for, as `meaning` needs it. */
		area: {
			sun: 'who you are', moon: 'your feelings', mercury: 'how you think and talk', venus: 'love and money', mars: 'drive and anger',
			jupiter: 'your hopes and beliefs', saturn: 'your duties', asc: 'how you come across', mc: 'career and reputation'
		},
		meaning: (theme: string, area: string) => `${theme} in ${area}`,
		overall: 'Overall',
		readingToday: 'for your sky today',
		readingOn: (date: string) => `for your sky on ${date}`,
		viewTitle: (date: string) => `Your sky · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			title: 'Astrocartography map: where your planets are strongest, free | NatalView',
			description: 'Your astrocartography map, free and without signup: where each planet of your birth chart was rising, setting or overhead, and which lines run near any city.'
		},
		/** The heading: the first line, then the highlighted phrase under it. */
		titleBefore: 'Your planets,',
		titleAccent: 'on the world map.',
		lede: 'Find the cities that are astrologically best for you, for love, career, home and more: the places near your planets’ lines at the minute you were born.',
		/** Under the form: why the time matters here. */
		timeNote: 'The map needs your birth time: every 4 minutes of error move the lines about 100 km.',
		/** When the birth time is unknown. */
		needTime: 'The map needs a birth time. The Earth turns one degree every four minutes, so without one the lines could run anywhere. Add the time, even a rough one, or see your chart without it.',
		seeChart: 'See my chart without a time',
		/** The form's button on this page. */
		showMap: 'Show my best cities',
		/** The four kinds of line, as words and as the short labels on the map. */
		kinds: { asc: 'rising', dsc: 'setting', mc: 'overhead', ic: 'underfoot' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		/** A line's name: "Venus rising". */
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: { overall: 'Best overall', love: 'Love', career: 'Career', home: 'Home & calm', luck: 'Luck & growth', creative: 'Creativity' },
		themesLabel: 'What the places are for',
		map: {
			label: 'World map with your planetary lines and the places that suit you',
			zoomIn: 'Zoom in',
			zoomOut: 'Zoom out',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Globe',
			flat: 'Flat map'
		},
		places: {
			title: 'Places that suit you',
			sub: 'Countries ranked by their best city: the nearer your lines for this, the higher.',
			/** A city right on a line (in the table's distance column). */
			onLine: 'on a line',
			/** A distance in the table's last column. */
			km: (km: string) => `${km} km`,
			/** Back from one city to all places. */
			back: 'All places',
			/** Over a city's reasons. */
			why: (city: string) => `Why ${city}`,
			/** One reason, under "Why Moscow": "Venus overhead, 60 km east". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, ${km} km ${side}`,
			/** A line right through the city. */
			through: (line: string) => `${line}, right through the city`,
			/** Hard lines near the city too, with what they bring. */
			also: (list: string) => `Also near: ${list}.`
		},
		city: {
			label: 'Check a city',
			placeholder: 'City, e.g. Lisbon or Tokyo',
			near: 'Lines near here',
			none: 'No lines within 700 km of here.',
			/** One line near the city: "180 km west". */
			distance: (km: string, side: 'east' | 'west') => `${km} km ${side}`,
			strong: 'strong here',
			felt: 'felt here',
			/** The chart's angles as they would be in that city (the relocated chart). */
			angles: (rising: string, mc: string) => `Here your Rising would be ${rising} and your Midheaven ${mc}.`
		},
		/** Download and Share. */
		download: { text: 'Places as text', imageSub: 'PNG · the map and your places', textSub: '.txt · your places for every theme' },
		share: { nativeTitle: 'My astrocartography map' },
		/** The picture's small capitals over its title. */
		image: { brand: 'Astrocartography' },
		/** A map for two: the table's title and line, and the way back to one. */
		/** The reading of one city, in its "Why" panel: what its lines may bring, tied to the person's own chart. */
		reading: {
			/** Over the other themes, inside the reading view. */
			more: 'This city for another theme',
			get: 'Get my city reading',
			open: 'Open my city reading',
			privacy: 'Your chart (planet positions, never your name or birth details) and this city’s name are sent to Anthropic’s Claude to write the reading. They aren’t used for training, and we keep neither.'
		},
		pair: { show: 'Show places for you two', title: 'Places for you two', sub: 'Countries ranked by their best city for both of you: near lines of each.', back: 'Back to my map' },
		reflect: 'For self-reflection: the lines describe tendencies astrologers see in places, not advice to move or travel.'
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Questions people ask',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'What your chart *shows*',
				body: [
					'A birth chart is the sky at the minute and place you were born: where the **Sun, Moon and planets** stood among the twelve signs, and which of the **twelve houses**, the areas of life, each one falls in.',
					'The **rising sign** is the sign coming up on the eastern horizon at that minute. It changes about every two hours, which is why the birth time matters. The lines inside the wheel are **aspects**, the angles between planets that show how they work together.'
				],
				facts: [
					{ value: '12', label: 'signs of the zodiac' },
					{ value: '12', label: 'houses, one for each area of life' },
					{ value: '~2', label: 'hours a rising sign lasts' }
				]
			},
			pair: {
				title: 'How *synastry* works',
				body: [
					'Synastry lays two birth charts side by side. What matters is how **one person’s planets** meet **the other’s**: the angles between them, called aspects.',
					'Trines and sextiles show where things **flow easily**, squares and oppositions where you **rub and grow**, and conjunctions where you **blend**. The reading looks at them for love, friendship or working together.'
				],
				facts: [
					{ value: '5', label: 'kinds of aspect between the charts' },
					{ value: '3', label: 'reading focuses: love, friendship, work' },
					{ value: '0', label: 'things kept on a server about either of you' }
				]
			},
			vedic: {
				title: 'Why signs *move*',
				body: [
					'The Western zodiac starts where the Sun is at the spring equinox. That point slides slowly back against the stars, about **one degree every 72 years**. The Vedic zodiac stays tied to the stars, so after two thousand years the two are about **24° apart**.',
					'So a planet in the **first 24° of a Western sign** falls into the sign before it in the Vedic chart. A planet later in the sign stays where it is. That is why some of your signs move and some don’t, and why they only ever move one sign back.'
				],
				facts: [
					{ value: '24°', label: 'between the zodiacs today' },
					{ value: '1°', label: 'more every 72 years' },
					{ value: '~80%', label: 'of Suns fall one sign back' }
				]
			},
			astro: {
				title: 'How the *lines* are drawn',
				body: [
					'At the minute you were born, each planet was **rising** somewhere on Earth, **setting** somewhere else, **overhead** along one meridian and **underfoot** along the opposite one. Joining those places gives four lines per planet.',
					'Astrologers read a place **near a line** as bringing that planet’s themes forward there. The Earth turns one degree every four minutes, so the **birth time** decides where the lines fall.'
				],
				facts: [
					{ value: '40', label: 'lines: four for each of ten planets' },
					{ value: '~100 km', label: 'a line moves for 4 minutes of time' },
					{ value: '0', label: 'map services that see where you look' }
				]
			}
		},
		natal: [
			{ q: 'Is NatalView free?', a: 'Yes. The chart, the full table of positions and the reading on this page are free, and there is nothing to sign up for.' },
			{ q: 'Do I need my exact birth time?', a: 'For the rising sign and the houses, yes: the rising sign changes about every two hours. Without a time you still get every planet in its sign; just tick the box for an unknown birth time.' },
			{ q: 'Which zodiac and house system does it use?', a: 'The tropical zodiac and Placidus houses, as most Western astrologers use. Under Settings you can switch to the sidereal zodiac or to another house system, such as Whole Sign, Koch or Equal.' },
			{ q: 'How accurate is the chart?', a: 'Positions come from the Swiss Ephemeris, the same data professional astrology software uses, for your exact minute and place, with the time zone and daylight saving of that date.' },
			{ q: 'Is my birth data stored?', a: 'No. Your chart is calculated in your browser, and your birth date, time, place and name never leave it. A reading sends only the computed chart, and nothing is kept.' }
		],
		pair: [
			{ q: 'How does compatibility work here?', a: 'Both birth charts are calculated and laid side by side. The aspects between one person’s planets and the other’s show where you flow easily and where you rub, the way astrologers read synastry.' },
			{ q: 'Do we both need exact birth times?', a: 'It helps but is not required. Without a time the rising sign and houses are left out for that person, while the planets still compare.' },
			{ q: 'Is it free?', a: 'Yes. Both charts, the table of aspects between them and the reading on this page are free, with no signup.' },
			{ q: 'Is anything stored?', a: 'No. Both charts are calculated in your browser, and nothing about either person is saved on a server. A reading sends only the computed charts, and nothing is kept.' }
		],
		vedic: [
			{ q: 'Which one is right?', a: 'Both, for what they measure. The Western zodiac follows the seasons, the Vedic one follows the stars. Western astrology reads the first, Jyotish has always read the second.' },
			{ q: 'Do I need my birth time?', a: 'For the rising sign, yes: it changes about every two hours. The Sun doesn’t need it, and the Moon only rarely does, on a day it changes sign. Without a time, the houses are counted from the Moon’s sign (Chandra lagna).' },
			{ q: 'Why does my Sun move but not my rising?', a: 'Each point moves only if it sits in the first 24° of its Western sign. Your points sit at different degrees, so they can land differently.' },
			{ q: 'Is anything stored?', a: 'No. Your chart is calculated in your browser and your birth details never leave it. A reading sends only the computed chart, and nothing is kept.' },
			{ q: 'Which ayanamsa and houses does it use?', a: 'The Lahiri ayanamsa, the one most used in India, and whole-sign houses, as in classical Jyotish.' },
			{ q: 'What are the periods (dashas)?', a: 'The Vimshottari dasha system divides a life into periods, each ruled by a planet. The page shows the period you are in now, its sub-period and when that sub-period ends.' }
		],
		astro: [
			{ q: 'What is astrocartography?', a: 'A world map of your birth chart: the lines where each planet was rising, setting, overhead or underfoot at the minute you were born. Astrologers use it to think about places to live, work or travel.' },
			{ q: 'Do I need my exact birth time?', a: 'Yes. The Earth turns one degree every four minutes, so 4 minutes of error move every line about 100 km at the equator. Without a time there is no map.' },
			{ q: 'How close to a line counts?', a: 'Within about 300 km a line is usually read as strong, and up to about 700 km as still felt. Beyond that it is not listed for a city.' },
			{ q: 'Should I move because of a line?', a: 'No. The lines describe tendencies astrologers see in places, for self-reflection. A move depends on far more than a map.' },
			{ q: 'Is anything sent anywhere?', a: 'Not for the map: it is drawn in your browser from a map that comes with the site, and your birth details and the cities you check never leave it. Only when you ask for a city reading, your chart’s planet positions and that city’s name go to Anthropic’s Claude to write it, never your name or birth details.' }
		]
	}
};

export default en;
