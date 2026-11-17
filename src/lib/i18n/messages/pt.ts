import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered',
	'form.tropical',
	'place.latitude',
	'place.longitude',
	'table.applyingShort',
	'table.separatingShort',
	'table.modes.mutable',
	'signs[6]',
	'bodies.lilith',
	'vedic.d9', 'vedic.table.nakshatra', 'vedic.table.pada',
];

/** Portuguese counts: 1 is singular, everything else (including 0) plural. */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const pt: Messages = {
	head: {
		title: 'NatalView: seu mapa astral exato, grátis e feito para IA',
		description: 'Seu mapa astral exato, grátis e sem cadastro. Entre na conta para uma leitura ou para baixar o mapa para a sua própria IA.'
	},
	hero: {
		titleBefore: 'O céu,',
		titleAccent: 'no instante',
		titleAfter: 'em que você chegou.',
		lede: 'Seu mapa exato, grátis. Entre na conta para uma leitura aqui mesmo ou pegue o texto para a sua própria IA.',
		pairTitleBefore: 'Dois céus,',
		pairTitleAccent: 'lado a lado.',
		pairLede: 'Você e alguém de quem gosta: veja onde os dois mapas se encontram.'
	},
	home: {
		tabsLabel: 'Mapa astral, compatibilidade ou mapa védico',
		single: 'Astral',
		pair: 'Casal',
		vedic: 'Védico',
		singleFull: 'Mapa astral',
		pairFull: 'Compatibilidade',
		vedicFull: 'Mapa védico (Jyotish)'
	},
	header: {
		tagline: 'Mapa grátis. Código aberto.',
		themeToggle: 'Alternar entre modo claro e escuro',
		light: 'Claro',
		dark: 'Escuro',
		language: 'Idioma'
	},
	form: {
		date: 'Data',
		dateFormatHint: 'DD.MM.AAAA',
		datePlaceholder: 'DD.MM.AAAA',
		noSuchDate: 'Essa data não existe',
		badDay: 'Dia: de 01 a 31',
		badMonth: 'Mês: de 01 a 12',
		calendar: 'Escolher a data no calendário',
		calendarTitle: 'Escolher no calendário',
		time: 'Hora',
		unknownTime: 'Não sei a hora de nascimento',
		future: 'Essa data está no futuro. Informe uma data de nascimento até hoje.',
		tooEarly: 'Calculamos mapas para nascimentos a partir de 1900.',
		offsetLabel: 'Fuso UTC',
		offsetSave: 'salvar',
		offsetCancel: 'cancelar',
		offsetEdit: 'editar',
		offsetReset: 'redefinir',
		offsetFormatError: 'Use um formato como +04:00 ou -05:30.',
		offsetSetByYou: 'definido por você',
		offsetLmt: 'hora média local',
		offsetDst: 'horário de verão',
		pre1970: 'Confira o fuso UTC para nascimentos antes de 1970',
		lmtNote: 'Antes dos fusos horários padronizados, os relógios seguiam o sol. Usamos a hora média local deste lugar.',
		limitedTesting: 'Este ano foi pouco testado. Ainda assim, as posições devem estar corretas.',
		overlap: (tz: string) => `Este horário aconteceu duas vezes no fuso ${tz}, porque os relógios foram atrasados. Qual deles?`,
		overlapFirst: (offset: string) => `Primeiro (${offset})`,
		overlapSecond: (offset: string) => `Segundo (${offset})`,
		gap: 'Aqui os relógios foram adiantados, então este horário não existiu.',
		gapUse: (time: string) => `Usar ${time}`,
		outOfRange: 'Podemos calcular nascimentos entre 1800 e 2399.',
		settings: 'Configurações',
		zodiac: 'Zodíaco',
		tropical: 'Tropical',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Casas',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Signos inteiros', koch: 'Koch', equal: 'Casas iguais',
			porphyry: 'Porfírio', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Nodo lunar',
		meanNode: 'Nodo médio',
		trueNode: 'Nodo verdadeiro',
		cast: 'Calcular meu mapa',
		privacy: 'Calculado no seu navegador. Só fica salvo se você entrar e salvar.'
	},
	place: {
		label: 'Local de nascimento',
		placeholder: 'Cidade, ex.: São Paulo ou Lisboa',
		formerly: (name: string) => `antiga ${name}`,
		also: (name: string) => `também ${name}`,
		noMatch: 'Nada encontrado. Tente outra grafia ou informe as coordenadas.',
		useCoordinates: 'Informar coordenadas',
		useCity: 'Buscar por cidade',
		latitude: 'Latitude',
		latitudePlaceholder: 'Latitude, ex.: 38.72',
		longitude: 'Longitude',
		longitudePlaceholder: 'Longitude, ex.: -9.14',
		timeZone: 'Fuso horário',
		useThese: 'Usar estas',
		loadError: 'Não foi possível carregar os locais. Verifique sua conexão ou informe as coordenadas.',
		rangeError: 'A latitude deve estar entre −90 e 90, e a longitude entre −180 e 180.'
	},
	blocker: {
		date: 'Informe sua data de nascimento.',
		time: 'Informe a hora de nascimento ou marque “Não sei a hora de nascimento”.',
		place: 'Escolha seu local de nascimento entre as sugestões.'
	},
	errors: {
		engine: 'O motor de cálculo não carregou. Recarregue a página.',
		linkPlace: 'Não encontramos o local deste link. Preencha os dados abaixo.',
		timeZone: 'Não conseguimos determinar o fuso horário deste local. Tente informar o fuso UTC manualmente.',
		calculation: 'Algo deu errado ao calcular este mapa. Tente novamente.'
	},
	result: {
		sun: 'Sol',
		moon: 'Lua',
		rising: 'Ascendente',
		sharedChart: 'Mapa compartilhado',
		mismatch: 'Algo parece estranho neste cálculo',
		polarHouses: 'O sistema Placidus não é definido tão longe do equador, então mostramos as casas Porfírio.',
		unknownTime: 'Hora de nascimento desconhecida: a Lua pode variar até 7°, e as casas e o Ascendente ficam ocultos.',
		readingFocus: 'Foco da leitura',
		imageError: 'Não foi possível criar a imagem. Tente o arquivo de texto.'
	},
	buttons: {
		download: 'Baixar',
		preparingImage: 'Preparando imagem…',
		share: 'Compartilhar',
		copyLink: 'Copiar link',
		copied: 'Copiado',
		deep: 'Leitura profunda, próximo ano',
		makeOwn: 'Faça o seu mapa',
		editDetails: 'Editar dados',
		gotIt: 'Entendi'
	},
	download: {
		image: 'Imagem',
		imageSub: 'PNG · mandala e tabela',
		text: 'Texto para IA',
		textSub: '.txt · mapa e prompt'
	},
	share: {
		on: (network: string) => `Compartilhar via ${network}`,
		moreApps: 'Mais apps',
		privacy: 'Quem tiver o link verá estes dados de nascimento.',
		saved: 'Imagem salva',
		savedDrop: 'Imagem salva. Arraste-a para a sua publicação',
		pasteNote: (keys: string) => `Imagem copiada. Pressione ${keys} na publicação`,
		sheetHint: 'O menu de compartilhamento do celular vai abrir: escolha o app lá',
		desktopHint: (keys: string) => `A imagem fica copiada: pressione ${keys} na publicação`,
		formatLabel: 'Formato da imagem',
		formatTall: 'Padrão',
		formatInstagram: '4:5 para o Instagram',
		downloadImage: 'Baixar imagem',
		nativeTitle: 'Meu mapa astral',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Anônimo',
		incognitoHint: 'Sem link, data, hora ou local de nascimento',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Modo anônimo ativado'
	},
	deep: {
		title: 'Leitura profunda',
		body: 'Em breve. Estamos vendo se as pessoas querem isso. Nada foi cobrado.',
		hint: 'Enquanto isso, “Receber minha leitura” escreve uma leitura para você aqui mesmo.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Receber minha leitura',
		open: 'Abrir minha leitura',
		getPair: 'Receber a leitura de compatibilidade',
		openPair: 'Abrir a leitura de compatibilidade',
		sub: (topic: string) => `escrita aqui, só para você: ${topic}`,
		privacy: 'Seu mapa (as posições dos planetas, nunca o seu nome) é enviado ao Claude, da Anthropic, para escrever a leitura. Ele não é usado para treinamento, e não guardamos nem o mapa nem a leitura.',
		title: (topic: string) => `Sua leitura · ${topic}`,
		titlePair: (topic: string) => `Compatibilidade · ${topic}`,
		close: 'Fechar',
		notice: 'Não guardamos sua leitura. Se você sair ou recarregar esta página, ela some, então salve antes de ir.',
		writing: 'Escrevendo sua leitura…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Olhando o Sol, a Lua e os planetas…', 'Lendo os aspectos entre os planetas…', 'Vendo como os planetas se apoiam…', 'Notando onde eles puxam para lados opostos…', 'Buscando os temas mais fortes…'],
		strengths: 'Pontos fortes',
		watchOut: 'Pontos de atenção',
		summary: 'Em um parágrafo',
		disclaimer: 'Um mapa natal é uma linguagem simbólica para reflexão, não um destino traçado.',
		keep: 'Esta leitura não fica salva em lugar nenhum. Guarde-a:',
		copy: 'Copiar texto',
		copied: 'Copiado',
		save: 'Salvar como .txt',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Copiar',
		saveShort: 'Salvar',
		more: 'Ler outro lado do seu mapa',
		morePair: 'Outro lado desta relação',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Se esta leitura foi útil para você:',
		busy: 'Por enquanto, você já recebeu muitas leituras. Volte mais tarde.',
		unavailable: 'As leituras estão descansando agora. Tente de novo mais tarde.',
		stopped: 'A leitura parou antes da hora.',
		retry: 'Tentar de novo',
		/** Under a short reading's summary, over the plan offer. */
		shortNote: 'Esta foi a leitura curta. O plano tem a completa.',
		/** The day's readings are used up: on the free account, and on the plan. */
		limitFree: '3 leituras curtas por dia. Amanhã há mais, ou todas com o plano.',
		limitPlan: '30 leituras por dia. Amanhã há mais.',
		orb: (orb: string) => `orbe ${orb}`,
		house: (n: number) => `casa ${n}`
	},
	headings: {
		chartData: 'Dados do mapa',
		toTable: 'Ir para a tabela de dados do mapa'
	},
	table: {
		calculating: 'calculando…',
		retrograde: 'retrógrado',
		counts: (points: number, aspects: number) => `${count(points, 'ponto', 'pontos')} · ${count(aspects, 'aspecto', 'aspectos')}`,
		hint: 'Toque no nome de um planeta ou num aspecto para ler um breve significado.',
		inSign: (body: string, sign: string) => `${body} em ${sign}`,
		house: (n: number) => `Casa ${n}`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, orbe ${orb}°, ${applying ? 'em aplicação' : 'em separação'}`,
		applyingShort: 'a',
		separatingShort: 's',
		elementsLabel: 'Elementos e modalidades',
		elements: { fire: 'FOGO', air: 'AR', earth: 'TERRA', water: 'ÁGUA' },
		modes: { cardinal: 'CARD', fixed: 'FIXO', mutable: 'MUT' }
	},
	wheel: {
		label: 'Mandala do mapa astral',
		skipLabel: 'Mandala do mapa astral. Toque para pular a animação.'
	},
	image: {
		title: 'Mapa astral',
		chartData: 'Dados do mapa',
		timeUnknown: 'hora desconhecida',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Gerado em',
		footer: 'Calculado com Swiss Ephemeris  ·  natalview.com'
	},
	footer: {
		source: 'Código aberto (AGPL-3.0)',
		engine: 'Calculado com Swiss Ephemeris',
		places: 'Locais: GeoNames (CC BY 4.0)',
		purpose: 'Para entretenimento e autoconhecimento',
		privacy: 'Privacidade',
		/** The link to the terms page. */
		terms: 'Termos'
	},
	ai: {
		intro: [
			'Você é um astrólogo atencioso e experiente. Leia o mapa natal abaixo e',
			'explique-o em linguagem simples e calorosa para alguém sem conhecimento de astrologia.'
		],
		focus: (topic: string) => `Foco: ${topic}.`,
		guidelinesTitle: 'Diretrizes:',
		guidelines: [
			'- Trate a astrologia como uma ferramenta de autoconhecimento, não como uma previsão do destino.',
			'- Nada de conselhos médicos, jurídicos ou financeiros. Nada de previsões de morte, doença ou desastre.',
			'- Comece pelo panorama geral (Sol, Lua, Ascendente) e depois passe aos temas mais fortes.',
			'- Cite as posições específicas em que cada ponto se baseia.',
			'- Termine me convidando a fazer mais perguntas.'
		],
		unknownTime: 'A hora de nascimento é desconhecida: ignore as casas, o Ascendente e o MC.',
		answerIn: 'Responda em português do Brasil.'
	},
	topics: {
		personality: 'Personalidade',
		love: 'Amor e relacionamentos',
		work: 'Trabalho e propósito',
		year: 'O ano que vem'
	},
	signs: ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'],
	bodies: {
		sun: 'Sol', moon: 'Lua', mercury: 'Mercúrio', venus: 'Vênus', mars: 'Marte', jupiter: 'Júpiter', saturn: 'Saturno',
		uranus: 'Urano', neptune: 'Netuno', pluto: 'Plutão', node: 'Nodo', lilith: 'Lilith', chiron: 'Quíron',
		fortune: 'Fortuna', vertex: 'Vértice', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'conjunção', sextile: 'sêxtil', square: 'quadratura', trine: 'trígono', opposition: 'oposição' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Compatibilidade por data de nascimento: mapa de sinastria grátis para dois | NatalView',
			description: 'Compare dois mapas astrais grátis e sem cadastro: as duas mandalas lado a lado e os aspectos entre vocês.'
		},
		add: 'Compatibilidade: adicionar uma segunda pessoa',
		firstPerson: 'Primeira pessoa',
		secondTitle: 'Segunda pessoa',
		next: 'Próximo: segunda pessoa',
		edit: 'Editar',
		secondLocal: 'O mapa da segunda pessoa é calculado no seu navegador. Só fica salvo se você entrar e salvar.',
		sameSettings: (s: string) => `Mesmas configurações do primeiro mapa: ${s}`,
		show: 'Ver a compatibilidade',
		cancel: 'Cancelar',
		blocker: {
			date: 'Informe a data de nascimento da segunda pessoa.',
			time: 'Informe a hora de nascimento da segunda pessoa ou marque “Não sei a hora de nascimento”.',
			place: 'Escolha o local de nascimento da segunda pessoa entre as sugestões.'
		},
		and: (a: string, b: string) => `${a} e ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Compatibilidade compartilhada',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`${count(total, 'aspecto', 'aspectos')} entre os dois mapas: ${count(harmonious, 'harmonioso', 'harmoniosos')}, ${count(tense, 'tenso', 'tensos')}, ${count(conjunctions, 'conjunção', 'conjunções')}.`,
		closest: (list: string) => `Os mais exatos: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} de ${aLabel} em ${aspect} com ${bBody} de ${bLabel}`,
		noContacts: 'Nenhum aspecto entre estes mapas dentro dos orbes.',
		unknownTime: (label: string) =>
			`${label}: a hora de nascimento é desconhecida, então a Lua é aproximada e o Ascendente e as casas ficam de fora.`,
		timeUnknownCell: 'hora desconhecida',
		change: 'Trocar a segunda pessoa',
		back: 'Voltar a um só mapa',
		privacy: 'Este link contém os dados de nascimento de duas pessoas.',
		crossTitle: 'Aspectos entre os mapas',
		crossCount: (n: number) => count(n, 'aspecto', 'aspectos'),
		aspect: 'Aspecto',
		orb: 'Orbe',
		chartDataOf: (label: string) => `Dados do mapa · ${label}`,
		linkPartial: 'Não foi possível abrir o segundo mapa a partir deste link.',
		imageTitle: 'Compatibilidade',
		nativeTitle: 'Nossa compatibilidade'
	},
	pairTopics: {
		love: 'Amor e romance',
		friendship: 'Amizade',
		work: 'Parceria no trabalho'
	},
	aiPair: {
		intro: [
			'Você é um astrólogo atencioso e experiente.',
			'Abaixo estão dois mapas natais, Person A e Person B, e os aspectos entre eles. Explique em linguagem simples e calorosa como essas duas pessoas se encaixam.'
		],
		focus: (topic: string) => `Foco: ${topic}.`,
		guidelinesTitle: 'Diretrizes:',
		guidelines: [
			'- Trate a astrologia como uma ferramenta de reflexão, não como destino. Nunca diga que uma relação está condenada ou predestinada.',
			'- Nada de conselhos médicos, jurídicos ou financeiros.',
			'- Comece pelo panorama geral de ambos (Sol, Lua, Ascendente) e depois passe aos aspectos mais fortes entre os mapas.',
			'- Cite os contatos específicos em que cada ponto se baseia.',
			'- Aponte tanto os pontos fortes quanto os atritos, e como lidar com os atritos.',
			'- Termine convidando a fazer mais perguntas.'
		],
		unknownTime: (who: string) =>
			`A hora de nascimento de ${who} é desconhecida: ignore as casas, o Ascendente e o MC de ${who}, e trate a Lua de ${who} como aproximada.`
	},
	people: {
		title: 'Minhas pessoas',
		header: 'Pessoas',
		edit: 'Editar',
		done: 'Pronto',
		close: 'Fechar',
		save: 'Salvar em Minhas pessoas',
		saveAs: 'Salvar como',
		defaultMe: 'Eu',
		you: 'Você',
		thisIsMe: 'Sou eu',
		notMe: 'Não sou eu',
		meTag: 'eu',
		local: 'Salvo na sua conta, com criptografia.',
		cancel: 'Cancelar',
		saveButton: 'Salvar',
		savedAs: (name: string) => `Salvo como ${name}`,
		getReading: (name: string) => `Receber a leitura de ${name}`,
		openReading: (name: string) => `Abrir a leitura de ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Leitura de ${name} · ${topic}`,
		rename: 'Renomear',
		forget: 'Esquecer',
		forgetAsk: (name: string) => `Esquecer ${name}?`,
		forgetAll: 'Esquecer todo mundo',
		forgetAllAsk: 'Esquecer todo mundo em Minhas pessoas?',
		storage: 'Ficam salvas na sua conta, com criptografia, em todo dispositivo em que você entrar.',
		failed: 'Não foi possível salvar. Confira a conexão e tente de novo.',
		orSomeoneNew: 'ou outra pessoa',
		newChart: 'Novo mapa',
		timeUnknown: 'hora desconhecida'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Entrar',
		title: 'Entrar no NatalView',
		lede: 'Seus mapas em todos os seus dispositivos. Grátis, sem senha.',
		email: 'E-mail',
		sendCode: 'Enviar código por e-mail',
		/** Between the email button and Google. */
		or: 'ou',
		google: 'Continuar com o Google',
		codeTitle: 'Confira seu e-mail',
		codeSent: (email: string) => `Enviamos um código de 6 dígitos para ${email}.`,
		code: 'Código',
		/** The button under the code field. */
		verify: 'Entrar',
		resend: 'Enviar novo código',
		resendIn: (s: number) => `Novo código em ${s} s`,
		otherEmail: 'Usar outro e-mail',
		errors: {
			email: 'Isso não parece um endereço de e-mail.',
			code: 'Esse código não confere. Tente de novo.',
			expired: 'Esse código expirou. Peça um novo.',
			unavailable: 'O login por e-mail não está disponível agora.',
			network: 'Sem conexão. Tente de novo.',
			'too-many': 'Tentativas demais. Espere um minuto e peça um novo código.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: 'Primeira vez aqui? Os mesmos passos criam sua conta grátis. Seus mapas ficam guardados com criptografia.',
		privacy: 'Privacidade',
		signedInAs: (email: string) => `Você entrou como ${email}`,
		signOut: 'Sair',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Entre para ter estes mapas em todos os seus dispositivos.',
		deleteAccount: 'Excluir conta',
		deleteAsk: 'Excluir sua conta e todos os mapas salvos? Isso não pode ser desfeito.',
		deleteConfirm: 'Excluir',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'Por segurança, entre de novo e depois exclua a conta.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Entre para salvar mapas em Minhas pessoas.',
		/** The sign-in sheet's first line when a reading, or the text for AI, needs an account. */
		readNeedsAccount: 'Entre para ler seu mapa. É grátis.',
		readPlanNeedsAccount: 'Primeiro entre. As leituras de casal, do céu e do mapa védico fazem parte do plano mensal.',
		textNeedsAccount: 'Entre para baixar o texto para IA. É grátis.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'Não foi possível carregar seus mapas. Confira a conexão e recarregue a página.',
		signOutFailed: 'Não foi possível sair. Confira a conexão e tente de novo.',
		empty: 'Você ainda não salvou ninguém. Faça um mapa e salve aqui.',
		/** The monthly plan: the offer card, the account line in My people, and the notice after paying. */
		plan: {
			title: 'Cada leitura, completa',
			/** The price keeps its figure; the words around it are the language's. */
			price: '$4.99 por mês',
			line1: 'Cada leitura completa: seu mapa por temas, um casal, o céu de qualquer dia, o mapa védico',
			line2: 'Até 30 leituras por dia',
			line3: 'Cancele quando quiser',
			reasonPlan: 'A leitura completa faz parte do plano mensal.',
			reasonLimit: 'Você usou as leituras de hoje. O plano dá até 30 por dia.',
			get: 'Assinar o plano',
			fine: 'Pagamento pela Stripe via Link. Impostos podem ser somados no pagamento.',
			terms: 'Termos',
			unavailable: 'Pagamentos indisponíveis agora. Tente de novo mais tarde.',
			failed: 'Não foi possível iniciar o pagamento. Verifique a conexão e tente de novo.',
			free: 'Conta gratuita',
			getMonthly: 'Assinar o plano mensal',
			/** `renews 17 Dec 2026` in My people. */
			renews: (date: string) => `Plano mensal · renova ${date}`,
			/** `ends 17 Dec 2026` in My people. */
			ends: (date: string) => `Plano mensal · termina ${date}`,
			manage: 'Gerenciar',
			on: 'Seu plano mensal está ativo.',
			dismiss: 'Fechar'
		}
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Mapa astral védico (Jyotish): mapa grátis com nakshatras e dashas | NatalView',
			description: 'Seu mapa astral védico, grátis e sem cadastro: o mapa quadrado, os nakshatras e seu período atual.'
		},
		titleBefore: 'Seu mapa,',
		titleAccent: 'do jeito védico.',
		lede: 'Jyotish, também chamada de astrologia védica: o zodíaco sideral, o mapa quadrado, os nakshatras e os períodos da sua vida.',
		style: { label: 'Estilo do mapa', north: 'Norte-indiano', south: 'Sul-indiano' },
		d1: 'Mapa astral',
		d9: 'Navamsa (D9)',
		d9Note: 'O mapa da nona parte, lido ao lado do mapa astral para mostrar o lado interior de cada planeta.',
		table: {
			graha: 'Planeta',
			sign: 'Signo',
			degree: 'Grau',
			house: 'Casa',
			nakshatra: 'Nakshatra',
			approx: 'cerca de',
			pada: (n: number) => `pada ${n}`,
			or: (a: string, b: string) => `${a} ou ${b}`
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
			now: 'Seu período atual',
			terms: 'período = mahadasha, subperíodo = antardasha',
			timeline: 'Os períodos da sua vida',
			current: 'agora',
			subPeriods: 'Subperíodos',
			none: 'Nenhum período em curso: o ciclo de 120 anos contado a partir deste nascimento já terminou.',
			line: (maha: string, antar: string) => `Período: ${maha}, subperíodo: ${antar}`,
			until: (name: string, date: string) => `${name} até ${date}`
		},
		unknown: {
			chandra: 'As casas são contadas a partir do signo da Lua (Chandra lagna), porque a hora de nascimento é desconhecida.',
			noHouses: 'Neste dia a Lua muda de signo, então sem a hora de nascimento o mapa não tem casas.',
			southOnly: 'Mostrado no estilo sul-indiano: o norte-indiano precisa de uma primeira casa.',
			noDasha: 'Os períodos e a navamsa precisam da hora de nascimento: uma hora muda as datas em meses. Adicione sua hora de nascimento para vê-los.'
		},
		skipLabel: 'Mapa védico. Toque para pular a animação.',
		sharedChart: 'Um mapa védico que alguém compartilhou',
		basis: {
			aspects: (a: string, b: string) => `Aspecto: ${a} sobre ${b}`,
			period: (maha: string, antar: string) => `Período ${maha} / ${antar}`
		},
		download: { imageSub: 'PNG · mapa quadrado e tabela', textSub: '.txt · mapa, períodos e prompt' },
		share: { nativeTitle: 'Meu mapa védico' },
		image: { title: 'Mapa védico' },
		ai: {
			intro: [
				'Você é um astrólogo védico atencioso e experiente. Leia o mapa védico (Jyotish) abaixo e',
				'explique-o em linguagem simples e calorosa para alguém sem conhecimento de astrologia.'
			],
			guidelines: [
				'- Trate a astrologia como uma ferramenta de autoconhecimento, não como uma previsão do destino.',
				'- Nada de conselhos médicos, jurídicos ou financeiros. Nada de previsões de morte, doença ou desastre.',
				'- Comece pelo panorama geral (Lagna, signo da Lua, nakshatra da Lua) e depois passe aos temas mais fortes e ao período atual.',
				'- Cite as posições específicas em que cada ponto se baseia.',
				'- Termine me convidando a fazer mais perguntas.'
			],
			unknownTime: 'A hora de nascimento é desconhecida: não há Lagna nem períodos. As casas, se aparecerem, são contadas a partir da Lua.'
		}
	},
	sky: {
		birthChart: 'Mapa natal',
		withSky: 'Com o céu de hoje',
		date: 'Data',
		prevDay: 'Dia anterior',
		nextDay: 'Próximo dia',
		play: 'Reproduzir',
		pause: 'Pausar',
		today: 'Hoje',
		yourSky: 'Seu céu',
		strongest: 'Os mais fortes neste dia',
		quiet: 'Nenhum trânsito importante neste dia. Uma fase tranquila.',
		next12: 'Os próximos 12 meses',
		moon: (sign: string) => `Lua em ${sign}`,
		moonHouse: (sign: string, house: number) => `Lua em ${sign}, na sua casa ${house}`,
		span: (start: string, end: string) => `de ${start} a ${end}`,
		exact: (day: string) => `exato em ${day}`,
		wasExact: (day: string) => `foi exato em ${day}`,
		name: {
			conjunction: (t: string, n: string) => `${t} sobre ${n}`,
			sextile: (t: string, n: string) => `${t} em sextil com ${n}`,
			square: (t: string, n: string) => `${t} em quadratura com ${n}`,
			trine: (t: string, n: string) => `${t} em trígono com ${n}`,
			opposition: (t: string, n: string) => `${t} em oposição a ${n}`
		},
		natal: {
			sun: 'seu Sol', moon: 'sua Lua', mercury: 'seu Mercúrio', venus: 'sua Vênus', mars: 'seu Marte',
			jupiter: 'seu Júpiter', saturn: 'seu Saturno', asc: 'seu Ascendente', mc: 'seu Meio do Céu'
		},
		theme: { jupiter: 'crescimento e sorte', saturn: 'provas e estrutura', uranus: 'mudança repentina', neptune: 'sonhos e névoa', pluto: 'transformação profunda' },
		area: {
			sun: 'em quem você é', moon: 'nas suas emoções', mercury: 'no seu jeito de pensar e falar', venus: 'no amor e no dinheiro', mars: 'na sua garra e na sua raiva',
			jupiter: 'nas suas esperanças e crenças', saturn: 'nos seus deveres', asc: 'em como os outros veem você', mc: 'na carreira e na reputação'
		},
		meaning: (theme: string, area: string) => `${theme} ${area}`,
		overall: 'Geral',
		readingToday: 'para o seu céu de hoje',
		readingOn: (date: string) => `para o seu céu em ${date}`,
		viewTitle: (date: string) => `Seu céu · ${date}`
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Perguntas frequentes',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'O que o seu mapa *mostra*',
				body: [
					'Um mapa astral é o céu no minuto e no lugar em que você nasceu: onde estavam o **Sol, a Lua e os planetas** entre os doze signos, e em qual das **doze casas**, as áreas da vida, cada um cai.',
					'O **Ascendente** é o signo que surge no horizonte leste naquele minuto. Ele muda mais ou menos a cada duas horas, e é por isso que a hora de nascimento importa. As linhas dentro da mandala são os **aspectos**, os ângulos entre os planetas que mostram como eles trabalham juntos.'
				],
				facts: [
					{ value: '12', label: 'signos do zodíaco' },
					{ value: '12', label: 'casas, uma para cada área da vida' },
					{ value: '~2', label: 'horas que dura um Ascendente' }
				]
			},
			pair: {
				title: 'Como funciona a *sinastria*',
				body: [
					'A sinastria coloca dois mapas astrais lado a lado. O que importa é como **os planetas de uma pessoa** encontram **os da outra**: os ângulos entre eles, chamados aspectos.',
					'Trígonos e sêxteis mostram onde as coisas **fluem com facilidade**, quadraturas e oposições onde vocês **se atritam e crescem**, e conjunções onde vocês **se fundem**. A leitura olha para eles no amor, na amizade ou no trabalho em conjunto.'
				],
				facts: [
					{ value: '5', label: 'tipos de aspecto entre os mapas' },
					{ value: '3', label: 'focos de leitura: amor, amizade, trabalho' },
					{ value: '0', label: 'dados de nascimento enviados à IA' }
				]
			},
			vedic: {
				title: 'Por que os signos *mudam*',
				body: [
					'O zodíaco ocidental começa onde o Sol está no equinócio de primavera. Esse ponto recua devagar em relação às estrelas, cerca de **um grau a cada 72 anos**. O zodíaco védico continua ligado às estrelas, então, depois de dois mil anos, há cerca de **24° de distância** entre os dois.',
					'Assim, um planeta nos **primeiros 24° de um signo ocidental** cai no signo anterior no mapa védico. Um planeta mais adiante no signo fica onde está. Por isso alguns dos seus signos mudam e outros não, e por isso eles só mudam um signo para trás.'
				],
				facts: [
					{ value: '24°', label: 'entre os dois zodíacos hoje' },
					{ value: '1°', label: 'a mais a cada 72 anos' },
					{ value: '~80%', label: 'dos Sóis voltam um signo' }
				]
			}
		},
		natal: [
			{ q: 'O NatalView é grátis?', a: 'O mapa e a tabela completa de posições são grátis, sem conta. Uma conta grátis guarda seus mapas, escreve leituras curtas (3 por dia) e dá o texto para IA. O plano mensal, $4.99 por mês, tem cada leitura completa.' },
			{ q: 'Preciso da hora exata de nascimento?', a: 'Para o Ascendente e as casas, sim: o Ascendente muda mais ou menos a cada duas horas. Sem a hora, você ainda vê cada planeta no seu signo: é só marcar “Não sei a hora de nascimento”.' },
			{ q: 'Qual zodíaco e qual sistema de casas o site usa?', a: 'O zodíaco tropical e as casas Placidus, como na maior parte da astrologia ocidental. Em Configurações você pode mudar para o zodíaco sideral ou para outro sistema de casas, como Signos inteiros, Koch ou Casas iguais.' },
			{ q: 'Qual é a precisão do mapa?', a: 'As posições vêm da Swiss Ephemeris, os mesmos dados usados por softwares profissionais de astrologia, para o minuto e o local exatos do seu nascimento, com o fuso horário e o horário de verão daquela data.' },
			{ q: 'Meus dados de nascimento ficam salvos?', a: 'Só se você salvá-los em Minhas pessoas: aí eles ficam guardados com criptografia na sua conta. Caso contrário, seu mapa é calculado no seu navegador, e sua data, hora e local de nascimento e seu nome nunca saem dele. Uma leitura envia só o mapa calculado, e nada é guardado.' }
		],
		pair: [
			{ q: 'Como funciona a compatibilidade aqui?', a: 'Os dois mapas astrais são calculados e colocados lado a lado. Os aspectos entre os planetas de uma pessoa e os da outra mostram onde vocês fluem com facilidade e onde há atrito, do jeito que a astrologia lê a sinastria.' },
			{ q: 'Precisa da hora exata de nascimento das duas pessoas?', a: 'Ajuda, mas não é obrigatório. Sem a hora, o Ascendente e as casas dessa pessoa ficam de fora, mas os planetas ainda são comparados.' },
			{ q: 'É grátis?', a: 'Os dois mapas e a tabela de aspectos entre eles são grátis, sem cadastro. A leitura completa de compatibilidade faz parte do plano mensal, $4.99 por mês.' },
			{ q: 'Alguma coisa fica salva?', a: 'Só o que você salvar em Minhas pessoas, com criptografia na sua conta. Caso contrário, os dois mapas são calculados no seu navegador, e nada sobre nenhuma das duas pessoas fica salvo em servidor. Uma leitura envia só os mapas calculados, e nada é guardado.' }
		],
		vedic: [
			{ q: 'Qual dos dois está certo?', a: 'Os dois, para o que medem. O zodíaco ocidental segue as estações, o védico segue as estrelas. A astrologia ocidental lê o primeiro, e a Jyotish sempre leu o segundo.' },
			{ q: 'Preciso da hora de nascimento?', a: 'Para o Ascendente, sim: ele muda mais ou menos a cada duas horas. O Sol não precisa dela, e a Lua só raramente, no dia em que muda de signo. Sem a hora, as casas são contadas a partir do signo da Lua (Chandra lagna).' },
			{ q: 'Por que meu Sol muda de signo, mas meu Ascendente não?', a: 'Cada ponto só muda se estiver nos primeiros 24° do seu signo ocidental. Seus pontos estão em graus diferentes, então podem cair de formas diferentes.' },
			{ q: 'Alguma coisa fica salva?', a: 'Só o que você salvar em Minhas pessoas, com criptografia na sua conta. Caso contrário, seu mapa é calculado no seu navegador, e seus dados de nascimento nunca saem dele. Uma leitura envia só o mapa calculado, e nada é guardado.' },
			{ q: 'Qual ayanamsa e quais casas ele usa?', a: 'A ayanamsa Lahiri, a mais usada na Índia, e casas de signos inteiros, como na Jyotish clássica.' },
			{ q: 'O que são os períodos (dashas)?', a: 'O sistema de dashas Vimshottari divide a vida em períodos, cada um regido por um planeta. A página mostra o período em que você está agora, o subperíodo e quando esse subperíodo termina.' }
		]
	}
};

export default pt;
