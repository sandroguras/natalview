import { ADVANCED_GUIDE, guidePath, type Guide } from '$lib/content/guides';
import type { Locale } from '$lib/i18n/locales';

interface Article {
	heading: string;
	cardTitle: string;
	title: string;
	social: string;
	description: string;
	lede: string;
	open: string;
	example: string;
	angle: string;
	auto: string;
	tryIt: string;
	shown: string;
	hidden: string;
	control: string;
	toggles: string;
	limits: string;
	asteroids: string;
	add: string;
	match: string;
	save: string;
	sharing: string;
	cta: string;
}

export const articles: Record<Locale, Article> = {
	en: {
		title: ADVANCED_GUIDE.title,
		social: ADVANCED_GUIDE.social,
		cardTitle: 'Aspects, orbs and asteroids',
		heading: ADVANCED_GUIDE.heading,
		description: ADVANCED_GUIDE.description,
		lede: 'Why does a square show up in your birth chart when the same angle between two people goes unmarked? One degree can make the difference.',
		open: 'Open Advanced settings just below Settings on the birth form. You can now choose which aspects count, how close they need to be and which asteroids to include. If you keep the defaults, your chart works as before.',
		example: 'When does 95° count as a square?',
		angle: 'An exact square is 90°. Imagine Mars and Jupiter are 95° apart. The difference is 5°. Astrologers call that distance from exact the orb.',
		auto: 'With Auto, NatalView allows up to 7° for a Mars and Jupiter square in one chart. Between two charts, Match allows 4°. That puts 95° inside the limit for Natal and just outside it for Match.',
		tryIt: 'Try 5°, then 4°. This example leaves your saved settings alone.',
		shown: 'Square shown',
		hidden: 'Square hidden',
		control: 'How to see just the squares',
		toggles:
			'You can switch conjunctions, sextiles, squares, trines and oppositions on or off separately. To see just the squares, leave that one box checked and cast the chart again. The planets stay in place.',
		limits: 'Each aspect has its own limit, from 0° to 15° in half-degree steps. The limit you choose applies to every pair of bodies for that aspect. At 0° only an exact angle counts. Choose Auto to go back to the usual limits for each pair.',
		asteroids: 'Four asteroids to explore',
		add: 'Try adding just Juno. Find it on the wheel, then look for its row in the table to see its sign, degree and, if you know your birth time, house. You can add Ceres, Pallas and Vesta the same way.',
		match: 'In Match, set your preferences for the first person. They apply to both charts and the aspects between them.',
		save: 'Keeping your choices',
		sharing:
			'This browser remembers your changes. A shared chart link carries the settings along with the birth details, so check what you’re sharing. The Text for AI download lists the custom settings too. Use Reset in Advanced settings to restore the defaults.',
		cta: 'Try it on my chart'
	},
	ru: {
		title: 'Настройка орбисов, аспекты и астероиды | NatalView',
		social: 'Выберите аспекты, настройте орбисы и добавьте в натальную карту Цереру, Палладу, Юнону и Весту.',
		cardTitle: 'Аспекты, орбисы и астероиды',
		heading: 'Как настроить орбисы, выбрать аспекты и добавить четыре астероида',
		description:
			'В натальной карте и в разделе «Пара» теперь можно выбирать аспекты, задавать орбисы и добавлять Цереру, Палладу, Юнону и Весту.',
		lede: 'Почему в натальной карте виден квадрат, а при сравнении двух карт тот же угол остаётся без отметки? Иногда всё решает один градус.',
		open: 'В форме под строкой «Настройки» откройте «Расширенные настройки». Теперь вы выбираете, какие аспекты учитывать, насколько точными они должны быть и какие астероиды показать. Без изменений карта строится как прежде.',
		example: 'Когда 95° считаются квадратом?',
		angle: 'Точный квадрат составляет 90°. Представьте, что между Марсом и Юпитером 95°. Разница в 5° и есть орбис, то есть отклонение от точного угла.',
		auto: 'В режиме «Авто» для квадрата Марса и Юпитера в одной карте допускается отклонение до 7°. В разделе «Пара» между двумя картами предел составляет 4°. Поэтому квадрат виден только в первом случае.',
		tryIt: 'Выберите 5°, затем 4°. Пример не меняет ваши настройки.',
		shown: 'Квадрат виден',
		hidden: 'Квадрат скрыт',
		control: 'Как оставить только нужные аспекты',
		toggles:
			'Соединения, секстили, квадраты, трины и оппозиции можно включать по отдельности. Оставьте галочку только у квадратов и постройте карту заново. Положения планет останутся прежними.',
		limits: 'Для каждого аспекта можно задать предел от 0° до 15° с шагом 0,5°. Он действует для всех пар тел. При 0° учитывается только точный угол. Режим «Авто» возвращает обычные значения для каждой пары.',
		asteroids: 'Четыре астероида',
		add: 'Для начала добавьте Юнону. Найдите её на круге, а затем в таблице. Там указаны знак, градус и, если известно время рождения, дом. Так же можно добавить Цереру, Палладу и Весту.',
		match: 'В разделе «Пара» задайте настройки для первого человека. Они действуют для обеих карт и аспектов между ними.',
		save: 'Как сохранить свой выбор',
		sharing:
			'Браузер запоминает изменения. Ссылка на карту содержит настройки и данные рождения. Проверьте их перед отправкой. В файле для ИИ тоже перечислены выбранные настройки. Кнопка «Сбросить» возвращает исходные значения.',
		cta: 'Попробовать на своей карте'
	},
	uk: {
		title: 'Налаштування орбісів, аспекти й астероїди | NatalView',
		social: 'Виберіть аспекти, налаштуйте орбіси й додайте до натальної карти Цереру, Палладу, Юнону та Весту.',
		cardTitle: 'Аспекти, орбіси й астероїди',
		heading: 'Як налаштувати орбіси, вибрати аспекти й додати чотири астероїди',
		description:
			'У натальній карті та в розділі «Пара» тепер можна вибирати аспекти, задавати орбіси й додавати Цереру, Палладу, Юнону та Весту.',
		lede: 'Чому в натальній карті видно квадрат, а під час порівняння двох карт той самий кут залишається без позначки? Іноді все вирішує один градус.',
		open: 'У формі під рядком «Налаштування» відкрийте «Розширені налаштування». Тут можна вибрати аспекти, задати їхню точність і додати астероїди. Якщо нічого не змінювати, карта будується як раніше.',
		example: 'Коли 95° вважають квадратом?',
		angle: 'Точний квадрат становить 90°. Уявіть, що між Марсом і Юпітером 95°. Різниця у 5° і є орбісом, тобто відхиленням від точного кута.',
		auto: 'У режимі «Авто» для квадрата Марса й Юпітера в одній карті допускається відхилення до 7°. У розділі «Пара» між двома картами межа становить 4°. Тож квадрат видно лише в першому випадку.',
		tryIt: 'Виберіть 5°, а потім 4°. Приклад не змінює ваших налаштувань.',
		shown: 'Квадрат видно',
		hidden: 'Квадрат приховано',
		control: 'Як залишити потрібні аспекти',
		toggles:
			'З’єднання, секстилі, квадрати, тригони й опозиції можна вмикати окремо. Залиште позначку тільки біля квадратів і побудуйте карту знову. Положення планет не зміняться.',
		limits: 'Для кожного аспекту можна задати межу від 0° до 15° з кроком 0,5°. Вона діє для всіх пар тіл. За 0° враховується лише точний кут. Режим «Авто» повертає звичні значення для кожної пари.',
		asteroids: 'Чотири астероїди',
		add: 'Спершу додайте Юнону. Знайдіть її на колі, а потім у таблиці. Там вказані знак, градус і, якщо відомий час народження, дім. Так само можна додати Цереру, Палладу й Весту.',
		match: 'У розділі «Пара» задайте налаштування для першої людини. Вони діють для обох карт і аспектів між ними.',
		save: 'Як зберегти свій вибір',
		sharing:
			'Браузер запам’ятовує зміни. Посилання на карту містить налаштування й дані про народження. Перевірте їх перед надсиланням. У файлі для ШІ також є перелік налаштувань. Кнопка «Скинути» повертає початкові значення.',
		cta: 'Спробувати на своїй карті'
	},
	pl: {
		title: 'Orby, aspekty i cztery planetoidy | NatalView',
		social: 'Wybierz aspekty, ustaw orby i dodaj do horoskopu urodzeniowego Ceres, Pallas, Juno i Westę.',
		cardTitle: 'Aspekty, orby i planetoidy',
		heading: 'Jak ustawić orby, wybrać aspekty i dodać cztery planetoidy',
		description:
			'W horoskopie urodzeniowym i przy porównywaniu dwóch osób możesz teraz wybierać aspekty, ustawiać orby i dodawać Ceres, Pallas, Juno oraz Westę.',
		lede: 'Dlaczego w horoskopie urodzeniowym widać kwadraturę, a przy porównaniu dwóch horoskopów ten sam kąt pozostaje bez oznaczenia? Czasem wystarczy jeden stopień różnicy.',
		open: 'W formularzu pod „Ustawieniami” otwórz „Ustawienia zaawansowane”. Wybierz aspekty, ustal ich dokładność i dodaj planetoidy. Jeśli niczego nie zmienisz, horoskop powstanie tak jak dotąd.',
		example: 'Kiedy 95° to kwadratura?',
		angle: 'Dokładna kwadratura ma 90°. Wyobraź sobie, że Marsa i Jowisza dzieli 95°. Różnica wynosi 5°. To właśnie orba, czyli odchylenie od dokładnego kąta.',
		auto: 'W trybie Auto kwadratura Marsa i Jowisza w jednym horoskopie może odbiegać od ideału maksymalnie o 7°. W zakładce Zgodność limit dla dwóch horoskopów to 4°. Dlatego tylko w pierwszym przypadku zobaczysz kwadraturę.',
		tryIt: 'Wybierz 5°, a potem 4°. Ten przykład nie zmienia zapisanych ustawień.',
		shown: 'Kwadratura widoczna',
		hidden: 'Kwadratura ukryta',
		control: 'Jak uprościć horoskop',
		toggles:
			'Koniunkcje, sekstyle, kwadratury, trygony i opozycje możesz włączać osobno. Zaznacz tylko kwadratury i ponownie oblicz horoskop. Planety pozostaną na swoich miejscach.',
		limits: 'Dla każdego aspektu ustawisz limit od 0° do 15° co 0,5°. Wybrana wartość dotyczy każdej pary ciał. Przy 0° liczy się tylko dokładny kąt. Auto przywraca zwykłe limity dla poszczególnych par.',
		asteroids: 'Cztery planetoidy',
		add: 'Na początek dodaj Juno. Znajdź ją na kole, a potem w tabeli. Odczytasz tam znak, stopień i dom, jeśli znasz godzinę urodzenia. Tak samo możesz dodać Ceres, Pallas i Westę.',
		match: 'W zakładce Zgodność wybierz ustawienia dla pierwszej osoby. Obejmą oba horoskopy i aspekty między nimi.',
		save: 'Jak zachować ustawienia',
		sharing:
			'Przeglądarka zapamiętuje zmiany. Link do horoskopu zawiera ustawienia i dane urodzenia. Sprawdź je przed wysłaniem. Plik tekstowy dla AI również zawiera wybrane ustawienia. Przycisk „Resetuj” przywraca wartości domyślne.',
		cta: 'Wypróbuj w swoim horoskopie'
	},
	ro: {
		title: 'Orburi, aspecte și patru asteroizi | NatalView',
		social: 'Alege aspectele, reglează orburile și adaugă Ceres, Pallas, Juno și Vesta în harta ta natală.',
		cardTitle: 'Aspecte, orburi și asteroizi',
		heading: 'Cum alegi aspectele, reglezi orburile și adaugi patru asteroizi',
		description:
			'Acum poți alege aspectele, seta orburile și adăuga Ceres, Pallas, Juno și Vesta atât în harta natală, cât și în comparația dintre două hărți.',
		lede: 'De ce apare un careu în harta ta natală, dar același unghi trece neobservat când compari două hărți? Uneori, un singur grad face diferența.',
		open: 'În formular, sub Setări, deschide Setări avansate. Poți alege aspectele, cât de precise trebuie să fie și ce asteroizi să apară. Dacă lași totul așa cum este, harta se calculează ca înainte.',
		example: 'Când se consideră careu un unghi de 95°?',
		angle: 'Un careu exact are 90°. Imaginează-ți că între Marte și Jupiter sunt 95°. Diferența de 5° este orbul, adică abaterea de la unghiul exact.',
		auto: 'În modul Auto, pentru un careu între Marte și Jupiter în aceeași hartă se acceptă o abatere de până la 7°. În secțiunea Cuplu, între două hărți, limita este de 4°. De aceea, careul apare doar în primul caz.',
		tryIt: 'Alege 5°, apoi 4°. Exemplul nu îți schimbă setările salvate.',
		shown: 'Careu vizibil',
		hidden: 'Careu ascuns',
		control: 'O hartă mai ușor de urmărit',
		toggles:
			'Poți activa separat conjuncțiile, sextilele, careurile, trigoanele și opozițiile. Lasă bifate doar careurile și recalculează harta. Planetele rămân pe loc.',
		limits: 'Pentru fiecare aspect poți alege o limită de la 0° la 15°, în pași de 0,5°. Limita se aplică tuturor perechilor de corpuri. La 0° contează doar unghiul exact. Auto restabilește limitele obișnuite pentru fiecare pereche.',
		asteroids: 'Patru asteroizi',
		add: 'Începe cu Juno. Caută asteroidul pe cerc, apoi în tabel. Acolo vezi semnul, gradul și, dacă știi ora nașterii, casa. Poți adăuga la fel Ceres, Pallas și Vesta.',
		match: 'În secțiunea Cuplu, alege setările pentru prima persoană. Ele se aplică ambelor hărți și aspectelor dintre ele.',
		save: 'Cum păstrezi alegerile',
		sharing:
			'Browserul reține modificările. Linkul hărții include setările și datele nașterii. Verifică-le înainte să trimiți linkul. Fișierul text pentru AI include și el setările alese. Apasă „Resetează” ca să revii la valorile inițiale.',
		cta: 'Încearcă pe harta mea'
	},
	it: {
		title: 'Orbi, aspetti e quattro asteroidi | NatalView',
		social: 'Scegli gli aspetti, regola gli orbi e aggiungi Cerere, Pallade, Giunone e Vesta al tuo tema natale.',
		cardTitle: 'Aspetti, orbi e asteroidi',
		heading: 'Come scegliere gli aspetti, regolare gli orbi e aggiungere quattro asteroidi',
		description:
			'Ora puoi scegliere gli aspetti, impostare gli orbi e aggiungere Cerere, Pallade, Giunone e Vesta al tema natale e al confronto tra due temi.',
		lede: 'Perché nel tuo tema natale compare una quadratura, mentre lo stesso angolo fra due temi passa inosservato? A volte basta un grado di differenza.',
		open: 'Nel modulo, sotto Impostazioni, apri Impostazioni avanzate. Scegli quali aspetti considerare, quanto devono essere precisi e quali asteroidi includere. Se lasci tutto com’è, il tema si calcola come prima.',
		example: 'Quando 95° contano come quadratura?',
		angle: 'Una quadratura esatta misura 90°. Immagina che Marte e Giove distino 95°. La differenza di 5° è l’orbe, cioè lo scarto rispetto all’angolo esatto.',
		auto: 'Con Auto, una quadratura fra Marte e Giove nello stesso tema ammette uno scarto fino a 7°. In Coppia, fra due temi, il limite è 4°. Ecco perché la quadratura compare solo nel primo caso.',
		tryIt: 'Prova a scegliere 5° e poi 4°. L’esempio lascia intatte le impostazioni salvate.',
		shown: 'Quadratura visibile',
		hidden: 'Quadratura nascosta',
		control: 'Un tema più facile da leggere',
		toggles:
			'Puoi attivare separatamente congiunzioni, sestili, quadrature, trigoni e opposizioni. Lascia selezionate solo le quadrature e ricalcola il tema. I pianeti restano al loro posto.',
		limits: 'Per ogni aspetto puoi scegliere un limite da 0° a 15° a passi di 0,5°. Il valore vale per tutte le coppie di corpi. A 0° conta solo l’angolo esatto. Auto ripristina i limiti abituali per ogni coppia.',
		asteroids: 'Quattro asteroidi',
		add: 'Inizia con Giunone. Cercala sulla ruota e poi nella tabella. Troverai il segno, il grado e, se conosci l’ora di nascita, la casa. Puoi aggiungere allo stesso modo Cerere, Pallade e Vesta.',
		match: 'In Coppia, scegli le impostazioni per la prima persona. Si applicano a entrambi i temi e agli aspetti fra i due.',
		save: 'Come conservare le tue scelte',
		sharing:
			'Il browser ricorda le modifiche. Il link al tema include le impostazioni e i dati di nascita. Controllali prima di inviarlo. Anche il file di testo per l’IA riporta le impostazioni personalizzate. Con Ripristina torni ai valori iniziali.',
		cta: 'Prova sul mio tema natale'
	},
	es: {
		title: 'Orbes, aspectos y cuatro asteroides | NatalView',
		social: 'Elige los aspectos, ajusta los orbes y añade Ceres, Palas, Juno y Vesta a tu carta natal.',
		cardTitle: 'Aspectos, orbes y asteroides',
		heading: 'Cómo elegir aspectos, ajustar orbes y añadir cuatro asteroides',
		description:
			'Ya puedes elegir aspectos, cambiar los orbes y añadir Ceres, Palas, Juno y Vesta a tu carta natal o a la comparación entre dos cartas.',
		lede: '¿Por qué aparece una cuadratura en tu carta natal y ese mismo ángulo pasa desapercibido al comparar dos cartas? A veces basta con un grado de diferencia.',
		open: 'En el formulario, debajo de Ajustes, abre Ajustes avanzados. Elige qué aspectos incluir, qué precisión exigir y qué asteroides mostrar. Si lo dejas todo como está, la carta se calcula igual que antes.',
		example: '¿Cuándo se considera cuadratura un ángulo de 95°?',
		angle: 'Una cuadratura exacta mide 90°. Imagina que Marte y Júpiter están separados por 95°. La diferencia de 5° es el orbe, es decir, la distancia al ángulo exacto.',
		auto: 'Con Auto, una cuadratura entre Marte y Júpiter admite hasta 7° de margen en una carta natal. En Pareja, entre dos cartas, el límite es de 4°. Por eso solo aparece en el primer caso.',
		tryIt: 'Prueba con 5° y luego con 4°. Este ejemplo no cambia tus ajustes guardados.',
		shown: 'Cuadratura visible',
		hidden: 'Cuadratura oculta',
		control: 'Una carta más fácil de leer',
		toggles:
			'Puedes activar por separado las conjunciones, los sextiles, las cuadraturas, los trígonos y las oposiciones. Deja marcadas solo las cuadraturas y vuelve a calcular la carta. Los planetas seguirán en su sitio.',
		limits: 'Para cada aspecto puedes elegir un límite de 0° a 15° en pasos de 0,5°. Ese valor se aplica a todos los pares de cuerpos. Con 0° solo cuenta el ángulo exacto. Auto recupera los límites habituales de cada par.',
		asteroids: 'Cuatro asteroides',
		add: 'Empieza por Juno. Búscala en la rueda y después en la tabla. Allí verás su signo, el grado y, si sabes la hora de nacimiento, la casa. Puedes añadir Ceres, Palas y Vesta de la misma manera.',
		match: 'En Pareja, elige los ajustes de la primera persona. Se aplican a ambas cartas y a los aspectos entre ellas.',
		save: 'Cómo guardar tus preferencias',
		sharing:
			'El navegador recuerda los cambios. El enlace a la carta incluye los ajustes y los datos de nacimiento. Revísalos antes de compartirlo. El archivo de texto para IA también recoge los ajustes personalizados. Pulsa Restablecer para recuperar los valores iniciales.',
		cta: 'Probar en mi carta natal'
	},
	pt: {
		title: 'Orbes, aspectos e quatro asteroides | NatalView',
		social: 'Escolha os aspectos, ajuste os orbes e inclua Ceres, Palas, Juno e Vesta no seu mapa astral.',
		cardTitle: 'Aspectos, orbes e asteroides',
		heading: 'Como escolher aspectos, ajustar orbes e incluir quatro asteroides',
		description:
			'Agora você pode escolher aspectos, ajustar orbes e incluir Ceres, Palas, Juno e Vesta no mapa astral ou na comparação entre dois mapas.',
		lede: 'Por que uma quadratura aparece no seu mapa astral e o mesmo ângulo passa despercebido quando você compara dois mapas? Às vezes, um grau faz toda a diferença.',
		open: 'No formulário, logo abaixo de Configurações, abra Configurações avançadas. Escolha os aspectos, a precisão de cada um e os asteroides que quer ver. Se deixar tudo como está, o cálculo continua igual.',
		example: 'Quando 95° contam como quadratura?',
		angle: 'Uma quadratura exata mede 90°. Imagine que Marte e Júpiter estejam separados por 95°. A diferença de 5° é o orbe, ou seja, a distância até o ângulo exato.',
		auto: 'Com a opção Auto, a quadratura entre Marte e Júpiter admite uma margem de até 7° no mesmo mapa. Na aba Dupla, entre dois mapas, o limite é de 4°. Por isso a quadratura só aparece no primeiro caso.',
		tryIt: 'Experimente 5° e depois 4°. Este exemplo não altera suas configurações salvas.',
		shown: 'Quadratura visível',
		hidden: 'Quadratura oculta',
		control: 'Um mapa mais fácil de ler',
		toggles:
			'Você pode ativar cada aspecto separadamente (conjunção, sêxtil, quadratura, trígono e oposição). Deixe apenas as quadraturas marcadas e calcule o mapa de novo. Os planetas continuam no mesmo lugar.',
		limits: 'Para cada aspecto, escolha um limite de 0° a 15° em intervalos de 0,5°. O valor vale para todos os pares de astros. Com 0°, só o ângulo exato conta. Auto restaura os limites habituais de cada par.',
		asteroids: 'Quatro asteroides',
		add: 'Comece com Juno. Procure o asteroide na roda e depois na tabela. Você verá o signo, o grau e, se souber a hora do nascimento, a casa. Dá para incluir Ceres, Palas e Vesta da mesma forma.',
		match: 'Na aba Dupla, escolha as configurações da primeira pessoa. Elas valem para os dois mapas e para os aspectos entre eles.',
		save: 'Como guardar suas escolhas',
		sharing:
			'O navegador guarda as alterações. O link do mapa inclui as configurações e os dados de nascimento. Confira antes de compartilhar. O arquivo de texto para IA também inclui as configurações personalizadas. Use Redefinir para voltar aos valores iniciais.',
		cta: 'Testar no meu mapa'
	},
	fr: {
		title: 'Orbes, aspects et quatre astéroïdes | NatalView',
		social: 'Choisissez les aspects, réglez les orbes et ajoutez Cérès, Pallas, Junon et Vesta à votre thème natal.',
		cardTitle: 'Aspects, orbes et astéroïdes',
		heading: 'Comment choisir les aspects, régler les orbes et ajouter quatre astéroïdes',
		description:
			'Vous pouvez désormais choisir les aspects, régler les orbes et ajouter Cérès, Pallas, Junon et Vesta à votre thème natal ou à la comparaison de deux thèmes.',
		lede: 'Pourquoi un carré apparaît-il dans votre thème natal alors que le même angle passe inaperçu quand vous comparez deux thèmes ? Parfois, tout se joue à un degré près.',
		open: 'Dans le formulaire, ouvrez Réglages avancés juste sous Réglages. Vous pouvez choisir les aspects à retenir, leur précision et les astéroïdes à afficher. Si vous ne changez rien, le calcul reste le même.',
		example: 'À 95°, est-ce encore un carré ?',
		angle: 'Un carré exact mesure 90°. Imaginez que Mars et Jupiter soient séparés de 95°. L’écart de 5° par rapport à l’angle exact s’appelle l’orbe.',
		auto: 'En mode Auto, un carré entre Mars et Jupiter admet un écart allant jusqu’à 7° dans un même thème. Dans Duo, entre deux thèmes, la limite est de 4°. Le carré apparaît donc uniquement dans le premier cas.',
		tryIt: 'Essayez 5°, puis 4°. Cet exemple laisse vos réglages intacts.',
		shown: 'Carré visible',
		hidden: 'Carré masqué',
		control: 'Un thème plus lisible',
		toggles:
			'Vous pouvez activer séparément les conjonctions, les sextiles, les carrés, les trigones et les oppositions. Gardez uniquement les carrés cochés et recalculez le thème. Les planètes restent à leur place.',
		limits: 'Pour chaque aspect, choisissez une limite de 0° à 15° par pas de 0,5°. Elle s’applique à toutes les paires d’astres. À 0°, seul l’angle exact compte. Auto rétablit les limites habituelles de chaque paire.',
		asteroids: 'Quatre astéroïdes',
		add: 'Commencez par Junon. Repérez-la sur la roue, puis dans le tableau. Vous y trouverez son signe, son degré et, si vous connaissez votre heure de naissance, sa maison. Ajoutez Cérès, Pallas et Vesta de la même façon.',
		match: 'Dans Duo, choisissez les réglages de la première personne. Ils s’appliquent aux deux thèmes et aux aspects entre eux.',
		save: 'Retrouver vos réglages',
		sharing:
			'Le navigateur garde vos choix en mémoire. Le lien du thème contient les réglages et les données de naissance. Vérifiez-les avant de le partager. Le fichier texte pour l’IA indique aussi vos réglages personnalisés. Réinitialiser rétablit les valeurs de départ.',
		cta: 'Essayer sur mon thème'
	},
	de: {
		title: 'Orben, Aspekte und vier Asteroiden | NatalView',
		social: 'Wähle Aspekte aus, passe die Orben an und füge Ceres, Pallas, Juno und Vesta zu deinem Geburtshoroskop hinzu.',
		cardTitle: 'Aspekte, Orben und Asteroiden',
		heading: 'Orben anpassen, Aspekte auswählen und vier Asteroiden hinzufügen',
		description:
			'Im Geburtshoroskop und im Partnervergleich kannst du jetzt Aspekte auswählen, Orben einstellen und Ceres, Pallas, Juno und Vesta einblenden.',
		lede: 'Warum siehst du in deinem Geburtshoroskop ein Quadrat, während derselbe Winkel beim Vergleich zweier Horoskope unmarkiert bleibt? Manchmal entscheidet ein einziger Grad.',
		open: 'Öffne im Formular direkt unter „Einstellungen“ den Bereich „Erweiterte Einstellungen“. Dort wählst du die Aspekte aus, legst ihre Genauigkeit fest und fügst Asteroiden hinzu. Ohne Änderungen bleibt die Berechnung wie bisher.',
		example: 'Wann gelten 95° als Quadrat?',
		angle: 'Ein exaktes Quadrat misst 90°. Stell dir vor, Mars und Jupiter stehen 95° auseinander. Die Abweichung von 5° vom exakten Winkel nennt man Orbis.',
		auto: 'Mit „Auto“ lässt NatalView bei einem Quadrat zwischen Mars und Jupiter im selben Horoskop bis zu 7° Abweichung zu. Im Reiter „Paar“ liegt die Grenze zwischen zwei Horoskopen bei 4°. Deshalb siehst du das Quadrat nur im ersten Fall.',
		tryIt: 'Wähle erst 5°, dann 4°. Deine gespeicherten Einstellungen bleiben dabei erhalten.',
		shown: 'Quadrat sichtbar',
		hidden: 'Quadrat ausgeblendet',
		control: 'Mehr Überblick im Horoskop',
		toggles:
			'Konjunktionen, Sextile, Quadrate, Trigone und Oppositionen kannst du einzeln ein- und ausblenden. Lass nur das Häkchen bei den Quadraten stehen und berechne das Horoskop neu. Die Planeten bleiben an ihrem Platz.',
		limits: 'Für jeden Aspekt kannst du eine Grenze von 0° bis 15° in Schritten von 0,5° wählen. Sie gilt für alle Paare von Himmelskörpern. Bei 0° zählt nur der exakte Winkel. „Auto“ stellt die üblichen Grenzen für jedes Paar wieder her.',
		asteroids: 'Vier Asteroiden',
		add: 'Fang mit Juno an. Suche sie im Kreis und dann in der Tabelle. Dort findest du Zeichen, Grad und bei bekannter Geburtszeit auch das Haus. Ceres, Pallas und Vesta kannst du genauso hinzufügen.',
		match: 'Im Reiter „Paar“ wählst du die Einstellungen für die erste Person. Sie gelten für beide Horoskope und die Aspekte zwischen ihnen.',
		save: 'So bleiben deine Einstellungen erhalten',
		sharing:
			'Der Browser merkt sich deine Auswahl. Der Link zum Horoskop enthält deine Einstellungen und Geburtsdaten. Prüfe sie vor dem Teilen. Auch die Textdatei für die KI nennt deine Einstellungen. Mit „Zurücksetzen“ gelten wieder die Standardwerte.',
		cta: 'Am eigenen Horoskop testen'
	},
	tr: {
		title: 'Orblar, açılar ve dört asteroit | NatalView',
		social: 'Açıları seçin, orbları ayarlayın ve doğum haritanıza Ceres, Pallas, Juno ve Vesta’yı ekleyin.',
		cardTitle: 'Açılar, orblar ve asteroitler',
		heading: 'Açıları seçin, orbları ayarlayın ve dört asteroit ekleyin',
		description:
			'Artık doğum haritanızda ve iki haritayı karşılaştırırken açıları seçebilir, orbları ayarlayabilir ve Ceres, Pallas, Juno ile Vesta’yı ekleyebilirsiniz.',
		lede: 'Doğum haritanızda kare olarak görünen bir açı, iki haritayı karşılaştırırken neden görünmez? Bazen tek bir derece sonucu değiştirir.',
		open: 'Formda Ayarlar’ın hemen altındaki Gelişmiş ayarlar bölümünü açın. Hangi açıların hesaba katılacağını, ne kadar sapmaya izin verileceğini ve hangi asteroitlerin görüneceğini seçin. Hiçbir şeyi değiştirmezseniz hesaplama eskisi gibi yapılır.',
		example: '95° ne zaman kare sayılır?',
		angle: 'Kesin kare açı 90°’dir. Mars ile Jüpiter arasında 95° olduğunu düşünün. Kesin açıdan 5° sapma vardır. Bu farka orb denir.',
		auto: 'Otomatik seçiliyken aynı haritadaki Mars ve Jüpiter karesi için 7°’ye kadar sapma kabul edilir. Uyum sekmesinde iki harita arasındaki sınır 4°’dir. Bu yüzden kare yalnızca ilk durumda görünür.',
		tryIt: 'Önce 5°’yi, sonra 4°’yi seçin. Bu örnek kayıtlı ayarlarınızı değiştirmez.',
		shown: 'Kare görünüyor',
		hidden: 'Kare gizli',
		control: 'Daha sade bir harita',
		toggles:
			'Kavuşum, altmışlık, kare, üçgen ve karşıt açıları ayrı ayrı açıp kapatabilirsiniz. Yalnızca kareyi işaretli bırakıp haritayı yeniden hesaplayın. Gezegenlerin konumları aynı kalır.',
		limits: 'Her açı için 0° ile 15° arasında 0,5°’lik adımlarla bir sınır belirleyebilirsiniz. Bu sınır tüm gök cismi çiftleri için geçerlidir. 0° seçerseniz yalnızca kesin açı sayılır. Otomatik ile her çiftin standart sınırına dönersiniz.',
		asteroids: 'Dört asteroit',
		add: 'Önce Juno’yu ekleyin. Harita çemberinde Juno’yu bulun, ardından tablodaki satırına bakın. Burcunu ve derecesini görebilirsiniz. Doğum saatinizi biliyorsanız hangi evde olduğunu da görebilirsiniz. Ceres, Pallas ve Vesta’yı da aynı şekilde ekleyebilirsiniz.',
		match: 'Uyum sekmesinde ayarları ilk kişi için seçin. Seçimleriniz iki harita ve aralarındaki açılar için geçerlidir.',
		save: 'Seçimleriniz nasıl saklanır?',
		sharing:
			'Tarayıcınız seçimlerinizi hatırlar. Harita bağlantısında ayarlar ve doğum bilgileri bulunur. Paylaşmadan önce kontrol edin. Yapay zekâ için indirdiğiniz metin dosyasında da özel ayarlar yer alır. Sıfırla ile başlangıç değerlerine dönebilirsiniz.',
		cta: 'Kendi haritanızda deneyin'
	},
	zh: {
		title: '自定义容许度、筛选相位，加入四颗小行星 | NatalView',
		social: '选择本命盘中的相位，调整容许度，并添加谷神星、智神星、婚神星和灶神星。',
		cardTitle: '相位、容许度与小行星',
		heading: '自定义容许度、筛选相位，加入四颗小行星',
		description:
			'现在你可以在本命盘和合盘中选择相位、调整容许度，还能加入谷神星、智神星、婚神星和灶神星。用一个 95° 的例子试试看。',
		lede: '为什么本命盘里标出的四分相，换成两个人的合盘，同样的角度却看不到了？有时候，差一度就会改变结果。',
		open: '在出生信息表单中，点开“设置”下方的“高级设置”。你可以选择要显示的相位、允许的角度偏差和想加入的小行星。保留默认设置时，星盘的计算方式与之前相同。',
		example: '95° 也算四分相吗？',
		angle: '精确的四分相是 90°。假设火星和木星相距 95°，和精确角度相差 5°。容许度决定这样的偏差是否在可接受的范围内。',
		auto: '选择“自动”时，同一张本命盘中火星和木星的四分相最多允许偏差 7°。在“合盘”中，如果火星和木星分别来自两张星盘，上限是 4°。所以只有第一种情况会显示四分相。',
		tryIt: '先选 5°，再选 4°。这里的操作不会改变你保存的设置。',
		shown: '显示四分相',
		hidden: '隐藏四分相',
		control: '只看你关心的相位',
		toggles:
			'合相、六分相、四分相、三分相和对分相都可以单独开关。试着只勾选四分相，再重新生成星盘。行星的位置会保持不变。',
		limits: '每种相位都可以设置 0° 到 15° 的上限，每次调节 0.5°。手动设置的数值适用于该相位的所有天体组合。选择 0° 时，只有完全精确的角度才算。选回“自动”即可恢复每对天体的常规容许度。',
		asteroids: '四颗小行星',
		add: '先加入婚神星。在星盘上找到它，再查看表格中对应的那一行。你会看到它的星座和度数，如果知道出生时间，还能看到它所在的宫位。谷神星、智神星和灶神星也可以用同样的方法加入。',
		match: '在“合盘”中，请在填写第一人信息时选择设置。这些设置适用于两张星盘以及它们之间的相位。',
		save: '保存和分享',
		sharing:
			'浏览器会记住你的选择。星盘链接中包含设置和出生信息，分享前请先确认。下载给 AI 使用的文本文件也会列出自定义设置。点击“重置”即可恢复默认值。',
		cta: '用我的星盘试试'
	},
	ja: {
		title: 'アスペクト・オーブの設定と4つの小惑星 | NatalView',
		social: '出生図に表示するアスペクトを選び、オーブを調整して、セレス、パラス、ジュノー、ベスタを追加する方法を紹介します。',
		cardTitle: 'アスペクト、オーブ、小惑星',
		heading: 'アスペクトとオーブを調整し、4つの小惑星を追加する方法',
		description:
			'出生図と相性の比較で、表示するアスペクトとオーブを選べるようになりました。セレス、パラス、ジュノー、ベスタも追加できます。',
		lede: '出生図ではスクエアと表示されるのに、2人のチャートを比べると同じ角度でも表示されないのはなぜでしょうか。わずか1度の差で結果が変わることがあります。',
		open: '出生情報の入力欄で「設定」の下にある「詳細設定」を開いてください。表示するアスペクト、角度の許容範囲、追加する小惑星を選べます。設定を変えなければ、これまでと同じ計算結果になります。',
		example: '95°でもスクエアになる？',
		angle: '正確なスクエアは90°です。火星と木星が95°離れているとすると、正確な角度との差は5°です。どこまでのずれを認めるかを決めるのがオーブです。',
		auto: '「自動」では、同じ出生図の火星と木星のスクエアには7°までのずれが認められます。「相性」で一方の火星ともう一方の木星を比べると、上限は4°です。そのため、スクエアが表示されるのは最初のケースだけです。',
		tryIt: '5°、次に4°を選んでみましょう。この例を操作しても保存済みの設定は変わりません。',
		shown: 'スクエアを表示',
		hidden: 'スクエアを非表示',
		control: '見たいアスペクトに絞る',
		toggles:
			'コンジャンクション、セクスタイル、スクエア、トライン、オポジションを個別に切り替えられます。スクエアだけにチェックを入れてもう一度計算してみましょう。天体の位置は変わりません。',
		limits: 'アスペクトごとに0°から15°まで、0.5°刻みで上限を選べます。指定した値はそのアスペクトのすべての天体の組み合わせに適用されます。0°では角度が完全に一致した場合だけアスペクトとみなされます。「自動」で組み合わせごとの標準値に戻せます。',
		asteroids: '4つの小惑星',
		add: 'まずジュノーを追加してみましょう。円形のチャートで位置を確認してから、表のジュノーの行を見てください。星座と度数に加えて、出生時刻がわかる場合はハウスも確認できます。セレス、パラス、ベスタも同じ手順で追加できます。',
		match: '「相性」では1人目の入力時に設定を選びます。両方の出生図と2人の間のアスペクトに共通して適用されます。',
		save: '設定の保存と共有',
		sharing:
			'選んだ設定はブラウザに保存されます。チャートのリンクには設定と出生情報が含まれるので、共有前に確認してください。AI用のテキストファイルにも設定が記載されます。「リセット」で初期設定に戻せます。',
		cta: '自分の出生図で試す'
	}
};

/** Keep search titles and social summaries independent of the longer article heading and description. */
export function advancedGuide(locale: Locale): Guide {
	const { heading, title, description, social } = articles[locale];
	return {
		...ADVANCED_GUIDE,
		path: guidePath(ADVANCED_GUIDE, locale),
		heading,
		title,
		description,
		social,
		image: '/brand/og/advanced-settings-' + locale + '.jpg'
	};
}
