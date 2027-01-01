import { SIZUSTE_GUIDE, guidePath, type Guide } from '$lib/content/guides';
import type { Locale } from '$lib/i18n/locales';

export const copies = {
	en: {
		heading: SIZUSTE_GUIDE.heading,
		description: SIZUSTE_GUIDE.description,
		social: SIZUSTE_GUIDE.social,
		question: 'Can two people born in the same city on the same day have different Moon signs?',
		example:
			'Try London on January 2, 2000. Make a birth chart with the default settings for 20:00. The Moon is in Scorpio. Change just the time to 23:00 and it’s in Sagittarius. In those three hours the Moon crossed from one sign into the next.',
		tryChart: 'Try it on a birth chart',
		how: 'How we find the Moon',
		math: 'An ephemeris tells you where the Moon, the Sun and the planets are at a given time. Sizuste Ephemeris helps NatalView do that math in your browser. Your birth date, time and place stay on your device.',
		rise: 'The same calculations help answer another question in Time Explorer. When will the Moon rise where you live? Pick a different city and the time can change because you’re looking at a different horizon.',
		lede: 'Sizuste Ephemeris is free and open source. Anyone can use it.',
		reuse: 'You can read the code and check the calculations yourself. The GNU GPLv3 license lets you change and share the library. You could use it to build your own moonrise calendar. You don’t need an account or an API key to run it.',
		source: 'View the code and examples on GitHub'
	},
	ru: {
		heading: 'Зачем NatalView нужна Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris бесплатна, а её код открыт для всех. Узнайте, как NatalView определяет знак Луны прямо на вашем устройстве.',
		social: 'Sizuste Ephemeris бесплатна, а её код открыт для всех. Попробуйте изменить время рождения в карте.',
		question: 'Может ли Луна быть в разных знаках у двух людей, родившихся в один день в одном городе?',
		example:
			'Выберите Лондон и 2 января 2000 года. Постройте натальную карту на 20:00 с обычными настройками. Луна в Скорпионе. Поменяйте только время на 23:00. Теперь Луна в Стрельце. За эти три часа она перешла из одного знака в другой.',
		tryChart: 'Проверить на натальной карте',
		how: 'Как мы находим Луну',
		math: 'Эфемериды показывают, где в заданный момент находятся Луна, Солнце и планеты. Благодаря Sizuste Ephemeris сайт NatalView выполняет расчёты в браузере. Дата, время и место рождения остаются на вашем устройстве.',
		rise: 'В Time Explorer можно узнать, когда взойдёт Луна там, где вы живёте. Выберите другой город. Время восхода может измениться, ведь из другого места горизонт виден иначе.',
		lede: 'Sizuste Ephemeris доступна всем бесплатно. Исходный код открыт.',
		reuse: 'Каждый может изучить код, проверить расчёты, изменить программу и поделиться ею на условиях GNU GPLv3. Например, можно сделать свой календарь восходов Луны. Для запуска библиотеки не нужны ни регистрация, ни ключ API.',
		source: 'Код и примеры на GitHub'
	},
	uk: {
		heading: 'Навіщо NatalView потрібна Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris безкоштовна й має відкритий код. Як NatalView визначає знак Місяця, зберігаючи дані про народження на вашому пристрої?',
		social: 'Sizuste Ephemeris безкоштовна й має відкритий код. Спробуйте змінити час народження в карті.',
		question: 'Чи може Місяць бути в різних знаках у двох людей, які народилися в один день в одному місті?',
		example:
			'Виберіть Лондон і 2 січня 2000 року. Побудуйте натальну карту на 20:00 зі стандартними налаштуваннями. Місяць у Скорпіоні. Змініть лише час на 23:00. Тепер Місяць у Стрільці. За ці три години він перейшов з одного знака в інший.',
		tryChart: 'Перевірити на натальній карті',
		how: 'Як ми знаходимо Місяць',
		math: 'Ефемериди показують, де в певну мить перебувають Місяць, Сонце й планети. Завдяки Sizuste Ephemeris сайт NatalView виконує розрахунки в браузері. Дата, час і місце народження залишаються на вашому пристрої.',
		rise: 'У Time Explorer можна дізнатися, коли зійде Місяць у вашому місті. Виберіть інше місто. Час сходу може змінитися, адже з іншого місця ви бачите інший горизонт.',
		lede: 'Sizuste Ephemeris має відкритий код і безкоштовна для всіх.',
		reuse: 'Кожен може переглянути код, перевірити розрахунки, змінити програму й поширити її на умовах GNU GPLv3. Наприклад, можна створити власний календар сходів Місяця. Для запуску бібліотеки не потрібні реєстрація чи ключ API.',
		source: 'Код і приклади на GitHub'
	},
	pl: {
		heading: 'Dlaczego korzystamy z Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris to darmowa biblioteka z otwartym kodem. Zobacz, jak NatalView ustala znak Księżyca, a dane urodzenia zostają na Twoim urządzeniu.',
		social: 'Sizuste Ephemeris ma otwarty kod i jest darmowa dla każdego. Zmień godzinę urodzenia i sprawdź znak Księżyca.',
		question: 'Czy dwie osoby urodzone tego samego dnia w tym samym mieście mogą mieć Księżyc w różnych znakach?',
		example:
			'Wybierz Londyn i 2 stycznia 2000 roku. Utwórz kosmogram na godzinę 20:00 z domyślnymi ustawieniami. Księżyc jest w Skorpionie. Zmień tylko godzinę na 23:00. Teraz jest w Strzelcu. W ciągu tych trzech godzin Księżyc przeszedł do kolejnego znaku.',
		tryChart: 'Sprawdź to na kosmogramie',
		how: 'Jak ustalamy położenie Księżyca',
		math: 'Efemerydy pokazują, gdzie w danej chwili są Księżyc, Słońce i planety. Dzięki Sizuste Ephemeris serwis NatalView wykonuje obliczenia w przeglądarce. Data, godzina i miejsce urodzenia zostają na Twoim urządzeniu.',
		rise: 'W Time Explorer możesz też sprawdzić, kiedy Księżyc wzejdzie w Twojej okolicy. Wybierz inne miasto. Godzina wschodu może się zmienić, bo z innego miejsca widzisz inny horyzont.',
		lede: 'Sizuste Ephemeris ma otwarty kod i każdy może z niej korzystać za darmo.',
		reuse: 'Możesz przejrzeć kod, sprawdzić obliczenia, wprowadzać zmiany i udostępniać je na warunkach GNU GPLv3. Możesz na przykład stworzyć własny kalendarz wschodów Księżyca. Do uruchomienia biblioteki nie potrzebujesz konta ani klucza API.',
		source: 'Kod i przykłady na GitHubie'
	},
	ro: {
		heading: 'De ce folosim Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris este gratuită și are codul sursă deschis. Află cum calculează NatalView semnul Lunii pe dispozitivul tău.',
		social: 'Sizuste Ephemeris este gratuită și are codul sursă deschis. Schimbă ora nașterii și vezi în ce semn se află Luna.',
		question: 'Pot două persoane născute în aceeași zi și în același oraș să aibă Luna în semne diferite?',
		example:
			'Alege Londra și data de 2 ianuarie 2000. Creează o hartă natală pentru ora 20:00 cu setările inițiale. Luna este în Scorpion. Schimbă doar ora la 23:00. Acum Luna este în Săgetător. În aceste trei ore a trecut dintr-un semn în altul.',
		tryChart: 'Încearcă pe o hartă natală',
		how: 'Cum aflăm poziția Lunii',
		math: 'Efemeridele arată unde se află Luna, Soarele și planetele la un moment dat. Cu ajutorul bibliotecii Sizuste Ephemeris, NatalView face calculele în browser. Data, ora și locul nașterii rămân pe dispozitivul tău.',
		rise: 'În Time Explorer poți afla și când răsare Luna în orașul tău. Alege alt oraș. Ora răsăritului poate fi diferită pentru că din alt loc vezi alt orizont.',
		lede: 'Sizuste Ephemeris are codul sursă deschis și oricine o poate folosi gratuit.',
		reuse: 'Poți citi codul, verifica rezultatele, modifica și distribui biblioteca în condițiile licenței GNU GPLv3. De exemplu, poți crea propriul calendar cu orele de răsărit ale Lunii. Nu ai nevoie de cont sau de cheie API pentru a folosi biblioteca.',
		source: 'Vezi codul și exemplele pe GitHub'
	},
	de: {
		heading: 'Warum wir Sizuste Ephemeris nutzen',
		description:
			'Sizuste Ephemeris ist kostenlos und quelloffen. So berechnet NatalView dein Mondzeichen direkt im Browser. Deine Geburtsdaten bleiben auf deinem Gerät.',
		social: 'Sizuste Ephemeris ist kostenlos und quelloffen. Ändere die Geburtszeit und schau, was mit dem Mondzeichen passiert.',
		question:
			'Können zwei Menschen, die am selben Tag in derselben Stadt geboren sind, verschiedene Mondzeichen haben?',
		example:
			'Wähle London und den 2. Januar 2000. Erstelle mit den Standardeinstellungen ein Geburtshoroskop für 20:00 Uhr. Der Mond steht im Skorpion. Ändere nur die Uhrzeit auf 23:00 Uhr. Jetzt steht er im Schützen. In diesen drei Stunden hat der Mond das Zeichen gewechselt.',
		tryChart: 'Im Geburtshoroskop ausprobieren',
		how: 'Wie wir den Mond finden',
		math: 'Ephemeriden zeigen, wo Mond, Sonne und Planeten zu einem bestimmten Zeitpunkt stehen. Mit Sizuste Ephemeris führt NatalView die Berechnungen direkt im Browser aus. Geburtsdatum, Uhrzeit und Geburtsort bleiben auf deinem Gerät.',
		rise: 'Im Time Explorer kannst du auch nachsehen, wann der Mond bei dir aufgeht. Wähle eine andere Stadt. Dort kann der Mond zu einer anderen Zeit aufgehen, weil du von dort aus einen anderen Horizont siehst.',
		lede: 'Sizuste Ephemeris ist quelloffen und für alle kostenlos.',
		reuse: 'Du kannst den Code lesen, die Berechnungen prüfen und die Bibliothek unter der GNU GPLv3 ändern und weitergeben. Du könntest zum Beispiel einen eigenen Kalender für Mondaufgänge erstellen. Die Bibliothek läuft ohne Konto und ohne API-Schlüssel.',
		source: 'Code und Beispiele auf GitHub'
	},
	fr: {
		heading: 'Pourquoi nous utilisons Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris est une bibliothèque gratuite et open source. Découvrez comment NatalView calcule votre signe lunaire sur votre appareil.',
		social: 'Tout le monde peut utiliser Sizuste Ephemeris gratuitement. Son code est ouvert. Essayez de changer l’heure de naissance.',
		question:
			'Deux personnes nées le même jour dans la même ville peuvent-elles avoir des signes lunaires différents ?',
		example:
			'Choisissez Londres et le 2 janvier 2000. Créez un thème astral pour 20:00 avec les réglages par défaut. La Lune est en Scorpion. Changez seulement l’heure et indiquez 23:00. La Lune est maintenant en Sagittaire. En trois heures, elle a changé de signe.',
		tryChart: 'Essayer sur un thème astral',
		how: 'Comment situer la Lune ?',
		math: 'Les éphémérides indiquent où se trouvent la Lune, le Soleil et les planètes à un instant donné. Grâce à Sizuste Ephemeris, NatalView fait les calculs dans votre navigateur. Votre date, votre heure et votre lieu de naissance restent sur votre appareil.',
		rise: 'Dans Time Explorer, vous pouvez aussi chercher à quelle heure la Lune se lèvera chez vous. Choisissez une autre ville. L’heure du lever peut changer, car l’horizon dépend du lieu où vous vous trouvez.',
		lede: 'Sizuste Ephemeris est une bibliothèque open source que tout le monde peut utiliser gratuitement.',
		reuse: 'Vous pouvez lire le code, vérifier les calculs, modifier la bibliothèque et la partager selon les termes de la licence GNU GPLv3. Vous pourriez par exemple créer votre propre calendrier des levers de Lune. Aucun compte ni aucune clé API ne sont nécessaires pour utiliser la bibliothèque.',
		source: 'Voir le code et les exemples sur GitHub'
	},
	it: {
		heading: 'Perché usiamo Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris è una libreria gratuita e open source. Scopri come NatalView calcola il tuo segno lunare sul tuo dispositivo.',
		social: 'Sizuste Ephemeris è open source e gratuita per tutti. Cambia l’ora di nascita e guarda in che segno si trova la Luna.',
		question: 'Due persone nate lo stesso giorno nella stessa città possono avere la Luna in segni diversi?',
		example:
			'Scegli Londra e il 2 gennaio 2000. Crea un tema natale per le 20:00 con le impostazioni predefinite. La Luna è in Scorpione. Cambia solo l’ora e imposta le 23:00. Ora la Luna è in Sagittario. In quelle tre ore è passata da un segno all’altro.',
		tryChart: 'Prova con un tema natale',
		how: 'Come troviamo la Luna',
		math: 'Le effemeridi indicano dove si trovano la Luna, il Sole e i pianeti in un dato momento. Grazie a Sizuste Ephemeris, NatalView esegue i calcoli nel browser. La data, l’ora e il luogo di nascita restano sul tuo dispositivo.',
		rise: 'In Time Explorer puoi anche scoprire a che ora sorge la Luna nella tua città. Scegli un’altra città. L’ora può cambiare perché da un altro punto della Terra vedi un orizzonte diverso.',
		lede: 'Sizuste Ephemeris è open source e chiunque può usarla gratis.',
		reuse: 'Puoi leggere il codice, verificare i calcoli, modificare la libreria e condividerla secondo i termini della licenza GNU GPLv3. Per esempio, puoi creare un calendario che indica quando sorge la Luna. La libreria funziona senza account e senza chiavi API.',
		source: 'Vedi il codice e gli esempi su GitHub'
	},
	es: {
		heading: 'Por qué usamos Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris es una biblioteca gratuita y de código abierto. Descubre cómo NatalView calcula tu signo lunar en tu propio dispositivo.',
		social: 'Sizuste Ephemeris es de código abierto y gratis para todos. Cambia la hora de nacimiento y fíjate en el signo de la Luna.',
		question: '¿Pueden dos personas nacidas el mismo día en la misma ciudad tener signos lunares distintos?',
		example:
			'Elige Londres y el 2 de enero de 2000. Crea una carta natal para las 20:00 con los ajustes predeterminados. La Luna está en Escorpio. Cambia solo la hora a las 23:00. Ahora la Luna está en Sagitario. En esas tres horas pasó de un signo al siguiente.',
		tryChart: 'Pruébalo en una carta natal',
		how: 'Cómo ubicamos la Luna',
		math: 'Las efemérides indican dónde están la Luna, el Sol y los planetas en un momento dado. Con Sizuste Ephemeris, NatalView hace los cálculos en tu navegador. La fecha, la hora y el lugar de nacimiento se quedan en tu dispositivo.',
		rise: 'En Time Explorer también puedes averiguar a qué hora sale la Luna donde vives. Elige otra ciudad. La hora puede cambiar porque desde otro lugar ves un horizonte distinto.',
		lede: 'Sizuste Ephemeris es de código abierto y cualquiera puede usarla gratis.',
		reuse: 'Puedes leer el código, comprobar los cálculos, modificar la biblioteca y compartirla según los términos de la licencia GNU GPLv3. Por ejemplo, puedes crear tu propio calendario de salidas de la Luna. Para usar la biblioteca no necesitas una cuenta ni una clave de API.',
		source: 'Ver el código y los ejemplos en GitHub'
	},
	pt: {
		heading: 'Por que usamos a Sizuste Ephemeris',
		description:
			'A Sizuste Ephemeris é uma biblioteca gratuita e de código aberto. Veja como o NatalView calcula seu signo lunar no seu próprio dispositivo.',
		social: 'A Sizuste Ephemeris tem código aberto e é grátis para todos. Mude a hora de nascimento e veja em que signo a Lua está.',
		question: 'Duas pessoas que nasceram no mesmo dia e na mesma cidade podem ter a Lua em signos diferentes?',
		example:
			'Escolha Londres e o dia 2 de janeiro de 2000. Faça um mapa astral para as 20:00 com as configurações padrão. A Lua está em Escorpião. Mude apenas o horário para as 23:00. Agora a Lua está em Sagitário. Nessas três horas, ela passou de um signo para o outro.',
		tryChart: 'Faça o teste no mapa astral',
		how: 'Como encontramos a Lua',
		math: 'As efemérides mostram onde estão a Lua, o Sol e os planetas em determinado momento. Com a Sizuste Ephemeris, o NatalView faz os cálculos no navegador. A data, a hora e o local de nascimento ficam no seu dispositivo.',
		rise: 'No Time Explorer, você também pode descobrir a que horas a Lua nasce onde você mora. Escolha outra cidade. O horário pode mudar porque de outro lugar você vê um horizonte diferente.',
		lede: 'A Sizuste Ephemeris tem código aberto e qualquer pessoa pode usá-la de graça.',
		reuse: 'Você pode ler o código, conferir os cálculos, modificar a biblioteca e compartilhá-la nos termos da licença GNU GPLv3. Por exemplo, pode criar seu próprio calendário com os horários em que a Lua nasce. A biblioteca funciona sem conta e sem chave de API.',
		source: 'Veja o código e os exemplos no GitHub'
	},
	tr: {
		heading: 'Neden Sizuste Ephemeris kullanıyoruz?',
		description:
			'Sizuste Ephemeris ücretsiz ve açık kaynaklı bir kütüphanedir. NatalView’ın Ay burcunuzu kendi cihazınızda nasıl hesapladığını öğrenin.',
		social: 'Sizuste Ephemeris açık kaynaklıdır ve herkes için ücretsizdir. Doğum saatini değiştirip Ay’ın burcuna bakın.',
		question: 'Aynı gün aynı şehirde doğan iki kişinin Ay burçları farklı olabilir mi?',
		example:
			'Şehir olarak Londra’yı, tarih olarak 2 Ocak 2000’i seçin. Varsayılan ayarlarla saat 20:00 için bir doğum haritası oluşturun. Ay Akrep burcunda. Sadece saati 23:00 olarak değiştirin. Ay şimdi Yay burcunda. Bu üç saat içinde Ay bir sonraki burca geçti.',
		tryChart: 'Doğum haritasında deneyin',
		how: 'Ay’ın yerini nasıl buluyoruz?',
		math: 'Efemeris, belirli bir anda Ay’ın, Güneş’in ve gezegenlerin nerede olduğunu gösterir. Sizuste Ephemeris sayesinde NatalView hesaplamaları tarayıcınızda yapar. Doğum tarihiniz, saatiniz ve yeriniz cihazınızda kalır.',
		rise: 'Time Explorer ile yaşadığınız yerde Ay’ın ne zaman doğacağını da öğrenebilirsiniz. Başka bir şehir seçin. Farklı bir yerden baktığınızda ufuk değiştiği için Ay’ın doğuş saati de değişebilir.',
		lede: 'Sizuste Ephemeris açık kaynaklıdır ve herkes ücretsiz kullanabilir.',
		reuse: 'Kodu okuyabilir, hesaplamaları kontrol edebilir, kütüphaneyi GNU GPLv3 lisansı kapsamında değiştirip paylaşabilirsiniz. Örneğin Ay’ın doğuş saatlerini gösteren kendi takviminizi yapabilirsiniz. Kütüphaneyi çalıştırmak için hesap veya API anahtarı gerekmez.',
		source: 'GitHub’da kodu ve örnekleri inceleyin'
	},
	zh: {
		heading: 'NatalView 为什么使用 Sizuste Ephemeris',
		description:
			'Sizuste Ephemeris 是人人都能免费使用的开源软件库。看看 NatalView 如何在你的设备上计算月亮星座，让出生信息留在本机。',
		social: 'Sizuste Ephemeris 免费开源，人人可用。试着改一下出生时间，看看月亮星座会不会变。',
		question: '同一天在同一座城市出生的两个人，月亮星座会不同吗？',
		example:
			'选择伦敦，日期填 2000 年 1 月 2 日，时间填 20:00。用默认设置生成本命星盘，你会看到月亮在天蝎座。只把时间改成 23:00，月亮就到了射手座。原来，在这三个小时里，月亮从一个星座进入了下一个星座。',
		tryChart: '用本命星盘试一试',
		how: '我们怎样确定月亮的位置？',
		math: '星历告诉我们，在某个时刻，月亮、太阳和行星分别在哪里。借助 Sizuste Ephemeris，NatalView 可以直接在浏览器里完成计算。你的出生日期、时间和地点都留在自己的设备上。',
		rise: '你还可以用 Time Explorer 查看你所在的地方几点月出。换一座城市试试。因为从不同地点看到的地平线不同，月亮升起的时间也可能不同。',
		lede: 'Sizuste Ephemeris 是开源软件库，任何人都能免费使用。',
		reuse: '你可以阅读源代码、核对计算结果，也可以按照 GNU GPLv3 许可协议修改和分享这个软件库。比如，你可以用它做一本自己的月出日历。运行这个软件库无需注册账号，也不需要 API 密钥。',
		source: '在 GitHub 上查看源代码和示例'
	},
	ja: {
		heading: 'NatalView が Sizuste Ephemeris を使う理由',
		description:
			'Sizuste Ephemeris は誰でも無料で使えるオープンソースのライブラリです。NatalView があなたの端末で月星座を計算する仕組みを紹介します。',
		social: 'Sizuste Ephemeris は誰でも無料で使えるオープンソースのライブラリです。出生時刻を変えて、月星座を比べてみましょう。',
		question: '同じ日に同じ街で生まれた二人でも、月星座が違うことはあるのでしょうか。',
		example:
			'場所はロンドン、日付は2000年1月2日、時刻は20:00にして、初期設定のまま出生図を作ってみましょう。月はさそり座にあります。時刻だけを23:00に変えると、月はいて座にあります。この3時間のうちに、月が次の星座に移ったのです。',
		tryChart: '出生図で試してみる',
		how: '月の位置はどうやってわかるの？',
		math: '天体暦を見ると、ある時刻に月や太陽、惑星がどこにあるかがわかります。NatalView は Sizuste Ephemeris を使ってブラウザの中で計算します。生年月日、出生時刻、出生地はお使いの端末に残ります。',
		rise: 'Time Explorer では、住んでいる街で月が何時に昇るかも調べられます。別の街を選んでみてください。場所によって見える地平線が違うので、月の出の時刻も変わることがあります。',
		lede: 'Sizuste Ephemeris は誰でも無料で使えるオープンソースのライブラリです。',
		reuse: 'コードを読んで計算を確かめたり、GNU GPLv3 の条件に沿ってライブラリを変更して配布したりできます。たとえば、月の出の時刻がわかるカレンダーを自分で作れます。実行にアカウントや API キーは必要ありません。',
		source: 'GitHub でコードと使用例を見る'
	}
} satisfies Record<Locale, Record<string, string>>;

export function sizusteGuide(locale: Locale): Guide {
	const { heading, description, social } = copies[locale];
	return {
		...SIZUSTE_GUIDE,
		heading,
		description,
		social,
		title: heading + ' | NatalView',
		path: guidePath(SIZUSTE_GUIDE, locale),
		image: `/brand/og/sizuste-${locale}.jpg`
	};
}
