import { SIZUSTE_GUIDE, guidePath, type Guide } from '$lib/content/guides';
import type { Locale } from '$lib/i18n/locales';

function tool(page: 'home' | 'compatibility' | 'vedic' | 'workspace', label: string) {
	return { page, label };
}

const en = {
	heading: SIZUSTE_GUIDE.heading,
	description: SIZUSTE_GUIDE.description,
	intro: 'When we started building NatalView, we wanted to make astrology accessible to everyone. A free website where anyone could calculate their birth chart, understand it and explore the sky without creating an account or paying for a subscription.',
	decision: 'Eventually, we decided to build the technology behind those calculations ourselves.',
	name: 'We called it **Sizuste Ephemeris**. The word *Sizuste* (სიზუსტე) means *precision* in Georgian.',
	promise: 'And just like NatalView, **it’s free and open source for everyone.**',
	what: 'What is an ephemeris?',
	imagine:
		'Imagine you wanted to know exactly where the Moon was at the moment you were born. Or where Jupiter will be on your birthday ten years from now.',
	answer: 'An ephemeris gives you those answers.',
	foundation:
		'It’s the foundation of every birth chart. Before we can tell you your Moon sign, calculate your Ascendant or show you the relationships between planets, we need to know where everything was in the sky.',
	precision: 'The more accurate those calculations are, the more reliable your chart is.',
	why: 'Why did we build our own?',
	alternatives:
		'There are already excellent tools for astronomical calculations. So why spend time building another one?',
	vision: 'We wanted something that fit our vision for NatalView.',
	accurate:
		'**Accurate.** Calculations we could test against astronomical data from NASA’s Jet Propulsion Laboratory.',
	fast: '**Fast.** A birth chart should take a fraction of a second to calculate.',
	private: '**Private.** Everything should run directly in your browser, keeping your birth details on your device.',
	independent:
		'**Independent.** We wanted to improve the technology ourselves and build new features without relying on external services.',
	open: '**Open.** Anyone should be able to see how the calculations work and use them in their own projects.',
	origin: 'That’s how Sizuste Ephemeris came to life.',
	accuracy: 'How accurate is it?',
	comparison:
		'We compared Sizuste with NASA’s JPL Horizons, a system used by astronomers to calculate the positions of objects in our solar system.',
	sample: 'We tested **7,395 positions across 15 celestial bodies.**',
	median: 'The median difference was just **0.00242 arcseconds**.',
	scale: 'To put that into perspective, a single degree contains 3,600 arcseconds. Even the largest difference we measured was less than 0.064 arcseconds.',
	caveat: 'Because Sizuste uses astronomical models and data from JPL, these tests measure how closely our calculations match theirs.',
	meaning:
		'For a birth chart, that level of precision means even a small uncertainty in your recorded birth time can matter far more than the difference between the calculations.',
	results: 'See the full accuracy tests and results',
	impact: 'What does this mean for NatalView?',
	tools: [
		'Every time you ',
		tool('home', 'calculate a birth chart'),
		', ',
		tool('compatibility', 'compare two charts'),
		', explore ',
		tool('vedic', 'Vedic astrology'),
		' or travel through time in our ',
		tool('workspace', 'Time Explorer'),
		', Sizuste is working behind the scenes.'
	],
	benefits:
		'Having our own ephemeris allows us to make NatalView faster, improve its accuracy and create new ways to explore the sky.',
	privacy:
		'It also means we can keep the calculations on your device. Your birth date, time and place stay with you.',
	free: 'Why are we giving it away for free?',
	belief: 'Because we believe that access to accurate astronomical calculations should be available to everyone.',
	people: 'Someone might want to build their own astrology app. A student might want to learn how planets move. A developer might have an idea for a tool that nobody has built yet.',
	start: 'We want them to have a place to start.',
	everyone: '**Sizuste Ephemeris is completely free and open source.**',
	license:
		'Anyone can download it, study it, use it in their own projects, improve it and share it under the GNU GPLv3 license.',
	limits: 'There are no subscription fees, no API keys and no limits on how many calculations you can make.',
	beyond: 'You don’t even have to use NatalView.',
	reason: 'We built Sizuste because we needed it ourselves. We’re sharing it because we think others might find it useful too.',
	invitation: 'And we’d love to see what people build with it.',
	source: 'Explore Sizuste Ephemeris on GitHub',
	social: SIZUSTE_GUIDE.social
};
export const copies: Record<Locale, typeof en> = {
	en,
	ru: {
		heading: 'Зачем мы создали собственные эфемериды',
		description:
			'Зачем мы создали Sizuste Ephemeris для NatalView, как проверили точность расчётов и почему открыли код и сделали библиотеку бесплатной для всех.',
		intro: 'Когда мы начинали работать над NatalView, нам хотелось сделать астрологию доступной каждому. Мы мечтали о бесплатном сайте, где можно построить натальную карту, разобраться в ней и исследовать небо без регистрации и платной подписки.',
		decision: 'Со временем мы решили сами разработать технологию, которая стоит за этими расчётами.',
		name: 'Мы назвали её **Sizuste Ephemeris**. По-грузински *Sizuste* (სიზუსტე) означает *точность*.',
		promise: 'Как и NatalView, **Sizuste Ephemeris бесплатна для всех и имеет открытый исходный код.**',
		what: 'Что такое эфемериды?',
		imagine:
			'Представьте, что вы хотите узнать, где именно была Луна в момент вашего рождения. Или где будет Юпитер в ваш день рождения через десять лет.',
		answer: 'Эфемериды дают ответы на эти вопросы.',
		foundation:
			'На них строится любая натальная карта. Чтобы определить ваш лунный знак, рассчитать асцендент или показать, как планеты расположены относительно друг друга, нам нужно знать, где в тот момент находилось каждое небесное тело.',
		precision: 'Чем точнее расчёты, тем надёжнее карта.',
		why: 'Зачем мы создали свои эфемериды?',
		alternatives: 'Для астрономических расчётов уже есть отличные программы. Зачем тратить время на ещё одну?',
		vision: 'Мы хотели, чтобы она отвечала нашим представлениям о NatalView.',
		accurate: '**Точность.** Нам важно было сверять расчёты с данными Лаборатории реактивного движения NASA (JPL).',
		fast: '**Скорость.** Расчёт натальной карты должен занимать доли секунды.',
		private:
			'**Конфиденциальность.** Все расчёты должны выполняться в браузере, чтобы данные о рождении оставались на вашем устройстве.',
		independent:
			'**Независимость.** Мы хотели сами совершенствовать технологию и добавлять новые функции без помощи сторонних сервисов.',
		open: '**Открытость.** Каждый должен иметь возможность разобраться в расчётах и использовать их в своих проектах.',
		origin: 'Так появилась Sizuste Ephemeris.',
		accuracy: 'Насколько точны расчёты?',
		comparison:
			'Мы сравнили результаты Sizuste с данными JPL Horizons. Это система NASA, с помощью которой астрономы рассчитывают положения тел Солнечной системы.',
		sample: 'Мы проверили **7 395 положений 15 небесных тел.**',
		median: 'Медианная разница составила всего **0,00242 угловой секунды**.',
		scale: 'В одном градусе 3 600 угловых секунд. Даже самое большое расхождение было меньше 0,064 угловой секунды.',
		caveat: 'Sizuste использует астрономические модели и данные JPL, поэтому проверка показывает, насколько наши расчёты близки к расчётам JPL.',
		meaning:
			'При такой точности даже небольшая ошибка в записи времени рождения может повлиять на натальную карту гораздо сильнее, чем разница между расчётами.',
		results: 'Посмотреть все проверки точности и результаты',
		impact: 'Что это даёт NatalView?',
		tools: [
			'Sizuste работает каждый раз, когда вы ',
			tool('home', 'строите натальную карту'),
			', ',
			tool('compatibility', 'сравниваете две карты'),
			', знакомитесь с ',
			tool('vedic', 'ведической астрологией'),
			' или путешествуете во времени в ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Собственные эфемериды помогают нам ускорять работу NatalView, повышать точность расчётов и придумывать новые способы исследовать небо.',
		privacy:
			'А ещё мы можем выполнять расчёты прямо на вашем устройстве. Дата, время и место рождения остаются у вас.',
		free: 'Почему мы сделали библиотеку бесплатной?',
		belief: 'Мы считаем, что точные астрономические расчёты должны быть доступны каждому.',
		people: 'Кто-то мечтает создать своё приложение для астрологии. Студент хочет понять, как движутся планеты. У разработчика есть идея инструмента, которого пока никто не создал.',
		start: 'Нам хочется, чтобы у каждого была отправная точка.',
		everyone: '**Sizuste Ephemeris можно использовать бесплатно. Исходный код доступен всем.**',
		license:
			'Любой может скачать библиотеку, изучить её, использовать в своих проектах, улучшать и распространять на условиях лицензии GNU GPLv3.',
		limits: 'Ни платной подписки, ни ключей API, ни ограничений на количество расчётов.',
		beyond: 'Вам даже не обязательно пользоваться NatalView.',
		reason: 'Мы создали Sizuste, потому что она была нужна нам самим. Делимся ею, потому что она может пригодиться и другим.',
		invitation: 'Нам очень интересно, что вы с её помощью создадите.',
		source: 'Открыть Sizuste Ephemeris на GitHub',
		social: 'Sizuste Ephemeris можно использовать бесплатно. Исходный код доступен всем.'
	},
	uk: {
		heading: 'Навіщо ми створили власні ефемериди',
		description:
			'Навіщо ми створили Sizuste Ephemeris для NatalView, як перевірили точність розрахунків і чому відкрили код та зробили бібліотеку безкоштовною для всіх.',
		intro: 'Коли ми починали працювати над NatalView, нам хотілося зробити астрологію доступною для кожного. Ми мріяли про безкоштовний сайт, де можна побудувати натальну карту, розібратися в ній і досліджувати небо без реєстрації та платної підписки.',
		decision: 'Згодом ми вирішили самі розробити технологію для цих розрахунків.',
		name: 'Ми назвали її **Sizuste Ephemeris**. Грузинською *Sizuste* (სიზუსტე) означає *точність*.',
		promise: 'Як і NatalView, **бібліотека безкоштовна для всіх, а її вихідний код відкритий.**',
		what: 'Що таке ефемериди?',
		imagine:
			'Уявіть, що ви хочете дізнатися, де саме був Місяць у мить вашого народження. Або де буде Юпітер у ваш день народження через десять років.',
		answer: 'Ефемериди дають відповіді на ці запитання.',
		foundation:
			'На них ґрунтується кожна натальна карта. Щоб визначити ваш знак Місяця, обчислити асцендент чи показати, як планети розташовані одна відносно одної, нам треба знати, де в ту мить було кожне небесне тіло.',
		precision: 'Що точніші розрахунки, то надійніша карта.',
		why: 'Навіщо нам власні ефемериди?',
		alternatives:
			'Уже є чудові інструменти для астрономічних розрахунків. Навіщо витрачати час на створення ще одного?',
		vision: 'Ми хотіли, щоб він відповідав нашому баченню NatalView.',
		accurate: '**Точність.** Ми хотіли звіряти розрахунки з даними Лабораторії реактивного руху NASA (JPL).',
		fast: '**Швидкість.** На розрахунок натальної карти мають іти частки секунди.',
		private:
			'**Приватність.** Усі обчислення мають відбуватися в браузері, щоб дані про народження залишалися на вашому пристрої.',
		independent:
			'**Незалежність.** Ми хотіли самі вдосконалювати технологію й додавати нові можливості без сторонніх сервісів.',
		open: '**Відкритість.** Кожен повинен мати змогу розібратися в розрахунках і використати їх у власних проєктах.',
		origin: 'Так з’явилася Sizuste Ephemeris.',
		accuracy: 'Наскільки точні розрахунки?',
		comparison:
			'Ми порівняли результати Sizuste з даними JPL Horizons. За допомогою цієї системи NASA астрономи обчислюють положення тіл Сонячної системи.',
		sample: 'Ми перевірили **7 395 положень 15 небесних тіл.**',
		median: 'Медіанна різниця становила лише **0,00242 кутової секунди**.',
		scale: 'В одному градусі 3 600 кутових секунд. Навіть найбільша різниця була меншою за 0,064 кутової секунди.',
		caveat: 'Sizuste використовує астрономічні моделі й дані JPL, тому перевірка показує, наскільки наші розрахунки збігаються з розрахунками JPL.',
		meaning:
			'За такої точності навіть невелика похибка в записі часу народження може вплинути на натальну карту значно більше, ніж різниця між розрахунками.',
		results: 'Переглянути всі перевірки точності та результати',
		impact: 'Що це дає NatalView?',
		tools: [
			'Sizuste працює щоразу, коли ви ',
			tool('home', 'будуєте натальну карту'),
			', ',
			tool('compatibility', 'порівнюєте дві карти'),
			', вивчаєте ',
			tool('vedic', 'ведичну астрологію'),
			' чи подорожуєте в часі за допомогою ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Власні ефемериди допомагають нам прискорювати роботу NatalView, підвищувати точність розрахунків і знаходити нові способи досліджувати небо.',
		privacy:
			'Ми також можемо виконувати обчислення на вашому пристрої. Дата, час і місце народження залишаються у вас.',
		free: 'Чому ми ділимося бібліотекою безкоштовно?',
		belief: 'Ми вважаємо, що точні астрономічні розрахунки мають бути доступні кожному.',
		people: 'Хтось хоче створити власний застосунок для астрології. Студент прагне зрозуміти, як рухаються планети. У розробниці є ідея інструмента, якого ще ніхто не створив.',
		start: 'Ми хочемо, щоб усі вони мали з чого почати.',
		everyone: '**Sizuste Ephemeris повністю безкоштовна й має відкритий вихідний код.**',
		license:
			'Кожен може завантажити бібліотеку, вивчати її, використовувати у власних проєктах, удосконалювати й поширювати на умовах ліцензії GNU GPLv3.',
		limits: 'Жодної плати за підписку, ключів API чи обмежень на кількість обчислень.',
		beyond: 'Вам навіть не обов’язково користуватися NatalView.',
		reason: 'Ми створили Sizuste, бо вона була потрібна нам самим. Ділимося нею, бо вона може стати в пригоді й іншим.',
		invitation: 'Нам дуже цікаво, що ви створите з її допомогою.',
		source: 'Переглянути Sizuste Ephemeris на GitHub',
		social: 'Sizuste Ephemeris повністю безкоштовна й має відкритий вихідний код.'
	},
	pl: {
		heading: 'Dlaczego stworzyliśmy własne efemerydy',
		description:
			'Po co stworzyliśmy Sizuste Ephemeris dla NatalView, jak sprawdziliśmy dokładność obliczeń i dlaczego każdy może bezpłatnie korzystać z otwartego kodu.',
		intro: 'Kiedy zaczynaliśmy pracę nad NatalView, chcieliśmy, żeby astrologia była dostępna dla każdego. Marzyła nam się darmowa strona, na której każdy może stworzyć i zrozumieć swój kosmogram oraz odkrywać niebo bez zakładania konta i płacenia za abonament.',
		decision: 'Z czasem postanowiliśmy sami opracować technologię potrzebną do tych obliczeń.',
		name: 'Nazwaliśmy ją **Sizuste Ephemeris**. Po gruzińsku *Sizuste* (სიზუსტე) oznacza *precyzję*.',
		promise: 'Podobnie jak NatalView, **biblioteka ma otwarty kod i jest darmowa dla wszystkich.**',
		what: 'Czym są efemerydy?',
		imagine:
			'Wyobraź sobie, że chcesz wiedzieć, gdzie dokładnie był Księżyc w chwili Twoich narodzin. Albo gdzie będzie Jowisz w dniu Twoich urodzin za dziesięć lat.',
		answer: 'Odpowiedzi znajdziesz w efemerydach.',
		foundation:
			'To podstawa każdego kosmogramu. Zanim określimy Twój znak Księżyca, obliczymy ascendent lub pokażemy wzajemne położenie planet, musimy wiedzieć, gdzie na niebie znajdowało się każde z tych ciał.',
		precision: 'Im dokładniejsze obliczenia, tym bardziej możesz polegać na swoim kosmogramie.',
		why: 'Po co nam własne efemerydy?',
		alternatives: 'Istnieją już świetne narzędzia do obliczeń astronomicznych. Po co poświęcać czas na kolejne?',
		vision: 'Szukaliśmy rozwiązania, które pasowałoby do naszej wizji NatalView.',
		accurate:
			'**Dokładność.** Chcieliśmy porównywać wyniki z danymi astronomicznymi z laboratorium NASA Jet Propulsion Laboratory (JPL).',
		fast: '**Szybkość.** Obliczenie kosmogramu powinno trwać ułamek sekundy.',
		private:
			'**Prywatność.** Obliczenia powinny odbywać się w przeglądarce, żeby dane urodzenia zostały na Twoim urządzeniu.',
		independent:
			'**Niezależność.** Chcieliśmy sami rozwijać technologię i dodawać funkcje bez korzystania z zewnętrznych usług.',
		open: '**Otwartość.** Każdy powinien móc sprawdzić, jak działają obliczenia, i wykorzystać je we własnych projektach.',
		origin: 'Tak powstała biblioteka Sizuste Ephemeris.',
		accuracy: 'Jak dokładne są obliczenia?',
		comparison:
			'Porównaliśmy wyniki Sizuste z danymi z JPL Horizons. To system NASA, którego astronomowie używają do obliczania położenia obiektów w Układzie Słonecznym.',
		sample: 'Sprawdziliśmy **7 395 pozycji 15 ciał niebieskich.**',
		median: 'Mediana różnic wyniosła zaledwie **0,00242 sekundy kątowej**.',
		scale: 'Dla porównania, jeden stopień to 3 600 sekund kątowych. Nawet największa różnica była mniejsza niż 0,064 sekundy kątowej.',
		caveat: 'Sizuste korzysta z modeli astronomicznych i danych JPL, więc testy pokazują, jak bliskie są nasze wyniki obliczeniom JPL.',
		meaning:
			'Przy takiej dokładności nawet drobny błąd w zapisie godziny urodzenia może mieć znacznie większy wpływ na kosmogram niż różnica między obliczeniami.',
		results: 'Zobacz wszystkie testy dokładności i wyniki',
		impact: 'Co to oznacza dla NatalView?',
		tools: [
			'Sizuste działa w tle, gdy ',
			tool('home', 'tworzysz kosmogram'),
			', ',
			tool('compatibility', 'porównujesz dwa kosmogramy'),
			', poznajesz ',
			tool('vedic', 'astrologię wedyjską'),
			' lub podróżujesz w czasie w ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Dzięki własnym efemerydom możemy przyspieszać działanie NatalView, poprawiać dokładność obliczeń i tworzyć nowe sposoby poznawania nieba.',
		privacy:
			'Możemy też wykonywać obliczenia na Twoim urządzeniu. Data, godzina i miejsce urodzenia zostają u Ciebie.',
		free: 'Dlaczego udostępniamy bibliotekę za darmo?',
		belief: 'Uważamy, że każdy powinien mieć dostęp do dokładnych obliczeń astronomicznych.',
		people: 'Ktoś chce stworzyć własną aplikację astrologiczną. Student chce zrozumieć ruch planet. Programistka ma pomysł na narzędzie, którego jeszcze nikt nie stworzył.',
		start: 'Chcemy, żeby wszyscy mieli od czego zacząć.',
		everyone: '**Sizuste Ephemeris jest całkowicie darmowa i ma otwarty kod źródłowy.**',
		license:
			'Każdy może ją pobrać, poznać jej działanie, używać jej w swoich projektach, ulepszać ją i udostępniać na warunkach licencji GNU GPLv3.',
		limits: 'Nie ma opłat za abonament, kluczy API ani limitu obliczeń.',
		beyond: 'Nie musisz nawet korzystać z NatalView.',
		reason: 'Stworzyliśmy Sizuste, bo sami jej potrzebowaliśmy. Dzielimy się nią, bo może się przydać także innym.',
		invitation: 'Chętnie zobaczymy, co z jej pomocą stworzysz.',
		source: 'Poznaj Sizuste Ephemeris na GitHubie',
		social: 'Sizuste Ephemeris jest całkowicie darmowa i ma otwarty kod źródłowy.'
	},
	ro: {
		heading: 'De ce am creat propriile efemeride',
		description:
			'De ce am creat Sizuste Ephemeris pentru NatalView, cum am verificat precizia calculelor și de ce oferim tuturor biblioteca gratuit, cu codul sursă deschis.',
		intro: 'Când am început să lucrăm la NatalView, ne doream ca astrologia să fie la îndemâna tuturor. Ne imaginam un site gratuit unde oricine să își poată calcula și înțelege harta natală și să exploreze cerul fără cont sau abonament.',
		decision: 'Cu timpul, am decis să dezvoltăm chiar noi tehnologia din spatele acestor calcule.',
		name: 'Am numit-o **Sizuste Ephemeris**. În georgiană, *Sizuste* (სიზუსტე) înseamnă *precizie*.',
		promise: 'La fel ca NatalView, **biblioteca este gratuită pentru toți și are codul sursă deschis.**',
		what: 'Ce sunt efemeridele?',
		imagine:
			'Imaginează-ți că vrei să știi exact unde era Luna în clipa în care te-ai născut. Sau unde va fi Jupiter de ziua ta, peste zece ani.',
		answer: 'Efemeridele îți dau aceste răspunsuri.',
		foundation:
			'Ele stau la baza oricărei hărți natale. Ca să îți spunem în ce semn era Luna, să îți calculăm ascendentul sau să îți arătăm cum erau așezate planetele unele față de altele, trebuie să știm unde se afla fiecare pe cer.',
		precision: 'Cu cât calculele sunt mai precise, cu atât te poți baza mai mult pe harta ta.',
		why: 'De ce am creat propriile efemeride?',
		alternatives:
			'Există deja instrumente excelente pentru calcule astronomice. De ce să ne dedicăm timpul creării încă unuia?',
		vision: 'Voiam ceva care să se potrivească cu ce ne imaginam pentru NatalView.',
		accurate:
			'**Precizie.** Voiam să putem verifica rezultatele folosind datele astronomice de la Jet Propulsion Laboratory (JPL) al NASA.',
		fast: '**Viteză.** Calculul unei hărți natale ar trebui să dureze o fracțiune de secundă.',
		private:
			'**Confidențialitate.** Toate calculele ar trebui să se facă în browser, ca datele nașterii să rămână pe dispozitivul tău.',
		independent:
			'**Independență.** Voiam să îmbunătățim singuri tehnologia și să adăugăm funcții fără să depindem de servicii externe.',
		open: '**Deschidere.** Oricine ar trebui să poată vedea cum se fac aceste calcule și să le folosească în propriile proiecte.',
		origin: 'Așa a luat naștere Sizuste Ephemeris.',
		accuracy: 'Cât de precise sunt calculele?',
		comparison:
			'Am comparat rezultatele Sizuste cu cele ale JPL Horizons, un sistem al NASA pe care astronomii îl folosesc pentru a calcula pozițiile obiectelor din sistemul solar.',
		sample: 'Am verificat **7.395 de poziții pentru 15 corpuri cerești.**',
		median: 'Mediana diferențelor a fost de numai **0,00242 secunde de arc**.',
		scale: 'Ca să îți faci o idee, un grad are 3.600 de secunde de arc. Chiar și cea mai mare diferență măsurată a fost sub 0,064 secunde de arc.',
		caveat: 'Sizuste folosește modele astronomice și date de la JPL, așa că testele arată cât de apropiate sunt calculele noastre de cele ale JPL.',
		meaning:
			'La acest nivel de precizie, chiar și o mică eroare în ora de naștere consemnată poate influența harta natală mult mai mult decât diferența dintre calcule.',
		results: 'Vezi toate testele de precizie și rezultatele',
		impact: 'Ce înseamnă asta pentru NatalView?',
		tools: [
			'Sizuste lucrează în fundal când ',
			tool('home', 'îți calculezi harta natală'),
			', ',
			tool('compatibility', 'compari două hărți'),
			', descoperi ',
			tool('vedic', 'astrologia vedică'),
			' sau călătorești în timp cu ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Cu propriile efemeride putem face NatalView mai rapid și mai precis și putem găsi noi moduri de a explora cerul.',
		privacy: 'Putem face calculele chiar pe dispozitivul tău. Data, ora și locul nașterii rămân la tine.',
		free: 'De ce oferim biblioteca gratuit?',
		belief: 'Credem că toată lumea ar trebui să aibă acces la calcule astronomice precise.',
		people: 'Poate că cineva vrea să creeze o aplicație de astrologie. Un student vrea să înțeleagă cum se mișcă planetele. O programatoare are o idee pentru un instrument pe care nu l-a creat încă nimeni.',
		start: 'Vrem să le oferim tuturor un punct de plecare.',
		everyone: '**Sizuste Ephemeris este complet gratuită și are codul sursă deschis.**',
		license:
			'Oricine poate descărca biblioteca, o poate studia, folosi în propriile proiecte, îmbunătăți și distribui în condițiile licenței GNU GPLv3.',
		limits: 'Nu plătești abonament, nu ai nevoie de chei API și poți face oricâte calcule vrei.',
		beyond: 'Nici măcar nu trebuie să folosești NatalView.',
		reason: 'Am creat Sizuste pentru că aveam nevoie de ea. O punem la dispoziția tuturor pentru că le poate fi utilă și altora.',
		invitation: 'Ne-ar plăcea să vedem ce vei crea cu ea.',
		source: 'Descoperă Sizuste Ephemeris pe GitHub',
		social: 'Sizuste Ephemeris este complet gratuită și are codul sursă deschis.'
	},
	de: {
		heading: 'Warum wir eigene Ephemeriden entwickelt haben',
		description:
			'Warum wir Sizuste Ephemeris für NatalView entwickelt haben, wie wir die Genauigkeit prüfen und warum der Code für alle frei zugänglich und kostenlos ist.',
		intro: 'Als wir mit NatalView anfingen, wollten wir Astrologie für alle zugänglich machen. Wir stellten uns eine kostenlose Website vor, auf der du dein Geburtshoroskop berechnen und verstehen und den Himmel erkunden kannst. Ganz ohne Konto oder Abo.',
		decision: 'Irgendwann beschlossen wir, die Technik für diese Berechnungen selbst zu entwickeln.',
		name: 'Wir nannten sie **Sizuste Ephemeris**. *Sizuste* (სიზუსტე) bedeutet auf Georgisch *Genauigkeit*.',
		promise: 'Genau wie NatalView ist **die Bibliothek kostenlos und quelloffen für alle.**',
		what: 'Was sind Ephemeriden?',
		imagine:
			'Stell dir vor, du möchtest genau wissen, wo der Mond im Moment deiner Geburt stand. Oder wo Jupiter in zehn Jahren an deinem Geburtstag stehen wird.',
		answer: 'Ephemeriden geben dir die Antworten.',
		foundation:
			'Sie bilden die Grundlage jedes Geburtshoroskops. Bevor wir dein Mondzeichen bestimmen, deinen Aszendenten berechnen oder dir zeigen können, wie die Planeten zueinander stehen, müssen wir wissen, wo die Himmelskörper damals waren.',
		precision: 'Je genauer die Berechnungen, desto verlässlicher ist dein Horoskop.',
		why: 'Warum haben wir eigene Ephemeriden entwickelt?',
		alternatives:
			'Es gibt schon hervorragende Programme für astronomische Berechnungen. Warum also Zeit in ein weiteres stecken?',
		vision: 'Wir wollten etwas, das zu unseren Vorstellungen von NatalView passt.',
		accurate:
			'**Genauigkeit.** Wir wollten unsere Berechnungen anhand astronomischer Daten des Jet Propulsion Laboratory (JPL) der NASA prüfen können.',
		fast: '**Tempo.** Die Berechnung eines Geburtshoroskops sollte nur einen Sekundenbruchteil dauern.',
		private:
			'**Datenschutz.** Alle Berechnungen sollten direkt im Browser laufen, damit deine Geburtsdaten auf deinem Gerät bleiben.',
		independent:
			'**Unabhängigkeit.** Wir wollten die Technik selbst verbessern und neue Funktionen entwickeln, ohne auf externe Dienste angewiesen zu sein.',
		open: '**Offenheit.** Alle sollten nachvollziehen können, wie die Berechnungen funktionieren, und sie für eigene Projekte nutzen dürfen.',
		origin: 'So entstand Sizuste Ephemeris.',
		accuracy: 'Wie genau ist Sizuste?',
		comparison:
			'Wir haben unsere Ergebnisse mit denen von JPL Horizons verglichen. Mit diesem System der NASA berechnen Astronomen die Positionen von Objekten in unserem Sonnensystem.',
		sample: 'Wir haben **7.395 Positionen von 15 Himmelskörpern** geprüft.',
		median: 'Der Median der Abweichungen lag bei nur **0,00242 Bogensekunden**.',
		scale: 'Ein Grad entspricht 3.600 Bogensekunden. Selbst die größte gemessene Abweichung lag unter 0,064 Bogensekunden.',
		caveat: 'Sizuste nutzt astronomische Modelle und Daten des JPL. Unsere Tests zeigen also, wie gut unsere Ergebnisse mit denen des JPL übereinstimmen.',
		meaning:
			'Bei dieser Genauigkeit kann schon eine kleine Ungenauigkeit in der eingetragenen Geburtszeit dein Horoskop viel stärker beeinflussen als der Unterschied zwischen den Berechnungen.',
		results: 'Alle Tests und Ergebnisse zur Genauigkeit ansehen',
		impact: 'Was bedeutet das für NatalView?',
		tools: [
			'Sizuste arbeitet im Hintergrund, wenn du ',
			tool('home', 'dein Geburtshoroskop berechnest'),
			', ',
			tool('compatibility', 'zwei Horoskope vergleichst'),
			', die ',
			tool('vedic', 'vedische Astrologie'),
			' erkundest oder mit dem ',
			tool('workspace', 'Time Explorer'),
			' durch die Zeit reist.'
		],
		benefits:
			'Mit eigenen Ephemeriden können wir NatalView schneller und genauer machen und neue Wege finden, den Himmel zu erkunden.',
		privacy:
			'Außerdem können wir direkt auf deinem Gerät rechnen. Geburtsdatum, Uhrzeit und Geburtsort bleiben bei dir.',
		free: 'Warum stellen wir Sizuste kostenlos zur Verfügung?',
		belief: 'Wir finden, dass alle Zugang zu genauen astronomischen Berechnungen haben sollten.',
		people: 'Vielleicht möchte jemand eine eigene Astrologie-App bauen. Eine Studentin will verstehen, wie sich Planeten bewegen. Ein Entwickler hat eine Idee für ein Werkzeug, das es noch gar nicht gibt.',
		start: 'Ihnen allen möchten wir den Einstieg erleichtern.',
		everyone: '**Sizuste Ephemeris ist völlig kostenlos und quelloffen.**',
		license:
			'Jeder darf die Bibliothek herunterladen, den Code studieren, ihn in eigenen Projekten nutzen, verbessern und unter der GNU GPLv3 weitergeben.',
		limits: 'Es gibt keine Abogebühren, keine API-Schlüssel und keine Obergrenze für die Zahl der Berechnungen.',
		beyond: 'Du musst dafür nicht einmal NatalView nutzen.',
		reason: 'Wir haben Sizuste entwickelt, weil wir die Bibliothek selbst brauchten. Wir teilen sie, weil sie auch anderen nützen kann.',
		invitation: 'Wir sind gespannt, was du damit entwickelst.',
		source: 'Sizuste Ephemeris auf GitHub entdecken',
		social: 'Sizuste Ephemeris ist völlig kostenlos und quelloffen.'
	},
	fr: {
		heading: 'Pourquoi nous avons créé nos éphémérides',
		description:
			'Pourquoi nous avons créé Sizuste Ephemeris pour NatalView, comment nous avons vérifié sa précision et pourquoi son code est ouvert et gratuit pour tous.',
		intro: 'Quand nous avons commencé à créer NatalView, nous voulions mettre l’astrologie à la portée de tous. Nous imaginions un site gratuit où chacun pourrait calculer son thème astral, le comprendre et explorer le ciel sans créer de compte ni payer d’abonnement.',
		decision: 'Avec le temps, nous avons décidé de développer nous-mêmes la technologie qui effectue ces calculs.',
		name: 'Nous l’avons appelée **Sizuste Ephemeris**. En géorgien, *Sizuste* (სიზუსტე) signifie *précision*.',
		promise: 'Comme NatalView, **cette bibliothèque est gratuite et open source pour tout le monde.**',
		what: 'Que sont les éphémérides ?',
		imagine:
			'Imaginez que vous vouliez savoir exactement où se trouvait la Lune à l’instant de votre naissance. Ou bien où sera Jupiter le jour de votre anniversaire dans dix ans.',
		answer: 'Les éphémérides vous donnent ces réponses.',
		foundation:
			'Elles sont à la base de tout thème astral. Pour déterminer votre signe lunaire, calculer votre ascendant ou vous montrer les positions des planètes les unes par rapport aux autres, il faut d’abord savoir où se trouvait chaque astre.',
		precision: 'Plus ces calculs sont précis, plus votre thème est fiable.',
		why: 'Pourquoi créer nos propres éphémérides ?',
		alternatives:
			'Il existe déjà d’excellents outils de calcul astronomique. Pourquoi consacrer du temps à en créer un autre ?',
		vision: 'Nous voulions un outil qui corresponde à notre vision de NatalView.',
		accurate:
			'**Précision.** Nous voulions pouvoir vérifier nos calculs à partir des données astronomiques du Jet Propulsion Laboratory (JPL) de la NASA.',
		fast: '**Rapidité.** Une fraction de seconde devrait suffire pour calculer un thème astral.',
		private:
			'**Confidentialité.** Tous les calculs devaient se faire dans votre navigateur pour que vos données de naissance restent sur votre appareil.',
		independent:
			'**Indépendance.** Nous voulions améliorer nous-mêmes la technologie et créer de nouvelles fonctions sans dépendre de services externes.',
		open: '**Ouverture.** Tout le monde devait pouvoir comprendre les calculs et les utiliser dans ses propres projets.',
		origin: 'C’est ainsi qu’est née Sizuste Ephemeris.',
		accuracy: 'Quelle est la précision de Sizuste ?',
		comparison:
			'Nous avons comparé les résultats de Sizuste à ceux de JPL Horizons, un système de la NASA que les astronomes utilisent pour calculer la position des objets du Système solaire.',
		sample: 'Nous avons vérifié **7 395 positions pour 15 corps célestes.**',
		median: 'L’écart médian était de seulement **0,00242 seconde d’arc**.',
		scale: 'Pour vous donner une idée, un degré contient 3 600 secondes d’arc. Même le plus grand écart mesuré était inférieur à 0,064 seconde d’arc.',
		caveat: 'Sizuste utilise les modèles astronomiques et les données du JPL. Ces tests mesurent donc à quel point nos résultats sont proches de ceux du JPL.',
		meaning:
			'À ce niveau de précision, une petite incertitude sur l’heure de naissance inscrite à l’état civil peut avoir beaucoup plus d’effet sur votre thème que l’écart entre les calculs.',
		results: 'Voir tous les tests de précision et leurs résultats',
		impact: 'Qu’est-ce que cela change pour NatalView ?',
		tools: [
			'Sizuste travaille en coulisses quand vous ',
			tool('home', 'calculez un thème astral'),
			', ',
			tool('compatibility', 'comparez deux thèmes'),
			', découvrez l’',
			tool('vedic', 'astrologie védique'),
			' ou voyagez dans le temps avec ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Avec nos propres éphémérides, nous pouvons rendre NatalView plus rapide et plus précis et imaginer de nouvelles façons d’explorer le ciel.',
		privacy:
			'Nous pouvons aussi effectuer les calculs directement sur votre appareil. Votre date, votre heure et votre lieu de naissance restent chez vous.',
		free: 'Pourquoi offrir cette bibliothèque gratuitement ?',
		belief: 'Nous pensons que tout le monde devrait avoir accès à des calculs astronomiques précis.',
		people: 'Quelqu’un rêve peut-être de créer son application d’astrologie. Une étudiante veut comprendre le mouvement des planètes. Un développeur imagine un outil qui n’existe pas encore.',
		start: 'Nous voulons leur donner un point de départ.',
		everyone: '**Sizuste Ephemeris est entièrement gratuite et open source.**',
		license:
			'Tout le monde peut la télécharger, l’étudier, l’utiliser dans ses projets, l’améliorer et la partager selon les termes de la licence GNU GPLv3.',
		limits: 'Pas d’abonnement à payer, pas de clé API et aucune limite au nombre de calculs.',
		beyond: 'Vous n’avez même pas besoin d’utiliser NatalView.',
		reason: 'Nous avons créé Sizuste parce que nous en avions besoin. Nous la partageons parce qu’elle peut aussi servir à d’autres.',
		invitation: 'Nous aimerions beaucoup découvrir ce que vous en ferez.',
		source: 'Découvrir Sizuste Ephemeris sur GitHub',
		social: 'Sizuste Ephemeris est entièrement gratuite et open source.'
	},
	it: {
		heading: 'Perché abbiamo creato le nostre effemeridi',
		description:
			'Perché abbiamo creato Sizuste Ephemeris per NatalView, come abbiamo verificato la sua precisione e perché è open source e gratuita per tutti.',
		intro: 'Quando abbiamo iniziato a lavorare a NatalView, volevamo rendere l’astrologia accessibile a tutti. Immaginavamo un sito gratuito dove chiunque potesse calcolare il proprio tema natale, capirlo ed esplorare il cielo senza creare un account o pagare un abbonamento.',
		decision: 'Col tempo abbiamo deciso di sviluppare noi stessi la tecnologia alla base di questi calcoli.',
		name: 'L’abbiamo chiamata **Sizuste Ephemeris**. In georgiano *Sizuste* (სიზუსტე) significa *precisione*.',
		promise: 'E proprio come NatalView, **la libreria è gratuita e open source per tutti.**',
		what: 'Che cosa sono le effemeridi?',
		imagine:
			'Immagina di voler sapere esattamente dove si trovava la Luna nel momento della tua nascita. Oppure dove sarà Giove il giorno del tuo compleanno fra dieci anni.',
		answer: 'Le effemeridi ti danno queste risposte.',
		foundation:
			'Sono la base di ogni tema natale. Per dirti in quale segno era la Luna, calcolare il tuo ascendente o mostrarti le posizioni dei pianeti l’uno rispetto all’altro, dobbiamo sapere dove si trovava ogni astro in quel momento.',
		precision: 'Più precisi sono i calcoli, più affidabile è il tuo tema.',
		why: 'Perché creare le nostre effemeridi?',
		alternatives:
			'Esistono già ottimi strumenti per i calcoli astronomici. Perché dedicare tempo a crearne un altro?',
		vision: 'Volevamo uno strumento che rispecchiasse la nostra idea di NatalView.',
		accurate:
			'**Precisione.** Volevamo poter verificare i calcoli usando i dati astronomici del Jet Propulsion Laboratory (JPL) della NASA.',
		fast: '**Velocità.** Per calcolare un tema natale dovrebbe bastare una frazione di secondo.',
		private:
			'**Privacy.** Tutti i calcoli dovevano avvenire nel browser, così i tuoi dati di nascita sarebbero rimasti sul tuo dispositivo.',
		independent:
			'**Indipendenza.** Volevamo migliorare noi stessi la tecnologia e aggiungere funzioni senza dipendere da servizi esterni.',
		open: '**Apertura.** Chiunque doveva poter capire come funzionano i calcoli e usarli nei propri progetti.',
		origin: 'Così è nata Sizuste Ephemeris.',
		accuracy: 'Quanto è precisa?',
		comparison:
			'Abbiamo confrontato i risultati di Sizuste con quelli di JPL Horizons, un sistema della NASA che gli astronomi usano per calcolare le posizioni degli oggetti del sistema solare.',
		sample: 'Abbiamo verificato **7.395 posizioni di 15 corpi celesti.**',
		median: 'La differenza mediana era di appena **0,00242 secondi d’arco**.',
		scale: 'Per farti un’idea, un grado contiene 3.600 secondi d’arco. Anche la differenza più grande che abbiamo misurato era inferiore a 0,064 secondi d’arco.',
		caveat: 'Sizuste usa modelli astronomici e dati del JPL, quindi i test misurano quanto i nostri risultati si avvicinano ai loro.',
		meaning:
			'Con questa precisione, anche una piccola incertezza sull’ora di nascita registrata può incidere sul tema natale molto più della differenza tra i calcoli.',
		results: 'Vedi tutti i test di precisione e i risultati',
		impact: 'Cosa cambia per NatalView?',
		tools: [
			'Sizuste lavora dietro le quinte ogni volta che ',
			tool('home', 'calcoli un tema natale'),
			', ',
			tool('compatibility', 'confronti due temi'),
			', esplori l’',
			tool('vedic', 'astrologia vedica'),
			' o viaggi nel tempo con ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Avere le nostre effemeridi ci permette di rendere NatalView più veloce e preciso e di trovare nuovi modi per esplorare il cielo.',
		privacy:
			'Possiamo anche eseguire i calcoli sul tuo dispositivo. La data, l’ora e il luogo di nascita restano con te.',
		free: 'Perché la offriamo gratis?',
		belief: 'Crediamo che tutti debbano avere accesso a calcoli astronomici precisi.',
		people: 'Qualcuno vorrebbe creare la propria app di astrologia. Una studentessa vuole capire come si muovono i pianeti. Uno sviluppatore ha in mente uno strumento che ancora non esiste.',
		start: 'Vogliamo dare a tutti un punto di partenza.',
		everyone: '**Sizuste Ephemeris è completamente gratuita e open source.**',
		license:
			'Chiunque può scaricarla, studiarla, usarla nei propri progetti, migliorarla e condividerla secondo i termini della licenza GNU GPLv3.',
		limits: 'Non ci sono abbonamenti da pagare, chiavi API o limiti al numero di calcoli.',
		beyond: 'Non è nemmeno necessario usare NatalView.',
		reason: 'Abbiamo creato Sizuste perché ci serviva. La condividiamo perché pensiamo che possa essere utile anche ad altri.',
		invitation: 'Ci piacerebbe vedere cosa creerai con questa libreria.',
		source: 'Esplora Sizuste Ephemeris su GitHub',
		social: 'Sizuste Ephemeris è completamente gratuita e open source.'
	},
	es: {
		heading: 'Por qué creamos nuestras propias efemérides',
		description:
			'Por qué creamos Sizuste Ephemeris para NatalView, cómo comprobamos su precisión y por qué es de código abierto y gratuita para todos.',
		intro: 'Cuando empezamos a crear NatalView, queríamos que la astrología estuviera al alcance de todos. Imaginábamos un sitio gratuito donde cualquiera pudiera calcular su carta natal, entenderla y explorar el cielo sin crear una cuenta ni pagar una suscripción.',
		decision: 'Con el tiempo decidimos desarrollar nosotros mismos la tecnología que hace esos cálculos.',
		name: 'La llamamos **Sizuste Ephemeris**. En georgiano, *Sizuste* (სიზუსტე) significa *precisión*.',
		promise: 'Y al igual que NatalView, **la biblioteca es gratuita y de código abierto para todos.**',
		what: '¿Qué son las efemérides?',
		imagine:
			'Imagina que quieres saber dónde estaba exactamente la Luna en el momento en que naciste. O dónde estará Júpiter el día de tu cumpleaños dentro de diez años.',
		answer: 'Las efemérides te dan esas respuestas.',
		foundation:
			'Son la base de toda carta natal. Para decirte tu signo lunar, calcular tu ascendente o mostrarte las posiciones relativas de los planetas, primero necesitamos saber dónde estaba cada astro en el cielo.',
		precision: 'Cuanto más precisos sean los cálculos, más fiable será tu carta.',
		why: '¿Por qué creamos nuestras propias efemérides?',
		alternatives:
			'Ya existen excelentes herramientas de cálculo astronómico. ¿Por qué dedicar tiempo a crear otra?',
		vision: 'Queríamos una herramienta que encajara con lo que imaginábamos para NatalView.',
		accurate:
			'**Precisión.** Queríamos comprobar los cálculos con datos astronómicos del Laboratorio de Propulsión a Chorro (JPL) de la NASA.',
		fast: '**Rapidez.** Calcular una carta natal debería llevar una fracción de segundo.',
		private:
			'**Privacidad.** Todos los cálculos debían hacerse en tu navegador para que tus datos de nacimiento se quedaran en tu dispositivo.',
		independent:
			'**Independencia.** Queríamos mejorar la tecnología nosotros mismos y crear nuevas funciones sin depender de servicios externos.',
		open: '**Apertura.** Cualquiera debería poder ver cómo se hacen los cálculos y usarlos en sus propios proyectos.',
		origin: 'Así nació Sizuste Ephemeris.',
		accuracy: '¿Qué precisión tiene?',
		comparison:
			'Comparamos los resultados de Sizuste con los de JPL Horizons, un sistema de la NASA que los astrónomos usan para calcular las posiciones de los objetos del sistema solar.',
		sample: 'Comprobamos **7.395 posiciones de 15 cuerpos celestes.**',
		median: 'La mediana de las diferencias fue de solo **0,00242 segundos de arco**.',
		scale: 'Para que te hagas una idea, un grado tiene 3.600 segundos de arco. Incluso la mayor diferencia que medimos fue inferior a 0,064 segundos de arco.',
		caveat: 'Sizuste usa modelos astronómicos y datos del JPL, así que estas pruebas miden cuánto se acercan nuestros resultados a los suyos.',
		meaning:
			'Con este nivel de precisión, una pequeña duda sobre la hora de nacimiento registrada puede influir en tu carta natal mucho más que la diferencia entre los cálculos.',
		results: 'Ver todas las pruebas de precisión y sus resultados',
		impact: '¿Qué significa esto para NatalView?',
		tools: [
			'Sizuste trabaja en segundo plano cada vez que ',
			tool('home', 'calculas una carta natal'),
			', ',
			tool('compatibility', 'comparas dos cartas'),
			', exploras la ',
			tool('vedic', 'astrología védica'),
			' o viajas en el tiempo con ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Tener nuestras propias efemérides nos permite hacer que NatalView sea más rápido y preciso y crear nuevas formas de explorar el cielo.',
		privacy:
			'También podemos hacer los cálculos en tu dispositivo. Tu fecha, hora y lugar de nacimiento se quedan contigo.',
		free: '¿Por qué la ofrecemos gratis?',
		belief: 'Creemos que todo el mundo debería tener acceso a cálculos astronómicos precisos.',
		people: 'Quizá alguien quiera crear su propia aplicación de astrología. Una estudiante quiere entender cómo se mueven los planetas. Un programador tiene una idea para una herramienta que todavía no existe.',
		start: 'Queremos darles un punto de partida.',
		everyone: '**Sizuste Ephemeris es completamente gratuita y de código abierto.**',
		license:
			'Cualquiera puede descargarla, estudiarla, usarla en sus proyectos, mejorarla y compartirla según los términos de la licencia GNU GPLv3.',
		limits: 'No hay cuotas de suscripción, claves de API ni límites en la cantidad de cálculos que puedes hacer.',
		beyond: 'Ni siquiera tienes que usar NatalView.',
		reason: 'Creamos Sizuste porque la necesitábamos. La compartimos porque creemos que también puede servirles a otras personas.',
		invitation: 'Nos encantaría ver qué creas con ella.',
		source: 'Explora Sizuste Ephemeris en GitHub',
		social: 'Sizuste Ephemeris es completamente gratuita y de código abierto.'
	},
	pt: {
		heading: 'Por que criamos nossas próprias efemérides',
		description:
			'Por que criamos a Sizuste Ephemeris para o NatalView, como verificamos a precisão dos cálculos e por que a biblioteca é gratuita e de código aberto para todos.',
		intro: 'Quando começamos a criar o NatalView, queríamos que a astrologia estivesse ao alcance de todos. Imaginávamos um site gratuito onde qualquer pessoa pudesse calcular seu mapa astral, entendê-lo e explorar o céu sem criar uma conta nem pagar assinatura.',
		decision: 'Com o tempo, decidimos desenvolver por conta própria a tecnologia por trás desses cálculos.',
		name: 'Demos a ela o nome de **Sizuste Ephemeris**. Em georgiano, *Sizuste* (სიზუსტე) significa *precisão*.',
		promise: 'Assim como o NatalView, **a biblioteca é gratuita e de código aberto para todos.**',
		what: 'O que são efemérides?',
		imagine:
			'Imagine que você queira saber exatamente onde a Lua estava no momento em que você nasceu. Ou onde Júpiter estará no dia do seu aniversário daqui a dez anos.',
		answer: 'As efemérides dão essas respostas.',
		foundation:
			'Elas são a base de todo mapa astral. Para dizer qual é o seu signo lunar, calcular seu ascendente ou mostrar a posição dos planetas uns em relação aos outros, precisamos saber onde cada astro estava no céu.',
		precision: 'Quanto mais precisos forem os cálculos, mais confiável será o seu mapa.',
		why: 'Por que criamos nossas próprias efemérides?',
		alternatives:
			'Já existem ótimas ferramentas para cálculos astronômicos. Então por que dedicar tempo a criar mais uma?',
		vision: 'Queríamos uma ferramenta que combinasse com o que imaginávamos para o NatalView.',
		accurate:
			'**Precisão.** Queríamos conferir os cálculos com dados astronômicos do Laboratório de Propulsão a Jato (JPL) da NASA.',
		fast: '**Rapidez.** O cálculo de um mapa astral deveria levar uma fração de segundo.',
		private:
			'**Privacidade.** Todos os cálculos deveriam acontecer no navegador, para que seus dados de nascimento ficassem no seu dispositivo.',
		independent:
			'**Independência.** Queríamos aprimorar a tecnologia e criar novos recursos sem depender de serviços externos.',
		open: '**Abertura.** Qualquer pessoa deveria poder entender como os cálculos funcionam e usá-los nos próprios projetos.',
		origin: 'Foi assim que nasceu a Sizuste Ephemeris.',
		accuracy: 'Qual é a precisão dos cálculos?',
		comparison:
			'Comparamos os resultados da Sizuste com os do JPL Horizons, um sistema da NASA que os astrônomos usam para calcular as posições dos objetos do Sistema Solar.',
		sample: 'Verificamos **7.395 posições de 15 corpos celestes.**',
		median: 'A mediana das diferenças foi de apenas **0,00242 segundo de arco**.',
		scale: 'Para você ter uma ideia, um grau tem 3.600 segundos de arco. Até a maior diferença que medimos ficou abaixo de 0,064 segundo de arco.',
		caveat: 'A Sizuste usa modelos astronômicos e dados do JPL. Por isso, esses testes medem o quanto nossos resultados se aproximam dos resultados do JPL.',
		meaning:
			'Com esse nível de precisão, uma pequena incerteza na hora de nascimento registrada pode afetar seu mapa astral muito mais do que a diferença entre os cálculos.',
		results: 'Veja todos os testes de precisão e os resultados',
		impact: 'O que isso muda no NatalView?',
		tools: [
			'A Sizuste trabalha nos bastidores toda vez que você ',
			tool('home', 'calcula um mapa astral'),
			', ',
			tool('compatibility', 'compara dois mapas'),
			', explora a ',
			tool('vedic', 'astrologia védica'),
			' ou viaja no tempo com o ',
			tool('workspace', 'Time Explorer'),
			'.'
		],
		benefits:
			'Com nossas próprias efemérides, podemos tornar o NatalView mais rápido e preciso e criar novas maneiras de explorar o céu.',
		privacy:
			'Também podemos fazer os cálculos no seu dispositivo. A data, a hora e o local de nascimento ficam com você.',
		free: 'Por que oferecemos a biblioteca de graça?',
		belief: 'Acreditamos que todos devem ter acesso a cálculos astronômicos precisos.',
		people: 'Alguém pode querer criar um aplicativo de astrologia. Uma estudante quer entender como os planetas se movem. Um desenvolvedor tem uma ideia para uma ferramenta que ninguém criou ainda.',
		start: 'Queremos dar a todos um ponto de partida.',
		everyone: '**A Sizuste Ephemeris é totalmente gratuita e de código aberto.**',
		license:
			'Qualquer pessoa pode baixar a biblioteca, estudar o código, usar a biblioteca em seus projetos, melhorá-la e compartilhá-la nos termos da licença GNU GPLv3.',
		limits: 'Não há cobrança de assinatura, chaves de API nem limite para a quantidade de cálculos.',
		beyond: 'Você nem precisa usar o NatalView.',
		reason: 'Criamos a Sizuste porque precisávamos dela. Estamos compartilhando a biblioteca porque acreditamos que ela também pode ser útil para outras pessoas.',
		invitation: 'Adoraríamos ver o que você vai criar com ela.',
		source: 'Conheça a Sizuste Ephemeris no GitHub',
		social: 'A Sizuste Ephemeris é totalmente gratuita e de código aberto.'
	},
	tr: {
		heading: 'Kendi efemerisimizi neden geliştirdik?',
		description:
			'NatalView için Sizuste Ephemeris’i neden geliştirdik, hesapları nasıl doğruladık ve kütüphaneyi neden ücretsiz ve açık kaynaklı olarak paylaşıyoruz?',
		intro: 'NatalView’ı geliştirmeye başladığımızda astrolojiyi herkes için erişilebilir kılmak istiyorduk. Herkesin hesap açmadan ya da abonelik ücreti ödemeden doğum haritasını çıkarıp anlayabileceği ve gökyüzünü keşfedebileceği ücretsiz bir site hayal ettik.',
		decision: 'Zamanla bu hesaplamaların arkasındaki teknolojiyi de kendimiz geliştirmeye karar verdik.',
		name: 'Adını **Sizuste Ephemeris** koyduk. Gürcücede *Sizuste* (სიზუსტე) sözcüğü *hassasiyet* anlamına gelir.',
		promise: 'Tıpkı NatalView gibi **bu kütüphane de açık kaynaklı ve herkes için ücretsiz.**',
		what: 'Efemeris nedir?',
		imagine:
			'Doğduğunuz anda Ay’ın tam olarak nerede olduğunu öğrenmek istediğinizi düşünün. Ya da on yıl sonraki doğum gününüzde Jüpiter’in nerede olacağını merak ettiğinizi.',
		answer: 'Efemeris bu sorulara yanıt verir.',
		foundation:
			'Her doğum haritasının temelinde efemeris vardır. Ay burcunuzu söylemek, yükseleninizi hesaplamak veya gezegenlerin birbirlerine göre konumlarını göstermek için önce her birinin o anda gökyüzünde nerede olduğunu bilmemiz gerekir.',
		precision: 'Hesaplar ne kadar doğruysa haritanız da o kadar güvenilir olur.',
		why: 'Neden kendi efemerisimizi geliştirdik?',
		alternatives:
			'Astronomik hesaplamalar için zaten çok iyi araçlar var. Öyleyse neden bir yenisini geliştirmeye zaman ayırdık?',
		vision: 'NatalView için hayal ettiğimiz özelliklere sahip bir araç istiyorduk.',
		accurate:
			'**Doğruluk.** Hesaplarımızı NASA’nın Jet İtki Laboratuvarı (JPL) tarafından sağlanan astronomik verilerle kontrol edebilmek istiyorduk.',
		fast: '**Hız.** Bir doğum haritasını hesaplamak bir saniyeden çok daha kısa sürmeliydi.',
		private:
			'**Gizlilik.** Doğum bilgilerinizin cihazınızda kalması için tüm hesaplamalar doğrudan tarayıcınızda yapılmalıydı.',
		independent:
			'**Bağımsızlık.** Dış hizmetlere bağlı kalmadan teknolojiyi kendimiz geliştirmek ve yeni özellikler eklemek istiyorduk.',
		open: '**Açıklık.** Herkes hesapların nasıl yapıldığını görebilmeli ve bunları kendi projelerinde kullanabilmeliydi.',
		origin: 'Sizuste Ephemeris böyle doğdu.',
		accuracy: 'Hesaplamalar ne kadar doğru?',
		comparison:
			'Sizuste’nin sonuçlarını NASA’nın JPL Horizons sistemiyle karşılaştırdık. Gökbilimciler bu sistemi Güneş Sistemi’ndeki cisimlerin konumlarını hesaplamak için kullanıyor.',
		sample: '**15 gök cisminin toplam 7.395 konumunu** kontrol ettik.',
		median: 'Farkların ortanca değeri yalnızca **0,00242 yay saniyesiydi**.',
		scale: 'Bir derece 3.600 yay saniyesine eşittir. Ölçtüğümüz en büyük fark bile 0,064 yay saniyesinden küçüktü.',
		caveat: 'Sizuste, JPL’nin astronomik modellerini ve verilerini kullanıyor. Bu nedenle testler, hesaplarımızın JPL’nin sonuçlarına ne kadar yakın olduğunu gösteriyor.',
		meaning:
			'Bu hassasiyet düzeyinde, kayıtlı doğum saatinizdeki küçük bir belirsizlik bile haritanızı hesaplar arasındaki farktan çok daha fazla etkileyebilir.',
		results: 'Tüm doğruluk testlerini ve sonuçlarını inceleyin',
		impact: 'Bu, NatalView için ne anlama geliyor?',
		tools: [
			tool('home', 'Doğum haritanızı çıkarırken'),
			', ',
			tool('compatibility', 'iki haritayı karşılaştırırken'),
			', ',
			tool('vedic', 'Vedik astrolojiyi'),
			' keşfederken ya da ',
			tool('workspace', 'Time Explorer'),
			' ile zamanda yolculuk yaparken Sizuste arka planda çalışır.'
		],
		benefits:
			'Kendi efemerisimiz sayesinde NatalView’ı hızlandırabiliyor, hesapların doğruluğunu artırabiliyor ve gökyüzünü keşfetmenin yeni yollarını geliştirebiliyoruz.',
		privacy: 'Hesapları cihazınızda da yapabiliyoruz. Doğum tarihiniz, saatiniz ve yeriniz sizde kalıyor.',
		free: 'Neden ücretsiz paylaşıyoruz?',
		belief: 'Doğru astronomik hesaplamalara herkesin erişebilmesi gerektiğine inanıyoruz.',
		people: 'Birisi kendi astroloji uygulamasını yapmak isteyebilir. Bir öğrenci gezegenlerin nasıl hareket ettiğini merak edebilir. Bir yazılımcının aklında henüz kimsenin geliştirmediği bir araç olabilir.',
		start: 'Hepsine bir başlangıç noktası sunmak istiyoruz.',
		everyone: '**Sizuste Ephemeris tamamen ücretsiz ve açık kaynaklıdır.**',
		license:
			'Herkes GNU GPLv3 lisansı kapsamında kütüphaneyi indirebilir, inceleyebilir, kendi projelerinde kullanabilir, geliştirebilir ve paylaşabilir.',
		limits: 'Abonelik ücreti yok. API anahtarı gerekmiyor. İstediğiniz kadar hesaplama yapabilirsiniz.',
		beyond: 'NatalView kullanmanız bile gerekmiyor.',
		reason: 'Sizuste’yi kendimiz ihtiyaç duyduğumuz için geliştirdik. Başkalarının da işine yarayacağını düşündüğümüz için paylaşıyoruz.',
		invitation: 'Sizin de bu kütüphaneyle neler geliştireceğinizi görmeyi çok isteriz.',
		source: 'GitHub’da Sizuste Ephemeris’i inceleyin',
		social: 'Sizuste Ephemeris tamamen ücretsiz ve açık kaynaklıdır.'
	},
	zh: {
		heading: '我们为什么自己开发星历库',
		description:
			'我们为什么为 NatalView 开发 Sizuste Ephemeris，如何用 NASA 的 JPL Horizons 检验计算精度，又为什么把它开源，让所有人免费使用。',
		intro: '刚开始做 NatalView 时，我们希望每个人都能接触占星。我们想做一个免费的网站，让大家不用注册，也不用付费订阅，就能生成并读懂自己的本命星盘，探索星空。',
		decision: '后来，我们决定自己开发这些计算背后的技术。',
		name: '我们给它取名 **Sizuste Ephemeris**。在格鲁吉亚语里，*Sizuste*（სიზუსტე）的意思是*精确*。',
		promise: '和 NatalView 一样，**这个星历库免费开源，人人都能用。**',
		what: '什么是星历？',
		imagine: '假如你想知道自己出生的那一刻，月亮究竟在哪里。或者，十年后你过生日的那天，木星会在哪里？',
		answer: '星历能告诉你答案。',
		foundation:
			'每张本命星盘都离不开星历。要确定你的月亮星座、计算上升点，或是展示行星之间的相对位置，我们得先知道当时每个天体在天空中的位置。',
		precision: '计算越精确，星盘就越可靠。',
		why: '为什么要自己开发星历库？',
		alternatives: '已经有很多优秀的天文计算工具了。我们为什么还要花时间再做一个？',
		vision: '我们希望这个工具能满足我们对 NatalView 的几个设想。',
		accurate: '**准确。**我们希望能用美国国家航空航天局（NASA）喷气推进实验室（JPL）的天文数据核对计算结果。',
		fast: '**快速。**算出一张本命星盘应该只需要零点几秒，甚至更短。',
		private: '**保护隐私。**所有计算都应该直接在浏览器里完成，让出生信息留在你的设备上。',
		independent: '**独立。**我们希望能自己改进技术、开发新功能，无需依赖外部服务。',
		open: '**开放。**任何人都应该能查看计算过程，并把这些计算用在自己的项目里。',
		origin: 'Sizuste Ephemeris 就这样诞生了。',
		accuracy: '计算有多准？',
		comparison:
			'我们把 Sizuste 的结果与 NASA 的 JPL Horizons 系统做了比较。天文学家用这个系统计算太阳系内各个天体的位置。',
		sample: '我们核对了 **15 个天体的 7,395 个位置。**',
		median: '差值的中位数只有 **0.00242 角秒**。',
		scale: '1 度等于 3,600 角秒。我们测得的最大差值也不到 0.064 角秒。',
		caveat: 'Sizuste 使用了 JPL 的天文模型和数据，所以这项测试衡量的是我们的计算结果与 JPL 的结果有多接近。',
		meaning: '在这样的精度下，出生时间的记录即使只有一点偏差，对本命星盘的影响也可能远大于两套计算结果之间的差异。',
		results: '查看完整的精度测试和结果',
		impact: '这对 NatalView 意味着什么？',
		tools: [
			'无论你是在',
			tool('home', '生成本命星盘'),
			'、',
			tool('compatibility', '比较两张星盘'),
			'、了解',
			tool('vedic', '印度占星'),
			'，还是用 ',
			tool('workspace', 'Time Explorer'),
			' 穿梭时空，Sizuste 都在后台进行计算。'
		],
		benefits: '有了自己的星历库，我们就能让 NatalView 算得更快、更准，也能开发出探索星空的新方法。',
		privacy: '我们还可以直接在你的设备上完成计算。你的出生日期、时间和地点都留在本机。',
		free: '为什么免费分享？',
		belief: '我们相信，每个人都应该能用上精确的天文计算工具。',
		people: '有人想做一款自己的占星应用。有学生想弄懂行星是怎么运动的。也许还有开发者想到了一个从来没人做过的工具。',
		start: '我们想给他们一个起点。',
		everyone: '**Sizuste Ephemeris 是完全免费的开源星历库。**',
		license: '任何人都可以按照 GNU GPLv3 许可协议下载、研究、改进和分享这个星历库，也可以把它用在自己的项目中。',
		limits: '不用付订阅费，不需要 API 密钥，计算次数也没有限制。',
		beyond: '你甚至不需要使用 NatalView。',
		reason: '我们开发 Sizuste，是因为自己需要它。我们把它分享出来，是因为觉得它也能帮到其他人。',
		invitation: '我们很想看看你会用它做出什么。',
		source: '在 GitHub 上了解 Sizuste Ephemeris',
		social: 'Sizuste Ephemeris 是完全免费的开源星历库。'
	},
	ja: {
		heading: '私たちが独自の天体暦を作った理由',
		description:
			'NatalView のために Sizuste Ephemeris を作った理由や精度の確かめ方、誰でも無料で使えるオープンソースとして公開した理由をご紹介します。',
		intro: 'NatalView を作り始めたとき、私たちは占星術を誰にとっても身近なものにしたいと考えていました。アカウント登録も月額料金もいらず、自分の出生図を作って読み解いたり、星空を探ったりできる無料のサイトを思い描いていました。',
		decision: 'やがて、その計算を支える技術も自分たちで作ることにしました。',
		name: '名前は **Sizuste Ephemeris** です。ジョージア語で *Sizuste*（სიზუსტე）は「*正確さ*」を意味します。',
		promise: 'NatalView と同じく、**誰でも無料で使えるオープンソースのライブラリです。**',
		what: '天体暦とは？',
		imagine: '自分が生まれた瞬間、月は空のどこにあったのでしょう。10年後の誕生日には、木星はどこにあるでしょうか。',
		answer: 'そんな疑問に答えてくれるのが天体暦です。',
		foundation:
			'天体暦はすべての出生図の基礎になります。月星座を調べたり、アセンダントを計算したり、惑星同士の位置関係を示したりするには、まずそのときの天体の位置を知る必要があります。',
		precision: '計算が正確なほど、出生図の信頼性も高まります。',
		why: 'なぜ自分たちで作ったのか',
		alternatives:
			'天体の位置を計算する優れたツールはすでにあります。では、なぜ時間をかけてもう一つ作ったのでしょうか。',
		vision: '私たちが思い描く NatalView には、次のようなツールが必要でした。',
		accurate: '**正確さ。**NASA のジェット推進研究所（JPL）の天文データと計算結果を照らし合わせられること。',
		fast: '**速さ。**出生図の計算が1秒もかからずに終わること。',
		private: '**プライバシー。**計算はすべてブラウザで行い、出生情報が端末の外に出ないこと。',
		independent: '**独立性。**外部サービスに頼らず、自分たちで技術を改良し、新しい機能を作れること。',
		open: '**公開性。**誰でも計算の仕組みを確かめ、自分のプロジェクトに使えること。',
		origin: 'こうして Sizuste Ephemeris が生まれました。',
		accuracy: 'どれくらい正確なのか',
		comparison:
			'Sizuste の計算結果を NASA の JPL Horizons と比較しました。天文学者が太陽系の天体の位置を計算するために使うシステムです。',
		sample: '**15の天体について、合計7,395件の位置データ**を照合しました。',
		median: '差の中央値はわずか **0.00242秒角**でした。',
		scale: '角度の1度は3,600秒角です。今回測った差は、最も大きいものでも0.064秒角未満でした。',
		caveat: 'Sizuste は JPL の天文モデルとデータを使っています。そのため、このテストでわかるのは、私たちの計算結果が JPL の結果にどれくらい近いかです。',
		meaning:
			'これほどの精度になると、記録された出生時刻のわずかなずれのほうが、計算結果の差よりも出生図にずっと大きく影響することがあります。',
		results: '精度テストの詳細と結果を見る',
		impact: 'NatalView で何が変わるのか',
		tools: [
			tool('home', '出生図を作る'),
			'ときも、',
			tool('compatibility', '2人の出生図を比べる'),
			'ときも、',
			tool('vedic', 'インド占星術'),
			'に触れるときも、',
			tool('workspace', 'Time Explorer'),
			' で時を旅するときも、裏では Sizuste が計算しています。'
		],
		benefits:
			'独自の天体暦があるおかげで、NatalView の計算をより速く正確にし、星空を楽しむ新しい方法も考えられます。',
		privacy: '計算もお使いの端末で行えます。生年月日、出生時刻、出生地は端末に残ります。',
		free: 'なぜ無料で公開するのか',
		belief: '正確な天文計算を誰もが利用できるようにしたいからです。',
		people: '自分で占星術アプリを作りたい人がいるかもしれません。惑星の動きを学びたい学生も、まだ誰も作ったことのないツールを思いついた開発者もいるでしょう。',
		start: 'そんな人たちが最初の一歩を踏み出せるようにしたいのです。',
		everyone: '**Sizuste Ephemeris は誰でも無料で使えるオープンソースのライブラリです。**',
		license:
			'GNU GPLv3 の条件に沿って、誰でもダウンロードして仕組みを学び、自分のプロジェクトで使い、改良して配布できます。',
		limits: '利用料も API キーも不要です。計算回数に制限はありません。',
		beyond: 'NatalView を使っていなくてもかまいません。',
		reason: '私たちは自分たちに必要だったから Sizuste を作りました。ほかの人にも役立つと思い、公開することにしました。',
		invitation: '皆さんがこれを使って何を作るのか、楽しみにしています。',
		source: 'GitHub で Sizuste Ephemeris を見る',
		social: 'Sizuste Ephemeris は誰でも無料で使えるオープンソースのライブラリです。'
	}
};

export function sizusteGuide(locale: Locale): Guide {
	const { heading, description, social } = copies[locale];
	return {
		...SIZUSTE_GUIDE,
		heading,
		description,
		social,
		title: locale === 'en' ? SIZUSTE_GUIDE.title : heading + ' | NatalView',
		path: guidePath(SIZUSTE_GUIDE, locale),
		image: `/brand/og/sizuste-${locale}.jpg`
	};
}
