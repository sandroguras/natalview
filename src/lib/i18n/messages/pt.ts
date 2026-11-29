import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	// The price, as on Stripe's page.
	'year.price',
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
	// "Vênus nascente": the planet, then the kind, as in English.
	'astro.line', 'astro.places.km',
	'astro.kindShort.asc', 'astro.kindShort.dsc', 'astro.kindShort.mc', 'astro.kindShort.ic'
];

/** Portuguese counts: 1 is singular, everything else (including 0) plural. */
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "Your" before a body's name, by its gender: sua Lua, seu Sol. */
const yours = (body: string) => (['Lua', 'Vênus', 'Lilith', 'Fortuna'].includes(body) ? 'sua' : 'seu');

const pt: Messages = {
	/** "Your 2027, month by month": the year ahead from the transits to the chart, January free, the rest paid. */
	year: {
		button: 'Seu 2027, mês a mês',
		price: '$9',
		title: 'Seu 2027, mês a mês',
		lead: 'Doze capítulos a partir dos trânsitos exatos sobre o seu próprio mapa, com as datas em que cada um começa, chega ao auge e termina.',
		free: 'Grátis',
		writing: 'Escrevendo este mês…',
		quiet: 'Nenhum planeta lento toca o seu mapa neste mês: um mês mais tranquilo para os temas de longo prazo.',
		begins: (date: string) => `começa em ${date}`,
		exact: (date: string) => `exato em ${date}`,
		since: (date: string) => `desde ${date}`,
		until: (date: string) => `até ${date}`,
		newMoon: (date: string, sign: string, house: number | null) => `Lua nova em ${date}, em ${sign}${house ? `, na sua casa ${house}` : ''}`,
		fullMoon: (date: string, sign: string, house: number | null) => `Lua cheia em ${date}, em ${sign}${house ? `, na sua casa ${house}` : ''}`,
		inShort: 'Em poucas palavras',
		offerTitle: 'O ano inteiro',
		points: [
			'Doze capítulos, um para cada mês, escritos para o seu mapa',
			'Cada trânsito com as datas exatas, para você conferir em qualquer site de mapa astral',
			'Um arquivo de calendário com as suas datas-chave, para o celular',
			'O 2027 de mais uma pessoa incluído, para o seu amor ou um amigo',
			'Reembolso em até 7 dias, sem perguntas'
		],
		buy: 'Receber o ano inteiro',
		buyNote: 'Um único pagamento pelo Stripe: cartão, Apple Pay ou Google Pay. Sem conta, sem assinatura. Depois você volta aqui para ler.',
		opening: 'Abrindo a página de pagamento…',
		closed: 'Os pagamentos ainda não estão abertos. Tente de novo mais tarde.',
		paidTitle: 'O ano inteiro é seu',
		paidLead: 'Obrigado. Os meses são escritos um a um, e você pode lê-los conforme chegam. Eles ficam neste navegador.',
		onePlus: 'Mais uma pessoa está incluída: abra o mapa dela (Minhas pessoas ou um novo mapa) e toque em “Seu 2027” lá.',
		full: 'Esta compra já cobre duas pessoas. O ano de outra pessoa é uma nova compra.',
		unpaid: 'Não foi possível confirmar o pagamento. Se houve alguma cobrança, escreva para privacy@natalview.com e vamos resolver isso.',
		failed: 'Não foi possível escrever este mês agora.',
		retry: 'Tentar de novo',
		saveCalendar: 'Arquivo de calendário',
		savePdf: 'Salvar como PDF',
		saveText: 'Salvar como texto',
		calExact: (name: string) => `${name}: exato`,
		calBegins: (name: string) => `${name}: começa`,
		product: 'Seu 2027, mês a mês',
		productLine: 'Doze capítulos a partir dos trânsitos exatos sobre o seu mapa astral, com as datas, um arquivo de calendário e mais uma pessoa incluída.',
		privacy: 'Seu mapa (as posições dos planetas, nunca sua data de nascimento ou seu nome) e os planetas de cada mês são enviados ao Claude, da Anthropic, para escrever os capítulos. Não guardamos nenhum dos dois.'
	},
	/** The About page: what the site is, who makes it, how charts and readings are made, what stays private. */
	about: {
		head: {
			title: 'Sobre o NatalView: como são feitos o seu mapa e a sua leitura',
			description: 'Quem faz o NatalView, como o mapa é calculado com a Swiss Ephemeris, como a leitura da IA é escrita a partir das posições exatas e o que nunca sai do seu navegador.'
		}
	},
	head: {
		title: 'NatalView: seu mapa astral exato, grátis e feito para IA',
		description: 'Seu mapa astral exato, grátis e sem cadastro. Receba uma leitura grátis aqui mesmo ou baixe para a sua própria IA.'
	},
	hero: {
		titleBefore: 'O céu,',
		titleAccent: 'no instante',
		titleAfter: 'em que você chegou.',
		lede: 'Seu mapa exato, com uma leitura grátis aqui mesmo. Ou baixe para a sua própria IA.',
		pairTitleBefore: 'Dois céus,',
		pairTitleAccent: 'lado a lado.',
		pairLede: 'Você e alguém de quem gosta: veja onde os dois mapas se encontram.'
	},
	home: {
		tabsLabel: 'Mapa astral, compatibilidade, mapa védico ou mapa-múndi de astrocartografia',
		single: 'Astral',
		pair: 'Casal',
		vedic: 'Védico',
		map: 'Mundo',
		singleFull: 'Mapa astral',
		pairFull: 'Compatibilidade',
		vedicFull: 'Mapa védico (Jyotish)',
		mapFull: 'Mapa-múndi de astrocartografia'
	},
	header: {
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
		privacy: 'Calculado no seu navegador. Nada fica salvo em servidor.'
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
		hint: 'Enquanto isso, “Receber minha leitura” escreve uma leitura grátis para você aqui mesmo.'
	},
	question: {
		button: 'Faça uma pergunta ao seu mapa',
		buttonOf: (name: string) => `Pergunte sobre o mapa de ${name}`,
		left: (n: number) => (n === 1 ? 'Hoje resta 1 pergunta grátis' : `Hoje restam ${n} perguntas grátis`),
		noneLeft: 'Hoje não restam perguntas grátis',
		title: 'Pergunte ao seu mapa',
		titleOf: (name: string) => `Pergunta sobre o mapa de ${name}`,
		label: 'Sua pergunta',
		placeholder: 'Por exemplo: por que é difícil para mim desacelerar?',
		placeholderOther: 'Por exemplo: o que ajuda essa pessoa a se sentir em paz?',
		examplesLabel: 'Ou escolha uma:',
		examples: ['Que tipo de trabalho combina comigo?', 'Do que eu preciso no amor?', 'Como eu recarrego melhor as energias?'],
		examplesOther: ['Que tipo de trabalho combina com essa pessoa?', 'Do que essa pessoa precisa no amor?', 'Como essa pessoa recarrega melhor as energias?'],
		ask: 'Perguntar',
		privacy: 'Sua pergunta e o mapa (as posições dos planetas, nunca um nome) são enviados ao Claude, da Anthropic, para escrever a resposta. Eles não são usados para treinamento, e não guardamos nenhum dos dois. Não escreva nada que você não queira enviar.',
		notice: 'Não guardamos as respostas. Copie uma se quiser guardá-la.',
		asked: 'Sua pergunta',
		short: 'Em poucas palavras',
		writing: 'Escrevendo a resposta…',
		limit: 'Você já usou as 3 perguntas grátis de hoje. Cada uma volta 24 horas depois da resposta. Enquanto isso, você pode continuar perguntando no nosso bot do Telegram.',
		limitBot: 'Perguntar no Telegram'
	},
	bot: {
		title: 'Seu mapa no Telegram',
		sub: 'Guarde no nosso bot e faça perguntas',
		pairTitle: 'Compatibilidade no Telegram',
		pairSub: 'Uma leitura completa de compatibilidade no nosso bot'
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
		tipLead: 'As leituras aqui são grátis. Se esta foi útil para você:',
		busy: 'Por enquanto, você já recebeu muitas leituras. Volte mais tarde.',
		unavailable: 'As leituras estão descansando agora. Tente de novo mais tarde.',
		stopped: 'A leitura parou antes da hora.',
		retry: 'Tentar de novo',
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
		bot: 'Bot do Telegram',
		/** Link to the About page. */
		about: 'Sobre'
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
			description: 'Compare dois mapas astrais grátis e sem cadastro: as duas mandalas lado a lado, os aspectos entre vocês e uma leitura escrita aqui mesmo na página.'
		},
		add: 'Compatibilidade: adicionar uma segunda pessoa',
		firstPerson: 'Primeira pessoa',
		secondTitle: 'Segunda pessoa',
		next: 'Próximo: segunda pessoa',
		edit: 'Editar',
		secondLocal: 'O mapa da segunda pessoa é calculado no seu navegador. Nada fica salvo em servidor.',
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
		closestHead: 'Os aspectos mais exatos',
		angles: { asc: 'Ascendente', mc: 'Meio do Céu' },
		/** `aLabel` / `bLabel`: null for the visitor's own chart, which is "you" here, never its sign. */
		contact: (aLabel: string | null, aBody: string, aspect: string, bLabel: string | null, bBody: string) =>
			`${aLabel === null ? `${yours(aBody)} ${aBody}` : `${aBody} de ${aLabel}`} em ${aspect} com ${bLabel === null ? `${yours(bBody)} ${bBody}` : `${bBody} de ${bLabel}`}`,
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
		local: 'Salvo só neste navegador. Nada vai para um servidor.',
		cancel: 'Cancelar',
		saveButton: 'Salvar',
		savedAs: (name: string) => `Salvo como ${name}`,
		getReading: (name: string) => `Receber a leitura de ${name}`,
		openReading: (name: string) => `Abrir a leitura de ${name}`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `Leitura de ${name} · ${topic}`,
		/** At the end of a saved person's reading, over the other topics (on your own chart: reading.more). */
		moreOf: (name: string) => `Ler outro lado do mapa de ${name}`,
		/** The same at the end of a pair reading of two saved people, neither of them the visitor ("Anna and Tanya"). */
		morePairOf: (pair: string) => `Outro lado da relação entre ${pair}`,
		rename: 'Renomear',
		forget: 'Esquecer',
		forgetAsk: (name: string) => `Esquecer ${name}?`,
		forgetAll: 'Esquecer todo mundo',
		forgetAllAsk: 'Esquecer todas as pessoas salvas neste navegador?',
		storage: 'Ficam salvas só neste navegador, neste dispositivo. Limpar os dados do site no navegador também as apaga.',
		failed: 'Este navegador não permitiu salvar. Janelas anônimas costumam bloquear isso.',
		orSomeoneNew: 'ou outra pessoa',
		newChart: 'Novo mapa',
		timeUnknown: 'hora desconhecida'
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Mapa astral védico (Jyotish): mapa grátis com nakshatras e dashas | NatalView',
			description: 'Seu mapa astral védico, grátis e sem cadastro: o mapa quadrado, os nakshatras, seu período atual e uma leitura escrita aqui mesmo na página.'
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
			hint: 'Toque no nome de um planeta para ler um breve significado.',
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
	/** The astrocartography page: the birth chart's planets as lines on a world map. */
	astro: {
		head: {
			title: 'Astrocartografia: mapa grátis de onde seus planetas são mais fortes | NatalView',
			description: 'Sua astrocartografia, grátis e sem cadastro: onde cada planeta do seu mapa astral estava nascendo, se pondo ou no alto do céu, e quais linhas passam perto de qualquer cidade.'
		},
		titleBefore: 'Seus planetas,',
		titleAccent: 'no mapa-múndi.',
		lede: 'Descubra as cidades que mais combinam com você segundo a astrologia: para o amor, a carreira, o lar e mais. São os lugares perto das linhas dos seus planetas no minuto em que você nasceu.',
		timeNote: 'O mapa-múndi precisa da sua hora de nascimento: cada 4 minutos de erro deslocam as linhas cerca de 100 km.',
		needTime: 'O mapa-múndi precisa de uma hora de nascimento. A Terra gira um grau a cada quatro minutos, então, sem ela, as linhas poderiam passar por qualquer lugar. Adicione a hora, mesmo que aproximada, ou veja seu mapa astral sem ela.',
		seeChart: 'Ver meu mapa astral sem a hora',
		showMap: 'Ver minhas melhores cidades',
		/** The four kinds of line: "Vênus nascente", "Saturno sob os pés". */
		kinds: { asc: 'nascente', dsc: 'poente', mc: 'no alto do céu', ic: 'sob os pés' },
		kindShort: { asc: 'AS', dsc: 'DS', mc: 'MC', ic: 'IC' },
		line: (planet: string, kind: string) => `${planet} ${kind}`,
		/** What the places are ranked for: the pills over the map. */
		themes: { overall: 'No geral', love: 'Amor', career: 'Carreira', home: 'Lar e calma', luck: 'Sorte e expansão', creative: 'Criatividade' },
		themesLabel: 'O que os lugares favorecem',
		map: {
			label: 'Mapa-múndi com as suas linhas planetárias e os lugares que combinam com você',
			zoomIn: 'Aproximar',
			zoomOut: 'Afastar',
			/** The button that turns the flat map into a globe, and back. */
			globe: 'Globo',
			flat: 'Mapa plano'
		},
		places: {
			title: 'Lugares que combinam com você',
			sub: 'Países ordenados pela sua melhor cidade: quanto mais perto passam as suas linhas para este tema, mais alto.',
			onLine: 'sobre uma linha',
			km: (km: string) => `${km} km`,
			back: 'Todos os lugares',
			why: (city: string) => `Por que ${city}`,
			/** "Vênus no alto do céu, a 60 km a leste de Moscou". */
			near: (line: string, km: string, side: 'east' | 'west') => `${line}, a ${km} km a ${side === 'east' ? 'leste' : 'oeste'}`,
			through: (line: string) => `${line}, passando pela cidade`,
			also: (list: string) => `Também por perto: ${list}.`
		},
		city: {
			label: 'Consultar uma cidade',
			placeholder: 'Cidade, ex.: Lisboa ou Tóquio',
			near: 'Linhas perto daqui',
			none: 'Nenhuma linha a menos de 700 km daqui.',
			/** One line near the city: "180 km a oeste". */
			distance: (km: string, side: 'east' | 'west') => `${km} km a ${side === 'east' ? 'leste' : 'oeste'}`,
			strong: 'forte aqui',
			felt: 'sentida aqui',
			angles: (rising: string, mc: string) => `Aqui, seu Ascendente seria ${rising}, e seu Meio do Céu, ${mc}.`
		},
		download: { text: 'Lugares em texto', imageSub: 'PNG · o mapa e os seus lugares', textSub: '.txt · os seus lugares em cada tema' },
		share: { nativeTitle: 'Meu mapa de astrocartografia' },
		image: { brand: 'Astrocartografia' },
		reading: {
			more: 'Esta cidade para outro tema',
			get: 'Receber minha leitura da cidade',
			open: 'Abrir minha leitura da cidade',
			privacy: 'Seu mapa (as posições dos planetas, nunca o seu nome nem seus dados de nascimento) e o nome desta cidade são enviados ao Claude, da Anthropic, para escrever a leitura. Eles não são usados para treinamento, e não guardamos nenhum dos dois.'
		},
		pair: { show: 'Ver lugares para vocês dois', title: 'Lugares para vocês dois', sub: 'Países pela melhor cidade para os dois: perto das linhas de cada um.', back: 'Voltar ao meu mapa' },
		reflect: 'Para autoconhecimento: as linhas descrevem tendências que os astrólogos veem nos lugares, não são conselhos para se mudar ou viajar.'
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
					{ value: '0', label: 'dados das duas pessoas salvos em servidor' }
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
			},
			astro: {
				title: 'Como as *linhas* são traçadas',
				body: [
					'No minuto em que você nasceu, cada planeta estava **nascendo** em algum lugar da Terra, **se pondo** em outro, **no alto do céu** ao longo de um meridiano e **sob os pés** ao longo do meridiano oposto. Ligar esses lugares dá quatro linhas por planeta.',
					'Os astrólogos leem um lugar **perto de uma linha** como um lugar onde os temas daquele planeta ganham destaque. A Terra gira um grau a cada quatro minutos, então é a **hora de nascimento** que decide por onde passam as linhas.'
				],
				facts: [
					{ value: '40', label: 'linhas: quatro para cada um dos dez planetas' },
					{ value: '~100 km', label: 'que uma linha se desloca com 4 minutos de diferença' },
					{ value: '0', label: 'serviços de mapas que veem onde você olha' }
				]
			}
		},
		natal: [
			{ q: 'O NatalView é grátis?', a: 'Sim. O mapa, a tabela completa de posições e a leitura nesta página são grátis, e não é preciso fazer cadastro.' },
			{ q: 'Preciso da hora exata de nascimento?', a: 'Para o Ascendente e as casas, sim: o Ascendente muda mais ou menos a cada duas horas. Sem a hora, você ainda vê cada planeta no seu signo: é só marcar “Não sei a hora de nascimento”.' },
			{ q: 'Qual zodíaco e qual sistema de casas o site usa?', a: 'O zodíaco tropical e as casas Placidus, como na maior parte da astrologia ocidental. Em Configurações você pode mudar para o zodíaco sideral ou para outro sistema de casas, como Signos inteiros, Koch ou Casas iguais.' },
			{ q: 'Qual é a precisão do mapa?', a: 'As posições vêm da Swiss Ephemeris, os mesmos dados usados por softwares profissionais de astrologia, para o minuto e o local exatos do seu nascimento, com o fuso horário e o horário de verão daquela data.' },
			{ q: 'Meus dados de nascimento ficam salvos?', a: 'Não. Seu mapa é calculado no seu navegador, e sua data, hora e local de nascimento e seu nome nunca saem dele. Uma leitura envia só o mapa calculado, e nada é guardado.' }
		],
		pair: [
			{ q: 'Como funciona a compatibilidade aqui?', a: 'Os dois mapas astrais são calculados e colocados lado a lado. Os aspectos entre os planetas de uma pessoa e os da outra mostram onde vocês fluem com facilidade e onde há atrito, do jeito que a astrologia lê a sinastria.' },
			{ q: 'Precisa da hora exata de nascimento das duas pessoas?', a: 'Ajuda, mas não é obrigatório. Sem a hora, o Ascendente e as casas dessa pessoa ficam de fora, mas os planetas ainda são comparados.' },
			{ q: 'É grátis?', a: 'Sim. Os dois mapas, a tabela de aspectos entre eles e a leitura nesta página são grátis, sem cadastro.' },
			{ q: 'Alguma coisa fica salva?', a: 'Não. Os dois mapas são calculados no seu navegador, e nada sobre nenhuma das duas pessoas fica salvo em servidor. Uma leitura envia só os mapas calculados, e nada é guardado.' }
		],
		vedic: [
			{ q: 'Qual dos dois está certo?', a: 'Os dois, para o que medem. O zodíaco ocidental segue as estações, o védico segue as estrelas. A astrologia ocidental lê o primeiro, e a Jyotish sempre leu o segundo.' },
			{ q: 'Preciso da hora de nascimento?', a: 'Para o Ascendente, sim: ele muda mais ou menos a cada duas horas. O Sol não precisa dela, e a Lua só raramente, no dia em que muda de signo. Sem a hora, as casas são contadas a partir do signo da Lua (Chandra lagna).' },
			{ q: 'Por que meu Sol muda de signo, mas meu Ascendente não?', a: 'Cada ponto só muda se estiver nos primeiros 24° do seu signo ocidental. Seus pontos estão em graus diferentes, então podem cair de formas diferentes.' },
			{ q: 'Alguma coisa fica salva?', a: 'Não. Seu mapa é calculado no seu navegador, e seus dados de nascimento nunca saem dele. Uma leitura envia só o mapa calculado, e nada é guardado.' },
			{ q: 'Qual ayanamsa e quais casas ele usa?', a: 'A ayanamsa Lahiri, a mais usada na Índia, e casas de signos inteiros, como na Jyotish clássica.' },
			{ q: 'O que são os períodos (dashas)?', a: 'O sistema de dashas Vimshottari divide a vida em períodos, cada um regido por um planeta. A página mostra o período em que você está agora, o subperíodo e quando esse subperíodo termina.' }
		],
		astro: [
			{ q: 'O que é astrocartografia?', a: 'É o seu mapa astral sobre o mapa-múndi: as linhas onde cada planeta estava nascendo, se pondo, no alto do céu ou sob os seus pés no minuto em que você nasceu. Os astrólogos a usam para pensar em lugares para morar, trabalhar ou viajar.' },
			{ q: 'Preciso da hora exata de nascimento?', a: 'Sim. A Terra gira um grau a cada quatro minutos, então 4 minutos de erro deslocam cada linha cerca de 100 km no equador. Sem a hora, não há mapa.' },
			{ q: 'Até que distância uma linha conta?', a: 'Até cerca de 300 km, uma linha costuma ser lida como forte, e até cerca de 700 km, como ainda sentida. Mais longe que isso, ela não entra na lista de uma cidade.' },
			{ q: 'Devo me mudar por causa de uma linha?', a: 'Não. As linhas descrevem tendências que os astrólogos veem nos lugares, para o autoconhecimento. Uma mudança depende de muito mais do que um mapa.' },
			{ q: 'Alguma coisa é enviada para algum lugar?', a: 'Para o mapa-múndi, não: ele é desenhado no seu navegador a partir de dados cartográficos que vêm com o site, e seus dados de nascimento e as cidades que você consulta nunca saem dele. Só quando você pede a leitura de uma cidade, as posições dos planetas do seu mapa natal e o nome dessa cidade são enviados ao Claude, da Anthropic, para escrevê-la, nunca o seu nome nem seus dados de nascimento.' }
		]
	}
};

export default pt;
