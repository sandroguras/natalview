import type { Messages } from '../index';

/** Long texts checked on a 375 px phone screen (fit on one line). */
export const checkedOnPhone: string[] = ['buttons.copyLink'];

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
export const sameAsEnglish: string[] = [
	'pair.numbered', 'pair.orb', 'reading.orb', 'bodies.mars', 'bodies.lilith', 'bodies.vertex',
];

const tr: Messages = {
	head: {
		title: 'NatalView: kesin doğum haritan, ücretsiz ve yapay zekâ için hazır',
		description: 'Kesin doğum haritan, ücretsiz ve üyelik gerektirmeden. Yorum almak ya da kendi yapay zekân için indirmek üzere giriş yap.'
	},
	hero: {
		titleBefore: 'Gökyüzü,',
		titleAccent: 'dünyaya geldiğin',
		titleAfter: 'o an.',
		lede: 'Kesin doğum haritan ücretsiz. Burada yorum almak ya da kendi yapay zekân için metin indirmek üzere giriş yap.',
		pairTitleBefore: 'İki gökyüzü,',
		pairTitleAccent: 'yan yana.',
		pairLede: 'Sen ve değer verdiğin biri: haritalarınızın nerede buluştuğunu gör.'
	},
	home: {
		tabsLabel: 'Doğum haritası, uyum ya da Vedik harita',
		single: 'Doğum',
		pair: 'Uyum',
		vedic: 'Vedik',
		singleFull: 'Doğum haritası',
		pairFull: 'Uyum',
		vedicFull: 'Vedik harita (Jyotish)'
	},
	header: {
		tagline: 'Ücretsiz harita. Açık kaynak.',
		themeToggle: 'Açık ya da koyu moda geç',
		light: 'Açık',
		dark: 'Koyu',
		language: 'Dil'
	},
	form: {
		date: 'Tarih',
		dateFormatHint: 'GG.AA.YYYY',
		datePlaceholder: 'GG.AA.YYYY',
		noSuchDate: 'Böyle bir tarih yok',
		badDay: 'Gün: 01 ile 31 arası',
		badMonth: 'Ay: 01 ile 12 arası',
		calendar: 'Tarihi takvimden seç',
		calendarTitle: 'Takvimden seç',
		time: 'Saat',
		unknownTime: 'Doğum saatimi bilmiyorum',
		future: 'Bu tarih gelecekte. Bugüne kadar olan bir doğum tarihi gir.',
		tooEarly: '1900 ve sonrasındaki doğumlar için harita hesaplıyoruz.',
		offsetLabel: 'UTC farkı',
		offsetSave: 'kaydet',
		offsetCancel: 'vazgeç',
		offsetEdit: 'düzenle',
		offsetReset: 'sıfırla',
		offsetFormatError: '+04:00 ya da -05:30 gibi bir biçim kullan.',
		offsetSetByYou: 'senin ayarın',
		offsetLmt: 'yerel ortalama saat',
		offsetDst: 'yaz saati',
		pre1970: '1970 öncesi doğumlarda UTC farkını kontrol et',
		lmtNote: 'Standart saat dilimlerinden önce saatler güneşe göre ayarlanırdı. Bu yer için yerel ortalama saati kullanıyoruz.',
		limitedTesting: 'Bu yıl için az sayıda test yapıldı. Konumlar yine de doğru olmalı.',
		overlap: (tz: string) => `Saatler geri alındığı için bu saat ${tz} saat diliminde iki kez yaşandı. Hangisi?`,
		overlapFirst: (offset: string) => `Birincisi (${offset})`,
		overlapSecond: (offset: string) => `İkincisi (${offset})`,
		gap: 'Burada saatler ileri alındı, yani bu saat hiç yaşanmadı.',
		gapUse: (time: string) => `${time} olarak kullan`,
		outOfRange: '1800 ile 2399 arasındaki doğumları hesaplayabiliyoruz.',
		settings: 'Ayarlar',
		zodiac: 'Zodyak',
		tropical: 'Tropikal',
		sidereal: 'Sideral (Lahiri)',
		houses: 'Evler',
		houseSystems: {
			placidus: 'Placidus', 'whole-sign': 'Tam Burç', koch: 'Koch', equal: 'Eşit',
			porphyry: 'Porphyry', regiomontanus: 'Regiomontanus', campanus: 'Campanus'
		},
		node: 'Ay Düğümü',
		meanNode: 'Ortalama düğüm',
		trueNode: 'Gerçek düğüm',
		cast: 'Haritamı çıkar',
		privacy: 'Tarayıcında hesaplanır. Yalnızca giriş yapıp kaydedersen saklanır.'
	},
	place: {
		label: 'Doğum yeri',
		placeholder: 'Şehir, ör. İzmir veya Ankara',
		formerly: (name: string) => `eski adı ${name}`,
		also: (name: string) => `diğer adı ${name}`,
		noMatch: 'Sonuç yok. Başka bir yazımı dene ya da koordinat gir.',
		useCoordinates: 'Bunun yerine koordinat gir',
		useCity: 'Bunun yerine şehirle ara',
		latitude: 'Enlem',
		latitudePlaceholder: 'Enlem, ör. 38.72',
		longitude: 'Boylam',
		longitudePlaceholder: 'Boylam, ör. -9.14',
		timeZone: 'Saat dilimi',
		useThese: 'Bunları kullan',
		loadError: 'Yerler yüklenemedi. Bağlantını kontrol et ya da koordinat gir.',
		rangeError: 'Enlem −90 ile 90, boylam −180 ile 180 arasında olmalı.'
	},
	blocker: {
		date: 'Doğum tarihini gir.',
		time: 'Doğum saatini gir ya da “Doğum saatimi bilmiyorum” kutusunu işaretle.',
		place: 'Doğum yerini önerilerden seç.'
	},
	errors: {
		engine: 'Hesaplama motoru yüklenemedi. Lütfen sayfayı yenile.',
		linkPlace: 'Bu bağlantıdaki yeri bulamadık. Bilgileri aşağıya gir.',
		timeZone: 'Bu yerin saat dilimini belirleyemedik. UTC farkını elle girmeyi dene.',
		calculation: 'Bu harita hesaplanırken bir sorun oluştu. Lütfen tekrar dene.'
	},
	result: {
		sun: 'Güneş',
		moon: 'Ay',
		rising: 'Yükselen',
		sharedChart: 'Paylaşılan harita',
		mismatch: 'Bu hesaplamada bir tuhaflık var gibi görünüyor',
		polarHouses: 'Ekvatordan bu kadar uzakta Placidus tanımlı değil, bu yüzden Porphyry evleri gösteriliyor.',
		unknownTime: 'Doğum saati bilinmiyor: Ay 7°’ye kadar sapabilir; evler ve Yükselen gizlendi.',
		readingFocus: 'Yorum odağı',
		imageError: 'Görsel oluşturulamadı. Bunun yerine metin dosyasını dene.'
	},
	buttons: {
		download: 'İndir',
		preparingImage: 'Görsel hazırlanıyor…',
		share: 'Paylaş',
		copyLink: 'Bağlantıyı kopyala',
		copied: 'Kopyalandı',
		deep: 'Detaylı yorum, önümüzdeki yıl',
		makeOwn: 'Kendi haritanı çıkar',
		editDetails: 'Bilgileri düzenle',
		gotIt: 'Anladım'
	},
	download: {
		image: 'Görsel',
		imageSub: 'PNG · çark ve tablo',
		text: 'Yapay zekâ için metin',
		textSub: '.txt · harita ve istem'
	},
	share: {
		on: (network: string) => `${network} üzerinden paylaş`,
		moreApps: 'Diğer uygulamalar',
		privacy: 'Bağlantıya sahip olan herkes bu doğum bilgilerini görür.',
		saved: 'Görsel kaydedildi',
		savedDrop: 'Görsel kaydedildi. Gönderine ekle',
		pasteNote: (keys: string) => `Görsel kopyalandı. Gönderide ${keys} tuşlarına bas`,
		sheetHint: 'Telefonun paylaşım menüsü açılır: uygulamayı orada seç',
		desktopHint: (keys: string) => `Görsel kopyalanır: gönderide ${keys} tuşlarına bas`,
		formatLabel: 'Görsel biçimi',
		formatTall: 'Standart',
		formatInstagram: 'Instagram için 4:5',
		downloadImage: 'Görseli indir',
		nativeTitle: 'Doğum haritam',
		/** The tick that shares and downloads pictures without the link and the birth data. */
		incognito: 'Gizli mod',
		incognitoHint: 'Bağlantı, doğum tarihi, saati ve yeri olmadan',
		/** Over "Copy link" while incognito is on. */
		incognitoOn: 'Gizli mod açık'
	},
	deep: {
		title: 'Detaylı yorum',
		body: 'Çok yakında. İnsanların bunu isteyip istemediğine bakıyoruz. Senden hiçbir ücret alınmadı.',
		hint: 'O zamana kadar “Yorumunu al” sana burada bir yorum yazar.'
	},
	/** The on-site reading: the button, the reading view and its messages. */
	reading: {
		get: 'Yorumunu al',
		open: 'Yorumunu aç',
		getPair: 'Uyum yorumunu al',
		openPair: 'Uyum yorumunu aç',
		sub: (topic: string) => `burada, sadece senin için yazılır: ${topic}`,
		privacy: 'Yorumu yazabilmesi için haritan (adın değil, yalnızca gezegen konumları) Anthropic’in Claude modeline gönderilir. Eğitim için kullanılmaz; haritanı da yorumunu da saklamayız.',
		title: (topic: string) => `Yorumun · ${topic}`,
		titlePair: (topic: string) => `Uyumunuz · ${topic}`,
		close: 'Kapat',
		notice: 'Yorumunu saklamıyoruz. Bu sayfadan çıkarsan ya da sayfayı yenilersen kaybolur; gitmeden önce kaydet.',
		writing: 'Yorumun yazılıyor…',
		/** Shown one after another under the turning wheel while the reading is being written. */
		steps: ['Güneş, Ay ve gezegenler inceleniyor…', 'Gezegenler arasındaki açılar okunuyor…', 'Gezegenlerin birbirini nasıl desteklediğine bakılıyor…', 'Birbirleriyle çatıştıkları noktalar bulunuyor…', 'En güçlü temalar aranıyor…'],
		strengths: 'Güçlü yanlar',
		watchOut: 'Dikkat edilecekler',
		summary: 'Tek paragrafta',
		disclaimer: 'Doğum haritası kaderin hükmü değil, düşünmek için sembolik bir dildir.',
		keep: 'Bu yorum hiçbir yerde saklanmaz. Kaybetmemek için:',
		copy: 'Metni kopyala',
		copied: 'Kopyalandı',
		save: '.txt olarak kaydet',
		/** Short labels for the reading view's top bar (the full ones are their accessible names). */
		copyShort: 'Kopyala',
		saveShort: 'Kaydet',
		more: 'Haritanın başka bir yönünü oku',
		morePair: 'İkinizin başka bir yönü',
		/** Above the Buy me a coffee button at the end of a finished reading. */
		tipLead: 'Bu yorum işine yaradıysa:',
		busy: 'Şimdilik epey yorum aldın. Biraz sonra tekrar gel.',
		unavailable: 'Yorumlar şu an mola veriyor. Daha sonra tekrar dene.',
		stopped: 'Yorum erken kesildi.',
		retry: 'Tekrar dene',
		/** Under a short reading's summary, over the plan offer. */
		shortNote: 'Bu kısa yorumdu. Tam yorum planda.',
		/** The day's readings are used up: on the free account, and on the plan. */
		limitFree: 'Günde 3 kısa yorum. Yarın yenileri gelir, planla hepsi.',
		limitPlan: 'Günde 30 yorum. Yarın yenileri gelir.',
		orb: (orb: string) => `orb ${orb}`,
		house: (n: number) => `${n}. ev`
	},
	headings: {
		chartData: 'Harita verileri',
		toTable: 'Harita verileri tablosuna kaydır'
	},
	table: {
		calculating: 'hesaplanıyor…',
		retrograde: 'retro',
		counts: (points: number, aspects: number) => `${points} nokta · ${aspects} açı`,
		hint: 'Kısa bir açıklama için bir gezegenin adına ya da bir açıya dokun.',
		inSign: (body: string, sign: string) => `${body} ${sign} burcunda`,
		house: (n: number) => `${n}. ev`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, orb ${orb}°, ${applying ? 'yaklaşan' : 'ayrılan'}`,
		applyingShort: 'y',
		separatingShort: 'a',
		elementsLabel: 'Elementler ve nitelikler',
		elements: { fire: 'ATEŞ', air: 'HAVA', earth: 'TOPRAK', water: 'SU' },
		modes: { cardinal: 'ÖNC', fixed: 'SAB', mutable: 'DEĞ' }
	},
	wheel: {
		label: 'Doğum haritası çarkı',
		skipLabel: 'Doğum haritası çarkı. Animasyonu geçmek için bas.'
	},
	image: {
		title: 'Doğum haritası',
		chartData: 'Harita verileri',
		timeUnknown: 'saat bilinmiyor',
		/** Small line above the site's address in the picture's top-right corner. */
		generatedOn: 'Oluşturulduğu yer',
		footer: 'Swiss Ephemeris ile hesaplandı  ·  natalview.com'
	},
	footer: {
		source: 'Açık kaynak (AGPL-3.0)',
		engine: 'Swiss Ephemeris ile hesaplandı',
		places: 'Yerler: GeoNames (CC BY 4.0)',
		purpose: 'Eğlence ve kendini tanıma amaçlıdır',
		privacy: 'Gizlilik',
		/** The link to the terms page. */
		terms: 'Şartlar'
	},
	ai: {
		intro: [
			'Düşünceli ve deneyimli bir astrologsun. Aşağıdaki doğum haritasını oku ve',
			'astroloji bilgisi olmayan biri için sade, sıcak bir dille açıkla.'
		],
		focus: (topic: string) => `Odak: ${topic}.`,
		guidelinesTitle: 'Yönergeler:',
		guidelines: [
			'- Astrolojiyi kaderin bir kehaneti olarak değil, kendini tanımanın bir aracı olarak ele al.',
			'- Tıbbi, hukuki ya da finansal tavsiye verme. Ölüm, hastalık ya da felaket öngörüsünde bulunma.',
			'- Genel tabloyla başla (Güneş, Ay, Yükselen), sonra en güçlü temalara geç.',
			'- Her yorumun dayandığı yerleşimleri açıkça belirt.',
			'- Sonunda beni yeni sorular sormaya davet et.'
		],
		unknownTime: 'Doğum saati bilinmiyor: evleri, Yükselen’i ve MC’yi dikkate alma.',
		answerIn: 'Türkçe cevap ver.'
	},
	topics: {
		personality: 'Kişilik',
		love: 'Aşk ve ilişkiler',
		work: 'İş ve hayat amacı',
		year: 'Önümüzdeki yıl'
	},
	signs: ['Koç', 'Boğa', 'İkizler', 'Yengeç', 'Aslan', 'Başak', 'Terazi', 'Akrep', 'Yay', 'Oğlak', 'Kova', 'Balık'],
	bodies: {
		sun: 'Güneş', moon: 'Ay', mercury: 'Merkür', venus: 'Venüs', mars: 'Mars', jupiter: 'Jüpiter', saturn: 'Satürn',
		uranus: 'Uranüs', neptune: 'Neptün', pluto: 'Plüton', node: 'Ay Düğümü', lilith: 'Lilith', chiron: 'Kiron',
		fortune: 'Şans Noktası', vertex: 'Vertex', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'kavuşum', sextile: 'altmışlık', square: 'kare', trine: 'üçgen', opposition: 'karşıt' },
	pair: {
		/** Title and description of the page opened on Compatibility (/compatibility/), for search and link previews. */
		head: {
			title: 'Doğum tarihine göre burç uyumu: iki kişi için ücretsiz sinastri haritası | NatalView',
			description: 'İki doğum haritasını ücretsiz ve üyelik gerektirmeden karşılaştır: iki harita yan yana ve aranızdaki açılar.'
		},
		add: 'Uyum: ikinci bir kişi ekle',
		firstPerson: 'Birinci kişi',
		secondTitle: 'İkinci kişi',
		next: 'İleri: ikinci kişi',
		edit: 'Düzenle',
		secondLocal: 'Onun haritası tarayıcında hesaplanır. Yalnızca giriş yapıp kaydedersen saklanır.',
		sameSettings: (s: string) => `İlk haritayla aynı ayarlar: ${s}`,
		show: 'Uyumu göster',
		cancel: 'Vazgeç',
		blocker: {
			date: 'İkinci kişinin doğum tarihini gir.',
			time: 'İkinci kişinin doğum saatini gir ya da “Doğum saatimi bilmiyorum” kutusunu işaretle.',
			place: 'İkinci kişinin doğum yerini önerilerden seç.'
		},
		and: (a: string, b: string) => `${a} ve ${b}`,
		numbered: (sign: string, n: number) => `${sign} ${n}`,
		named: (sign: string, name: string) => `${sign} (${name})`,
		shared: 'Paylaşılan uyum',
		counts: (total: number, harmonious: number, tense: number, conjunctions: number) =>
			`Haritalarınız arasında ${total} açı var: ${harmonious} uyumlu, ${tense} gerilimli, ${conjunctions} kavuşum.`,
		closest: (list: string) => `En yakın olanlar: ${list}.`,
		contact: (aLabel: string, aBody: string, aspect: string, bLabel: string, bBody: string) =>
			`${aBody} (${aLabel}) ve ${bBody} (${bLabel}): ${aspect}`,
		noContacts: 'Bu haritalar arasında orb sınırları içinde açı yok.',
		unknownTime: (label: string) =>
			`${label}: doğum saati bilinmiyor, bu yüzden Ay’ın konumu yaklaşık; Yükselen ve evler hesaba katılmadı.`,
		timeUnknownCell: 'saat bilinmiyor',
		change: 'İkinci kişiyi değiştir',
		back: 'Tek haritaya dön',
		privacy: 'Bu bağlantı iki kişinin doğum bilgilerini taşır.',
		crossTitle: 'Haritalar arasındaki açılar',
		crossCount: (n: number) => `${n} açı`,
		aspect: 'Açı',
		orb: 'Orb',
		chartDataOf: (label: string) => `Harita verileri · ${label}`,
		linkPartial: 'İkinci harita bu bağlantıdan açılamadı.',
		imageTitle: 'Uyum',
		nativeTitle: 'Uyumumuz'
	},
	pairTopics: {
		love: 'Aşk ve romantizm',
		friendship: 'Arkadaşlık',
		work: 'Birlikte çalışma'
	},
	aiPair: {
		intro: [
			'Düşünceli ve deneyimli bir astrologsun.',
			'Aşağıda iki doğum haritası (Person A ve Person B) ve bu haritalar arasındaki açılar yer alıyor. Bu iki kişinin birbirine nasıl uyduğunu sade ve sıcak bir dille açıkla.'
		],
		focus: (topic: string) => `Odak: ${topic}.`,
		guidelinesTitle: 'Yönergeler:',
		guidelines: [
			'- Astrolojiyi kader olarak değil, kendini ve ilişkiyi düşünmenin bir aracı olarak ele al. Bir ilişkinin bitmeye mahkûm ya da kaderde yazılı olduğunu asla söyleme.',
			'- Tıbbi, hukuki ya da finansal tavsiye verme.',
			'- İkisinin de genel tablosuyla başla (Güneş, Ay, Yükselen), sonra haritalar arasındaki en güçlü açılara geç.',
			'- Her yorumun dayandığı somut temasları belirt.',
			'- Hem güçlü yanları hem sürtüşmeleri anlat, sürtüşmelerle nasıl başa çıkılacağını da söyle.',
			'- Sonunda yeni sorular sormaya davet et.'
		],
		unknownTime: (who: string) =>
			`${who} için doğum saati bilinmiyor: bu kişinin evlerini, Yükselen’ini ve MC’sini dikkate alma, Ay’ını da yaklaşık kabul et.`
	},
	people: {
		title: 'Kişilerim',
		header: 'Kişiler',
		edit: 'Düzenle',
		done: 'Tamam',
		close: 'Kapat',
		save: 'Kişilerime kaydet',
		saveAs: 'Şu adla kaydet',
		defaultMe: 'Ben',
		you: 'Sen',
		thisIsMe: 'Bu benim',
		notMe: 'Ben değilim',
		meTag: 'ben',
		local: 'Hesabında şifreli olarak saklanır.',
		cancel: 'Vazgeç',
		saveButton: 'Kaydet',
		savedAs: (name: string) => `${name} olarak kaydedildi`,
		getReading: (name: string) => `${name} için yorumu al`,
		openReading: (name: string) => `${name} için yorumu aç`,
		/** The reading view's title for a saved person's chart. */
		readingTitle: (name: string, topic: string) => `${name} için yorum · ${topic}`,
		rename: 'Yeniden adlandır',
		forget: 'Unut',
		forgetAsk: (name: string) => `${name} unutulsun mu?`,
		forgetAll: 'Hepsini unut',
		forgetAllAsk: 'Kişilerimdeki herkes unutulsun mu?',
		storage: 'Hesabında şifreli olarak saklanır ve giriş yaptığın her cihazda görünür.',
		failed: 'Kaydedilemedi. Bağlantını kontrol edip tekrar dene.',
		orSomeoneNew: 'ya da yeni biri',
		newChart: 'Yeni harita',
		timeUnknown: 'saat bilinmiyor'
	},
	/** The free account: the sign-in sheet (an emailed code, or Google), the header's Sign in, and the account in My people. */
	account: {
		/** The header button and the People sheet's button. */
		signIn: 'Giriş yap',
		title: 'NatalView’e giriş yap',
		lede: 'Haritaların tüm cihazlarında. Ücretsiz, parola gerekmez.',
		email: 'E-posta',
		sendCode: 'Bana kod gönder',
		/** Between the email button and Google. */
		or: 'ya da',
		google: 'Google ile devam et',
		codeTitle: 'E-postanı kontrol et',
		codeSent: (email: string) => `${email} adresine 6 haneli bir kod gönderdik.`,
		code: 'Kod',
		/** The button under the code field. */
		verify: 'Giriş yap',
		resend: 'Yeni kod gönder',
		resendIn: (s: number) => `${s} sn sonra yeni kod`,
		otherEmail: 'Başka bir e-posta kullan',
		errors: {
			email: 'Bu bir e-posta adresine benzemiyor.',
			code: 'Kod eşleşmedi. Tekrar dene.',
			expired: 'Kodun süresi doldu. Yeni bir kod iste.',
			unavailable: 'E-postayla giriş şu anda kullanılamıyor.',
			network: 'Bağlantı yok. Tekrar dene.',
			'too-many': 'Çok fazla deneme. Bir dakika bekle ve yeni bir kod iste.'
		},
		/** Under the sign-in buttons, before the Privacy link. */
		fine: 'Burada ilk kez mi? Aynı adımlar ücretsiz hesabını oluşturur. Haritaların şifrelenerek saklanır.',
		privacy: 'Gizlilik',
		signedInAs: (email: string) => `${email} ile giriş yapıldı`,
		signOut: 'Çıkış yap',
		/** Over the list in My people, signed out with people saved in this browser. */
		keepBanner: 'Bu haritaları tüm cihazlarında görmek için giriş yap.',
		deleteAccount: 'Hesabı sil',
		deleteAsk: 'Hesabın ve kayıtlı tüm haritaların silinsin mi? Bu geri alınamaz.',
		deleteConfirm: 'Sil',
		/** The sign-in sheet's first line when deleting needs a fresh sign-in. */
		deleteAgain: 'Güvenlik için tekrar giriş yap, sonra hesabı sil.',
		/** The sign-in sheet's first line when it opened from "Save to My people". */
		saveNeedsAccount: 'Haritaları Kişilerime kaydetmek için giriş yap.',
		/** The sign-in sheet's first line when a reading, or the text for AI, needs an account. */
		readNeedsAccount: 'Haritanı okumak için giriş yap. Ücretsiz.',
		readPlanNeedsAccount: 'Önce giriş yap. Çift, gökyüzü ve Vedik harita yorumları aylık plana dahil.',
		textNeedsAccount: 'Yapay zekâ metnini indirmek için giriş yap. Ücretsiz.',
		/** Signed in, the account's list couldn't be read: in My people, and on a save that was refused for it. */
		listFailed: 'Haritaların yüklenemedi. Bağlantını kontrol et ve sayfayı yenile.',
		signOutFailed: 'Çıkış yapılamadı. Bağlantını kontrol edip tekrar dene.',
		empty: 'Henüz kimseyi kaydetmedin. Bir harita oluştur ve buraya kaydet.',
		/** The monthly plan: the offer card, the account line in My people, and the notice after paying. */
		plan: {
			title: 'Her yorum, tam hâliyle',
			/** The price keeps its figure; the words around it are the language's. */
			price: 'Ayda $4.99',
			line1: 'Her tam yorum: haritan konulara göre, bir çift, istediğin günün gökyüzü, Vedik harita',
			line2: 'Günde 30 yoruma kadar',
			line3: 'İstediğin zaman iptal',
			reasonPlan: 'Tam yorum aylık planın bir parçası.',
			reasonLimit: 'Bugünkü yorumların bitti. Plan günde 30’a kadar veriyor.',
			get: 'Planı al',
			fine: 'Ödeme Stripe ile Link üzerinden. Ödemede vergi eklenebilir.',
			terms: 'Şartlar',
			unavailable: 'Ödemeler şu an kullanılamıyor. Sonra tekrar dene.',
			failed: 'Ödeme başlatılamadı. Bağlantını kontrol edip tekrar dene.',
			free: 'Ücretsiz hesap',
			getMonthly: 'Aylık planı al',
			/** `renews 17 Dec 2026` in My people. */
			renews: (date: string) => `Aylık plan · yenilenir ${date}`,
			/** `ends 17 Dec 2026` in My people. */
			ends: (date: string) => `Aylık plan · biter ${date}`,
			manage: 'Yönet',
			on: 'Aylık planın açık.',
			dismiss: 'Kapat'
		}
	},
	/** The Vedic (Jyotish) chart page at /vedic. */
	vedic: {
		head: {
			title: 'Vedik astroloji (Jyotish): nakşatralar ve daşalarla ücretsiz doğum haritası | NatalView',
			description: 'Vedik doğum haritan, ücretsiz ve üyelik gerektirmeden: kare harita, nakşatralar ve şu anki dönemin.'
		},
		titleBefore: 'Haritan,',
		titleAccent: 'Vedik usulle.',
		lede: 'Jyotish, diğer adıyla Vedik astroloji: sideral zodyak, kare harita, nakşatralar ve hayatının dönemleri.',
		style: { label: 'Harita stili', north: 'Kuzey Hint', south: 'Güney Hint' },
		d1: 'Doğum haritası',
		d9: 'Navamşa (D9)',
		d9Note: 'Dokuzda bir bölümlerin haritası. Her gezegenin iç yüzü için doğum haritasının yanında okunur.',
		table: {
			graha: 'Gezegen',
			sign: 'Burç',
			degree: 'Derece',
			house: 'Ev',
			nakshatra: 'Nakşatra',
			approx: 'yaklaşık',
			pada: (n: number) => `${n}. pada`,
			or: (a: string, b: string) => `${a} ya da ${b}`
		},
		lagna: 'Lagna',
		lagnaPlain: 'Yükselen',
		sanskrit: { sun: 'Surya', moon: 'Çandra', mars: 'Mangala', mercury: 'Budha', jupiter: 'Guru', venus: 'Şukra', saturn: 'Şani', rahu: 'Rahu', ketu: 'Ketu' },
		abbr: { lagna: 'As', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
		nakshatras: [
			'Aşvini', 'Bharani', 'Krittika', 'Rohini', 'Mrigaşira', 'Ardra', 'Punarvasu', 'Puşya', 'Aşleşa',
			'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Çitra', 'Svati', 'Vişakha', 'Anuradha', 'Jyeştha',
			'Mula', 'Purva Aşadha', 'Uttara Aşadha', 'Şravana', 'Dhanişta', 'Şatabhişa', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
		],
		period: {
			now: 'Şu anki dönemin',
			terms: 'dönem = mahadaşa, alt dönem = antardaşa',
			timeline: 'Hayatının dönemleri',
			current: 'şimdi',
			subPeriods: 'Alt dönemler',
			none: 'Şu an süren bir dönem yok: bu doğumdan sayılan 120 yıllık döngü sona erdi.',
			line: (maha: string, antar: string) => `${maha} dönemi, ${antar} alt dönemi`,
			until: (name: string, date: string) => `${name} (${date} tarihine kadar)`
		},
		unknown: {
			chandra: 'Doğum saati bilinmediği için evler Ay’ın burcundan sayılır (Çandra lagna).',
			noHouses: 'Ay bu gün burç değiştiriyor, bu yüzden doğum saati olmadan haritada ev yok.',
			southOnly: 'Güney Hint stilinde gösteriliyor: Kuzey Hint stili için birinci ev gerekir.',
			noDasha: 'Dönemler ve navamşa için doğum saati gerekir: bir saat, tarihleri aylarca kaydırır. Görmek için doğum saatini ekle.'
		},
		skipLabel: 'Vedik harita. Animasyonu geçmek için bas.',
		sharedChart: 'Birinin paylaştığı Vedik harita',
		basis: {
			aspects: (a: string, b: string) => `Açı: ${a} → ${b}`,
			period: (maha: string, antar: string) => `${maha} / ${antar} dönemi`
		},
		download: { imageSub: 'PNG · kare harita ve tablo', textSub: '.txt · harita, dönemler ve istem' },
		share: { nativeTitle: 'Vedik haritam' },
		image: { title: 'Vedik harita' },
		ai: {
			intro: [
				'Düşünceli ve deneyimli bir Vedik astrologsun. Aşağıdaki Vedik haritayı (Jyotish) oku ve',
				'astroloji bilgisi olmayan biri için sade, sıcak bir dille açıkla.'
			],
			guidelines: [
				'- Astrolojiyi kaderin bir kehaneti olarak değil, kendini tanımanın bir aracı olarak ele al.',
				'- Tıbbi, hukuki ya da finansal tavsiye verme. Ölüm, hastalık ya da felaket öngörüsünde bulunma.',
				'- Genel tabloyla başla (Lagna, Ay burcu, Ay’ın nakşatrası), sonra en güçlü temalara ve şu anki döneme geç.',
				'- Her yorumun dayandığı yerleşimleri açıkça belirt.',
				'- Sonunda beni yeni sorular sormaya davet et.'
			],
			unknownTime: 'Doğum saati bilinmiyor: Lagna ve dönemler yok. Evler varsa Ay’dan sayılır.'
		}
	},
	sky: {
		birthChart: 'Doğum haritası',
		withSky: 'Bugünün gökyüzüyle',
		date: 'Tarih',
		prevDay: 'Önceki gün',
		nextDay: 'Sonraki gün',
		play: 'Oynat',
		pause: 'Duraklat',
		today: 'Bugün',
		yourSky: 'Gökyüzün',
		strongest: 'Bu günün en güçlü transitleri',
		quiet: 'Bu gün büyük transit yok. Sakin bir dönem.',
		next12: 'Önümüzdeki 12 ay',
		moon: (sign: string) => `Ay ${sign} burcunda`,
		moonHouse: (sign: string, house: number) => `Ay ${sign} burcunda, ${house}. evinde`,
		span: (start: string, end: string) => `${start} → ${end}`,
		exact: (day: string) => `tam açı ${day} tarihinde`,
		wasExact: (day: string) => `tam açı ${day} tarihindeydi`,
		name: {
			conjunction: (t: string, n: string) => `${t}, ${n} kavuşum yapıyor`,
			sextile: (t: string, n: string) => `${t}, ${n} altmışlık açı yapıyor`,
			square: (t: string, n: string) => `${t}, ${n} kare açı yapıyor`,
			trine: (t: string, n: string) => `${t}, ${n} üçgen açı yapıyor`,
			opposition: (t: string, n: string) => `${t}, ${n} karşıt açı yapıyor`
		},
		natal: {
			sun: 'Güneş’inle', moon: 'Ay’ınla', mercury: 'Merkür’ünle', venus: 'Venüs’ünle', mars: 'Mars’ınla',
			jupiter: 'Jüpiter’inle', saturn: 'Satürn’ünle', asc: 'Yükselen’inle', mc: 'MC’nle'
		},
		theme: { jupiter: 'büyüme ve şans', saturn: 'sınavlar ve düzen', uranus: 'ani değişim', neptune: 'hayaller ve sis', pluto: 'derin dönüşüm' },
		area: {
			sun: 'kimliğinde', moon: 'duygularında', mercury: 'düşünme ve konuşma biçiminde', venus: 'aşkta ve parada', mars: 'enerjinde ve öfkende',
			jupiter: 'umutlarında ve inançlarında', saturn: 'sorumluluklarında', asc: 'nasıl göründüğünde', mc: 'kariyerinde ve itibarında'
		},
		meaning: (theme: string, area: string) => `${area} ${theme}`,
		overall: 'Genel',
		readingToday: 'bugünkü gökyüzün için',
		readingOn: (date: string) => `${date} tarihindeki gökyüzün için`,
		viewTitle: (date: string) => `Gökyüzün · ${date}`
	},
	/** "Questions people ask" at the bottom of each chart page, also given to search engines as FAQ markup. */
	faq: {
		title: 'Sık sorulan sorular',
		/**
		 * The short explainer beside the questions: a heading (the *starred* words in gold), two paragraphs (the
		 * **starred** words stand out) and three facts. A fact's value is a number or a symbol.
		 */
		intro: {
			natal: {
				title: 'Haritan neyi *gösterir*',
				body: [
					'Doğum haritası, doğduğun dakikada ve yerde gökyüzüdür: **Güneş, Ay ve gezegenlerin** on iki burç arasında nerede durduğu ve her birinin, hayat alanları olan **on iki evden** hangisine düştüğü.',
					'**Yükselen burç**, o dakikada doğu ufkundan yükselen burçtur. Yaklaşık iki saatte bir değişir; doğum saatinin önemli olmasının nedeni budur. Çarkın içindeki çizgiler **açılardır**: gezegenler arasındaki, birlikte nasıl çalıştıklarını gösteren açılar.'
				],
				facts: [
					{ value: '12', label: 'zodyak burcu' },
					{ value: '12', label: 'ev, her hayat alanı için bir tane' },
					{ value: '~2', label: 'saat: bir yükselen burcun süresi' }
				]
			},
			pair: {
				title: '*Sinastri* nasıl çalışır',
				body: [
					'Sinastri iki doğum haritasını yan yana koyar. Önemli olan, **bir kişinin gezegenleri** ile **diğerininkilerin** nasıl buluştuğudur: aralarındaki açılar.',
					'Üçgenler ve altmışlıklar işlerin nerede **kolayca aktığını**, kareler ve karşıtlar nerede **sürtüşüp büyüdüğünüzü**, kavuşumlar da nerede **kaynaştığınızı** gösterir. Yorum bunlara aşk, arkadaşlık ya da birlikte çalışma açısından bakar.'
				],
				facts: [
					{ value: '5', label: 'haritalar arası açı türü' },
					{ value: '3', label: 'yorum odağı: aşk, arkadaşlık, iş' },
					{ value: '0', label: 'yapay zekâya gönderilen doğum bilgisi' }
				]
			},
			vedic: {
				title: 'Burçlar neden *kayar*',
				body: [
					'Batı zodyağı, Güneş’in ilkbahar ekinoksunda bulunduğu noktadan başlar. Bu nokta yıldızlara göre yavaşça geriye kayar, yaklaşık **72 yılda bir derece**. Vedik zodyak yıldızlara bağlı kalır, bu yüzden iki bin yıl sonra ikisi arasında yaklaşık **24° fark** oluşmuştur.',
					'Bu yüzden **bir Batı burcunun ilk 24 derecesindeki** bir gezegen, Vedik haritada bir önceki burca düşer. Burcun daha ilerisindeki bir gezegen olduğu yerde kalır. Bazı burçlarının kayıp bazılarının kaymamasının ve hep yalnızca bir burç geriye kaymalarının nedeni budur.'
				],
				facts: [
					{ value: '24°', label: 'bugün iki zodyak arasında' },
					{ value: '1°', label: 'her 72 yılda bir daha' },
					{ value: '~80%', label: 'kişinin Güneş’i bir burç geriye düşer' }
				]
			}
		},
		natal: [
			{ q: 'NatalView ücretsiz mi?', a: 'Harita ve konumların tam tablosu ücretsiz, hesap gerekmez. Ücretsiz hesap haritalarını saklar, kısa yorumlar yazar (günde 3) ve yapay zekâ için metni verir. Ayda $4.99 olan aylık planda her tam yorum var.' },
			{ q: 'Kesin doğum saatime ihtiyacım var mı?', a: 'Yükselen ve evler için evet: Yükselen burç yaklaşık iki saatte bir değişir. Saat olmadan da her gezegeni burcuyla birlikte görürsün; “Doğum saatimi bilmiyorum” kutusunu işaretlemen yeterli.' },
			{ q: 'Hangi zodyak ve ev sistemi kullanılıyor?', a: 'Batılı astrologların çoğu gibi tropikal zodyak ve Placidus evleri. Ayarlar’dan sideral zodyağa ya da Tam Burç, Koch veya Eşit gibi başka bir ev sistemine geçebilirsin.' },
			{ q: 'Harita ne kadar doğru?', a: 'Konumlar, profesyonel astroloji yazılımlarının kullandığı verilerle aynı olan Swiss Ephemeris’ten gelir; doğduğun dakika ve yer için, o tarihin saat dilimi ve yaz saati dikkate alınarak hesaplanır.' },
			{ q: 'Doğum bilgilerim saklanıyor mu?', a: 'Yalnızca Kişilerime kaydedersen: o zaman hesabında şifreli olarak saklanır. Aksi hâlde haritan tarayıcında hesaplanır; doğum tarihin, saatin, yerin ve adın tarayıcından hiç çıkmaz. Yorum için yalnızca hesaplanmış harita gönderilir ve hiçbir şey saklanmaz.' }
		],
		pair: [
			{ q: 'Uyum burada nasıl çalışıyor?', a: 'İki doğum haritası hesaplanır ve yan yana konur. Bir kişinin gezegenleriyle diğerininkiler arasındaki açılar, astrologların sinastriyi okuduğu gibi, nerede kolayca anlaştığınızı ve nerede sürtüştüğünüzü gösterir.' },
			{ q: 'İkimizin de kesin doğum saatine ihtiyacı var mı?', a: 'Yardımcı olur ama şart değil. Saat yoksa o kişi için Yükselen ve evler hesaba katılmaz; gezegenler yine de karşılaştırılır.' },
			{ q: 'Ücretsiz mi?', a: 'İki harita ve aralarındaki açıların tablosu ücretsiz, üyelik gerekmez. Tam uyum yorumu, ayda $4.99 olan aylık planın parçası.' },
			{ q: 'Bir şey saklanıyor mu?', a: 'Yalnızca Kişilerime kaydettiklerin, hesabında şifreli olarak. Aksi hâlde iki harita da tarayıcında hesaplanır ve iki kişiyle ilgili hiçbir şey bir sunucuya kaydedilmez. Yorum için yalnızca hesaplanmış haritalar gönderilir ve hiçbir şey saklanmaz.' }
		],
		vedic: [
			{ q: 'Hangisi doğru?', a: 'İkisi de, ölçtükleri şey açısından. Batı zodyağı mevsimleri, Vedik zodyak yıldızları izler. Batı astrolojisi birincisini okur, Jyotish ise her zaman ikincisini okumuştur.' },
			{ q: 'Doğum saatime ihtiyacım var mı?', a: 'Yükselen için evet: yaklaşık iki saatte bir değişir. Güneş için gerekmez, Ay için de yalnızca nadiren, burç değiştirdiği bir günde gerekir. Saat olmadan evler Ay’ın burcundan sayılır (Çandra lagna).' },
			{ q: 'Neden Güneş’im kayıyor da Yükselen’im kaymıyor?', a: 'Her nokta yalnızca Batı burcunun ilk 24 derecesindeyse kayar. Noktaların farklı derecelerde durduğu için farklı yerlere düşebilir.' },
			{ q: 'Bir şey saklanıyor mu?', a: 'Yalnızca Kişilerime kaydettiklerin, hesabında şifreli olarak. Aksi hâlde haritan tarayıcında hesaplanır ve doğum bilgilerin tarayıcından hiç çıkmaz. Yorum için yalnızca hesaplanmış harita gönderilir ve hiçbir şey saklanmaz.' },
			{ q: 'Hangi ayanamşa ve evler kullanılıyor?', a: 'Hindistan’da en çok kullanılan Lahiri ayanamşası ve klasik Jyotish’teki gibi tam burç evleri.' },
			{ q: 'Dönemler (daşalar) nedir?', a: 'Vimşottari daşa sistemi hayatı, her biri bir gezegenin yönettiği dönemlere ayırır. Sayfa, şu an içinde bulunduğun dönemi, alt dönemini ve bu alt dönemin ne zaman bittiğini gösterir.' }
		]
	}
};

export default tr;
