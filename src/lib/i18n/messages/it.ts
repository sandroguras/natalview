import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered',
	'share.formatTall',
	'bodies.lilith',
	'table.inSign',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.cardinal',
	'footer.source',
	'vedic.d9', 'vedic.table.nakshatra', 'vedic.table.pada',
	'account.email', 'account.privacy', 'footer.privacy'
];

/** «a» before a word, «ad» before one starting with a: «fino ad agosto», «a marzo». */
const ad = (next: string) => (/^a/i.test(next) ? 'ad' : 'a');
/** The article before a day number, elided before 1, 8 and 11: «il 3 marzo», «l’1 marzo», «l’8 marzo», «l’11 marzo». */
const il = (day: string) => (/^(1|8|11)(?!\d)/.test(day) ? 'l’' : 'il ');
const del = (day: string) => (/^(1|8|11)(?!\d)/.test(day) ? 'dell’' : 'del ');

const it: Messages = {
	head: {
		title: 'NatalView: il tuo tema natale esatto, gratis e pensato per l’IA',
		description: 'Il tuo tema natale esatto, gratis e senza registrazione. Accedi per una lettura o per scaricare il tema per la tua IA.'
	},
	hero: {
		titleBefore: 'Il cielo',
		titleAccent: 'nell’istante',
		titleAfter: 'del tuo arrivo.',
		lede: 'Il tuo tema esatto, gratis. Accedi per una lettura proprio qui, o ottieni il testo per la tua IA.',
		pairTitleBefore: 'Due cieli,',
		pairTitleAccent: 'fianco a fianco.',
		pairLede: 'Tu e una persona a cui tieni: scopri dove si incontrano i vostri temi.'
	},
	home: {
		tabsLabel: 'Tema natale, compatibilità o tema vedico',
		single: 'Natale',
		pair: 'Coppia',
		vedic: 'Vedico',
		singleFull: 'Tema natale',
		pairFull: 'Compatibilità',
		vedicFull: 'Tema vedico (Jyotish)'
	},
	header: {
		tagline: 'Tema gratis. Open source.',
		themeToggle: 'Passa alla modalità chiara o scura',
		light: 'Chiaro',
		dark: 'Scuro',
		language: 'Lingua'
	},
	form: {
		date: 'Data',
		dateFormatHint: 'GG.MM.AAAA',
		datePlaceholder: 'GG.MM.AAAA',
		noSuchDate: 'Questa data non esiste',
		badDay: 'Giorno: da 01 a 31',
		badMonth: 'Mese: da 01 a 12',
		calendar: 'Scegli la data dal calendario',
		calendarTitle: 'Scegli dal calendario',
		time: 'Ora',
		unknownTime: 'Non conosco l’ora di nascita',
		future: 'Questa data è nel futuro. Inserisci una data di nascita fino a oggi.',
		tooEarly: 'Calcoliamo temi per le nascite dal 1900 in poi.',
		offsetLabel: 'Differenza da UTC',
		offsetSave: 'salva',
		offsetCancel: 'annulla',
		offsetEdit: 'modifica',
		offsetReset: 'ripristina',
		offsetFormatError: 'Usa un formato come +04:00 o -05:30.',
		offsetSetByYou: 'impostato da te',
		offsetLmt: 'tempo medio locale',
		offsetDst: 'ora legale',
		pre1970: 'Controlla la differenza da UTC per le nascite prima del 1970',
		lmtNote: 'Prima dei fusi orari, gli orologi seguivano il sole. Per questo luogo usiamo il tempo medio locale.',
		limitedTesting: 'Per l’anno indicato abbiamo fatto pochi test. Le posizioni dovrebbero comunque essere precise.',
		overlap: (tz: string) => `In ${tz} quest’ora si è ripetuta, perché gli orologi sono stati spostati indietro. Quale delle due?`,
		overlapFirst: (offset: string) => `La prima (${offset})`,
		overlapSecond: (offset: string) => `La seconda (${offset})`,
		gap: 'Qui gli orologi sono stati spostati avanti, quindi quest’ora non è mai esistita.',
		gapUse: (time: string) => `Usa ${time}`,
		outOfRange: 'Possiamo calcolare nascite tra il 1800 e il 2399.',
		settings: 'Impostazioni',
		zodiac: 'Zodiaco',
		tropical: 'Tropicale',
		sidereal: 'Siderale (Lahiri)',
		houses: 'Case',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Segni interi', koch: 'Koch', equal: 'Uguali',
			porphyry: 'Porfirio', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Nodo lunare',
		meanNode: 'Nodo medio',
		trueNode: 'Nodo vero',
		cast: 'Calcola il mio tema',
		privacy: 'Calcolato nel tuo browser. Viene salvato solo se accedi e lo salvi.'
	},
	place: {
		label: 'Luogo di nascita',
		placeholder: 'Città, es. Napoli o Milano',
		formerly: (name: string) => `già ${name}`,
		also: (name: string) => `anche ${name}`,
		noMatch: 'Nessun risultato. Prova un’altra grafia o inserisci le coordinate.',
		useCoordinates: 'Inserisci invece le coordinate',
		useCity: 'Cerca invece per città',
		latitude: 'Latitudine',
		latitudePlaceholder: 'Latitudine, es. 38.72',
		longitude: 'Longitudine',
		longitudePlaceholder: 'Longitudine, es. -9.14',
		timeZone: 'Fuso orario',
		useThese: 'Usa queste',
		loadError: 'Impossibile caricare i luoghi. Controlla la connessione o inserisci le coordinate.',
		rangeError: 'La latitudine deve essere tra −90 e 90, la longitudine tra −180 e 180.'
	},
	blocker: {
		date: 'Inserisci la tua data di nascita.',
		time: 'Inserisci l’ora di nascita oppure spunta «Non conosco l’ora di nascita».',
		place: 'Scegli il tuo luogo di nascita tra i suggerimenti.'
	},
	errors: {
		engine: 'Il motore di calcolo non si è caricato. Ricarica la pagina.',
		linkPlace: 'Non siamo riusciti a trovare il luogo da questo link. Inserisci i dati qui sotto.',
		timeZone: 'Non siamo riusciti a determinare il fuso orario di questo luogo. Prova a inserire a mano la differenza da UTC.',
		calculation: 'Qualcosa è andato storto nel calcolo di questo tema. Riprova.'
	},
	result: {
		sun: 'Sole',
		moon: 'Luna',
		rising: 'Ascendente',
		sharedChart: 'Tema condiviso',
		mismatch: 'Qualcosa non torna in questo calcolo',
		polarHouses: 'Il sistema Placidus non è definito così lontano dall’equatore, quindi mostriamo le case Porfirio.',
		unknownTime: 'Ora di nascita sconosciuta: la Luna può discostarsi fino a 7°, e le case e l’Ascendente sono nascosti.',
		readingFocus: 'Argomento della lettura',
		imageError: 'Impossibile creare l’immagine. Prova invece il file di testo.'
	},
	buttons: {
		download: 'Scarica',
		preparingImage: 'Preparo l’immagine…',
		share: 'Condividi',
		copyLink: 'Copia link',
		copied: 'Copiato',
		deep: 'Lettura approfondita e anno a venire',
		makeOwn: 'Crea il tuo tema',
		editDetails: 'Modifica dati',
		gotIt: 'Ho capito'
	},
	download: {
		image: 'Immagine',
		imageSub: 'PNG · ruota e tabella',
		text: 'Testo per l’IA',
		textSub: '.txt · tema e prompt'
	},
	share: {
		on: (network: string) => `Condividi su ${network}`,
		moreApps: 'Altre app',
		privacy: 'Chiunque abbia il link vede questi dati di nascita.',
		saved: 'Immagine salvata',
		savedDrop: 'Immagine salvata. Trascinala nel post',
		pasteNote: (keys: string) => `Immagine copiata. Premi ${keys} nel post`,
		sheetHint: 'Si apre il menu di condivisione del telefono: scegli lì l’app',
		desktopHint: (keys: string) => `L’immagine è stata copiata: premi ${keys} nel post`,
		formatLabel: 'Formato immagine',
		formatTall: 'Standard',
		formatInstagram: '4:5 per Instagram',
		downloadImage: 'Scarica l’immagine',
		nativeTitle: 'Il mio tema natale',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'In incognito',
		incognitoHint: 'Senza link, data, ora e luogo di nascita',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Modalità in incognito attiva'
	},
	deep: {
		title: 'Lettura approfondita',
		body: 'In arrivo. Stiamo verificando se interessa. Non ti è stato addebitato nulla.',
		hint: 'Nel frattempo, «Ottieni la tua lettura» scrive per te una lettura proprio qui.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Ottieni la tua lettura',
		open: 'Apri la tua lettura',
		getPair: 'Ottieni la lettura di compatibilità',
		openPair: 'Apri la lettura di compatibilità',
		sub: (topic: string) => `scritta qui, solo per te: ${topic}`,
		privacy: 'Il tuo tema natale (le posizioni dei pianeti, mai il tuo nome) viene inviato a Claude di Anthropic per scrivere la lettura. Non viene usato per l’addestramento e non conserviamo né il tema né la lettura.',
		title: (topic: string) => `La tua lettura · ${topic}`,
		titlePair: (topic: string) => `La vostra compatibilità · ${topic}`,
		close: 'Chiudi',
		notice: 'Non conserviamo la tua lettura. Se lasci o ricarichi la pagina, sparisce: salvala prima di andare.',
		writing: 'Stiamo scrivendo la tua lettura…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Guardiamo il Sole, la Luna e i pianeti…', 'Leggiamo gli aspetti tra i pianeti…', 'Vediamo come i pianeti si sostengono a vicenda…', 'Notiamo dove tirano in direzioni opposte…', 'Cerchiamo i temi più forti…'],
		strengths: 'Punti di forza',
		watchOut: 'A cosa fare attenzione',
		summary: 'In un paragrafo',
		disclaimer: 'Un tema natale è un linguaggio simbolico per riflettere, non un destino già scritto.',
		keep: 'Questa lettura non viene salvata da nessuna parte. Conservala:',
		copy: 'Copia il testo',
		copied: 'Copiato',
		save: 'Salva come .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copia',
		saveShort: 'Salva',
		more: 'Leggi un altro lato del tuo tema',
		morePair: 'Un altro lato di voi due',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Se questa lettura ti è stata utile:',
		busy: 'Per ora hai ricevuto parecchie letture. Torna un po’ più tardi.',
		unavailable: 'Le letture sono in pausa in questo momento. Riprova più tardi.',
		stopped: 'La lettura si è interrotta prima del tempo.',
		retry: 'Riprova',
		/** Under a short reading's summary, over the plan offer. */
		shortNote: 'Questa era la lettura breve. Il piano ha quella completa.',
		/** The day's readings are used up: on the free account, and on the plan. */
		limitFree: '3 letture brevi al giorno. Domani ce ne sono altre, o tutte con il piano.',
		limitPlan: '30 letture al giorno. Domani ce ne sono altre.',
		orb: (orb: string) => `orbe ${orb}`,
		house: (n: number) => `casa ${n}`
	},
	headings: {
		chartData: 'Dati del tema',
		toTable: 'Vai alla tabella dei dati del tema'
	},
	table: {
		calculating: 'calcolo in corso…',
		retrograde: 'retrogrado',
		counts: (points: number, aspects: number) =>
			`${points} ${points === 1 ? 'punto' : 'punti'} · ${aspects} ${aspects === 1 ? 'aspetto' : 'aspetti'}`,
		hint: 'Tocca il nome di un pianeta o un aspetto per leggerne il significato in breve.',
		inSign: (body: string, sign: string) => `${body} in ${sign}`,
		house: (n: number) => `Casa ${n}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orbe ${orb}°, ${applying ? 'in applicazione' : 'in separazione'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elementi e modalità',
		elements: { fire: 'FUO', air: 'ARIA', earth: 'TER', water: 'ACQ' },
		modes: { cardinal: 'CAR', fixed: 'FIS', mutable: 'MOB' }
	},
	wheel: {
		label: 'Ruota del tema natale',
		skipLabel: 'Ruota del tema natale. Premi per saltare l’animazione.'
	},
	image: {
		title: 'Tema natale',
		chartData: 'Dati del tema',
		timeUnknown: 'ora sconosciuta',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Generato su',
		footer: 'Calcolato con Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Open source (AGPL-3.0)',
		engine: 'Calcolato con Swiss Ephemeris',
		places: 'Luoghi: GeoNames (CC BY 4.0)',
		purpose: 'Per svago e riflessione personale',
		privacy: 'Privacy',
		/** The link to the terms page. */
		terms: 'Termini'
	},
	ai: {
		intro: [
			'Sei un astrologo attento ed esperto. Leggi il tema natale qui sotto e',
			'spiegalo con un linguaggio semplice e caloroso a chi non sa nulla di astrologia.'
		],
		focus: (topic: string) => `Argomento principale: ${topic}.`,
		guidelinesTitle: 'Linee guida:',
		guidelines: [
			'- Tratta l’astrologia come uno strumento di riflessione su di sé, non come una previsione del destino.',
			'- Nessun consiglio medico, legale o finanziario. Nessuna previsione di morte, malattia o disgrazia.',
			'- Parti dal quadro generale (Sole, Luna, Ascendente), poi passa ai temi più forti.',
			'- Indica le posizioni precise su cui basi ogni punto.',
			'- Concludi invitandomi a farti altre domande.'
		],
		unknownTime: 'L’ora di nascita è sconosciuta: ignora le case, l’Ascendente e il MC.',
		answerIn: 'Rispondi in italiano.'
	},
	topics: {
		personality: 'Personalità',
		love: 'Amore e relazioni',
		work: 'Lavoro e vocazione',
		year: 'L’anno a venire'
	},
	signs: ['Ariete', 'Toro', 'Gemelli', 'Cancro', 'Leone', 'Vergine', 'Bilancia', 'Scorpione', 'Sagittario', 'Capricorno', 'Acquario', 'Pesci'],
	bodies: {
		sun: 'Sole', moon: 'Luna', mercury: 'Mercurio', venus: 'Venere', mars: 'Marte', jupiter: 'Giove', saturn: 'Saturno',
		uranus: 'Urano', neptune: 'Nettuno', pluto: 'Plutone', node: 'Nodo', lilith: 'Lilith', chiron: 'Chirone',
		fortune: 'Fortuna', vertex: 'Vertice', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'congiunzione', sextile: 'sestile', square: 'quadratura', trine: 'trigono', opposition: 'opposizione' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Compatibilità per data di nascita: sinastria di coppia gratis | NatalView',
			description: 'Confronta due temi natali gratis e senza registrazione: le due ruote fianco a fianco e gli aspetti tra voi.'
		},
		add: 'Compatibilità: aggiungi una seconda persona',
		firstPerson: 'Prima persona',
		secondTitle: 'Seconda persona',
		next: 'Avanti: seconda persona',
		edit: 'Modifica',
		secondLocal: 'Il suo tema viene calcolato nel tuo browser. Viene salvato solo se accedi e lo salvi.',
		sameSettings: (s: string) => `Stesse impostazioni del primo tema: ${s}`,
		show: 'Mostra la compatibilità',
		cancel: 'Annulla',
		blocker: {
			date: 'Inserisci la data di nascita della seconda persona.',
			time: 'Inserisci l’ora di nascita della seconda persona oppure spunta «Non conosco l’ora di nascita».',
			place: 'Scegli il luogo di nascita della seconda persona tra i suggerimenti.'
		},
		and: (a: string, b: string) => `${a} e ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Compatibilità condivisa',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${total === 1 ? 'aspetto' : 'aspetti'} tra i vostri temi: ${harmonious} ${harmonious === 1 ? 'armonico' : 'armonici'}, ${tense} ${tense === 1 ? 'teso' : 'tesi'}, ${conjunctions} ${conjunctions === 1 ? 'congiunzione' : 'congiunzioni'}.`,
		closest: (list: string) => `I più stretti: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} di ${aLabel} in ${aspect} con ${bBody} di ${bLabel}`,
		noContacts: 'Nessun aspetto tra questi temi entro gli orbi.',
		unknownTime: (label: string) =>
			`${label}: l’ora di nascita è sconosciuta, quindi la Luna è approssimativa e l’Ascendente e le case sono omessi.`,
		timeUnknownCell: 'ora sconosciuta',
		change: 'Cambia la seconda persona',
		back: 'Torna a un solo tema',
		privacy: 'Questo link contiene i dati di nascita di due persone.',
		crossTitle: 'Aspetti tra i temi',
		crossCount: (n: number) => `${n} ${n === 1 ? 'aspetto' : 'aspetti'}`,
		aspect: 'Aspetto',
		orb: 'Orbe',
		chartDataOf: (label: string) => `Dati del tema · ${label}`,
		linkPartial: 'Non siamo riusciti ad aprire il secondo tema da questo link.',
		imageTitle: 'Compatibilità',
		nativeTitle: 'La nostra compatibilità'
	},
	pairTopics: {
		love: 'Amore e romanticismo',
		friendship: 'Amicizia',
		work: 'Lavorare insieme'
	},
	aiPair: {
		intro: [
			'Sei un astrologo attento ed esperto.',
			'Qui sotto ci sono due temi natali, Person A e Person B, e gli aspetti tra di essi. Spiega con un linguaggio semplice e caloroso come queste due persone si incastrano.'
		],
		focus: (topic: string) => `Argomento principale: ${topic}.`,
		guidelinesTitle: 'Linee guida:',
		guidelines: [
			'- Tratta l’astrologia come uno strumento di riflessione, non come un destino. Non dire mai che una relazione è condannata o predestinata.',
			'- Nessun consiglio medico, legale o finanziario.',
			'- Parti dal quadro generale di entrambi (Sole, Luna, Ascendente), poi passa agli aspetti più forti tra i due temi.',
			'- Indica i contatti precisi su cui basi ogni punto.',
			'- Descrivi sia i punti di forza sia gli attriti, e come lavorare sugli attriti.',
			'- Concludi invitando a fare altre domande.'
		],
		unknownTime: (who: string) =>
			`L’ora di nascita di ${who} è sconosciuta: ignora le case, l’Ascendente e il MC di ${who} e considera la Luna di ${who} approssimativa.`
	},
	people: {
		title: 'Le mie persone',
		header: 'Persone',
		edit: 'Modifica',
		done: 'Fatto',
		close: 'Chiudi',
		save: 'Salva tra le mie persone',
		saveAs: 'Salva come',
		defaultMe: 'Io',
		you: 'Tu',
		thisIsMe: 'Sono io',
		notMe: 'Non sono io',
		meTag: 'io',
		local: 'Salvato nel tuo account, cifrato.',
		cancel: 'Annulla',
		saveButton: 'Salva',
		savedAs: (name: string) => `Salvato come ${name}`,
		getReading: (name: string) => `Ottieni la lettura di ${name}`,
		openReading: (name: string) => `Apri la lettura di ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Lettura di ${name} · ${topic}`,
		rename: 'Rinomina',
		forget: 'Dimentica',
		forgetAsk: (name: string) => `Dimenticare ${name}?`,
		forgetAll: 'Dimentica tutti',
		forgetAllAsk: 'Dimenticare tutte le mie persone?',
		storage: 'Salvate nel tuo account, cifrate, su ogni dispositivo in cui accedi.',
		failed: 'Impossibile salvare. Controlla la connessione e riprova.',
		orSomeoneNew: 'o una persona nuova',
		newChart: 'Nuovo tema',
		timeUnknown: 'ora sconosciuta'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Accedi',
		title: 'Accedi a NatalView',
		lede: 'I tuoi temi su ogni dispositivo. Gratis, senza password.',
		email: 'Email',
		sendCode: 'Mandami un codice',
		/** Between the email button and Google. */
		or: 'oppure',
		google: 'Continua con Google',
		codeTitle: 'Controlla la tua email',
		codeSent: (email: string) => `Abbiamo inviato un codice di 6 cifre a ${email}.`,
		code: 'Codice',
		/** The button under the code field. */
		verify: 'Accedi',
		resend: 'Invia un nuovo codice',
		resendIn: (s: number) => `Nuovo codice tra ${s} s`,
		otherEmail: 'Usa un’altra email',
		errors: {
			email: 'Non sembra un indirizzo email.',
			code: 'Il codice non corrisponde. Riprova.',
			expired: 'Il codice è scaduto. Chiedine uno nuovo.',
			unavailable: 'L’accesso via email non è disponibile in questo momento.',
			network: 'Nessuna connessione. Riprova.',
			'too-many': 'Troppi tentativi. Aspetta un minuto e chiedi un nuovo codice.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: 'Prima volta qui? Gli stessi passaggi creano il tuo account gratuito. I tuoi temi sono salvati cifrati.',
		privacy: 'Privacy',
		signedInAs: (email: string) => `Accesso effettuato come ${email}`,
		signOut: 'Esci',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Accedi per avere questi temi su ogni dispositivo.',
		deleteAccount: 'Elimina account',
		deleteAsk: 'Eliminare il tuo account e tutti i temi salvati? Non si può annullare.',
		deleteConfirm: 'Elimina',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'Per sicurezza, accedi di nuovo, poi elimina l’account.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Accedi per salvare i temi tra le mie persone.',
		/** The sign-in sheet's first line when a reading, or the text for AI, needs an account. */
		readNeedsAccount: 'Accedi per leggere il tuo tema. È gratis.',
		readPlanNeedsAccount: 'Prima accedi. Le letture di coppia, del cielo e del tema vedico fanno parte del piano mensile.',
		textNeedsAccount: 'Accedi per scaricare il testo per l’IA. È gratis.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'Impossibile caricare i tuoi temi. Controlla la connessione e ricarica la pagina.',
		signOutFailed: 'Impossibile uscire. Controlla la connessione e riprova.',
		empty: 'Non hai ancora salvato nessuno. Crea un tema e salvalo qui.',
		/** The monthly plan: the offer card, the account line in My people, and the notice after paying. */
		plan: {
			title: 'Ogni lettura, per intero',
			/** The price keeps its figure; the words around it are the language's. */
			price: '$4.99 al mese',
			line1: 'Ogni lettura completa: il tuo tema per argomenti, una coppia, il cielo di qualsiasi giorno, il tema vedico',
			line2: 'Fino a 30 letture al giorno',
			line3: 'Disdici quando vuoi',
			reasonPlan: 'La lettura completa fa parte del piano mensile.',
			reasonLimit: 'Le letture di oggi sono finite. Il piano ne dà fino a 30 al giorno.',
			get: 'Scegli il piano',
			fine: 'Pagamento con Stripe tramite Link. Al pagamento possono essere aggiunte le tasse.',
			terms: 'Termini',
			unavailable: 'I pagamenti non sono disponibili ora. Riprova più tardi.',
			failed: 'Impossibile avviare il pagamento. Controlla la connessione e riprova.',
			free: 'Account gratuito',
			getMonthly: 'Scegli il piano mensile',
			/** `renews 17 Dec 2026` in My people. */
			renews: (date: string) => `Piano mensile · si rinnova ${date}`,
			/** `ends 17 Dec 2026` in My people. */
			ends: (date: string) => `Piano mensile · fino al ${date}`,
			manage: 'Gestisci',
			on: 'Il tuo piano mensile è attivo.',
			dismiss: 'Chiudi'
		}
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Astrologia vedica (Jyotish): tema natale gratis con nakshatra e dasha | NatalView',
			description: 'Il tuo tema natale vedico, gratis e senza registrazione: la carta quadrata, i nakshatra e il tuo periodo attuale.'
		},
		titleBefore: 'Il tuo tema,',
		titleAccent: 'alla maniera vedica.',
		lede: 'Jyotish, detta anche astrologia vedica: lo zodiaco siderale, la carta quadrata, i nakshatra e i periodi della tua vita.',
		style: { label: 'Stile della carta', north: 'Nord indiano', south: 'Sud indiano' },
		d1: 'Tema natale',
		d9: 'Navamsa (D9)',
		d9Note: 'La carta della nona parte, letta accanto al tema natale per il lato interiore di ogni pianeta.',
		table: {
			graha: 'Pianeta',
			sign: 'Segno',
			degree: 'Grado',
			house: 'Casa',
			nakshatra: 'Nakshatra',
			approx: 'circa',
			pada: (n: number) => `pada ${n}`,
			or: (a: string, b: string) => `${a} o ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'ascendente',
		sanskrit: { sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu' },
		abbr: { lagna: 'As', sun: 'So', moon: 'Lu', mars: 'Ma', mercury: 'Me', jupiter: 'Gi', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
		nakshatras: [
			'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
			'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
		],
		period: {
			now: 'Il tuo periodo attuale',
			terms: 'periodo = mahadasha, sottoperiodo = antardasha',
			timeline: 'I periodi della tua vita',
			current: 'ora',
			subPeriods: 'Sottoperiodi',
			none: 'Nessun periodo in corso: il ciclo di 120 anni contato da questa nascita è terminato.',
			line: (maha: string, antar: string) => `Periodo: ${maha}, sottoperiodo: ${antar}`,
			until: (name: string, date: string) => `${name} fino ${ad(date)} ${date}`
		},
		unknown: {
			chandra: 'Le case partono dal segno della Luna (Chandra lagna), perché l’ora di nascita è sconosciuta.',
			noHouses: 'In questo giorno la Luna cambia segno, quindi senza l’ora di nascita il tema non ha case.',
			southOnly: 'Mostrata in stile sud indiano: quello nord indiano ha bisogno di una prima casa.',
			noDasha: 'I periodi e la navamsa richiedono l’ora di nascita: un’ora sposta le date di mesi. Aggiungi l’ora di nascita per vederli.'
		},
		skipLabel: 'Tema vedico. Premi per saltare l’animazione.',
		sharedChart: 'Un tema vedico condiviso da qualcuno',
		basis: {
			aspects: (a: string, b: string) => `Aspetto: ${a} su ${b}`,
			period: (maha: string, antar: string) => `Periodo ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · carta quadrata e tabella', textSub: '.txt · tema, periodi e prompt' },
		share: { nativeTitle: 'Il mio tema vedico' },
		image: { title: 'Tema vedico' },
		ai: {
			intro: [
				'Sei un astrologo vedico attento ed esperto. Leggi il tema vedico (Jyotish) qui sotto e',
				'spiegalo con un linguaggio semplice e caloroso a chi non sa nulla di astrologia.'
			],
			guidelines: [
				'- Tratta l’astrologia come uno strumento di riflessione su di sé, non come una previsione del destino.',
				'- Nessun consiglio medico, legale o finanziario. Nessuna previsione di morte, malattia o disgrazia.',
				'- Parti dal quadro generale (Lagna, segno della Luna, nakshatra della Luna), poi passa ai temi più forti e al periodo attuale.',
				'- Indica le posizioni precise su cui basi ogni punto.',
				'- Concludi invitandomi a farti altre domande.'
			],
			unknownTime: 'L’ora di nascita è sconosciuta: non ci sono Lagna né periodi. Le case, se indicate, si contano dalla Luna.'
		}
	},
	sky: {
		birthChart: 'Tema natale',
		withSky: 'Con il cielo di oggi',
		date: 'Data',
		prevDay: 'Giorno precedente',
		nextDay: 'Giorno successivo',
		play: 'Riproduci',
		pause: 'Pausa',
		today: 'Oggi',
		yourSky: 'Il tuo cielo',
		strongest: 'I più forti in questo giorno',
		quiet: 'Nessun grande transito in questo giorno. Un periodo tranquillo.',
		next12: 'I prossimi 12 mesi',
		moon: (sign: string) => `Luna in ${sign}`,
		moonHouse: (sign: string, house: number) => `Luna in ${sign}, nella tua casa ${house}`,
		span: (start: string, end: string) => `da ${start} ${ad(end)} ${end}`,
		exact: (day: string) => `esatto ${il(day)}${day}`,
		wasExact: (day: string) => `era esatto ${il(day)}${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} in congiunzione con ${n}`,
			sextile: (t: string, n: string) => `${t} in sestile con ${n}`,
			square: (t: string, n: string) => `${t} in quadratura con ${n}`,
			trine: (t: string, n: string) => `${t} in trigono con ${n}`,
			opposition: (t: string, n: string) => `${t} in opposizione con ${n}`
		},
		natal: {
			sun: 'il tuo Sole', moon: 'la tua Luna', mercury: 'il tuo Mercurio', venus: 'la tua Venere', mars: 'il tuo Marte',
			jupiter: 'il tuo Giove', saturn: 'il tuo Saturno', asc: 'il tuo Ascendente', mc: 'il tuo Medio Cielo'
		},
		theme: { jupiter: 'crescita e fortuna', saturn: 'prove e struttura', uranus: 'cambiamento improvviso', neptune: 'sogni e nebbia', pluto: 'trasformazione profonda' },
		area: {
			sun: 'nella tua identità', moon: 'nelle tue emozioni', mercury: 'nel modo in cui pensi e parli', venus: 'in amore e denaro', mars: 'nella grinta e nella rabbia',
			jupiter: 'nelle tue speranze e convinzioni', saturn: 'nei tuoi doveri', asc: 'nel modo in cui ti vedono', mc: 'nella carriera e nella reputazione'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'In generale',
		readingToday: 'per il tuo cielo di oggi',
		readingOn: (date: string) => `per il tuo cielo ${del(date)}${date}`,
		viewTitle: (date: string) => `Il tuo cielo · ${date}`
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Domande frequenti',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Cosa *mostra* il tuo tema',
				body: [
					'Un tema natale è il cielo nel minuto e nel luogo della tua nascita: dove si trovavano il **Sole, la Luna e i pianeti** tra i dodici segni, e in quale delle **dodici case**, gli ambiti della vita, cade ciascuno.',
					'Il **segno ascendente** è quello che sorge all’orizzonte est in quel minuto. Cambia circa ogni due ore, ed è per questo che l’ora di nascita conta. Le linee dentro la ruota sono gli **aspetti**, gli angoli tra i pianeti che mostrano come lavorano insieme.'
				],
				facts: [
					{ value: '12', label: 'segni dello zodiaco' },
					{ value: '12', label: 'case, una per ogni ambito della vita' },
					{ value: '~2', label: 'ore dura ogni Ascendente' }
				]
			},
			pair: {
				title: 'Come funziona la *sinastria*',
				body: [
					'La sinastria mette due temi natali fianco a fianco. Conta come **i pianeti di una persona** incontrano **quelli dell’altra**: gli angoli tra di loro, chiamati aspetti.',
					'Trigoni e sestili mostrano dove le cose **scorrono con facilità**, quadrature e opposizioni dove **vi scontrate e crescete**, e le congiunzioni dove **vi fondete**. La lettura li considera per l’amore, l’amicizia o il lavoro insieme.'
				],
				facts: [
					{ value: '5', label: 'tipi di aspetto tra i temi' },
					{ value: '3', label: 'argomenti della lettura: amore, amicizia, lavoro' },
					{ value: '0', label: 'dati di nascita inviati all’IA' }
				]
			},
			vedic: {
				title: 'Perché i segni si *spostano*',
				body: [
					'Lo zodiaco occidentale parte dal punto in cui si trova il Sole all’equinozio di primavera. Quel punto scivola lentamente indietro rispetto alle stelle, di circa **un grado ogni 72 anni**. Lo zodiaco vedico resta legato alle stelle, quindi dopo duemila anni i due sono a circa **24° di distanza**.',
					'Così un pianeta nei **primi 24° di un segno occidentale** cade nel segno precedente nel tema vedico. Un pianeta più avanti nel segno resta dov’è. Ecco perché alcuni dei tuoi segni si spostano e altri no, e perché si spostano sempre e solo di un segno indietro.'
				],
				facts: [
					{ value: '24°', label: 'tra i due zodiaci oggi' },
					{ value: '1°', label: 'in più ogni 72 anni' },
					{ value: '~80%', label: 'dei Soli cade un segno prima' }
				]
			}
		},
		natal: [
			{ q: 'NatalView è gratis?', a: 'Il tema e la tabella completa delle posizioni sono gratuiti, senza account. Un account gratuito salva i tuoi temi, scrive letture brevi (3 al giorno) e dà il testo per l’IA. Il piano mensile, $4.99 al mese, ha ogni lettura completa.' },
			{ q: 'Serve l’ora di nascita esatta?', a: 'Per l’Ascendente e le case, sì: l’Ascendente cambia circa ogni due ore. Senza l’ora vedi comunque ogni pianeta nel suo segno: basta spuntare «Non conosco l’ora di nascita».' },
			{ q: 'Quale zodiaco e quale sistema di case usa?', a: 'Lo zodiaco tropicale e le case Placidus, come nella maggior parte dell’astrologia occidentale. In Impostazioni puoi passare allo zodiaco siderale o a un altro sistema di case, come Segni interi, Koch o Uguali.' },
			{ q: 'Quanto è preciso il tema?', a: 'Le posizioni vengono dalla Swiss Ephemeris, gli stessi dati usati dai software di astrologia professionali, per il minuto e il luogo esatti della tua nascita, con il fuso orario e l’ora legale di quella data.' },
			{ q: 'I miei dati di nascita vengono salvati?', a: 'Solo se li salvi tra le mie persone: allora vengono conservati cifrati nel tuo account. Altrimenti il tuo tema viene calcolato nel tuo browser, e data, ora e luogo di nascita e nome non escono mai da lì. Una lettura invia solo il tema calcolato, e non viene conservato nulla.' }
		],
		pair: [
			{ q: 'Come funziona qui la compatibilità?', a: 'I due temi natali vengono calcolati e messi fianco a fianco. Gli aspetti tra i pianeti di una persona e quelli dell’altra mostrano dove tutto scorre con facilità e dove c’è attrito, come si legge la sinastria in astrologia.' },
			{ q: 'Serve l’ora di nascita esatta di entrambe le persone?', a: 'Aiuta, ma non è obbligatoria. Senza l’ora, per quella persona si omettono l’Ascendente e le case, mentre i pianeti si confrontano comunque.' },
			{ q: 'È gratis?', a: 'I due temi e la tabella degli aspetti tra di essi sono gratuiti, senza registrazione. La lettura completa di compatibilità fa parte del piano mensile, $4.99 al mese.' },
			{ q: 'Viene salvato qualcosa?', a: 'Solo ciò che salvi tra le mie persone, cifrato nel tuo account. Altrimenti i due temi vengono calcolati nel tuo browser, e nulla di nessuna delle due persone viene salvato su un server. Una lettura invia solo i temi calcolati, e non viene conservato nulla.' }
		],
		vedic: [
			{ q: 'Quale dei due è giusto?', a: 'Entrambi, per ciò che misurano. Lo zodiaco occidentale segue le stagioni, quello vedico segue le stelle. L’astrologia occidentale legge il primo, la Jyotish da sempre legge il secondo.' },
			{ q: 'Serve l’ora di nascita?', a: 'Per l’Ascendente sì: cambia circa ogni due ore. Al Sole non serve, e alla Luna solo di rado, nel giorno in cui cambia segno. Senza l’ora, le case si contano dal segno della Luna (Chandra lagna).' },
			{ q: 'Perché il mio Sole si sposta ma il mio Ascendente no?', a: 'Ogni punto si sposta solo se si trova nei primi 24° del suo segno occidentale. I tuoi punti sono a gradi diversi, quindi possono finire in modo diverso.' },
			{ q: 'Viene salvato qualcosa?', a: 'Solo ciò che salvi tra le mie persone, cifrato nel tuo account. Altrimenti il tuo tema viene calcolato nel tuo browser e i tuoi dati di nascita non escono mai da lì. Una lettura invia solo il tema calcolato, e non viene conservato nulla.' },
			{ q: 'Quale ayanamsa e quali case usa?', a: 'L’ayanamsa Lahiri, la più usata in India, e le case a segni interi, come nella Jyotish classica.' },
			{ q: 'Cosa sono i periodi (dasha)?', a: 'Il sistema dei dasha Vimshottari divide la vita in periodi, ciascuno governato da un pianeta. La pagina mostra il periodo in cui ti trovi ora, il suo sottoperiodo e quando finisce quel sottoperiodo.' }
		]
	}
};

export default it;
