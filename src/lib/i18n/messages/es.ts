import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered',
	'signs[0]',
	'signs[4]',
	'signs[5]',
	'signs[6]',
	'form.tropical',
	'bodies.venus',
	'bodies.lilith',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.cardinal',
	'table.modes.mutable',
	'home.single', 'vedic.d9', 'vedic.table.nakshatra', 'vedic.table.pada',
];

const es: Messages = {
	head: {
		title: 'NatalView: tu carta natal exacta, gratis y hecha para la IA',
		description: 'Tu carta natal exacta, gratis y sin registro. Inicia sesión para una lectura o para descargar la carta para tu propia IA.'
	},
	hero: {
		titleBefore: 'El cielo,',
		titleAccent: 'el momento',
		titleAfter: 'en que llegaste.',
		lede: 'Tu carta exacta, gratis. Inicia sesión para una lectura aquí mismo o consigue el texto para tu propia IA.',
		pairTitleBefore: 'Dos cielos,',
		pairTitleAccent: 'uno junto al otro.',
		pairLede: 'Tú y alguien que te importa: mira dónde se encuentran las dos cartas.'
	},
	home: {
		tabsLabel: 'Carta natal, compatibilidad o carta védica',
		single: 'Natal',
		pair: 'Pareja',
		vedic: 'Védica',
		singleFull: 'Carta natal',
		pairFull: 'Compatibilidad',
		vedicFull: 'Carta védica (Jyotish)'
	},
	header: {
		tagline: 'Carta gratis. Código abierto.',
		themeToggle: 'Cambiar entre modo claro y oscuro',
		light: 'Claro',
		dark: 'Oscuro',
		language: 'Idioma'
	},
	form: {
		date: 'Fecha',
		dateFormatHint: 'DD.MM.AAAA',
		datePlaceholder: 'DD.MM.AAAA',
		noSuchDate: 'Esa fecha no existe',
		badDay: 'Día: de 01 a 31',
		badMonth: 'Mes: de 01 a 12',
		calendar: 'Elegir la fecha en un calendario',
		calendarTitle: 'Elegir en el calendario',
		time: 'Hora',
		unknownTime: 'No sé la hora de nacimiento',
		future: 'Esa fecha está en el futuro. Introduce una fecha de nacimiento hasta hoy.',
		tooEarly: 'Calculamos cartas para nacimientos desde 1900 en adelante.',
		offsetLabel: 'Diferencia con UTC',
		offsetSave: 'guardar',
		offsetCancel: 'cancelar',
		offsetEdit: 'editar',
		offsetReset: 'restablecer',
		offsetFormatError: 'Usa un formato como +04:00 o -05:30.',
		offsetSetByYou: 'fijada por ti',
		offsetLmt: 'hora media local',
		offsetDst: 'horario de verano',
		pre1970: 'Revisa la diferencia con UTC para nacimientos antes de 1970',
		lmtNote: 'Antes de los husos horarios, los relojes seguían al sol. Para este lugar usamos la hora media local.',
		limitedTesting: 'Este año se ha probado poco. Aun así, las posiciones deberían ser precisas.',
		overlap: (tz: string) => `Esta hora ocurrió dos veces en ${tz} porque se atrasaron los relojes. ¿Cuál de las dos?`,
		overlapFirst: (offset: string) => `La primera (${offset})`,
		overlapSecond: (offset: string) => `La segunda (${offset})`,
		gap: 'Aquí se adelantaron los relojes, así que esta hora no existió.',
		gapUse: (time: string) => `Usar ${time}`,
		outOfRange: 'Podemos calcular nacimientos entre 1800 y 2399.',
		settings: 'Ajustes',
		zodiac: 'Zodiaco',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Casas',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Signos enteros', koch: 'Koch', equal: 'Iguales',
			porphyry: 'Porfirio', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Nodo lunar',
		meanNode: 'Nodo medio',
		trueNode: 'Nodo verdadero',
		cast: 'Calcular mi carta',
		privacy: 'Se calcula en tu navegador. Solo se guarda si entras y la guardas.'
	},
	place: {
		label: 'Lugar de nacimiento',
		placeholder: 'Ciudad, p. ej. Sevilla o Buenos Aires',
		formerly: (name: string) => `antes ${name}`,
		also: (name: string) => `también ${name}`,
		noMatch: 'Sin resultados. Prueba otra forma de escribirlo o introduce coordenadas.',
		useCoordinates: 'Introducir coordenadas',
		useCity: 'Buscar por ciudad',
		latitude: 'Latitud',
		latitudePlaceholder: 'Latitud, p. ej. 38.72',
		longitude: 'Longitud',
		longitudePlaceholder: 'Longitud, p. ej. -9.14',
		timeZone: 'Zona horaria',
		useThese: 'Usar estas',
		loadError: 'No se pudieron cargar los lugares. Revisa tu conexión o introduce coordenadas.',
		rangeError: 'La latitud debe estar entre −90 y 90, y la longitud entre −180 y 180.'
	},
	blocker: {
		date: 'Introduce tu fecha de nacimiento.',
		time: 'Introduce tu hora de nacimiento o marca “No sé la hora de nacimiento”.',
		place: 'Elige tu lugar de nacimiento entre las sugerencias.'
	},
	errors: {
		engine: 'El motor de cálculo no se ha cargado. Vuelve a cargar la página.',
		linkPlace: 'No hemos encontrado el lugar de este enlace. Introduce los datos abajo.',
		timeZone: 'No hemos podido determinar la zona horaria de este lugar. Prueba a introducir a mano la diferencia con UTC.',
		calculation: 'Algo salió mal al calcular esta carta. Inténtalo de nuevo.'
	},
	result: {
		sun: 'Sol',
		moon: 'Luna',
		rising: 'Ascendente',
		sharedChart: 'Carta compartida',
		mismatch: 'Algo no cuadra en este cálculo',
		polarHouses: 'Placidus no está definido tan lejos del ecuador, así que se muestran las casas Porfirio.',
		unknownTime: 'Hora de nacimiento desconocida: la Luna puede variar hasta 7°, y las casas y el Ascendente quedan ocultos.',
		readingFocus: 'Enfoque de la lectura',
		imageError: 'No se pudo crear la imagen. Prueba con el archivo de texto.'
	},
	buttons: {
		download: 'Descargar',
		preparingImage: 'Preparando imagen…',
		share: 'Compartir',
		copyLink: 'Copiar enlace',
		copied: 'Copiado',
		deep: 'Lectura profunda y el año que viene',
		makeOwn: 'Haz tu propia carta',
		editDetails: 'Editar datos',
		gotIt: 'Entendido'
	},
	download: {
		image: 'Imagen',
		imageSub: 'PNG · rueda y tabla',
		text: 'Texto para la IA',
		textSub: '.txt · carta y prompt'
	},
	share: {
		on: (network: string) => `Compartir en ${network}`,
		moreApps: 'Más apps',
		privacy: 'Cualquiera con el enlace ve estos datos de nacimiento.',
		saved: 'Imagen guardada',
		savedDrop: 'Imagen guardada. Arrástrala a tu publicación',
		pasteNote: (keys: string) => `Imagen copiada. Pulsa ${keys} en la publicación`,
		sheetHint: 'Se abrirá el menú para compartir de tu teléfono: elige ahí la app',
		desktopHint: (keys: string) => `La imagen está copiada: pulsa ${keys} en la publicación`,
		formatLabel: 'Formato de imagen',
		formatTall: 'Estándar',
		formatInstagram: '4:5 para Instagram',
		downloadImage: 'Descargar imagen',
		nativeTitle: 'Mi carta natal',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Incógnito',
		incognitoHint: 'Sin enlace, fecha, hora ni lugar de nacimiento',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Modo incógnito activado'
	},
	deep: {
		title: 'Lectura profunda',
		body: 'Próximamente. Estamos viendo si a la gente le interesa. No se te ha cobrado nada.',
		hint: 'Mientras tanto, “Obtener mi lectura” te escribe una lectura aquí mismo.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Obtener mi lectura',
		open: 'Abrir mi lectura',
		getPair: 'Obtener la lectura de compatibilidad',
		openPair: 'Abrir la lectura de compatibilidad',
		sub: (topic: string) => `escrita aquí, solo para ti: ${topic}`,
		privacy: 'Tu carta (las posiciones de los planetas, nunca tu nombre) se envía a Claude de Anthropic para escribir la lectura. No se usa para entrenar, y no guardamos ni tu carta ni tu lectura.',
		title: (topic: string) => `Tu lectura · ${topic}`,
		titlePair: (topic: string) => `Compatibilidad · ${topic}`,
		close: 'Cerrar',
		notice: 'No guardamos tu lectura. Si sales de esta página o la recargas, se pierde, así que guárdala antes de irte.',
		writing: 'Escribiendo tu lectura…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Miramos el Sol, la Luna y los planetas…', 'Leemos los aspectos entre los planetas…', 'Vemos cómo se apoyan los planetas entre sí…', 'Notamos dónde tiran en direcciones opuestas…', 'Buscamos los temas más fuertes…'],
		strengths: 'Fortalezas',
		watchOut: 'A tener en cuenta',
		summary: 'En un párrafo',
		disclaimer: 'Una carta natal es un lenguaje simbólico para reflexionar, no un destino escrito.',
		keep: 'Esta lectura no se guarda en ningún sitio. Consérvala:',
		copy: 'Copiar texto',
		copied: 'Copiado',
		save: 'Guardar como .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copiar',
		saveShort: 'Guardar',
		more: 'Lee otra faceta de tu carta',
		morePair: 'Otra faceta de esta relación',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Si esta lectura te ha servido:',
		busy: 'Ya has pedido muchas lecturas por ahora. Vuelve más tarde.',
		unavailable: 'Las lecturas están descansando ahora mismo. Inténtalo más tarde.',
		stopped: 'La lectura se cortó antes de tiempo.',
		retry: 'Intentar de nuevo',
		/** Under a short reading's summary, over the plan offer. */
		shortNote: 'Esta fue la lectura corta. El plan tiene la completa.',
		/** The day's readings are used up: on the free account, and on the plan. */
		limitFree: '3 lecturas cortas al día. Mañana hay más, o todas con el plan.',
		limitPlan: '30 lecturas al día. Mañana hay más.',
		orb: (orb: string) => `orbe ${orb}`,
		house: (n: number) => `casa ${n}`
	},
	headings: {
		chartData: 'Datos de la carta',
		toTable: 'Ir a la tabla de datos de la carta'
	},
	table: {
		calculating: 'calculando…',
		retrograde: 'retrógrado',
		counts: (points: number, aspects: number) =>
			`${points} ${points === 1 ? 'punto' : 'puntos'} · ${aspects} ${aspects === 1 ? 'aspecto' : 'aspectos'}`,
		hint: 'Toca el nombre de un planeta o un aspecto para leer un breve significado.',
		inSign: (body: string, sign: string) => `${body} en ${sign}`,
		house: (n: number) => `Casa ${n}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) =>
			`${aspect}, orbe ${orb}°, ${applying ? 'en aplicación' : 'en separación'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elementos y modalidades',
		elements: { fire: 'FUE', air: 'AIRE', earth: 'TIE', water: 'AGUA' },
		modes: { cardinal: 'CAR', fixed: 'FIJO', mutable: 'MUT' }
	},
	wheel: {
		label: 'Rueda de la carta natal',
		skipLabel: 'Rueda de la carta natal. Pulsa para saltar la animación.'
	},
	image: {
		title: 'Carta natal',
		chartData: 'Datos de la carta',
		timeUnknown: 'hora desconocida',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Generado en',
		footer: 'Calculado con Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Código abierto (AGPL-3.0)',
		engine: 'Calculado con Swiss Ephemeris',
		places: 'Lugares: GeoNames (CC BY 4.0)',
		purpose: 'Para entretenimiento y autoconocimiento',
		privacy: 'Privacidad',
		/** The link to the terms page. */
		terms: 'Términos'
	},
	ai: {
		intro: [
			'Eres un astrólogo reflexivo y con experiencia. Lee la carta natal de abajo y',
			'explícala con un lenguaje sencillo y cálido para alguien sin conocimientos de astrología.'
		],
		focus: (topic: string) => `Enfoque: ${topic}.`,
		guidelinesTitle: 'Pautas:',
		guidelines: [
			'- Trata la astrología como una herramienta de autoconocimiento, no como una predicción del destino.',
			'- Nada de consejos médicos, legales ni financieros. Nada de predicciones de muerte, enfermedad o desgracias.',
			'- Empieza por el panorama general (Sol, Luna, Ascendente) y luego pasa a los temas más fuertes.',
			'- Menciona las posiciones concretas en las que basas cada punto.',
			'- Termina invitándome a hacer más preguntas.'
		],
		unknownTime: 'La hora de nacimiento es desconocida: ignora las casas, el Ascendente y el MC.',
		answerIn: 'Responde en español.'
	},
	topics: {
		personality: 'Personalidad',
		love: 'Amor y relaciones',
		work: 'Trabajo y propósito',
		year: 'El año que viene'
	},
	signs: ['Aries', 'Tauro', 'Géminis', 'Cáncer', 'Leo', 'Virgo', 'Libra', 'Escorpio', 'Sagitario', 'Capricornio', 'Acuario', 'Piscis'],
	bodies: {
		sun: 'Sol', moon: 'Luna', mercury: 'Mercurio', venus: 'Venus', mars: 'Marte', jupiter: 'Júpiter', saturn: 'Saturno',
		uranus: 'Urano', neptune: 'Neptuno', pluto: 'Plutón', node: 'Nodo', lilith: 'Lilith', chiron: 'Quirón',
		fortune: 'Fortuna', vertex: 'Vértice', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'conjunción', sextile: 'sextil', square: 'cuadratura', trine: 'trígono', opposition: 'oposición' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Compatibilidad por fecha de nacimiento: carta de sinastría gratis para dos | NatalView',
			description: 'Compara dos cartas natales gratis y sin registro: las dos ruedas una junto a la otra y los aspectos entre las dos cartas.'
		},
		add: 'Compatibilidad: añadir a una segunda persona',
		firstPerson: 'Primera persona',
		secondTitle: 'Segunda persona',
		next: 'Siguiente: segunda persona',
		edit: 'Editar',
		secondLocal: 'Su carta se calcula en tu navegador. Solo se guarda si entras y la guardas.',
		sameSettings: (s: string) => `Los mismos ajustes que la primera carta: ${s}`,
		show: 'Ver la compatibilidad',
		cancel: 'Cancelar',
		blocker: {
			date: 'Introduce su fecha de nacimiento.',
			time: 'Introduce su hora de nacimiento o marca “No sé la hora de nacimiento”.',
			place: 'Elige su lugar de nacimiento entre las sugerencias.'
		},
		and: (a: string, b: string) => `${a} y ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Compatibilidad compartida',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${total} ${total === 1 ? 'aspecto' : 'aspectos'} entre las dos cartas: ${harmonious} ${harmonious === 1 ? 'armónico' : 'armónicos'}, ${tense} ${tense === 1 ? 'tenso' : 'tensos'}, ${conjunctions} ${conjunctions === 1 ? 'conjunción' : 'conjunciones'}.`,
		closest: (list: string) => `Los más exactos: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} de ${aLabel} en ${aspect} con ${bBody} de ${bLabel}`,
		noContacts: 'No hay aspectos entre estas cartas dentro de los orbes.',
		unknownTime: (label: string) =>
			`${label}: la hora de nacimiento es desconocida, así que la Luna es aproximada y se omiten el Ascendente y las casas.`,
		timeUnknownCell: 'hora desconocida',
		change: 'Cambiar la segunda persona',
		back: 'Volver a una sola carta',
		privacy: 'Este enlace contiene los datos de nacimiento de dos personas.',
		crossTitle: 'Aspectos entre las cartas',
		crossCount: (n: number) => `${n} ${n === 1 ? 'aspecto' : 'aspectos'}`,
		aspect: 'Aspecto',
		orb: 'Orbe',
		chartDataOf: (label: string) => `Datos de la carta · ${label}`,
		linkPartial: 'No hemos podido abrir la segunda carta desde este enlace.',
		imageTitle: 'Compatibilidad',
		nativeTitle: 'Nuestra compatibilidad'
	},
	pairTopics: {
		love: 'Amor y romance',
		friendship: 'Amistad',
		work: 'Trabajo en común'
	},
	aiPair: {
		intro: [
			'Eres un astrólogo reflexivo y con experiencia.',
			'A continuación hay dos cartas natales, Person A y Person B, y los aspectos entre ellas. Explica con un lenguaje sencillo y cálido cómo encajan estas dos personas.'
		],
		focus: (topic: string) => `Enfoque: ${topic}.`,
		guidelinesTitle: 'Pautas:',
		guidelines: [
			'- Trata la astrología como una herramienta de reflexión, no como el destino. Nunca digas que una relación está condenada o predestinada.',
			'- Nada de consejos médicos, legales ni financieros.',
			'- Empieza por el panorama general de las dos personas (Sol, Luna, Ascendente) y luego pasa a los aspectos más fuertes entre las cartas.',
			'- Menciona los contactos concretos en los que basas cada punto.',
			'- Señala tanto las fortalezas como las fricciones, y cómo manejar esas fricciones.',
			'- Termina invitando a hacer más preguntas.'
		],
		unknownTime: (who: string) =>
			`La hora de nacimiento de ${who} es desconocida: ignora las casas, el Ascendente y el MC de ${who}, y trata la Luna de ${who} como aproximada.`
	},
	people: {
		title: 'Mi gente',
		header: 'Gente',
		edit: 'Editar',
		done: 'Listo',
		close: 'Cerrar',
		save: 'Guardar en Mi gente',
		saveAs: 'Guardar como',
		defaultMe: 'Yo',
		you: 'Tú',
		thisIsMe: 'Soy yo',
		notMe: 'No soy yo',
		meTag: 'yo',
		local: 'Se guarda en tu cuenta, cifrada.',
		cancel: 'Cancelar',
		saveButton: 'Guardar',
		savedAs: (name: string) => `Se guardó como ${name}`,
		getReading: (name: string) => `Obtener la lectura de ${name}`,
		openReading: (name: string) => `Abrir la lectura de ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Lectura de ${name} · ${topic}`,
		rename: 'Renombrar',
		forget: 'Olvidar',
		forgetAsk: (name: string) => `¿Olvidar a ${name}?`,
		forgetAll: 'Olvidar toda la lista',
		forgetAllAsk: '¿Olvidar a todas las personas de Mi gente?',
		storage: 'Se guardan en tu cuenta, cifradas, en cada dispositivo donde entres.',
		failed: 'No se pudo guardar. Revisa la conexión e inténtalo de nuevo.',
		orSomeoneNew: 'o alguien nuevo',
		newChart: 'Carta nueva',
		timeUnknown: 'hora desconocida'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Entrar',
		title: 'Entra en NatalView',
		lede: 'Tus cartas en todos tus dispositivos. Gratis y sin contraseña.',
		email: 'Correo',
		sendCode: 'Envíame un código',
		/** Between the email button and Google. */
		or: 'o',
		google: 'Continuar con Google',
		codeTitle: 'Revisa tu correo',
		codeSent: (email: string) => `Hemos enviado un código de 6 dígitos a ${email}.`,
		code: 'Código',
		/** The button under the code field. */
		verify: 'Entrar',
		resend: 'Enviar un código nuevo',
		resendIn: (s: number) => `Código nuevo en ${s} s`,
		otherEmail: 'Usar otro correo',
		errors: {
			email: 'Eso no parece una dirección de correo.',
			code: 'El código no coincide. Inténtalo de nuevo.',
			expired: 'El código ha caducado. Pide uno nuevo.',
			unavailable: 'Ahora mismo no se puede entrar por correo.',
			network: 'Sin conexión. Inténtalo de nuevo.',
			'too-many': 'Demasiados intentos. Espera un minuto y pide un código nuevo.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: '¿Primera vez aquí? Los mismos pasos crean tu cuenta gratuita. Tus cartas se guardan cifradas.',
		privacy: 'Privacidad',
		signedInAs: (email: string) => `Sesión iniciada como ${email}`,
		signOut: 'Cerrar sesión',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Entra para tener estas cartas en todos tus dispositivos.',
		deleteAccount: 'Eliminar cuenta',
		deleteAsk: '¿Eliminar tu cuenta y todas las cartas guardadas? No se puede deshacer.',
		deleteConfirm: 'Eliminar',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'Por seguridad, vuelve a entrar y luego elimina la cuenta.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Entra para guardar cartas en Mi gente.',
		/** The sign-in sheet's first line when a reading, or the text for AI, needs an account. */
		readNeedsAccount: 'Entra para leer tu carta. Es gratis.',
		readPlanNeedsAccount: 'Primero entra. Las lecturas de pareja, del cielo y de la carta védica forman parte del plan mensual.',
		textNeedsAccount: 'Entra para descargar el texto para IA. Es gratis.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'No se pudieron cargar tus cartas. Revisa la conexión y recarga la página.',
		signOutFailed: 'No se pudo cerrar la sesión. Revisa la conexión e inténtalo de nuevo.',
		empty: 'Aún no has guardado a nadie. Haz una carta y guárdala aquí.',
		/** The monthly plan: the offer card, the account line in My people, and the notice after paying. */
		plan: {
			title: 'Cada lectura, completa',
			/** The price keeps its figure; the words around it are the language's. */
			price: '$4.99 al mes',
			line1: 'Cada lectura completa: tu carta por temas, una pareja, el cielo de cualquier día, la carta védica',
			line2: 'Hasta 30 lecturas al día',
			line3: 'Cancela cuando quieras',
			reasonPlan: 'La lectura completa forma parte del plan mensual.',
			reasonLimit: 'Ya usaste las lecturas de hoy. El plan da hasta 30 al día.',
			get: 'Obtener el plan',
			fine: 'Pago con Stripe a través de Link. Al pagar se pueden añadir impuestos.',
			terms: 'Términos',
			unavailable: 'Los pagos no están disponibles ahora. Inténtalo más tarde.',
			failed: 'No se pudo iniciar el pago. Revisa la conexión e inténtalo de nuevo.',
			free: 'Cuenta gratuita',
			getMonthly: 'Obtener el plan mensual',
			/** `renews 17 Dec 2026` in My people. */
			renews: (date: string) => `Plan mensual · se renueva ${date}`,
			/** `ends 17 Dec 2026` in My people. */
			ends: (date: string) => `Plan mensual · termina ${date}`,
			manage: 'Gestionar',
			on: 'Tu plan mensual está activo.',
			dismiss: 'Cerrar'
		}
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Carta védica (Jyotish): carta natal gratis con nakshatras y dashas | NatalView',
			description: 'Tu carta natal védica, gratis y sin registro: la carta cuadrada, los nakshatras y tu periodo actual.'
		},
		titleBefore: 'Tu carta,',
		titleAccent: 'a la manera védica.',
		lede: 'Jyotish, también conocido como astrología védica: el zodiaco sideral, la carta cuadrada, los nakshatras y los periodos de tu vida.',
		style: { label: 'Estilo de la carta', north: 'Norte de la India', south: 'Sur de la India' },
		d1: 'Carta natal',
		d9: 'Navamsa (D9)',
		d9Note: 'La carta de la novena parte, que se lee junto a la carta natal para ver el lado interior de cada planeta.',
		table: {
			graha: 'Planeta',
			sign: 'Signo',
			degree: 'Grado',
			house: 'Casa',
			nakshatra: 'Nakshatra',
			approx: 'aprox.',
			pada: (n: number) => `pada ${n}`,
			or: (a: string, b: string) => `${a} o ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'ascendente',
		sanskrit: { sun: 'Surya', moon: 'Chandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Shukra', saturn: 'Shani', rahu: 'Rahu', ketu: 'Ketu' },
		abbr: { lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
		nakshatras: [
			'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
			'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
		],
		period: {
			now: 'Tu periodo actual',
			terms: 'periodo = mahadasha, subperiodo = antardasha',
			timeline: 'Los periodos de tu vida',
			current: 'ahora',
			subPeriods: 'Subperiodos',
			none: 'Ningún periodo en curso: el ciclo de 120 años contado desde este nacimiento ya terminó.',
			line: (maha: string, antar: string) => `Periodo: ${maha}, subperiodo: ${antar}`,
			until: (name: string, date: string) => `${name} hasta ${date}`
		},
		unknown: {
			chandra: 'Las casas se cuentan desde el signo de la Luna (Chandra lagna), porque la hora de nacimiento es desconocida.',
			noHouses: 'Este día la Luna cambia de signo, así que sin la hora de nacimiento la carta no tiene casas.',
			southOnly: 'Se muestra en el estilo del sur de la India: el del norte necesita una primera casa.',
			noDasha: 'Los periodos y la navamsa necesitan la hora de nacimiento: una hora de diferencia mueve las fechas varios meses. Añade tu hora de nacimiento para verlos.'
		},
		skipLabel: 'Carta védica. Pulsa para saltar la animación.',
		sharedChart: 'Una carta védica que alguien compartió',
		basis: {
			aspects: (a: string, b: string) => `Aspecto: ${a} sobre ${b}`,
			period: (maha: string, antar: string) => `Periodo ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · carta cuadrada y tabla', textSub: '.txt · carta, periodos y prompt' },
		share: { nativeTitle: 'Mi carta védica' },
		image: { title: 'Carta védica' },
		ai: {
			intro: [
				'Eres un astrólogo védico reflexivo y con experiencia. Lee la carta védica (Jyotish) de abajo y',
				'explícala con un lenguaje sencillo y cálido para alguien sin conocimientos de astrología.'
			],
			guidelines: [
				'- Trata la astrología como una herramienta de autoconocimiento, no como una predicción del destino.',
				'- Nada de consejos médicos, legales ni financieros. Nada de predicciones de muerte, enfermedad o desgracias.',
				'- Empieza por el panorama general (Lagna, signo lunar, nakshatra de la Luna) y luego pasa a los temas más fuertes y al periodo actual.',
				'- Menciona las posiciones concretas en las que basas cada punto.',
				'- Termina invitándome a hacer más preguntas.'
			],
			unknownTime: 'La hora de nacimiento es desconocida: no hay Lagna ni periodos. Las casas, si aparecen, se cuentan desde la Luna.'
		}
	},
	sky: {
		birthChart: 'Carta natal',
		withSky: 'Con el cielo de hoy',
		date: 'Fecha',
		prevDay: 'Día anterior',
		nextDay: 'Día siguiente',
		play: 'Reproducir',
		pause: 'Pausa',
		today: 'Hoy',
		yourSky: 'Tu cielo',
		strongest: 'Lo más fuerte este día',
		quiet: 'Ningún tránsito importante este día. Una etapa tranquila.',
		next12: 'Los próximos 12 meses',
		moon: (sign: string) => `Luna en ${sign}`,
		moonHouse: (sign: string, house: number) => `Luna en ${sign}, tu casa ${house}`,
		span: (start: string, end: string) => `de ${start} a ${end}`,
		exact: (day: string) => `exacto el ${day}`,
		wasExact: (day: string) => `fue exacto el ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} sobre ${n}`,
			sextile: (t: string, n: string) => `${t} en sextil con ${n}`,
			square: (t: string, n: string) => `${t} en cuadratura con ${n}`,
			trine: (t: string, n: string) => `${t} en trígono con ${n}`,
			opposition: (t: string, n: string) => `${t} en oposición a ${n}`
		},
		natal: {
			sun: 'tu Sol', moon: 'tu Luna', mercury: 'tu Mercurio', venus: 'tu Venus', mars: 'tu Marte',
			jupiter: 'tu Júpiter', saturn: 'tu Saturno', asc: 'tu Ascendente', mc: 'tu Medio Cielo'
		},
		theme: { jupiter: 'crecimiento y suerte', saturn: 'pruebas y estructura', uranus: 'cambio repentino', neptune: 'sueños y niebla', pluto: 'cambio profundo' },
		area: {
			sun: 'en quién eres', moon: 'en tus emociones', mercury: 'en cómo piensas y hablas', venus: 'en el amor y el dinero', mars: 'en tu impulso y tu enojo',
			jupiter: 'en tus esperanzas y creencias', saturn: 'en tus deberes', asc: 'en cómo te ven', mc: 'en tu carrera y tu reputación'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'General',
		readingToday: 'para tu cielo de hoy',
		readingOn: (date: string) => `para tu cielo del ${date}`,
		viewTitle: (date: string) => `Tu cielo · ${date}`
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Preguntas frecuentes',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Lo que *muestra* tu carta',
				body: [
					'Una carta natal es el cielo en el minuto y el lugar en que naciste: dónde estaban el **Sol, la Luna y los planetas** entre los doce signos, y en cuál de las **doce casas**, las áreas de la vida, cae cada uno.',
					'El **Ascendente** es el signo que asoma por el horizonte este en ese minuto. Cambia más o menos cada dos horas, y por eso importa la hora de nacimiento. Las líneas dentro de la rueda son los **aspectos**, los ángulos entre planetas que muestran cómo trabajan juntos.'
				],
				facts: [
					{ value: '12', label: 'signos del zodiaco' },
					{ value: '12', label: 'casas, una por cada área de la vida' },
					{ value: '~2', label: 'horas que dura un Ascendente' }
				]
			},
			pair: {
				title: 'Cómo funciona la *sinastría*',
				body: [
					'La sinastría coloca dos cartas natales una junto a la otra. Lo que cuenta es cómo **los planetas de una persona** se encuentran con **los de la otra**: los ángulos entre ellos, llamados aspectos.',
					'Los trígonos y sextiles muestran dónde todo **fluye con facilidad**, las cuadraturas y oposiciones dónde hay **roces que hacen crecer**, y las conjunciones dónde **se funden**. La lectura los mira en el amor, la amistad o el trabajo en común.'
				],
				facts: [
					{ value: '5', label: 'tipos de aspecto entre las cartas' },
					{ value: '3', label: 'enfoques de lectura: amor, amistad, trabajo' },
					{ value: '0', label: 'datos de nacimiento enviados a la IA' }
				]
			},
			vedic: {
				title: 'Por qué los signos se *mueven*',
				body: [
					'El zodiaco occidental empieza donde está el Sol en el equinoccio de primavera. Ese punto retrocede despacio respecto a las estrellas, cerca de **un grado cada 72 años**. El zodiaco védico sigue ligado a las estrellas, así que después de dos mil años hay unos **24° de diferencia** entre los dos.',
					'Así, un planeta en los **primeros 24° de un signo occidental** cae en el signo anterior en la carta védica. Un planeta más avanzado en el signo se queda donde está. Por eso algunos de tus signos se mueven y otros no, y por eso solo se mueven un signo hacia atrás.'
				],
				facts: [
					{ value: '24°', label: 'entre los dos zodiacos hoy' },
					{ value: '1°', label: 'más cada 72 años' },
					{ value: '~80%', label: 'de los Soles retroceden un signo' }
				]
			}
		},
		natal: [
			{ q: '¿NatalView es gratis?', a: 'La carta y la tabla completa de posiciones son gratis, sin cuenta. Una cuenta gratuita guarda tus cartas, escribe lecturas cortas (3 al día) y da el texto para la IA. El plan mensual, $4.99 al mes, tiene cada lectura completa.' },
			{ q: '¿Necesito mi hora exacta de nacimiento?', a: 'Para el Ascendente y las casas, sí: el Ascendente cambia más o menos cada dos horas. Sin la hora ves de todos modos cada planeta en su signo: basta con marcar “No sé la hora de nacimiento”.' },
			{ q: '¿Qué zodiaco y qué sistema de casas usa?', a: 'El zodiaco tropical y las casas Placidus, como en la mayor parte de la astrología occidental. En Ajustes puedes cambiar al zodiaco sideral o a otro sistema de casas, como Signos enteros, Koch o Iguales.' },
			{ q: '¿Qué precisión tiene la carta?', a: 'Las posiciones vienen de Swiss Ephemeris, los mismos datos que usa el software profesional de astrología, para el minuto y el lugar exactos de tu nacimiento, con la zona horaria y el horario de verano de esa fecha.' },
			{ q: '¿Se guardan mis datos de nacimiento?', a: 'Solo si los guardas en Mi gente: entonces se conservan cifrados en tu cuenta. Si no, tu carta se calcula en tu navegador, y tu fecha, hora y lugar de nacimiento y tu nombre nunca salen de él. Una lectura envía solo la carta calculada, y no se guarda nada.' }
		],
		pair: [
			{ q: '¿Cómo funciona aquí la compatibilidad?', a: 'Se calculan las dos cartas natales y se colocan una junto a la otra. Los aspectos entre los planetas de una persona y los de la otra muestran dónde todo fluye con facilidad y dónde hay roces, tal como se lee la sinastría en astrología.' },
			{ q: '¿Hacen falta las dos horas exactas de nacimiento?', a: 'Ayuda, pero no es obligatorio. Sin la hora, el Ascendente y las casas de esa persona quedan fuera, pero los planetas se comparan igualmente.' },
			{ q: '¿Es gratis?', a: 'Las dos cartas y la tabla de aspectos entre ellas son gratis, sin registro. La lectura completa de compatibilidad forma parte del plan mensual, $4.99 al mes.' },
			{ q: '¿Se guarda algo?', a: 'Solo lo que guardes en Mi gente, cifrado en tu cuenta. Si no, las dos cartas se calculan en tu navegador, y no se guarda nada de ninguna de las dos personas en ningún servidor. Una lectura envía solo las cartas calculadas, y no se guarda nada.' }
		],
		vedic: [
			{ q: '¿Cuál de los dos es el correcto?', a: 'Los dos, para lo que miden. El zodiaco occidental sigue las estaciones; el védico, las estrellas. La astrología occidental lee el primero y el Jyotish siempre ha leído el segundo.' },
			{ q: '¿Necesito mi hora de nacimiento?', a: 'Para el Ascendente, sí: cambia más o menos cada dos horas. El Sol no la necesita, y la Luna solo rara vez, el día en que cambia de signo. Sin la hora, las casas se cuentan desde el signo de la Luna (Chandra lagna).' },
			{ q: '¿Por qué mi Sol se mueve y mi Ascendente no?', a: 'Cada punto se mueve solo si está en los primeros 24° de su signo occidental. Tus puntos están en grados distintos, así que pueden caer de forma distinta.' },
			{ q: '¿Se guarda algo?', a: 'Solo lo que guardes en Mi gente, cifrado en tu cuenta. Si no, tu carta se calcula en tu navegador y tus datos de nacimiento nunca salen de él. Una lectura envía solo la carta calculada, y no se guarda nada.' },
			{ q: '¿Qué ayanamsa y qué casas usa?', a: 'La ayanamsa Lahiri, la más usada en la India, y casas de signos enteros, como en el Jyotish clásico.' },
			{ q: '¿Qué son los periodos (dashas)?', a: 'El sistema de dashas Vimshottari divide la vida en periodos, cada uno regido por un planeta. La página muestra el periodo en el que estás ahora, su subperiodo y cuándo termina ese subperiodo.' }
		]
	}
};

export default es;
