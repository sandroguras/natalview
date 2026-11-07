import type { Messages } from '../index';

/** Key paths that are rightly identical to English in this language (e.g. a planet name). */
/** Long texts checked on a 375 px phone screen (fit on one line). */
export const checkedOnPhone: string[] = ['buttons.copyLink'];

export const sameAsEnglish: string[] = ['bodies.mars', 'bodies.lilith', 'bodies.vertex'];

const tr: Messages = {
	head: {
		title: 'Natal: kesin doğum haritan, ücretsiz ve yapay zekâ için hazır',
		description: 'Kesin doğum haritan, ücretsiz ve üyelik gerektirmeden. Burada oku ya da kendi yapay zekâna ver.'
	},
	hero: {
		titleBefore: 'Gökyüzü,',
		titleAccent: 'dünyaya geldiğin',
		titleAfter: 'o an.',
		lede: 'Kesin doğum haritan: burada okumaya ya da kendi yapay zekâna vermeye hazır.'
	},
	header: {
		tagline: 'Ücretsiz. Üyelik yok. Açık kaynak.',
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
		limitedTesting: 'Bu yıl sınırlı olarak test edildi. Konumlar yine de doğru olmalı.',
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
		node: 'Ay düğümü',
		meanNode: 'Ortalama düğüm',
		trueNode: 'Gerçek düğüm',
		cast: 'Haritamı çıkar',
		privacy: 'Tarayıcında hesaplanır. Hiçbir şey sunucuda saklanmaz.'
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
		unknownTime: 'Doğum saati bilinmiyor: Ay 7°’ye kadar sapabilir; evler ve yükselen gizlendi.',
		readingFocus: 'Yorumun odağı',
		imageError: 'Görsel oluşturulamadı. Bunun yerine metin dosyasını dene.'
	},
	buttons: {
		askAi: 'ChatGPT’ye sor',
		askAiSub: (topic: string) => `harita + hazır istem: ${topic}`,
		copiedAi: 'Kopyalandı. Yapay zekâ sohbetine yapıştır',
		aiOr: 'ya da',
		copyText: 'Metni kopyala',
		aiPaste: 'Metin kopyalandı: sohbet boşsa oraya yapıştır',
		download: 'İndir',
		preparingImage: 'Görsel hazırlanıyor…',
		share: 'Paylaş',
		copyLink: 'Bağlantıyı kopyala',
		copied: 'Kopyalandı',
		deep: 'Derin yorum, gelecek yıl, uyum',
		makeOwn: 'Kendi haritanı çıkar',
		editDetails: 'Bilgileri düzenle',
		gotIt: 'Anladım'
	},
	download: {
		image: 'Görsel',
		imageSub: 'JPG · çark ve tablo',
		text: 'Yapay zekâ için metin',
		textSub: '.txt · harita ve istem'
	},
	share: {
		on: (network: string) => `${network} üzerinden paylaş`,
		moreApps: 'Diğer uygulamalar',
		privacy: 'Bağlantıya sahip olan herkes bu doğum bilgilerini görür.',
		image: 'Görsel',
		text: 'Metin',
		hide: 'Doğum tarihini ve yerini gizle',
		saved: 'Görsel kaydedildi',
		savedCopied: 'Görsel kaydedildi, metin kopyalandı. Görseli gönderine ekle',
		savedDrop: 'Görsel kaydedildi. Gönderine sürükle',
		pasteNote: (keys: string) => `Görsel kopyalandı. Gönderide ${keys} tuşlarına bas`,
		instagramNeedsImage: 'Instagram’da paylaşmak için “Görsel” seçeneğini işaretle',
		sheetHint: 'Telefonun paylaşım menüsü açılır: uygulamayı orada seç',
		desktopHint: (keys: string) => `Görsel kopyalanır: gönderide ${keys} tuşlarına bas`,
		formatLabel: 'Görsel biçimi',
		formatTall: 'Standart',
		formatInstagram: 'Instagram için 4:5',
		downloadImage: 'Görseli indir',
		nativeTitle: 'Doğum haritam',
		post: (sun: string, moon: string, rising?: string) =>
			`Doğum haritam: Güneş ${sun} burcunda, Ay ${moon} burcunda${rising ? `, yükselen ${rising}` : ''}.`
	},
	deep: {
		title: 'Derin yorum',
		body: 'Çok yakında. İnsanların bunu isteyip istemediğine bakıyoruz. Senden hiçbir ücret alınmadı.',
		hint: 'Bu arada “ChatGPT’ye sor”, kendi yapay zekâna eksiksiz bir yorum için gereken her şeyi verir.'
	},
	headings: {
		chartData: 'Harita verileri',
		toTable: 'Harita verileri tablosuna kaydır'
	},
	table: {
		calculating: 'hesaplanıyor…',
		counts: (points: number, aspects: number) => `${points} nokta · ${aspects} açı`,
		hint: 'Kısa bir anlam için bir gezegenin adına dokun.',
		inSign: (body: string, sign: string) => `${body} ${sign} burcunda`,
		aspectTitle: (aspect: string, orb: string, applying: boolean) => `${aspect}, orb ${orb}°, ${applying ? 'yaklaşan' : 'ayrılan'}`,
		applyingShort: 'y',
		separatingShort: 'a',
		elementsLabel: 'Elementler ve nitelikler',
		elements: { fire: 'ATEŞ', air: 'HAVA', earth: 'TOPR', water: 'SU' },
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
		hidden: 'Doğum bilgileri gizlendi',
		footer: 'Swiss Ephemeris ile hesaplandı  ·  project-webway.vercel.app'
	},
	footer: {
		source: 'Açık kaynak (AGPL-3.0)',
		engine: 'Swiss Ephemeris ile hesaplandı',
		places: 'Yerler: GeoNames (CC BY 4.0)',
		purpose: 'Eğlence ve kendini tanıma amaçlıdır'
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
		unknownTime: 'Doğum saati bilinmiyor: evleri, yükseleni ve MC’yi dikkate alma.',
		answerIn: 'Türkçe cevap ver.'
	},
	topics: {
		personality: 'Kişilik',
		love: 'Aşk ve ilişkiler',
		work: 'İş ve amaç',
		year: 'Önümüzdeki yıl'
	},
	signs: ['Koç', 'Boğa', 'İkizler', 'Yengeç', 'Aslan', 'Başak', 'Terazi', 'Akrep', 'Yay', 'Oğlak', 'Kova', 'Balık'],
	bodies: {
		sun: 'Güneş', moon: 'Ay', mercury: 'Merkür', venus: 'Venüs', mars: 'Mars', jupiter: 'Jüpiter', saturn: 'Satürn',
		uranus: 'Uranüs', neptune: 'Neptün', pluto: 'Plüton', node: 'Ay Düğümü', lilith: 'Lilith', chiron: 'Kiron',
		fortune: 'Şans Noktası', vertex: 'Vertex', asc: 'ASC', mc: 'MC'
	},
	aspects: { conjunction: 'kavuşum', sextile: 'sekstil', square: 'kare', trine: 'üçgen', opposition: 'karşıt' }
};

export default tr;
