import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// These aspect names and terms have the same spelling in both languages.
	'patterns.yod',
	'patterns.boomerang',

	'bodies.vesta',
	'form.autoOrb',
	'pair.numbered',
	'share.formatTall',
	'bodies.lilith',
	'table.inSign',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.cardinal',
	'footer.source',
	'vedic.d9',
	'vedic.table.nakshatra',
	'vedic.table.pada',
	// "Venere che sorge": the planet, then the words for the line, as in English.
	'astro.line',
	'astro.places.km',
	'astro.kindShort.asc',
	'astro.kindShort.dsc',
	'astro.kindShort.mc',
	'astro.kindShort.ic',
	'dayDashboard.calendar.maya',
	'dayDashboard.observer.north',
	'dayDashboard.observer.south',
	'dayDashboard.observer.east',
	'wheelLayers.gates'
];

/** «a» before a word, «ad» before one starting with a: «fino ad agosto», «a marzo». */
const ad = (next: string) => (/^a/i.test(next) ? 'ad' : 'a');
/** The article before a day number, elided before 1, 8 and 11: «il 3 marzo», «l’1 marzo», «l’8 marzo», «l’11 marzo». */
const il = (day: string) => (/^(1|8|11)(?!\d)/.test(day) ? 'l’' : 'il ');
const del = (day: string) => (/^(1|8|11)(?!\d)/.test(day) ? 'dell’' : 'del ');

/** "Your" before a body's name, by its gender: la tua Luna, il tuo Sole. */
const yours = (body: string) => (['Luna', 'Venere', 'Lilith', 'Fortuna'].includes(body) ? 'la tua' : 'il tuo');

const chartPrivacy =
	'Usiamo Claude dove è disponibile e DeepSeek nelle altre regioni. I temi sono calcolati nel tuo browser. Per una lettura con l’IA inviamo al fornitore di IA i dati calcolati del tema, senza nomi né dati di nascita. Non conserviamo temi o letture sui nostri server. Chiunque abbia il link di un tema può vedere i dati di nascita che contiene. Solo se fai una domanda, il fornitore di IA riceve anche tutto il testo della domanda che scrivi.';

const cityDistance = (km: string, side: 'east' | 'west') =>
	side === 'east' ? `${km} km a est della città` : `${km} km a ovest della città`;

