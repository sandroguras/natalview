// English source texts. Every other language has a file of exactly this shape (see Messages in ../index.ts).
// Functions are for texts with numbers or names inside; they let each language order words its own way.

/** 1st, 2nd, 3rd, 4th … 11th, 12th, 13th, 21st. */
const ordinal = (n: number) => {
	const t = n % 100;
	return n + (t >= 11 && t <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
};

const chartPrivacy =
	'We use Claude where it’s available and DeepSeek elsewhere. Charts are calculated in your browser. For an AI reading we send the AI provider the calculated chart data without names or birth details. If you ask a question, the provider also receives the full text of that question. We don’t store charts or readings on our servers. Anyone with a chart link can see the birth details it contains.';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `${km} km east of the city` : `${km} km west of the city`;

const en = {
	head: {
		social: 'What’s your rising sign? Get a free birth chart and see how your Sun, Moon and rising signs fit together.',
		title: 'Free birth chart calculator with a reading | NatalView',
		description:
			'Use the free birth chart calculator to find your Sun, Moon and rising signs. Read your natal chart interpretation or download your chart without signing up.'
	},
	/** The page for an address that does not exist (404), and for any other error. */
	notFound: {
		/** The browser tab’s title. */
		title: 'Page not found',
		heading: 'This page isn’t in the sky',
		lede: 'The link may be old or mistyped. Your saved charts are still in this browser.',
		/** The button to the home page. */
		home: 'Back to your chart',
		/** Over the links to the four tools (Natal, Match, Vedic, Map). */
		or: 'or open',
		/** Any other error (the server failed): the title and heading, then the line under it. */
		error: 'Something went wrong',
		errorLede: 'Please try again in a moment. Your saved charts are still in this browser.'
	},
	hero: {
		/** The heading is three parts: before, the highlighted phrase, after. */
		titleBefore: 'The sky,',
		titleAccent: 'the moment',
		titleAfter: 'you arrived.',
		lede: 'A free birth chart calculator with a reading in plain words. You can also download your chart for your own AI.',
		/** The Compatibility tab's heading: the first line, then the highlighted phrase under it. */
		pairTitleBefore: 'Two skies,',
		pairTitleAccent: 'side by side.',
		pairLede: 'A free synastry calculator: compare your birth chart with that of someone you care about.'
	},
	home: {
		/** The four pills over the home form; the label names the list for screen readers. */
		tabsLabel: 'Natal chart, compatibility, Vedic chart or astrocartography map',
		/** Names the row of links to the three other tools at the bottom of each page, for screen readers. */
		otherTools: 'Other tools',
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
		language: 'Language',
		blog: 'Blog'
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
		outOfRange: 'Enter a birth date from January 1, 1900 through today.',
		settings: 'Settings',
		advanced: 'Advanced settings',
		resetAdvanced: 'Reset',
		orbs: 'Aspects & orbs',
		orbHint: 'An orb is the allowed distance from exact. Auto uses the usual limits for each pair of bodies.',
		autoOrb: 'Auto',
		asteroids: 'Asteroids',
		customAdvanced: 'Custom',
		zodiac: 'Zodiac',
		tropical: 'Tropical',
		sidereal: 'Sidereal (Lahiri)',
		houses: 'Houses',
		houseSystems: {
			placidus: 'Placidus',
			'whole-sign': 'Whole Sign',
			koch: 'Koch',
			equal: 'Equal',
			porphyry: 'Porphyry',
			regiomontanus: 'Regiomontanus',
			campanus: 'Campanus'
		},
		node: 'Lunar node',
		meanNode: 'Mean node',
		trueNode: 'True node',
		cast: 'Cast my chart'
	},
	place: {
		label: 'Place of birth',
		placeholder: 'London or New York',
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
		incognito: 'Hide birth details',
		incognitoHint: 'No link, no birth date, time or place',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Birth details hidden'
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
		left: (n: number) => (n === 1 ? '1 free question left' : `${n} free questions left`),
		noneLeft: 'No free questions available right now',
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
		privacy: {
			claude: 'Your question and the chart (planet positions, never a name) are sent to Claude to write the answer. NatalView does not store this data. Leave out anything you wouldn’t want to send.',
			deepseek:
				'Your question and the chart (planet positions, never a name) are sent to DeepSeek to write the answer. DeepSeek may process this data in China. NatalView does not store it. Leave out anything you wouldn’t want to send.'
		},
		notice: 'We don’t keep answers. Copy one before you leave if you want it.',
		/** Over the question above its answer, and the heading of the answer's last line. */
		asked: 'You asked',
		short: 'In short',
		writing: 'Writing the answer…',
		/** When today's free questions are used: the Telegram bot takes over. */
		limit: 'You’ve used all 3 free questions. You can ask another free question 24 hours after each answer. Meanwhile you can keep asking our Telegram bot.',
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
	actions: {
		reading: 'Reading',
		year: 'Year',
		free: 'Get my free reading',
		privacy: { claude: 'How Claude uses your chart', deepseek: 'How DeepSeek uses your chart' },
		compatibility: 'Check compatibility',
		add: 'Add a second person',
		telegram: 'Open in Telegram',
		edit: 'Edit birth details'
	},
	reading: {
		get: 'Get my reading',
		open: 'Open my reading',
		getPair: 'Get compatibility reading',
		openPair: 'Open compatibility reading',
		sub: (topic: string) => `written here, just for you: ${topic}`,
		privacy: {
			claude: 'Your chart (planet positions, never your name) is sent to Claude to write the reading. NatalView does not store this data.',
			deepseek:
				'Your chart (planet positions, never your name) is sent to DeepSeek to write the reading. DeepSeek may process this data in China. NatalView does not store it.'
		},
		title: (topic: string) => `Your reading · ${topic}`,
		titlePair: (topic: string) => `Your compatibility · ${topic}`,
		close: 'Close',
		notice: 'We don’t keep your reading. If you leave or refresh this page, it’s gone, so save it before you go.',
		writing: 'Writing your reading…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'Looking at the Sun, the Moon and the planets…',
			'Reading the aspects between the planets…',
			'Seeing how the planets support each other…',
			'Noticing where they pull against each other…',
			'Finding the strongest themes…'
		],
		strengths: 'Strengths',
		watchOut: 'Watch out for',
		summary: 'In one paragraph',
		disclaimer: 'A chart is a symbolic language for reflection, not fate.',
		keep: 'Save a copy before leaving this page.',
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
	patterns: {
		title: 'Aspect patterns',
		empty: 'No patterns found with these settings.',
		minor: 'Minor aspect orb',
		off: 'Off',
		method: 'Sun through Pluto. Major aspects use your chart settings. The extra angles are 72°, 135°, 144° and 150°.',
		orb: 'Orb',
		aspect: 'Aspect',
		grandTrine: 'Grand trine',
		tSquare: 'T-square',
		grandCross: 'Grand cross',
		yod: 'Yod',
		kite: 'Kite',
		mysticRectangle: 'Mystic rectangle',
		pentagram: 'Pentagram',
		hexagram: 'Hexagram',
		minorTrine: 'Minor grand trine',
		cradle: 'Cradle',
		hammer: 'Thor’s hammer',
		boomerang: 'Boomerang',
		wedge: 'Wedge'
	},
	returns: {
		title: 'Planetary returns',
		planet: 'Planet',
		anchor: 'Search around',
		earlier: 'Earlier returns',
		later: 'Later returns',
		searching: 'Finding returns…',
		empty: 'No returns found in this range.',
		failure: 'Could not calculate returns. Try another date.',
		approximate: 'Birth time unknown. Return times are approximate. Houses and angles are hidden.',
		method: 'Each pass marks a return to the natal longitude. Charts use the birthplace. Times are in UTC.',
		direct: 'Direct motion',
		retrograde: 'Retrograde motion',
		natal: 'Birth chart',
		both: 'Both',
		returned: 'Return chart'
	},
	releasing: {
		earlier: 'Previous period',
		later: 'Next period',
		title: 'Zodiacal releasing',
		spirit: 'Lot of Spirit',
		fortune: 'Lot of Fortune',
		level: 'Level',
		bond: 'Loosing of the bond',
		year: 'Year length',
		days: 'days',
		method: 'Each row divides the selected period above it. Choose a sign to move to its first minute.',
		chart: 'Sky at the selected time',
		outside: 'The selected time is outside the ephemeris range.',
		unknown: 'Enter a birth time to see timing periods and the sky at a selected time.'
	},
	firdaria: {
		title: 'Firdaria periods',
		day: 'Day birth',
		night: 'Night birth',
		order: 'Night order',
		early: 'Nodes after Mars',
		late: 'Nodes after Mercury',
		major: 'Major period',
		minor: 'Subperiod',
		method: 'The cycle repeats every 75 years. Each planetary period has seven equal parts. The lunar nodes have no subperiods.',
		north: 'North Node',
		south: 'South Node'
	},
	dayDashboard: {
		calendar: {
			title: 'Calendars',
			maya: 'Maya',
			more: 'More calendars',
			personal: 'Personal day',
			method: 'How it’s calculated',
			explain:
				'Add the digits of your birth month and day to those of the selected date. Repeat until one digit remains.',
			numerology: 'Numerology',
			civil: 'Civil dates at midnight · Islamic civil calendar'
		},
		patterns: {
			rose: 'Planet rose',
			threads: 'Threads of time',
			earth: 'Earth',
			sun: 'Sun',
			projection: 'View from',
			rotation: 'Rotation',
			tilt: 'Tilt',
			approaches: 'Closest approaches',
			reset: 'Reset view',
			roseHelp: 'Eight years of motion. Select a close approach to move the clock.',
			threadHelp: 'Drag sideways to rotate or vertically to move through time.',
			threadsDate: 'Selected date',
			distance: 'Earth distance in AU'
		},
		differentHouse: 'Planets in a different house',
		birthDate: 'Date of birth',
		title: 'Day dashboard',
		active: 'Active aspects',
		upcoming: 'Exact transits · Jupiter to Pluto',
		empty: 'No exact transits in the next 365 days.',
		life: 'Days since birth',
		illuminated: 'Illuminated',
		balance: 'Aspect balance',
		none: 'None',
		nextYear: 'Next 365 days',
		stations: 'Changes of direction',
		houses: 'Slow planets in natal houses',
		direct: 'Direct',
		retrograde: 'Retrograde',
		unknownHouses: 'A birth time is needed to show natal houses.',
		noChanges: 'No changes in this period',
		eclipses: {
			title: 'Eclipses',
			note: 'Global maximum · Visibility depends on location',
			solar: 'Solar eclipse',
			lunar: 'Lunar eclipse',
			total: 'Total',
			partial: 'Partial',
			annular: 'Annular',
			hybrid: 'Hybrid',
			penumbral: 'Penumbral',
			empty: 'No eclipses in this period'
		},
		observer: {
			sky: 'Local sky',
			place: 'Chart location',
			hour: 'Planetary hour',
			rise: 'Sunrise',
			set: 'Sunset',
			day: 'Day',
			night: 'Night',
			above: 'Above horizon',
			below: 'Below horizon',
			altitude: 'Altitude',
			azimuth: 'Azimuth',
			north: 'N',
			south: 'S',
			east: 'E',
			west: 'W',
			unavailable: 'Planetary hours need a sunrise and sunset in the daily cycle.',
			note: 'Geometric horizon · No refraction or terrain'
		}
	},
	wheelView: {
		zoomIn: 'Zoom in',
		zoomOut: 'Zoom out',
		/** Resets both zoom and pan. */
		fit: 'Reset view',
		pan: 'Drag or use arrow keys to pan.',
		/** Moves a layer toward or away from the center of the wheel. */
		inward: 'Move inward',
		outward: 'Move outward',
		order: 'Layer order',
		appearance: 'Appearance',
		classic: 'Classic',
		luminous: 'Luminous',
		contrast: 'Contrast'
	},
	wheelLayers: {
		title: 'Wheel layers',
		gates: 'Human Design',
		numerology: 'Numerology',
		chinese: 'Chinese zodiac',
		hebrew: 'Hebrew months',
		vedic: 'Nakshatras',
		tarot: 'Tarot decans',
		reset: 'Clear layers',
		unavailable: 'Unavailable',
		/** The 12 animals by solar month, Tiger first (315° tropical). Every language keeps this order. */
		animals: [
			'Tiger',
			'Rabbit',
			'Dragon',
			'Snake',
			'Horse',
			'Goat',
			'Monkey',
			'Rooster',
			'Dog',
			'Pig',
			'Rat',
			'Ox'
		],
		/** Wands, Pentacles, Swords, Cups. Every language keeps this order. */
		suits: ['Wands', 'Pentacles', 'Swords', 'Cups']
	},
	timingTools: {
		pin: 'Pin',
		pinned: 'Pinned',
		pinPanel: 'Pin panel',
		unpinPanel: 'Unpin panel',
		iconsOnly: 'Icons only',
		paneWidth: 'Main pane width',
		paneHeight: 'Upper preview height',
		paneReset: 'Drag or use arrow keys to resize. Double-click or press Enter to reset.',
		showLabels: 'Show labels',
		tools: 'Timing tools',
		settings: 'Chart settings',
		periods: 'Periods',
		explore: 'Explore',
		display: 'Display',
		planet: 'Selected planet'
	},
	timingFocus: {
		title: 'Focus view',
		all: 'Overview',
		bands: 'Time bands',
		tunnel: 'Transit tunnel',
		wheel: 'Wheel'
	},
	tunnel: {
		title: 'Transit tunnel',
		rotate: 'Rotate tunnel',
		reset: 'Reset rotation',
		span: 'Time range',
		help: 'Drag to rotate. Select a ring to change the date.',
		unavailable: 'The tunnel is unavailable for this date.'
	},
	angleTracks: {
		title: 'Angles at the birthplace',
		earlier: 'Previous sign change',
		later: 'Next sign change',
		back: 'Back one minute',
		forward: 'Forward one minute',
		span: 'Time span',
		local: 'Local time',
		zoomIn: 'Zoom in',
		zoomOut: 'Zoom out',
		play: 'Play',
		pause: 'Pause',
		hide: 'Hide tracks',
		show: 'Show tracks',
		speed: 'Minutes per second'
	},
	election: {
		title: 'Find a moment',
		help: 'All conditions must hold at the birthplace. Times are in UTC. Results show the first and last matching whole minutes.',
		sign: 'Zodiac sign',
		aspect: 'Aspect',
		motion: 'Motion',
		phase: 'Moon phase',
		horizon: 'Horizon',
		house: 'Whole sign house',
		above: 'Above',
		below: 'Below',
		retro: 'Retrograde',
		direct: 'Direct',
		waxing: 'Waxing',
		waning: 'Waning',
		body: 'Planet',
		other: 'Second planet',
		orb: 'Orb',
		condition: 'Condition',
		remove: 'Remove',
		add: 'Add condition',
		search: 'Search',
		cancel: 'Cancel',
		empty: 'No matching minutes.',
		failure: 'Check the conditions and try again.',
		more: 'Show more',
		days: 'Days',
		start: 'Start',
		limit: 'Whole sign house search is available up to 60° latitude.',
		results: 'Matching times',
		open: 'Show sky'
	},
	directions: {
		sky: 'Sky',
		progressed: 'Secondary progressions',
		arc: 'Solar arc',
		method: 'Chart method',
		progressedInfo:
			'One day after birth represents 365.2422 days of life. Angles use the progressed time at the birthplace.',
		arcInfo:
			'Every natal point and house cusp moves by the change in the Sun’s longitude over the progressed interval.',
		epoch: 'Progressed time',
		amount: 'Solar arc',
		unknown:
			'Birth time unknown. Positions use an estimated time. The Moon may change signs. Angles and houses are omitted.'
	},
	profections: {
		overview: 'Timing overview',
		zoom: 'Time scale',
		title: 'Annual profections',
		age: 'Age',
		ruler: 'Ruler of the year',
		months: 'Monthly profections',
		cycle: '12-year cycle',
		previous: 'Previous year',
		next: 'Next year',
		current: 'Current year',
		unknown: 'Enter a birth time to calculate annual profections.',
		method: 'Each birthday advances one whole sign from the Ascendant. The year starts at the birth time in UTC. Monthly periods divide it into twelve equal parts.',
		leap: 'In years without 29 February, the period starts on 28 February.',
		monthRuler: 'Ruler of the month',
		before: 'Profections begin at birth.'
	},
	workspace: {
		invalidLink: 'This chart link could not be opened. Enter the birth data to start again.',
		title: 'Timing workspace',
		sample: 'Sample chart',
		edit: 'Edit birth data',
		open: 'Open timing workspace',
		explorer: 'Time Explorer',
		openExplorer: 'Open Time Explorer',
		frameError: 'The explorer could not load. Try reloading or open the timing workspace.'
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
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orb ${orb}°, ${applying ? 'applying' : 'separating'}`,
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
		footer: 'Engine  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Open source (AGPL-3.0)',
		places: 'Places: GeoNames (CC BY 4.0)',
		engine: 'Calculations by',
		siteBy: 'Site by',
		/** The site's chart bot on Telegram. */
		bot: 'Telegram bot'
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
		unknownTime:
			'Birth time is unknown: ignore houses, the Ascendant and the MC, and treat the Moon as approximate.',
		/** Empty in English: the prompt already is in English. Other languages ask for an answer in their language. */
		answerIn: ''
	},
	topics: {
		personality: 'Personality',
		love: 'Love & relationships',
		work: 'Work & purpose',
		year: 'The year ahead'
	},
	signs: [
		'Aries',
		'Taurus',
		'Gemini',
		'Cancer',
		'Leo',
		'Virgo',
		'Libra',
		'Scorpio',
		'Sagittarius',
		'Capricorn',
		'Aquarius',
		'Pisces'
	],
	bodies: {
		sun: 'Sun',
		moon: 'Moon',
		mercury: 'Mercury',
		venus: 'Venus',
		mars: 'Mars',
		jupiter: 'Jupiter',
		saturn: 'Saturn',
		uranus: 'Uranus',
		neptune: 'Neptune',
		pluto: 'Pluto',
		node: 'Node',
		lilith: 'Lilith',
		chiron: 'Chiron',
		ceres: 'Ceres',
		pallas: 'Pallas',
		juno: 'Juno',
		vesta: 'Vesta',
		fortune: 'Fortune',
		vertex: 'Vertex',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: {
		conjunction: 'conjunction',
		sextile: 'sextile',
		square: 'square',
		trine: 'trine',
		opposition: 'opposition'
	},
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: 'Compare two birth charts side by side. See what the planets suggest about how you communicate in love, friendship or work.',
			title: 'Synastry calculator: free compatibility chart | NatalView',
			description:
				'Use the free birth chart compatibility calculator to compare two charts. Explore the aspects between them and read your synastry interpretation.'
		},
		add: 'Compatibility: add a second person',
		firstPerson: 'First person',
		samePerson: 'These birth details match the first person. Choose someone else.',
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
			`${aLabel === null ? 'your' : `${aLabel}’s`} ${aBody} ${aspect === 'opposition' ? 'opposite' : aspect === 'conjunction' ? 'conjunct' : aspect} ${bLabel === null ? 'your' : `${bLabel}’s`} ${bBody}`,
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
		local: 'This list is saved only in this browser.',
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
			social: 'Find the Moon’s nakshatra at your birth and see which planet rules your current dasha in your free Vedic chart.',
			title: 'Vedic birth chart calculator, free (Jyotish) | NatalView',
			description:
				'Free Vedic birth chart calculator (Jyotish), no signup. See your square chart, nakshatras and current period (dasha), with a reading in plain words.'
		},
		/** The heading: the first line, then the highlighted phrase under it. */
		titleBefore: 'Your chart,',
		titleAccent: 'the Vedic way.',
		lede: 'A free Vedic birth chart calculator (Jyotish): the sidereal zodiac, the square chart, nakshatras and the periods of your life.',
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
			sun: 'Surya',
			moon: 'Chandra',
			mars: 'Mangala',
			mercury: 'Budha',
			jupiter: 'Guru',
			venus: 'Shukra',
			saturn: 'Shani',
			rahu: 'Rahu',
			ketu: 'Ketu'
		},
		/** Two-letter labels in the square chart; unique within a language. */
		abbr: {
			lagna: 'As',
			sun: 'Su',
			moon: 'Mo',
			mars: 'Ma',
			mercury: 'Me',
			jupiter: 'Ju',
			venus: 'Ve',
			saturn: 'Sa',
			rahu: 'Ra',
			ketu: 'Ke'
		},
		/** The 27 nakshatras in order from 0° sidereal Aries, in this language's usual spelling. */
		nakshatras: [
			'Ashwini',
			'Bharani',
			'Krittika',
			'Rohini',
			'Mrigashira',
			'Ardra',
			'Punarvasu',
			'Pushya',
			'Ashlesha',
			'Magha',
			'Purva Phalguni',
			'Uttara Phalguni',
			'Hasta',
			'Chitra',
			'Swati',
			'Vishakha',
			'Anuradha',
			'Jyeshtha',
			'Mula',
			'Purva Ashadha',
			'Uttara Ashadha',
			'Shravana',
			'Dhanishta',
			'Shatabhisha',
			'Purva Bhadrapada',
			'Uttara Bhadrapada',
			'Revati'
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
			noDasha:
				'The periods and the navamsa need the birth time: one hour changes the dates by months. Add your birth time to see them.'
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
			unknownTime:
				'Birth time is unknown: there is no Lagna and there are no periods. Houses, if given, count from the Moon.'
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
			sun: 'your Sun',
			moon: 'your Moon',
			mercury: 'your Mercury',
			venus: 'your Venus',
			mars: 'your Mars',
			jupiter: 'your Jupiter',
			saturn: 'your Saturn',
			asc: 'your Ascendant',
			mc: 'your Midheaven'
		},
		/** What each slow planet brings. */
		theme: {
			jupiter: 'growth and luck',
			saturn: 'tests and structure',
			uranus: 'sudden change',
			neptune: 'dreams and fog',
			pluto: 'deep change'
		},
		/** The part of life each natal point stands for, as `meaning` needs it. */
		area: {
			sun: 'who you are',
			moon: 'your feelings',
			mercury: 'how you think and talk',
			venus: 'love and money',
			mars: 'drive and anger',
			jupiter: 'your hopes and beliefs',
			saturn: 'your duties',
			asc: 'how you come across',
			mc: 'career and reputation'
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
			social: 'Which planetary lines run near your city? Explore your astrocartography map and compare places to live, work or visit.',
			title: 'Astrocartography calculator: free map and lines | NatalView',
			description:
				'Free astrocartography calculator, no signup. See your planets’ lines on the world map, the cities that suit you best and which lines run near any city.'
		},
		/** The heading: the first line, then the highlighted phrase under it. */
		titleBefore: 'Your planets,',
		titleAccent: 'on the world map.',
		lede: 'A free astrocartography calculator: find the cities that suit you best for love, career, home and more, near your planets’ lines.',
		/** Under the form: why the time matters here. */
		timeNote: 'The map needs your birth time: every 4 minutes of error move the lines about 100 km.',
		/** When the birth time is unknown. */
		needTime:
			'The map needs a birth time. The Earth turns one degree every four minutes, so without one the lines could run anywhere. Add the time, even a rough one, or see your chart without it.',
		seeChart: 'See my chart without a time',
		/** The form's button on this page. */
		showMap: 'Show my best cities',
		/** The four kinds of line, as words and as the short labels on the map. */
		kinds: { asc: 'rising', dsc: 'setting', mc: 'on the MC', ic: 'on the IC' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		/** A line's name: "Venus rising". */
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: 'Best overall',
			love: 'Love',
			career: 'Career',
			home: 'Home & calm',
			luck: 'Luck & growth',
			creative: 'Creativity'
		},
		themesLabel: 'What the places are for',
		map: {
			label: 'World map with your planetary lines and the places that suit you',
			zoomIn: 'Zoom in',
			zoomOut: 'Zoom out',
			/** The small i in the corner: who made the map's data. */
			credit: 'Map data',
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
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, ${cityDistance(km, side)}`,
			/** A line right through the city. */
			through: (line: string) => `${line}, right through the city`,
			/** Hard lines near the city too, with what they bring. */
			also: (list: string) => `Also near: ${list}.`
		},
		city: {
			label: 'Check a city',
			placeholder: 'City, e.g. Lisbon',
			near: 'Lines near here',
			none: 'No lines within 700 km of here.',
			/** One line near the city: "180 km west". */
			distance: cityDistance,
			strong: 'strong here',
			felt: 'felt here',
			/** The chart's angles as they would be in that city (the relocated chart). */
			angles: (rising: string, mc: string) => `Here your Rising would be ${rising} and your Midheaven ${mc}.`
		},
		/** Download and Share. */
		download: {
			text: 'Places as text',
			imageSub: 'PNG · the map and your places',
			textSub: '.txt · your places for every theme'
		},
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
			privacy: {
				claude: 'Your chart (planet positions, never your name or birth details) and the city name, country when available and nearby lines are sent to Claude to write the reading. NatalView does not store this data.',
				deepseek:
					'Your chart (planet positions, never your name or birth details) and the city name, country when available and nearby lines are sent to DeepSeek to write the reading. DeepSeek may process this data in China. NatalView does not store it.'
			}
		},
		pair: {
			show: 'Show places for you two',
			title: 'Places for you two',
			sub: 'Countries ranked by their best city for both of you: near lines of each.',
			back: 'Back to my map'
		},
		reflect:
			'For self-reflection: the lines describe tendencies astrologers see in places, not advice to move or travel.'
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
					'At the minute you were born, each planet was **rising** in some places on Earth and **setting** in others. Along one meridian it was at the **Midheaven (MC)**, the highest point of its daily path. Along the opposite meridian, on the other side of the globe, it was at the **Imum Coeli (IC)**, the lowest point of that path. Joining those places gives four lines per planet.',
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
			{
				q: 'Is NatalView free?',
				a: 'Yes. The chart, the full table of positions and the reading on this page are free, and there is nothing to sign up for.'
			},
			{
				q: 'Do I need my exact birth time?',
				a: 'For the rising sign and the houses, yes: the rising sign changes about every two hours. Without a time you still get every planet in its sign; just tick the box for an unknown birth time.'
			},
			{
				q: 'Which zodiac and house system does it use?',
				a: 'The tropical zodiac and Placidus houses, as most Western astrologers use. Under Settings you can switch to the sidereal zodiac or to another house system, such as Whole Sign, Koch or Equal.'
			},
			{
				q: 'How accurate is the chart?',
				a: 'We use Sizuste Ephemeris for planetary positions and houses. We account for your birth time and location, including the time zone and daylight saving rules in effect that day.'
			},
			{
				q: 'Is my birth data stored?',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: 'How does compatibility work here?',
				a: 'Both birth charts are calculated and laid side by side. The aspects between one person’s planets and the other’s show where you flow easily and where you rub, the way astrologers read synastry.'
			},
			{
				q: 'Do we both need exact birth times?',
				a: 'It helps but is not required. Without a time the rising sign and houses are left out for that person, while the planets still compare.'
			},
			{
				q: 'Is it free?',
				a: 'Yes. Both charts, the table of aspects between them and the reading on this page are free, with no signup.'
			},
			{
				q: 'Is anything stored?',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: 'Which one is right?',
				a: 'Both, for what they measure. The Western zodiac follows the seasons, the Vedic one follows the stars. Western astrology reads the first, Jyotish has always read the second.'
			},
			{
				q: 'Do I need my birth time?',
				a: 'For the rising sign, the navamsa and the dasha periods, yes. The rising sign changes about every two hours. Without a time, if a planet changes sign that day, we show the signs it could be in. Without a birth time, we count houses from the Moon’s sign (Chandra lagna), but only if the Moon stays in one sign all day.'
			},
			{
				q: 'Why does my Sun move but not my rising?',
				a: 'Each point moves only if it sits in the first 24° of its Western sign. Your points sit at different degrees, so they can land differently.'
			},
			{
				q: 'Is anything stored?',
				a: chartPrivacy
			},
			{
				q: 'Which ayanamsa and houses does it use?',
				a: 'The Lahiri ayanamsa, the one most used in India, and whole-sign houses, as in classical Jyotish.'
			},
			{
				q: 'What are the periods (dashas)?',
				a: 'The Vimshottari dasha system divides a life into periods, each ruled by a planet. The page shows the period you are in now, its sub-period and when that sub-period ends.'
			}
		],
		astro: [
			{
				q: 'What is astrocartography?',
				a: 'A world map of your birth chart. Its lines show where each planet was rising, setting, at the Midheaven (MC) or at the Imum Coeli (IC) at the minute you were born. The MC and IC lines of a planet run along opposite meridians. Astrologers use the map to think about places to live, work or travel.'
			},
			{
				q: 'Do I need my exact birth time?',
				a: 'Yes. The Earth turns one degree every four minutes, so 4 minutes of error move every line about 100 km at the equator. Without a time there is no map.'
			},
			{
				q: 'How close to a line counts?',
				a: 'Within about 300 km a line is usually read as strong, and up to about 700 km as still felt. Beyond that it is not listed for a city.'
			},
			{
				q: 'Should I move because of a line?',
				a: 'No. The lines describe tendencies astrologers see in places, for self-reflection. A move depends on far more than a map.'
			},
			{
				q: 'Is anything sent anywhere?',
				a: 'We use Claude where it’s available and DeepSeek elsewhere. We draw the map in your browser. If you request a city reading, we send the AI provider the selected city and its country when available, nearby lines and calculated planetary positions without your name or birth details. Anyone with a shared map link can see the birth details it contains.'
			}
		]
	}
};

export default en;
