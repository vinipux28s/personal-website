import type { SiteLocale } from '../site-copy';
import type { ProjectId } from '../../components/features/projects/projects-data';

type ProjectCopy = {
  description: string;
  longDescription?: string;
  bullets?: string[];
  captions: string[];
};

export const projectCopy: Record<SiteLocale, Record<ProjectId, ProjectCopy>> = {
  en: {
    'sentinel-gate': {
      description: 'I built a .NET rate limiter and circuit breaker for streaming APIs. Try a traffic spike in the sandbox and watch which requests get through.',
      longDescription: 'The circuit breaker measures the wait for the first byte. A long AI answer can keep streaming without counting as a slow response.',
      captions: ['Live traffic and request log', 'Open circuit during a simulated outage'],
    },
    motion: {
      description: 'An offline-first workspace. Edit notes without a connection and merge changes across devices when you reconnect.',
      longDescription: 'I built a desktop editor in Tauri with a Rust layer that stores documents in SQLite. An edit stays on the device even if the server is unreachable. The browser demo gives you a local workspace with sample notes, without an account.',
      bullets: ['Yjs merges concurrent edits to the same document.', 'Hocuspocus relays document updates between connected editors over WebSockets.'],
      captions: ['Guest editor with local pages and a checklist', 'Block editor and travel notes', 'Weekly review in the desktop app'],
    },
    'autonomous-driving-car': {
      description: 'A self-driving robot with a 3D-printable chassis. The simulator processed 260 frames per second, including OpenCV lane detection and rendering.',
      longDescription: 'I built a four-wheel robot for the IROC driving course. Its camera watches both the lane and the signals ahead. The same vision code runs on recorded frames and in a simulator, so I can test a change before a track run.',
      bullets: ['A perspective transform gives a top-down view of the road. The largest lane offset in the recorded 34-second simulation was 7.47 mm.', '31 unit tests and seven acceptance checks cover navigation, crossings, lane gaps and frame timing.'],
      captions: ['Recorded simulator run', 'Chassis design', 'AI-generated track visualization with OpenCV data', 'Lane detection and top-down view', 'Chassis assembly', 'Steering and frame timing'],
    },
    synthi: {
      description: 'I co-founded a browser IDE with shared cursors, isolated workspaces and a Rust hot-reload path that took 50–200 ms.',
      longDescription: 'At Synthi, now Vectant, I worked on the editor and runtime so teammates could edit the same file and see changes in a running application.',
      bullets: ['Monaco and Yjs keep edits and cursor positions in sync.', 'WebRTC connects the browser to the runtime. Rust handles hot reloading.'],
      captions: ['Editor and terminal', 'Shared workspace', 'Remote runtime', 'Native application preview'],
    },
    dotlink: {
      description: 'A developer community with personalized feeds, threaded discussions and real-time messaging, backed by ASP.NET Core.',
      longDescription: 'Try the feed with local sample posts and replies. The full platform uses a .NET API for accounts, moderation and private messages.',
      bullets: ['Separate commands and queries keep writes and feed reads independent.', 'SignalR handles live notifications and chat. Redis caches reads and Hangfire runs background jobs.'],
      captions: ['Interactive sample feed', 'Writing a community post', 'Sign-in screen'],
    },
    'atomity-frontend-challenge': {
      description: 'An interactive cost breakdown that takes you from a category total to a single product and the metrics behind its cost.',
      longDescription: 'For the Atomity frontend challenge I turned sample product data into a three-level cost explorer. The summary, chart and table update together as you change the date range or drill down.',
      bullets: ['TanStack Query manages loading, caching and error states.', 'The layout adapts to narrow screens and respects reduced motion preferences.'],
      captions: ['Category breakdown in dark mode', 'Product breakdown in light mode'],
    },
    hivemind: {
      description: 'A hackathon project that turns personal goals into four weeks of daily tasks and uses photos to check progress.',
      captions: ['Weekly goals and habits', 'Hackathon demonstration'],
    },
    'personal-website': {
      description: 'I generate the portfolio in five languages with React and serve the blog, search and assistant with ASP.NET Core and PostgreSQL.',
      captions: [],
    },
  },
  bg: {
    'sentinel-gate': {
      description: 'Създадох .NET библиотека за ограничаване на заявките и защита при сривове на API. В демото можеш да увеличиш трафика и да видиш кои заявки преминават.',
      longDescription: 'Измервам времето до първия байт. Така дългият отговор на AI не се отчита като бавен само заради дължината си.',
      captions: ['Трафик и списък със заявки', 'Временно спрени заявки при симулиран срив'],
    },
    motion: {
      description: 'Работно пространство за бележки без постоянна връзка с интернет. При повторно свързване промените от различни устройства се обединяват.',
      longDescription: 'Разработих настолен редактор с Tauri и Rust, който съхранява документите в SQLite. Промените остават на устройството дори при недостъпен сървър. В браузъра можеш да изпробваш примерни бележки без регистрация.',
      bullets: ['Yjs обединява едновременните промени в документа.', 'Hocuspocus предава промените между редакторите чрез WebSocket.'],
      captions: ['Гост редактор с локални страници и списък със задачи', 'Блоков редактор и пътни бележки', 'Седмичен преглед в настолното приложение'],
    },
    'autonomous-driving-car': {
      description: 'Автономен робот с шаси за 3D печат. Симулаторът обработи 260 кадъра в секунда, включително разпознаване на лентата с OpenCV и визуализация.',
      longDescription: 'Създадох четириколесен робот за трасето на IROC. Камерата следи лентата и сигналите. Един и същ код обработва записи от трасето и кадри от симулатора, което позволява да проверявам промените преди изпитания.',
      bullets: ['Перспективна трансформация дава изглед отгоре. Максималното отклонение в 34-секундната симулация беше 7,47 мм.', '31 модулни теста и седем приемни проверки обхващат навигацията, пешеходните пътеки, прекъсванията на маркировката и времето за кадър.'],
      captions: ['Запис от симулатора', 'Модел на шасито', 'Генерирана с ИИ визуализация на трасето с данни от OpenCV', 'Разпознаване на лентата', 'Сглобяване на шасито', 'Управление и време за кадър'],
    },
    synthi: {
      description: 'Като съосновател разработих браузърна среда за програмиране със споделени курсори, изолирани работни пространства и презареждане с Rust за 50–200 мс.',
      longDescription: 'В Synthi, днес Vectant, работих по редактора и средата за изпълнение. Така екипът можеше да редактира един файл и веднага да вижда резултата в работещото приложение.',
      bullets: ['Monaco и Yjs синхронизират редакциите и курсорите.', 'WebRTC свързва браузъра със средата за изпълнение. Rust осигурява бързото презареждане.'],
      captions: ['Редактор и терминал', 'Споделено работно пространство', 'Отдалечено изпълнение', 'Преглед на приложение'],
    },
    dotlink: {
      description: 'Общност за разработчици с персонализирани публикации, дискусии и съобщения в реално време, изградена с ASP.NET Core.',
      longDescription: 'Пробвайте емисията с локални примерни публикации и отговори. Платформата използва .NET API за профили, модериране и лични съобщения.',
      bullets: ['Командите за запис са отделени от заявките за четене.', 'SignalR обслужва чата и известията, Redis кешира данни, а Hangfire изпълнява фонови задачи.'],
      captions: ['Интерактивен пример с публикации', 'Създаване на публикация', 'Екран за вход'],
    },
    'atomity-frontend-challenge': {
      description: 'Интерактивен анализ на разходите от общата сума за категория до отделен продукт и показателите за неговата цена.',
      longDescription: 'За задачата на Atomity превърнах примерни продуктови данни в три нива на анализ. Обобщението, графиката и таблицата се обновяват заедно при смяна на периода или избраната категория.',
      bullets: ['TanStack Query управлява зареждането, кеша и грешките.', 'Интерфейсът се адаптира към тесни екрани и настройките за намалено движение.'],
      captions: ['Разходи по категории в тъмен режим', 'Разходи по продукти в светъл режим'],
    },
    hivemind: {
      description: 'Проект от хакатон, който превръща личните цели в ежедневни задачи за четири седмици и проверява напредъка чрез снимки.',
      captions: ['Седмични цели и навици', 'Демонстрация на хакатона'],
    },
    'personal-website': {
      description: 'Генерирам портфолиото на пет езика с React. Блогът, търсачката и асистентът използват ASP.NET Core и PostgreSQL.',
      captions: [],
    },
  },
  de: {
    'sentinel-gate': {
      description: 'Ich habe eine .NET-Bibliothek mit Ratenbegrenzung und Circuit Breaker für Streaming-APIs entwickelt. Simuliere eine Lastspitze und sieh, welche Anfragen durchkommen.',
      longDescription: 'Der Circuit Breaker misst die Zeit bis zum ersten Byte. Eine lange KI-Antwort gilt dadurch nicht allein wegen ihrer Länge als langsam.',
      captions: ['Live-Traffic und Anfragen', 'Offener Stromkreis bei einem simulierten Ausfall'],
    },
    motion: {
      description: 'Ein Arbeitsbereich für Offline-Notizen. Sobald die Verbindung wieder steht, werden Änderungen von mehreren Geräten zusammengeführt.',
      longDescription: 'Mein Desktop-Editor nutzt Tauri und speichert Dokumente über Rust in SQLite. Änderungen bleiben auf dem Gerät, auch wenn der Server ausfällt. Die Browser-Demo bietet lokale Beispielnotizen ohne Anmeldung.',
      bullets: ['Yjs führt gleichzeitige Änderungen am selben Dokument zusammen.', 'Hocuspocus überträgt Änderungen per WebSocket an die verbundenen Editoren.'],
      captions: ['Gastzugang mit lokalen Seiten und einer Aufgabenliste', 'Blockeditor und Reisenotizen', 'Wochenrückblick in der Desktop-App'],
    },
    'autonomous-driving-car': {
      description: 'Ein selbstfahrender Roboter mit einem Fahrgestell für den 3D-Druck. Der Simulator verarbeitete 260 Bilder pro Sekunde inklusive OpenCV-Spurerkennung und Darstellung.',
      longDescription: 'Für den IROC-Parcours habe ich einen vierrädrigen Roboter gebaut. Eine Kamera erfasst die Fahrspur und die Signale. Dieselbe Bildverarbeitung läuft mit Aufnahmen und im Simulator, sodass ich Änderungen vor einer Testfahrt prüfen kann.',
      bullets: ['Eine perspektivische Transformation zeigt die Strecke von oben. In der 34-sekündigen Simulation betrug die maximale Spurabweichung 7,47 mm.', '31 Unit-Tests und sieben Abnahmetests prüfen Navigation, Übergänge, Lücken in der Markierung und die Bildverarbeitungszeit.'],
      captions: ['Aufzeichnung aus dem Simulator', 'Entwurf des Fahrgestells', 'KI-generierte Streckenansicht mit OpenCV-Daten', 'Spurerkennung und Draufsicht', 'Aufbau des Fahrgestells', 'Lenkung und Verarbeitungszeit'],
    },
    synthi: {
      description: 'Als Mitgründer entwickelte ich eine Browser-IDE mit gemeinsamen Cursorn, isolierten Arbeitsbereichen und Hot Reload in 50–200 ms mit Rust.',
      longDescription: 'Bei Synthi, heute Vectant, arbeitete ich am Editor und der Laufzeitumgebung. Teams konnten dieselbe Datei bearbeiten und das Ergebnis direkt in der laufenden Anwendung sehen.',
      bullets: ['Monaco und Yjs synchronisieren Änderungen und Cursorpositionen.', 'WebRTC verbindet den Browser mit der Laufzeitumgebung. Rust übernimmt das Hot Reloading.'],
      captions: ['Editor und Terminal', 'Gemeinsamer Arbeitsbereich', 'Remote-Laufzeitumgebung', 'Vorschau einer nativen Anwendung'],
    },
    dotlink: {
      description: 'Eine Community für Entwickler mit persönlichen Feeds, Diskussionssträngen und Echtzeitnachrichten auf Basis von ASP.NET Core.',
      longDescription: 'In der Demo lassen sich lokale Beispielbeiträge kommentieren und bewerten. Die vollständige Plattform nutzt eine .NET-API für Profile, Moderation und private Nachrichten.',
      bullets: ['Befehle und Abfragen trennen Schreibzugriffe von Lesezugriffen.', 'SignalR versorgt Chat und Benachrichtigungen. Redis puffert Abfragen und Hangfire führt Hintergrundaufgaben aus.'],
      captions: ['Interaktiver Feed mit Beispielbeiträgen', 'Beitrag verfassen', 'Anmeldung'],
    },
    'atomity-frontend-challenge': {
      description: 'Eine interaktive Kostenanalyse von der Gesamtsumme einer Kategorie bis zu einzelnen Produkten und ihren Kostenfaktoren.',
      longDescription: 'Für die Frontend-Aufgabe von Atomity habe ich aus Beispieldaten eine dreistufige Kostenanalyse entwickelt. Übersicht, Diagramm und Tabelle aktualisieren sich bei jeder Auswahl gemeinsam.',
      bullets: ['TanStack Query übernimmt das Laden, Zwischenspeichern und die Fehlerbehandlung.', 'Die Ansicht passt sich kleinen Bildschirmen an und berücksichtigt reduzierte Bewegung.'],
      captions: ['Kategorien im dunklen Modus', 'Produkte im hellen Modus'],
    },
    hivemind: {
      description: 'Ein Hackathon-Projekt, das persönliche Ziele in tägliche Aufgaben für vier Wochen aufteilt und den Fortschritt anhand von Fotos prüft.',
      captions: ['Wochenziele und Gewohnheiten', 'Hackathon-Demo'],
    },
    'personal-website': {
      description: 'Ich generiere mein Portfolio mit React in fünf Sprachen. Blog, Suche und Assistent basieren auf ASP.NET Core und PostgreSQL.',
      captions: [],
    },
  },
  uk: {
    'sentinel-gate': {
      description: 'Я створив бібліотеку .NET для обмеження частоти запитів і захисту від збоїв потокових API. У демо можна збільшити навантаження й побачити, які запити пройдуть.',
      longDescription: 'Запобіжник вимірює час до першого байта. Тому довга відповідь ШІ не вважається повільною лише через її довжину.',
      captions: ['Трафік і журнал запитів', 'Запобіжник під час імітації збою'],
    },
    motion: {
      description: 'Простір для роботи з нотатками офлайн. Коли зв’язок відновлюється, зміни з різних пристроїв об’єднуються.',
      longDescription: 'Я розробив настільний редактор на Tauri з модулем на Rust для зберігання документів у SQLite. Зміни залишаються на пристрої, навіть якщо сервер недоступний. У браузері можна редагувати приклади нотаток без реєстрації.',
      bullets: ['Yjs об’єднує одночасні зміни в документі.', 'Hocuspocus передає зміни між редакторами через WebSocket.'],
      captions: ['Гостьовий редактор із локальними сторінками та списком завдань', 'Блоковий редактор і нотатки про подорожі', 'Підсумки тижня в настільній програмі'],
    },
    'autonomous-driving-car': {
      description: 'Автономний робот із шасі для 3D-друку. Симулятор обробляв 260 кадрів за секунду, включно з розпізнаванням смуги через OpenCV та візуалізацією.',
      longDescription: 'Я створив чотириколісного робота для траси IROC. Камера стежить за смугою та сигналами попереду. Один і той самий код працює із записами та в симуляторі, тож я можу перевірити зміни до виїзду на трасу.',
      bullets: ['Перспективне перетворення дає змогу бачити дорогу згори. Максимальне відхилення в 34-секундній симуляції склало 7,47 мм.', '31 модульний тест і сім приймальних перевірок охоплюють навігацію, переходи, розриви розмітки й час обробки кадру.'],
      captions: ['Запис із симулятора', 'Модель шасі', 'Створена ШІ візуалізація траси з даними OpenCV', 'Розпізнавання смуги та вигляд згори', 'Конструкція шасі', 'Керування та час обробки кадру'],
    },
    synthi: {
      description: 'Як співзасновник я розробляв браузерну IDE зі спільними курсорами, ізольованими робочими просторами та перезавантаженням коду на Rust за 50–200 мс.',
      longDescription: 'У Synthi, тепер Vectant, я працював над редактором і середовищем виконання. Команда могла редагувати один файл і відразу бачити результат у запущеній програмі.',
      bullets: ['Monaco і Yjs синхронізують зміни та положення курсорів.', 'WebRTC з’єднує браузер із середовищем виконання. За швидке перезавантаження відповідає Rust.'],
      captions: ['Редактор і термінал', 'Спільний робочий простір', 'Віддалене виконання', 'Перегляд застосунку'],
    },
    dotlink: {
      description: 'Спільнота розробників із персональними стрічками, гілками обговорень та обміном повідомленнями в реальному часі на ASP.NET Core.',
      longDescription: 'Спробуйте стрічку з локальними прикладами дописів і відповідей. Повна платформа використовує .NET API для профілів, модерації та особистих повідомлень.',
      bullets: ['Команди запису відокремлені від запитів на читання стрічки.', 'SignalR забезпечує чат і сповіщення. Redis кешує дані, а Hangfire виконує фонові завдання.'],
      captions: ['Інтерактивна стрічка з прикладами дописів', 'Створення допису', 'Вхід'],
    },
    'atomity-frontend-challenge': {
      description: 'Інтерактивний аналіз витрат від загальної суми за категорією до окремого продукту та складових його вартості.',
      longDescription: 'Для завдання Atomity я перетворив тестові дані про продукти на три рівні аналізу витрат. Підсумки, діаграма й таблиця оновлюються одночасно при зміні періоду чи категорії.',
      bullets: ['TanStack Query керує завантаженням, кешуванням та обробкою помилок.', 'Інтерфейс адаптується до вузьких екранів і налаштувань зменшення руху.'],
      captions: ['Категорії в темній темі', 'Продукти у світлій темі'],
    },
    hivemind: {
      description: 'Проєкт із хакатону, який перетворює особисті цілі на щоденні завдання на чотири тижні й перевіряє прогрес за фотографіями.',
      captions: ['Цілі на тиждень і звички', 'Демонстрація на хакатоні'],
    },
    'personal-website': {
      description: 'Я генерую портфоліо п’ятьма мовами за допомогою React. Блог, пошук і асистент працюють на ASP.NET Core та PostgreSQL.',
      captions: [],
    },
  },
  ru: {
    'sentinel-gate': {
      description: 'Я создал библиотеку .NET для ограничения частоты запросов и защиты от сбоев потоковых API. В демо можно увеличить нагрузку и увидеть, какие запросы пройдут.',
      longDescription: 'Защита учитывает время до первого байта. Поэтому длинный ответ ИИ не считается медленным только из-за его длины.',
      captions: ['Трафик и журнал запросов', 'Блокировка запросов при имитации сбоя'],
    },
    motion: {
      description: 'Рабочее пространство для заметок офлайн. При восстановлении связи изменения с разных устройств объединяются.',
      longDescription: 'Я разработал настольный редактор на Tauri с модулем на Rust для хранения документов в SQLite. Изменения остаются на устройстве, даже если сервер недоступен. В браузере можно редактировать примеры заметок без регистрации.',
      bullets: ['Yjs объединяет одновременные изменения в документе.', 'Hocuspocus передаёт изменения между редакторами через WebSocket.'],
      captions: ['Гостевой редактор с локальными страницами и списком задач', 'Блочный редактор и путевые заметки', 'Итоги недели в настольном приложении'],
    },
    'autonomous-driving-car': {
      description: 'Автономный робот с шасси для 3D-печати. Симулятор обрабатывал 260 кадров в секунду, включая распознавание полосы с помощью OpenCV и визуализацию.',
      longDescription: 'Я построил четырёхколёсного робота для трассы IROC. Камера следит за полосой и сигналами впереди. Один и тот же код обрабатывает записи и кадры симулятора, поэтому я могу проверять изменения до выезда на трассу.',
      bullets: ['Перспективное преобразование показывает дорогу сверху. Максимальное отклонение в 34-секундной симуляции составило 7,47 мм.', '31 модульный тест и семь приёмочных проверок охватывают навигацию, переходы, разрывы разметки и время обработки кадра.'],
      captions: ['Запись из симулятора', 'Модель шасси', 'Созданная ИИ визуализация трассы с данными OpenCV', 'Распознавание полосы и вид сверху', 'Конструкция шасси', 'Управление и время обработки кадра'],
    },
    synthi: {
      description: 'Как сооснователь я разрабатывал браузерную IDE с общими курсорами, изолированными рабочими пространствами и перезагрузкой кода на Rust за 50–200 мс.',
      longDescription: 'В Synthi, теперь Vectant, я работал над редактором и средой исполнения. Команда могла редактировать один файл и сразу видеть результат в запущенной программе.',
      bullets: ['Monaco и Yjs синхронизируют изменения и положение курсоров.', 'WebRTC связывает браузер со средой исполнения. За быструю перезагрузку отвечает Rust.'],
      captions: ['Редактор и терминал', 'Общее рабочее пространство', 'Удалённое выполнение', 'Просмотр приложения'],
    },
    dotlink: {
      description: 'Сообщество разработчиков с персональными лентами, ветками обсуждений и обменом сообщениями в реальном времени на ASP.NET Core.',
      longDescription: 'Попробуйте ленту с локальными примерами записей и ответов. Полная платформа использует .NET API для профилей, модерации и личных сообщений.',
      bullets: ['Команды записи отделены от запросов чтения ленты.', 'SignalR обеспечивает чат и уведомления. Redis кеширует данные, а Hangfire выполняет фоновые задачи.'],
      captions: ['Интерактивная лента с примерами публикаций', 'Создание публикации', 'Экран входа'],
    },
    'atomity-frontend-challenge': {
      description: 'Интерактивный анализ затрат от общей суммы по категории до отдельных продуктов и составляющих их стоимости.',
      longDescription: 'Для задания Atomity я превратил тестовые данные о продуктах в трёхуровневый анализ затрат. Сводка, диаграмма и таблица обновляются одновременно при смене периода или категории.',
      bullets: ['TanStack Query управляет загрузкой, кешированием и обработкой ошибок.', 'Интерфейс адаптируется к узким экранам и настройкам уменьшения движения.'],
      captions: ['Категории в тёмной теме', 'Продукты в светлой теме'],
    },
    hivemind: {
      description: 'Проект с хакатона, который превращает личные цели в ежедневные задания на четыре недели и проверяет прогресс по фотографиям.',
      captions: ['Цели на неделю и привычки', 'Демонстрация на хакатоне'],
    },
    'personal-website': {
      description: 'Я генерирую портфолио на пяти языках с помощью React. Блог, поиск и ассистент работают на ASP.NET Core и PostgreSQL.',
      captions: [],
    },
  },
};