const it: Messages = {
	head: {
		social: 'In che segno era la Luna alla tua nascita? Calcola gratis il tuo tema natale e scopri anche il tuo ascendente.',
		title: 'Tema natale gratis: calcolo e interpretazione | NatalView',
		description:
			'Calcola il tuo tema natale gratis con data, ora e luogo di nascita. Scopri il significato del Sole, della Luna e dell’ascendente nella tua carta natale.'
	},
	notFound: {
		title: 'Pagina non trovata',
		heading: 'Questa pagina non è nel cielo',
		lede: 'Il link potrebbe essere vecchio o scritto male. I tuoi temi salvati sono ancora in questo browser.',
		home: 'Torna al tuo tema',
		or: 'oppure apri',
		error: 'Qualcosa è andato storto',
		errorLede: 'Riprova tra un momento. I tuoi temi salvati sono ancora in questo browser.'
	},
	hero: {
		titleBefore: 'Il cielo',
		titleAccent: 'nell’istante',
		titleAfter: 'del tuo arrivo.',
		lede: 'Calcola gratis il tuo tema natale, con una lettura in parole semplici. Puoi anche scaricarlo per usarlo con la tua IA.',
		pairTitleBefore: 'Due cieli,',
		pairTitleAccent: 'fianco a fianco.',
		pairLede: 'Calcolo della sinastria gratis: confronta il tuo tema natale con quello di una persona a cui tieni.'
	},
	home: {
		tabsLabel: 'Tema natale, compatibilità, tema vedico o mappa astrocartografica',
		otherTools: 'Altri strumenti',
		single: 'Natale',
		pair: 'Coppia',
		vedic: 'Vedico',
		map: 'Mappa',
		singleFull: 'Tema natale',
		pairFull: 'Compatibilità',
		vedicFull: 'Tema vedico (Jyotish)',
		mapFull: 'Mappa astrocartografica'
	},
	header: {
		themeToggle: 'Passa alla modalità chiara o scura',
		light: 'Chiaro',
		dark: 'Scuro',
		language: 'Lingua',
		blog: 'Blog'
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
		limitedTesting:
			'Per l’anno indicato abbiamo fatto pochi test. Le posizioni dovrebbero comunque essere precise.',
		overlap: (tz: string) =>
			`In ${tz} quest’ora si è ripetuta, perché gli orologi sono stati spostati indietro. Quale delle due?`,
		overlapFirst: (offset: string) => `La prima (${offset})`,
		overlapSecond: (offset: string) => `La seconda (${offset})`,
		gap: 'Qui gli orologi sono stati spostati avanti, quindi quest’ora non è mai esistita.',
		gapUse: (time: string) => `Usa ${time}`,
		outOfRange: 'Inserisci una data di nascita compresa tra il 1° gennaio 1900 e oggi.',
		settings: 'Impostazioni',
		advanced: 'Impostazioni avanzate',
		resetAdvanced: 'Ripristina',
		orbs: 'Aspetti e orbi',
		orbHint:
			'L’orbe è lo scarto ammesso rispetto all’angolo esatto. In automatico si usano i limiti abituali per ogni coppia di corpi.',
		autoOrb: 'Auto',
		asteroids: 'Asteroidi',
		customAdvanced: 'Modificate',
		zodiac: 'Zodiaco',
		tropical: 'Tropicale',
		sidereal: 'Siderale (Lahiri)',
		houses: 'Case',
		houseSystems: {
			placidus: 'Placidus',
			'whole-sign': 'Segni interi',
			koch: 'Koch',
			equal: 'Uguali',
			porphyry: 'Porfirio',
			regiomontanus: 'Regiomontanus',
			campanus: 'Campanus'
		},
		node: 'Nodo lunare',
		meanNode: 'Nodo medio',
		trueNode: 'Nodo vero',
		cast: 'Calcola il mio tema'
	},
	place: {
		label: 'Luogo di nascita',
		placeholder: 'Napoli o Milano',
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
		timeZone:
			'Non siamo riusciti a determinare il fuso orario di questo luogo. Prova a inserire a mano la differenza da UTC.',
		calculation: 'Qualcosa è andato storto nel calcolo di questo tema. Riprova.'
	},
	result: {
		sun: 'Sole',
		moon: 'Luna',
		rising: 'Ascendente',
		sharedChart: 'Tema condiviso',
		mismatch: 'Qualcosa non torna in questo calcolo',
		polarHouses:
			'Il sistema Placidus non è definito così lontano dall’equatore, quindi mostriamo le case Porfirio.',
		unknownTime:
			'Ora di nascita sconosciuta: la Luna può discostarsi fino a 7°, e le case e l’Ascendente sono nascosti.',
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
		incognito: 'Nascondi i dati di nascita',
		incognitoHint: 'Senza link, data, ora e luogo di nascita',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Dati di nascita nascosti'
	},
	deep: {
		title: 'Lettura approfondita',
		body: 'In arrivo. Stiamo verificando se interessa. Non ti è stato addebitato nulla.',
		hint: 'Nel frattempo, «Ottieni la tua lettura» scrive per te una lettura gratuita proprio qui.'
	},
	question: {
		button: 'Fai una domanda al tuo tema',
		buttonOf: (name: string) => `Chiedi del tema di ${name}`,
		left: (n: number) => (n === 1 ? 'Ti resta 1 domanda gratuita' : `Ti restano ${n} domande gratuite`),
		noneLeft: 'Al momento non hai più domande gratuite',
		title: 'Chiedi al tuo tema',
		titleOf: (name: string) => `Una domanda sul tema di ${name}`,
		label: 'La tua domanda',
		placeholder: 'Per esempio: perché faccio fatica a rallentare?',
		placeholderOther: 'Per esempio: che cosa aiuta questa persona a sentirsi in pace?',
		examplesLabel: 'Oppure scegli:',
		examples: ['Che lavoro fa per me?', 'Di cosa ho bisogno in amore?', 'Come ricarico meglio le energie?'],
		examplesOther: [
			'Che lavoro fa per questa persona?',
			'Di cosa ha bisogno questa persona in amore?',
			'Come ricarica meglio le energie questa persona?'
		],
		ask: 'Chiedi',
		privacy: {
			claude: 'La tua domanda e il tema (le posizioni dei pianeti, mai un nome) vengono inviati a Claude per scrivere la risposta. NatalView non conserva questi dati. Non scrivere nulla che non vorresti inviare.',
			deepseek:
				'La tua domanda e il tema (le posizioni dei pianeti, mai un nome) vengono inviati a DeepSeek per scrivere la risposta. DeepSeek può elaborare questi dati in Cina. NatalView non li conserva. Non scrivere nulla che non vorresti inviare.'
		},
		notice: 'Non conserviamo le risposte. Copiane una se vuoi tenerla.',
		asked: 'La tua domanda',
		short: 'In breve',
		writing: 'Stiamo scrivendo la risposta…',
		limit: 'Hai usato tutte e 3 le domande gratuite. A 24 ore da ogni risposta puoi fare un’altra domanda gratuita. Nel frattempo puoi continuare a fare domande al nostro bot Telegram.',
		limitBot: 'Chiedi su Telegram'
	},
	bot: {
		title: 'Il tuo tema su Telegram',
		sub: 'Salvalo nel nostro bot e fagli domande',
		pairTitle: 'Compatibilità su Telegram',
		pairSub: 'Una lettura completa di compatibilità nel nostro bot'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	actions: {
		reading: 'Lettura',
		year: 'Anno',
		free: 'Ottieni la lettura gratuita',
		privacy: { claude: 'Come Claude usa il tuo tema', deepseek: 'Come DeepSeek usa il tuo tema' },
		compatibility: 'Verifica la compatibilità',
		add: 'Aggiungi una seconda persona',
		telegram: 'Apri in Telegram',
		edit: 'Modifica i dati di nascita'
	},
	reading: {
		get: 'Ottieni la tua lettura',
		open: 'Apri la tua lettura',
		getPair: 'Ottieni la lettura di compatibilità',
		openPair: 'Apri la lettura di compatibilità',
		sub: (topic: string) => `scritta qui, solo per te: ${topic}`,
		privacy: {
			claude: 'Il tuo tema natale (le posizioni dei pianeti, mai il tuo nome) viene inviato a Claude per scrivere la lettura. NatalView non conserva questi dati.',
			deepseek:
				'Il tuo tema natale (le posizioni dei pianeti, mai il tuo nome) viene inviato a DeepSeek per scrivere la lettura. DeepSeek può elaborare questi dati in Cina. NatalView non li conserva.'
		},
		title: (topic: string) => `La tua lettura · ${topic}`,
		titlePair: (topic: string) => `La vostra compatibilità · ${topic}`,
		close: 'Chiudi',
		notice: 'Non conserviamo la tua lettura. Se lasci o ricarichi la pagina, sparisce: salvala prima di andare.',
		writing: 'Stiamo scrivendo la tua lettura…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: [
			'Guardiamo il Sole, la Luna e i pianeti…',
			'Leggiamo gli aspetti tra i pianeti…',
			'Vediamo come i pianeti si sostengono a vicenda…',
			'Notiamo dove tirano in direzioni opposte…',
			'Cerchiamo i temi più forti…'
		],
		strengths: 'Punti di forza',
		watchOut: 'A cosa fare attenzione',
		summary: 'In un paragrafo',
		disclaimer: 'Un tema natale è un linguaggio simbolico per riflettere, non un destino già scritto.',
		keep: 'Salva una copia prima di lasciare la pagina.',
		copy: 'Copia il testo',
		copied: 'Copiato',
		save: 'Salva come .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copia',
		saveShort: 'Salva',
		more: 'Leggi un altro lato del tuo tema',
		morePair: 'Un altro lato di voi due',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Le letture qui sono gratuite. Se questa ti è stata utile:',
		busy: 'Per ora hai ricevuto parecchie letture. Torna un po’ più tardi.',
		unavailable: 'Le letture sono in pausa in questo momento. Riprova più tardi.',
		stopped: 'La lettura si è interrotta prima del tempo.',
		retry: 'Riprova',
		orb: (orb: string) => `orbe ${orb}`,
		house: (n: number) => `casa ${n}`
	},
	patterns: {
		title: 'Figure di aspetti',
		empty: 'Nessuna figura trovata con queste impostazioni.',
		minor: 'Orbita aspetti minori',
		off: 'No',
		method: 'Dal Sole a Plutone. Gli aspetti maggiori usano le impostazioni del tuo tema. Gli angoli aggiuntivi sono 72°, 135°, 144° e 150°.',
		orb: 'Orbita',
		aspect: 'Aspetto',
		grandTrine: 'Grande trigono',
		tSquare: 'Quadrato a T',
		grandCross: 'Grande croce',
		yod: 'Yod',
		kite: 'Aquilone',
		mysticRectangle: 'Rettangolo mistico',
		pentagram: 'Pentagramma',
		hexagram: 'Esagramma',
		minorTrine: 'Piccolo trigono',
		cradle: 'Culla',
		hammer: 'Martello di Thor',
		boomerang: 'Boomerang',
		wedge: 'Cuneo'
	},
	returns: {
		title: 'Ritorni planetari',
		planet: 'Pianeta',
		anchor: 'Cerca intorno al',
		earlier: 'Ritorni precedenti',
		later: 'Ritorni successivi',
		searching: 'Ricerca dei ritorni…',
		empty: 'Nessun ritorno trovato in questo intervallo.',
		failure: 'Impossibile calcolare i ritorni. Prova un’altra data.',
		approximate:
			'Ora di nascita sconosciuta. Gli orari dei ritorni sono approssimativi. Case e angoli sono nascosti.',
		method: 'Ogni passaggio segna un ritorno alla longitudine natale. Le carte usano il luogo di nascita. Gli orari sono in UTC.',
		direct: 'Moto diretto',
		retrograde: 'Moto retrogrado',
		natal: 'Tema natale',
		both: 'Entrambe',
		returned: 'Carta del ritorno'
	},
	releasing: {
		earlier: 'Periodo precedente',
		later: 'Periodo successivo',
		title: 'Rilascio zodiacale',
		spirit: 'Lotto dello Spirito',
		fortune: 'Lotto della Fortuna',
		level: 'Livello',
		bond: 'Scioglimento del vincolo',
		year: 'Durata dell’anno',
		days: 'giorni',
		method: 'Ogni riga divide il periodo selezionato in quella superiore. Scegli un segno per passare al suo primo minuto.',
		chart: 'Cielo al momento selezionato',
		outside: 'Il momento selezionato è fuori dall’intervallo delle effemeridi.',
		unknown: 'Inserisci un’ora di nascita per vedere i periodi e il cielo in un momento selezionato.'
	},
	firdaria: {
		title: 'Firdaria',
		day: 'Nascita diurna',
		night: 'Nascita notturna',
		order: 'Ordine notturno',
		early: 'Nodi dopo Marte',
		late: 'Nodi dopo Mercurio',
		major: 'Periodo maggiore',
		minor: 'Sottoperiodo',
		method: 'Il ciclo si ripete ogni 75 anni. Ogni periodo planetario è diviso in sette parti uguali. I nodi lunari non hanno sottoperiodi.',
		north: 'Nodo Nord',
		south: 'Nodo Sud'
	},
	dayDashboard: {
		calendar: {
			title: 'Calendari',
			maya: 'Maya',
			more: 'Altri calendari',
			personal: 'Giorno personale',
			method: 'Come si calcola',
			explain:
				'Somma le cifre del tuo mese e giorno di nascita a quelle della data scelta. Ripeti finché resta una sola cifra.',
			numerology: 'Numerologia',
			civil: 'Cambio di data a mezzanotte · Calendario islamico civile'
		},
		patterns: {
			rose: 'Rosa dei pianeti',
			threads: 'Fili del tempo',
			earth: 'Terra',
			sun: 'Sole',
			projection: 'Punto di osservazione',
			rotation: 'Rotazione',
			tilt: 'Inclinazione',
			approaches: 'Massimi avvicinamenti',
			reset: 'Reimposta la vista',
			roseHelp: 'Otto anni di movimento. Seleziona un avvicinamento per spostare l’orologio a quel momento.',
			threadHelp: 'Trascina di lato per ruotare o in verticale per spostarti nel tempo.',
			threadsDate: 'Data selezionata',
			distance: 'Distanza dalla Terra in UA'
		},
		differentHouse: 'Pianeti in una casa diversa',
		birthDate: 'Data di nascita',
		title: 'Quadro del giorno',
		active: 'Aspetti attivi',
		upcoming: 'Transiti esatti · da Giove a Plutone',
		empty: 'Nessun transito esatto nei prossimi 365 giorni.',
		life: 'Giorni dalla nascita',
		illuminated: 'Illuminata',
		balance: 'Equilibrio degli aspetti',
		none: 'Nessuno',
		nextYear: 'Prossimi 365 giorni',
		stations: 'Cambi di direzione',
		houses: 'Pianeti lenti nelle case natali',
		direct: 'Diretto',
		retrograde: 'Retrogrado',
		unknownHouses: 'Per mostrare le case natali serve l’ora di nascita.',
		noChanges: 'Nessun cambiamento in questo periodo',
		eclipses: {
			title: 'Eclissi',
			note: 'Massimo globale · La visibilità dipende dal luogo',
			solar: 'Eclissi solare',
			lunar: 'Eclissi lunare',
			total: 'Totale',
			partial: 'Parziale',
			annular: 'Anulare',
			hybrid: 'Ibrida',
			penumbral: 'Penombrale',
			empty: 'Nessuna eclissi in questo periodo'
		},
		observer: {
			sky: 'Cielo locale',
			place: 'Luogo del tema',
			hour: 'Ora planetaria',
			rise: 'Alba',
			set: 'Tramonto',
			day: 'Giorno',
			night: 'Notte',
			above: 'Sopra l’orizzonte',
			below: 'Sotto l’orizzonte',
			altitude: 'Altezza',
			azimuth: 'Azimut',
			north: 'N',
			south: 'S',
			east: 'E',
			west: 'O',
			unavailable: 'Per calcolare le ore planetarie, il Sole deve sorgere e tramontare nel ciclo giornaliero.',
			note: 'Orizzonte geometrico · Senza rifrazione né rilievi'
		}
	},
	wheelView: {
		zoomIn: 'Ingrandisci',
		zoomOut: 'Riduci',
		fit: 'Reimposta vista',
		pan: 'Trascina o usa i tasti freccia per spostarti.',
		inward: 'Sposta verso l’interno',
		outward: 'Sposta verso l’esterno',
		order: 'Ordine dei livelli',
		appearance: 'Aspetto grafico',
		classic: 'Classico',
		luminous: 'Luminoso',
		contrast: 'Contrasto'
	},
	wheelLayers: {
		title: 'Livelli della ruota',
		gates: 'Human Design',
		numerology: 'Numerologia',
		chinese: 'Zodiaco cinese',
		hebrew: 'Mesi ebraici',
		vedic: 'Nakshatra',
		tarot: 'Decani dei tarocchi',
		reset: 'Rimuovi livelli',
		unavailable: 'Non disponibile',
		animals: [
			'Tigre',
			'Coniglio',
			'Drago',
			'Serpente',
			'Cavallo',
			'Capra',
			'Scimmia',
			'Gallo',
			'Cane',
			'Maiale',
			'Topo',
			'Bue'
		],
		suits: ['Bastoni', 'Denari', 'Spade', 'Coppe']
	},
	timingTools: {
		pin: 'Fissa',
		pinned: 'In evidenza',
		pinPanel: 'Fissa pannello',
		unpinPanel: 'Sblocca pannello',
		iconsOnly: 'Solo icone',
		paneWidth: 'Larghezza del riquadro principale',
		paneHeight: 'Altezza dell’anteprima superiore',
		paneReset: 'Trascina o usa i tasti freccia per ridimensionare. Fai doppio clic o premi Invio per ripristinare.',
		showLabels: 'Mostra etichette',
		tools: 'Strumenti temporali',
		settings: 'Impostazioni del tema',
		periods: 'Periodi',
		explore: 'Esplora',
		display: 'Visualizzazione',
		planet: 'Pianeta selezionato'
	},
	timingFocus: {
		title: 'Vista principale',
		all: 'Panoramica',
		bands: 'Linee temporali',
		tunnel: 'Tunnel',
		wheel: 'Ruota'
	},
	tunnel: {
		title: 'Tunnel dei transiti',
		rotate: 'Ruota il tunnel',
		reset: 'Reimposta la rotazione',
		span: 'Intervallo di tempo',
		help: 'Trascina per ruotare. Seleziona un anello per cambiare la data.',
		unavailable: 'Il tunnel non è disponibile per questa data.'
	},
	angleTracks: {
		title: 'Angoli nel luogo di nascita',
		earlier: 'Cambio di segno precedente',
		later: 'Cambio di segno successivo',
		back: 'Indietro di un minuto',
		forward: 'Avanti di un minuto',
		span: 'Intervallo di tempo',
		local: 'Ora locale',
		zoomIn: 'Ingrandisci',
		zoomOut: 'Riduci',
		play: 'Riproduci',
		pause: 'Pausa',
		hide: 'Nascondi linee temporali',
		show: 'Mostra linee temporali',
		speed: 'Minuti al secondo'
	},
	election: {
		title: 'Trova un momento',
		help: 'Tutte le condizioni devono verificarsi nel luogo di nascita. Gli orari sono in UTC. I risultati mostrano il primo e l’ultimo minuto intero corrispondente.',
		sign: 'Segno zodiacale',
		aspect: 'Aspetto',
		motion: 'Moto',
		phase: 'Fase lunare',
		horizon: 'Orizzonte',
		house: 'Casa a segno intero',
		above: 'Sopra l’orizzonte',
		below: 'Sotto l’orizzonte',
		retro: 'Retrogrado',
		direct: 'Diretto',
		waxing: 'Crescente',
		waning: 'Calante',
		body: 'Pianeta',
		other: 'Secondo pianeta',
		orb: 'Orbita',
		condition: 'Condizione',
		remove: 'Rimuovi',
		add: 'Aggiungi condizione',
		search: 'Cerca',
		cancel: 'Annulla',
		empty: 'Nessun minuto corrispondente.',
		failure: 'Controlla le condizioni e riprova.',
		more: 'Mostra altro',
		days: 'Giorni',
		start: 'Inizio',
		limit: 'La ricerca per case a segno intero è disponibile fino a 60° di latitudine.',
		results: 'Momenti corrispondenti',
		open: 'Mostra il cielo'
	},
	directions: {
		sky: 'Cielo',
		progressed: 'Progressioni secondarie',
		arc: 'Arco solare',
		method: 'Metodo del tema',
		progressedInfo:
			'Un giorno dopo la nascita rappresenta 365,2422 giorni di vita. Gli angoli usano l’ora progressa nel luogo di nascita.',
		arcInfo:
			'Ogni punto natale e ogni cuspide avanza in base alla variazione di longitudine del Sole nell’intervallo progresso.',
		epoch: 'Momento progresso',
		amount: 'Arco solare',
		unknown:
			'Ora di nascita sconosciuta. Le posizioni usano un’ora stimata. La Luna può cambiare segno. Angoli e case sono omessi.'
	},
	profections: {
		overview: 'Panoramica temporale',
		zoom: 'Scala temporale',
		title: 'Profezioni annuali',
		age: 'Età',
		ruler: 'Signore dell’anno',
		months: 'Profezioni mensili',
		cycle: 'Ciclo di 12 anni',
		previous: 'Anno precedente',
		next: 'Anno successivo',
		current: 'Anno in corso',
		unknown: 'Inserisci un’ora di nascita per calcolare le profezioni annuali.',
		method: 'A ogni compleanno si avanza di un segno intero a partire dall’Ascendente. L’anno inizia all’ora di nascita in UTC. I periodi mensili lo dividono in dodici parti uguali.',
		leap: 'Negli anni senza 29 febbraio, il periodo inizia il 28 febbraio.',
		monthRuler: 'Signore del mese',
		before: 'Le profezioni iniziano alla nascita.'
	},
	workspace: {
		invalidLink: 'Impossibile aprire il link al tema. Inserisci di nuovo i dati di nascita.',
		title: 'Area di lavoro dei periodi',
		sample: 'Tema di esempio',
		edit: 'Modifica i dati di nascita',
		open: 'Apri l’area di lavoro dei periodi',
		explorer: 'Esploratore del tempo',
		openExplorer: 'Apri l’esploratore del tempo',
		frameError: 'Impossibile caricare l’esploratore. Ricarica la pagina o apri l’area di lavoro dei periodi.'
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
		footer: 'Calcolo  ·  Sizuste Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Open source (AGPL-3.0)',
		places: 'Luoghi: GeoNames (CC BY 4.0)',
		engine: 'Calcoli con',
		siteBy: 'Sito di',
		bot: 'Bot Telegram'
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
		unknownTime:
			'L’ora di nascita è sconosciuta: ignora le case, l’Ascendente e il MC e considera la Luna approssimativa.',
		answerIn: 'Rispondi in italiano.'
	},
	topics: {
		personality: 'Personalità',
		love: 'Amore e relazioni',
		work: 'Lavoro e vocazione',
		year: 'L’anno a venire'
	},
	signs: [
		'Ariete',
		'Toro',
		'Gemelli',
		'Cancro',
		'Leone',
		'Vergine',
		'Bilancia',
		'Scorpione',
		'Sagittario',
		'Capricorno',
		'Acquario',
		'Pesci'
	],
	bodies: {
		sun: 'Sole',
		moon: 'Luna',
		mercury: 'Mercurio',
		venus: 'Venere',
		mars: 'Marte',
		jupiter: 'Giove',
		saturn: 'Saturno',
		uranus: 'Urano',
		neptune: 'Nettuno',
		pluto: 'Plutone',
		node: 'Nodo',
		lilith: 'Lilith',
		chiron: 'Chirone',
		ceres: 'Cerere',
		pallas: 'Pallade',
		juno: 'Giunone',
		vesta: 'Vesta',
		fortune: 'Fortuna',
		vertex: 'Vertice',
		asc: 'ASC',
		mc: 'MC'
	},
	aspects: {
		conjunction: 'congiunzione',
		sextile: 'sestile',
		square: 'quadratura',
		trine: 'trigono',
		opposition: 'opposizione'
	},
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			social: 'Confronta due temi natali e scopri cosa suggerisce la sinastria sul vostro modo di comunicare in amore o in amicizia.',
			title: 'Sinastria gratis: calcolo della compatibilità | NatalView',
			description:
				'Calcolo della sinastria gratis e senza registrazione: due temi natali fianco a fianco, gli aspetti tra voi e una lettura della vostra compatibilità.'
		},
		add: 'Compatibilità: aggiungi una seconda persona',
		firstPerson: 'Prima persona',
		samePerson: 'Questi dati di nascita coincidono con quelli della prima persona. Scegli un’altra persona.',
		secondTitle: 'Seconda persona',
		next: 'Avanti: seconda persona',
		edit: 'Modifica',
		secondLocal: 'Il suo tema viene calcolato nel tuo browser. Nulla viene salvato su un server.',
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
			`${total} ${total === 1 ? 'aspetto' : 'aspetti'} tra i due temi: ${harmonious} ${harmonious === 1 ? 'armonico' : 'armonici'}, ${tense} ${tense === 1 ? 'teso' : 'tesi'}, ${conjunctions} ${conjunctions === 1 ? 'congiunzione' : 'congiunzioni'}.`,
		closestHead: 'Gli aspetti più stretti',
		angles: { asc: 'Ascendente', mc: 'Medio Cielo' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aLabel === null ? `${yours(aBody)} ${aBody}` : `${aBody} di ${aLabel}`} in ${aspect} con ${bLabel === null ? `${yours(bBody)} ${bBody}` : `${bBody} di ${bLabel}`}`,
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
		local: 'Questo elenco è salvato solo in questo browser.',
		cancel: 'Annulla',
		saveButton: 'Salva',
		savedAs: (name: string) => `Salvato come ${name}`,
		getReading: (name: string) => `Ottieni la lettura di ${name}`,
		openReading: (name: string) => `Apri la lettura di ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Lettura di ${name} · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Leggi un altro lato del tema di ${name}`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `Un altro lato di ${pair}`,
		rename: 'Rinomina',
		forget: 'Dimentica',
		forgetAsk: (name: string) => `Dimenticare ${name}?`,
		forgetAll: 'Dimentica tutti',
		forgetAllAsk: 'Dimenticare tutte le persone salvate in questo browser?',
		storage:
			'Salvate solo in questo browser, su questo dispositivo. Cancellando i dati del sito dal browser si cancellano anche loro.',
		failed: 'Questo browser non ha permesso il salvataggio. Le finestre private spesso lo bloccano.',
		orSomeoneNew: 'o una persona nuova',
		newChart: 'Nuovo tema',
		timeUnknown: 'ora sconosciuta'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			social: 'Scopri il nakshatra della Luna alla nascita e quale pianeta governa il dasha attuale nel tuo tema natale vedico.',
			title: 'Tema natale vedico gratis (Jyotish): calcolo | NatalView',
			description:
				'Tema natale vedico (Jyotish) gratis e senza registrazione: la carta quadrata, i nakshatra, il tuo periodo attuale (dasha) e una lettura in parole semplici.'
		},
		titleBefore: 'Il tuo tema,',
		titleAccent: 'alla maniera vedica.',
		lede: 'Calcola gratis il tuo tema natale vedico (Jyotish): lo zodiaco siderale, la carta quadrata, i nakshatra e i periodi della tua vita.',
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
			hint: 'Tocca il nome di un pianeta per leggerne il significato in breve.',
			or: (a: string, b: string) => `${a} o ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'ascendente',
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
		abbr: {
			lagna: 'As',
			sun: 'So',
			moon: 'Lu',
			mars: 'Ma',
			mercury: 'Me',
			jupiter: 'Gi',
			venus: 'Ve',
			saturn: 'Sa',
			rahu: 'Ra',
			ketu: 'Ke'
		},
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
			noDasha:
				'I periodi e la navamsa richiedono l’ora di nascita: un’ora sposta le date di mesi. Aggiungi l’ora di nascita per vederli.'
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
			unknownTime:
				'L’ora di nascita è sconosciuta: non ci sono Lagna né periodi. Le case, se indicate, si contano dalla Luna.'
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
			sun: 'il tuo Sole',
			moon: 'la tua Luna',
			mercury: 'il tuo Mercurio',
			venus: 'la tua Venere',
			mars: 'il tuo Marte',
			jupiter: 'il tuo Giove',
			saturn: 'il tuo Saturno',
			asc: 'il tuo Ascendente',
			mc: 'il tuo Medio Cielo'
		},
		theme: {
			jupiter: 'crescita e fortuna',
			saturn: 'prove e struttura',
			uranus: 'cambiamento improvviso',
			neptune: 'sogni e nebbia',
			pluto: 'trasformazione profonda'
		},
		area: {
			sun: 'nella tua identità',
			moon: 'nelle tue emozioni',
			mercury: 'nel modo in cui pensi e parli',
			venus: 'in amore e denaro',
			mars: 'nella grinta e nella rabbia',
			jupiter: 'nelle tue speranze e convinzioni',
			saturn: 'nei tuoi doveri',
			asc: 'nel modo in cui ti vedono',
			mc: 'nella carriera e nella reputazione'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'In generale',
		readingToday: 'per il tuo cielo di oggi',
		readingOn: (date: string) => `per il tuo cielo ${del(date)}${date}`,
		viewTitle: (date: string) => `Il tuo cielo · ${date}`
	},
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			social: 'Quali linee planetarie passano vicino alla tua città? Confronta i luoghi che ti interessano sulla mappa astrocartografica.',
			title: 'Astrocartografia gratis: mappa e linee | NatalView',
			description:
				'Astrocartografia gratis e senza registrazione: le linee dei tuoi pianeti sulla mappa del mondo, le città più adatte a te e le linee vicine a qualsiasi città.'
		},
		titleBefore: 'I tuoi pianeti,',
		titleAccent: 'sulla mappa del mondo.',
		lede: 'Astrocartografia gratis: trova, vicino alle linee dei tuoi pianeti, le città più adatte a te per l’amore, la carriera, la casa e altro ancora.',
		timeNote:
			'La mappa ha bisogno della tua ora di nascita: ogni 4 minuti di errore spostano le linee di circa 100 km.',
		needTime:
			'La mappa ha bisogno di un’ora di nascita. La Terra ruota di un grado ogni quattro minuti, quindi senza l’ora le linee potrebbero passare ovunque. Aggiungi l’ora, anche approssimativa, oppure guarda il tuo tema senza.',
		seeChart: 'Vedi il mio tema senza l’ora',
		showMap: 'Mostra le mie città migliori',
		/** Read after the planet's name: "Venere che sorge", "Saturno al nadir". */
		kinds: { asc: 'che sorge', dsc: 'che tramonta', mc: 'al Medio Cielo', ic: 'al Fondo Cielo' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: {
			overall: 'Nel complesso',
			love: 'Amore',
			career: 'Carriera',
			home: 'Casa e calma',
			luck: 'Fortuna e crescita',
			creative: 'Creatività'
		},
		themesLabel: 'Per cosa sono adatti i luoghi',
		map: {
			label: 'Mappa del mondo con le tue linee planetarie e i luoghi adatti a te',
			zoomIn: 'Ingrandisci',
			zoomOut: 'Riduci',
			credit: 'Dati della mappa',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Globo',
			flat: 'Mappa piana'
		},
		places: {
			title: 'Luoghi adatti a te',
			sub: 'Paesi ordinati in base alla loro città migliore: più le tue linee per questo ambito passano vicine, più il Paese è in alto.',
			onLine: 'su una linea',
			km: (km: string) => `${km} km`,
			back: 'Tutti i luoghi',
			why: (city: string) => `Perché ${city}`,
			/** "Venere allo zenit, 60 km a est di Mosca". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, ${cityDistance(km, side)}`,
			through: (line: string) => `${line}, proprio sulla città`,
			also: (list: string) => `Anche nelle vicinanze: ${list}.`
		},
		city: {
			label: 'Controlla una città',
			placeholder: 'Città, es. Lisbona',
			near: 'Linee qui vicino',
			none: 'Nessuna linea entro 700 km da qui.',
			distance: cityDistance,
			strong: 'forte qui',
			felt: 'si sente qui',
			angles: (rising: string, mc: string) =>
				`Qui il tuo Ascendente sarebbe in ${rising} e il tuo Medio Cielo in ${mc}.`
		},
		download: {
			text: 'Luoghi come testo',
			imageSub: 'PNG · la mappa e i tuoi luoghi',
			textSub: '.txt · i tuoi luoghi per ogni ambito'
		},
		share: { nativeTitle: 'La mia mappa astrocartografica' },
		image: { brand: 'Astrocartografia' },
		reading: {
			more: 'Questa città per un altro ambito',
			get: 'Ottieni la tua lettura della città',
			open: 'Apri la tua lettura della città',
			privacy: {
				claude: 'Il tuo tema natale (le posizioni dei pianeti, mai il tuo nome né i tuoi dati di nascita), il nome della città, il paese se disponibile e le linee vicine vengono inviati a Claude per scrivere la lettura. NatalView non conserva questi dati.',
				deepseek:
					'Il tuo tema natale (le posizioni dei pianeti, mai il tuo nome né i tuoi dati di nascita), il nome della città, il paese se disponibile e le linee vicine vengono inviati a DeepSeek per scrivere la lettura. DeepSeek può elaborare questi dati in Cina. NatalView non li conserva.'
			}
		},
		pair: {
			show: 'Mostra i luoghi per voi due',
			title: 'Luoghi per voi due',
			sub: 'Paesi in ordine di città migliore per entrambi: vicino alle linee di ciascuno.',
			back: 'Torna alla mia mappa'
		},
		reflect:
			'Per riflettere su di te: le linee descrivono tendenze che gli astrologi vedono nei luoghi, non consigli per trasferirti o viaggiare.'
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
					{ value: '0', label: 'dati su di voi conservati su un server' }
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
			},
			astro: {
				title: 'Come si tracciano le *linee*',
				body: [
					'Nel minuto della tua nascita, ogni pianeta **sorgeva** in alcuni luoghi della Terra e **tramontava** in altri. Lungo un meridiano era al **Medio Cielo (MC)**, il punto più alto del suo percorso quotidiano, e lungo il meridiano opposto era al **Fondo Cielo (IC)**, il punto più basso. Unendo quei luoghi si ottengono quattro linee per pianeta.',
					'Gli astrologi leggono un luogo **vicino a una linea** come un posto in cui i temi di quel pianeta passano in primo piano. La Terra ruota di un grado ogni quattro minuti, quindi è l’**ora di nascita** a decidere dove cadono le linee.'
				],
				facts: [
					{ value: '40', label: 'linee: quattro per ciascuno dei dieci pianeti' },
					{ value: '~100 km', label: 'si sposta una linea con 4 minuti di differenza' },
					{ value: '0', label: 'servizi di mappe che vedono dove guardi' }
				]
			}
		},
		natal: [
			{
				q: 'NatalView è gratis?',
				a: 'Sì. Il tema, la tabella completa delle posizioni e la lettura su questa pagina sono gratuiti, e non serve registrarsi.'
			},
			{
				q: 'Serve l’ora di nascita esatta?',
				a: 'Per l’Ascendente e le case, sì: l’Ascendente cambia circa ogni due ore. Senza l’ora vedi comunque ogni pianeta nel suo segno: basta spuntare «Non conosco l’ora di nascita».'
			},
			{
				q: 'Quale zodiaco e quale sistema di case usa?',
				a: 'Lo zodiaco tropicale e le case Placidus, come nella maggior parte dell’astrologia occidentale. In Impostazioni puoi passare allo zodiaco siderale o a un altro sistema di case, come Segni interi, Koch o Uguali.'
			},
			{
				q: 'Quanto è preciso il tema?',
				a: 'Calcoliamo le posizioni dei pianeti e le case con Sizuste Ephemeris. Consideriamo l’ora e il luogo di nascita, il fuso orario e l’ora legale in vigore quel giorno.'
			},
			{
				q: 'I miei dati di nascita vengono salvati?',
				a: chartPrivacy
			}
		],
		pair: [
			{
				q: 'Come funziona qui la compatibilità?',
				a: 'I due temi natali vengono calcolati e messi fianco a fianco. Gli aspetti tra i pianeti di una persona e quelli dell’altra mostrano dove tutto scorre con facilità e dove c’è attrito, come si legge la sinastria in astrologia.'
			},
			{
				q: 'Serve l’ora di nascita esatta di entrambe le persone?',
				a: 'Aiuta, ma non è obbligatoria. Senza l’ora, per quella persona si omettono l’Ascendente e le case, mentre i pianeti si confrontano comunque.'
			},
			{
				q: 'È gratis?',
				a: 'Sì. I due temi, la tabella degli aspetti tra di essi e la lettura su questa pagina sono gratuiti, senza registrazione.'
			},
			{
				q: 'Viene salvato qualcosa?',
				a: chartPrivacy
			}
		],
		vedic: [
			{
				q: 'Quale dei due è giusto?',
				a: 'Entrambi, per ciò che misurano. Lo zodiaco occidentale segue le stagioni, quello vedico segue le stelle. L’astrologia occidentale legge il primo, la Jyotish da sempre legge il secondo.'
			},
			{
				q: 'Serve l’ora di nascita?',
				a: 'Sì, per l’Ascendente, il navamsa e i periodi dasha l’ora serve. Senza l’ora, se quel giorno un pianeta cambia segno, mostriamo i segni possibili. Senza l’ora di nascita, le case si contano dal segno della Luna (Chandra lagna) solo se la Luna resta nello stesso segno per tutto il giorno.'
			},
			{
				q: 'Perché il mio Sole si sposta ma il mio Ascendente no?',
				a: 'Ogni punto si sposta solo se si trova nei primi 24° del suo segno occidentale. I tuoi punti sono a gradi diversi, quindi possono finire in modo diverso.'
			},
			{
				q: 'Viene salvato qualcosa?',
				a: chartPrivacy
			},
			{
				q: 'Quale ayanamsa e quali case usa?',
				a: 'L’ayanamsa Lahiri, la più usata in India, e le case a segni interi, come nella Jyotish classica.'
			},
			{
				q: 'Cosa sono i periodi (dasha)?',
				a: 'Il sistema dei dasha Vimshottari divide la vita in periodi, ciascuno governato da un pianeta. La pagina mostra il periodo in cui ti trovi ora, il suo sottoperiodo e quando finisce quel sottoperiodo.'
			}
		],
		astro: [
			{
				q: 'Cos’è l’astrocartografia?',
				a: 'È il tuo tema natale su una mappa del mondo. Le linee mostrano dove ogni pianeta sorgeva, tramontava, era al Medio Cielo (MC) o, lungo il meridiano opposto, al Fondo Cielo (IC) nel minuto della tua nascita. Gli astrologi la usano per riflettere sui luoghi in cui vivere, lavorare o viaggiare.'
			},
			{
				q: 'Serve l’ora di nascita esatta?',
				a: 'Sì. La Terra ruota di un grado ogni quattro minuti, quindi 4 minuti di errore spostano ogni linea di circa 100 km all’equatore. Senza l’ora non c’è mappa.'
			},
			{
				q: 'Quanto deve essere vicina una linea?',
				a: 'Entro circa 300 km una linea di solito si considera forte, e fino a circa 700 km si sente ancora. Oltre, per una città non viene elencata.'
			},
			{
				q: 'Dovrei trasferirmi per via di una linea?',
				a: 'No. Le linee descrivono tendenze che gli astrologi vedono nei luoghi, per riflettere su di sé. Un trasferimento dipende da molto più che da una mappa.'
			},
			{
				q: 'Viene inviato qualcosa da qualche parte?',
				a: 'Usiamo Claude dove è disponibile e DeepSeek nelle altre regioni. Per la lettura di una città inviamo al fornitore di IA la città scelta, il paese se disponibile, le linee vicine e le posizioni calcolate del tema, senza il tuo nome né i tuoi dati di nascita. La mappa è disegnata nel tuo browser. Chiunque abbia il link di una mappa condivisa può vedere i dati di nascita che contiene.'
			}
		]
	}
};

export default it;
