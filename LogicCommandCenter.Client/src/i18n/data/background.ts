import type { SiteLocale } from '../site-copy';

export type BackgroundCategory = 'work' | 'education';

// Engineering roles lead, followed by summer teaching. Dates stay visible even when roles overlap.
const roles = ['atomity', 'vectant', 'technologica-2026', 'technologica-2025', 'coding-kids'] as const;
const schools = ['vscpi', 'kharkiv-lyceum'] as const;
type WorkId = typeof roles[number];
type SchoolId = typeof schools[number];

type Entry = {
  date: string;
  title: string;
  organization: string;
  details: readonly string[];
  context?: string;
};
type Career = Record<WorkId, Entry & { context: string; details: [string, string] }> & Record<SchoolId, Entry>;

export function getBackgroundItems(locale: SiteLocale, category: BackgroundCategory) {
  const keys = category === 'work' ? roles : schools;
  return keys.map(id => ({ id, ...backgroundData[locale][id] }));
}

const backgroundData: Record<SiteLocale, Career> = {
  en: {
    'atomity': {
      title: "Full-Stack Engineering Intern",
      organization: "Atomity",
      date: "Jun 2026 – Sep 2026",
      context: "Sovereign cloud startup",
      details: [
        "Built multi-cloud dashboards for telemetry, workload placement and FinOps cost analysis.",
        "Shipped React and TypeScript interfaces and Node.js APIs for enterprise pilots and investor demos.",
      ],
    },
    'vectant': {
      title: "Co-founder & Full-Stack Engineer",
      organization: "Vectant (formerly Synthi)",
      date: "Oct 2025 – Apr 2026",
      context: "Startup co-founder",
      details: [
        "Built a browser IDE with Monaco Editor, Rust hot reloading and isolated WebSocket runtimes.",
        "Implemented collaborative editing and shared cursors with WebRTC and Yjs.",
      ],
    },
    'technologica-2026': {
      title: "Backend Engineering Intern",
      organization: "Technologica",
      date: "Dec 2025 – Jun 2026",
      context: "VSCPI dual education",
      details: [
        "Built REST APIs with ASP.NET Core and Spring Boot using the Repository and Unit of Work patterns.",
        "Optimized PostgreSQL schemas, queries and indexes to reduce response latency.",
      ],
    },
    'technologica-2025': {
      title: "C++ Engineering Intern",
      organization: "Technologica",
      date: "Dec 2024 – Jul 2025",
      context: "VSCPI dual education",
      details: [
        "Built memory-efficient data parsers and algorithms in C++.",
        "Profiled application performance and optimized slow code paths.",
      ],
    },
    'coding-kids': {
      title: "Python & AI Instructor",
      organization: "Coding Kids",
      date: "Jun 2026 – Jul 2026",
      context: "Burgas summer programme",
      details: [
        "Taught Python, Scratch and AI to children aged 6–12 in a city programme with VSCPI.",
        "Updated the Python curriculum with mini-games and guided students through image classification.",
      ],
    },
    'vscpi': {
      title: "Vocational School of Computer Programming and Innovation (VSCPI)",
      organization: "Burgas",
      date: "Expected 2027",
      details: [
        "Studying advanced software development, modern architectures, and full-stack engineering.",
      ],
    },
    'kharkiv-lyceum': {
      title: "Kharkiv Physics and Mathematics Lyceum No. 27",
      organization: "Kharkiv",
      date: "Graduated May 2026",
      details: [
        "Studied advanced mathematics and physics, developing analytical and complex problem-solving skills.",
      ],
    },
  },
  bg: {
    'atomity': {
      title: "Стажант full-stack инженер",
      organization: "Atomity",
      date: "Юни 2026 – Сеп 2026",
      context: "Стартъп за суверенни облаци",
      details: [
        "Създадох табла за телеметрия, разпределение на натоварването и анализ на разходите в няколко облака.",
        "Разработих интерфейси с React и TypeScript и API с Node.js за пилотни проекти и демонстрации пред инвеститори.",
      ],
    },
    'vectant': {
      title: "Съосновател и full-stack инженер",
      organization: "Vectant (преди Synthi)",
      date: "Окт 2025 – Апр 2026",
      context: "Съосновател на стартъп",
      details: [
        "Разработих браузърна AI IDE с Monaco Editor, Rust HMR и изолирано изпълнение през WebSocket.",
        "Проектирах съвместно редактиране на документи и споделени курсори с WebRTC и Yjs.",
      ],
    },
    'technologica-2026': {
      title: "Стажант в backend разработката",
      organization: "Technologica",
      date: "Дек 2025 – Юни 2026",
      context: "Дуално обучение в ПГКПИ",
      details: [
        "Разработих REST API с ASP.NET Core и Spring Boot с шаблоните Repository и Unit of Work.",
        "Оптимизирах схеми, заявки и индекси в PostgreSQL, за да намаля времето за отговор.",
      ],
    },
    'technologica-2025': {
      title: "Стажант програмист на C++",
      organization: "Technologica",
      date: "Дек 2024 – Юли 2025",
      context: "Дуално обучение в ПГКПИ",
      details: [
        "Разработих парсери и алгоритми на C++ с нисък разход на памет.",
        "Анализирах производителността и оптимизирах бавните участъци от кода.",
      ],
    },
    'coding-kids': {
      title: "Преподавател по Python и ИИ",
      organization: "Coding Kids",
      date: "Юни 2026 – Юли 2026",
      context: "Лятна програма на Община Бургас",
      details: [
        "Преподавах Python, Scratch и ИИ на деца от 6 до 12 г. по общинска програма с ПГКПИ.",
        "Добавих игри към учебната програма по Python и водих проекти за класификация на изображения.",
      ],
    },
    'vscpi': {
      title: "Професионална гимназия по компютърно програмиране и иновации (VSCPI)",
      organization: "Бургас",
      date: "Очаквано 2027",
      details: [
        "Изучавам напреднала софтуерна разработка, съвременни архитектури и full-stack инженерство.",
      ],
    },
    'kharkiv-lyceum': {
      title: "ХФМНЛ №27 (Харковска физико-математическа научна гимназия №27)",
      organization: "Харков",
      date: "Завършил май 2026",
      details: [
        "Изучавах напреднала математика и физика, развивайки аналитични умения и умения за решаване на сложни задачи.",
      ],
    },
  },
  de: {
    'atomity': {
      title: "Praktikant für Full-Stack-Entwicklung",
      organization: "Atomity",
      date: "Juni 2026 – Sept 2026",
      context: "Sovereign-Cloud-Startup",
      details: [
        "Entwickelte Dashboards für Telemetrie, Workload-Verteilung und Kostenanalyse über mehrere Clouds.",
        "Lieferte Oberflächen mit React und TypeScript sowie Node.js-APIs für Pilotkunden und Investorendemos.",
      ],
    },
    'vectant': {
      title: "Mitgründer und Full-Stack-Entwickler",
      organization: "Vectant (ehemals Synthi)",
      date: "Okt 2025 – Apr 2026",
      context: "Startup-Mitgründer",
      details: [
        "Entwickelte eine Browser-KI-IDE mit Monaco Editor, Rust-HMR und isolierten WebSocket-Laufzeitumgebungen.",
        "Konzipierte gemeinsame Dokumentbearbeitung und geteilte Cursor mit WebRTC und Yjs.",
      ],
    },
    'technologica-2026': {
      title: "Praktikant für Backend-Entwicklung",
      organization: "Technologica",
      date: "Dez 2025 – Juni 2026",
      context: "Duale Ausbildung · VSCPI",
      details: [
        "Implementierte REST-APIs mit ASP.NET Core und Spring Boot nach den Mustern Repository und Unit of Work.",
        "Optimierte PostgreSQL-Schemata, Abfragen und Indizes für kürzere Antwortzeiten.",
      ],
    },
    'technologica-2025': {
      title: "Praktikant für C++-Entwicklung",
      organization: "Technologica",
      date: "Dez 2024 – Juli 2025",
      context: "Duale Ausbildung · VSCPI",
      details: [
        "Entwickelte speichereffiziente Parser und Algorithmen in C++.",
        "Analysierte die Laufzeit und optimierte langsame Programmabschnitte.",
      ],
    },
    'coding-kids': {
      title: "Dozent für Python und KI",
      organization: "Coding Kids",
      date: "Juni 2026 – Juli 2026",
      context: "Sommerprogramm der Stadt Burgas",
      details: [
        "Unterrichtete Kinder von 6 bis 12 Jahren in Python, Scratch und KI im städtischen Programm mit VSCPI.",
        "Erweiterte den Python-Lehrplan um Spiele und betreute Projekte zur Bildklassifikation.",
      ],
    },
    'vscpi': {
      title: "Berufsschule für Computerprogrammierung und Innovation (VSCPI)",
      organization: "Burgas",
      date: "Voraussichtlich 2027",
      details: [
        "Vertiefe Softwareentwicklung, moderne Architekturen und Full-Stack-Engineering.",
      ],
    },
    'kharkiv-lyceum': {
      title: "Physik-Mathematik-Lyzeum Nr. 27 Charkiw",
      organization: "Charkiw",
      date: "Abschluss Mai 2026",
      details: [
        "Vertiefte Mathematik und Physik studiert und analytische Fähigkeiten zur Lösung komplexer Probleme entwickelt.",
      ],
    },
  },
  uk: {
    'atomity': {
      title: "Стажер з full-stack розробки",
      organization: "Atomity",
      date: "Черв 2026 – Вер 2026",
      context: "Хмарний стартап",
      details: [
        "Створив панелі телеметрії, розподілу навантаження й аналізу витрат у кількох хмарах.",
        "Розробив інтерфейси на React і TypeScript та API на Node.js для пілотних проєктів і презентацій інвесторам.",
      ],
    },
    'vectant': {
      title: "Співзасновник та full-stack інженер",
      organization: "Vectant (раніше Synthi)",
      date: "Жов 2025 – Кві 2026",
      context: "Співзасновник стартапу",
      details: [
        "Розробив браузерну AI IDE з Monaco Editor, Rust HMR та ізольованим виконанням через WebSocket.",
        "Спроєктував спільне редагування документів і курсори з WebRTC та Yjs.",
      ],
    },
    'technologica-2026': {
      title: "Стажер з бекенд-розробки",
      organization: "Technologica",
      date: "Гру 2025 – Черв 2026",
      context: "Дуальна освіта · VSCPI",
      details: [
        "Розробив REST API на ASP.NET Core і Spring Boot із шаблонами Repository та Unit of Work.",
        "Оптимізував схеми, запити й індекси PostgreSQL, щоб скоротити час відповіді.",
      ],
    },
    'technologica-2025': {
      title: "Стажер з розробки на C++",
      organization: "Technologica",
      date: "Гру 2024 – Лип 2025",
      context: "Дуальна освіта · VSCPI",
      details: [
        "Розробив парсери й алгоритми на C++ з ощадливим використанням пам’яті.",
        "Дослідив продуктивність і оптимізував повільні ділянки коду.",
      ],
    },
    'coding-kids': {
      title: "Викладач Python та ШІ",
      organization: "Coding Kids",
      date: "Черв 2026 – Лип 2026",
      context: "Літня програма міста Бургас",
      details: [
        "Викладав Python, Scratch та ШІ дітям 6–12 років у спільній програмі міста й VSCPI.",
        "Додав ігри до курсу Python і допомагав учням класифікувати зображення.",
      ],
    },
    'vscpi': {
      title: "Професійна гімназія з комп'ютерного програмування та інновацій (VSCPI)",
      organization: "Бургас",
      date: "Очікується 2027",
      details: [
        "Вивчаю поглиблену розробку ПЗ, сучасні архітектури та full-stack інженерію.",
      ],
    },
    'kharkiv-lyceum': {
      title: "ХФМНЛ №27 (Харківський фізико-математичний науковий ліцей №27)",
      organization: "Харків",
      date: "Випуск травень 2026",
      details: [
        "Вивчав поглиблену математику та фізику, розвиваючи аналітичні навички й уміння розв’язувати складні задачі.",
      ],
    },
  },
  ru: {
    'atomity': {
      title: "Стажёр по full-stack разработке",
      organization: "Atomity",
      date: "Июн 2026 – Сен 2026",
      context: "Облачный стартап",
      details: [
        "Создал панели телеметрии, распределения нагрузки и анализа расходов в нескольких облаках.",
        "Разработал интерфейсы на React и TypeScript и API на Node.js для пилотных проектов и демонстраций инвесторам.",
      ],
    },
    'vectant': {
      title: "Сооснователь и full-stack инженер",
      organization: "Vectant (ранее Synthi)",
      date: "Окт 2025 – Апр 2026",
      context: "Сооснователь стартапа",
      details: [
        "Разработал браузерную AI IDE с Monaco Editor, Rust HMR и изолированным выполнением через WebSocket.",
        "Спроектировал совместное редактирование документов и курсоры с WebRTC и Yjs.",
      ],
    },
    'technologica-2026': {
      title: "Стажёр по бэкенд-разработке",
      organization: "Technologica",
      date: "Дек 2025 – Июн 2026",
      context: "Дуальное обучение · VSCPI",
      details: [
        "Разработал REST API на ASP.NET Core и Spring Boot с шаблонами Repository и Unit of Work.",
        "Оптимизировал схемы, запросы и индексы PostgreSQL, чтобы сократить время ответа.",
      ],
    },
    'technologica-2025': {
      title: "Стажёр по разработке на C++",
      organization: "Technologica",
      date: "Дек 2024 – Июл 2025",
      context: "Дуальное обучение · VSCPI",
      details: [
        "Разработал парсеры и алгоритмы на C++ с экономным расходом памяти.",
        "Проанализировал производительность и оптимизировал медленные участки кода.",
      ],
    },
    'coding-kids': {
      title: "Преподаватель Python и ИИ",
      organization: "Coding Kids",
      date: "Июн 2026 – Июл 2026",
      context: "Летняя программа города Бургас",
      details: [
        "Преподавал Python, Scratch и ИИ детям 6–12 лет по совместной программе города и VSCPI.",
        "Добавил игры в курс Python и помогал ученикам классифицировать изображения.",
      ],
    },
    'vscpi': {
      title: "Профессиональная гимназия компьютерного программирования и инноваций (VSCPI)",
      organization: "Бургас",
      date: "Ожидается 2027",
      details: [
        "Изучаю углублённую разработку ПО, современные архитектуры и full-stack инженерию.",
      ],
    },
    'kharkiv-lyceum': {
      title: "ХФМНЛ №27 (Харьковский физико-математический научный лицей №27)",
      organization: "Харьков",
      date: "Выпуск май 2026",
      details: [
        "Изучал углублённую математику и физику, развивая аналитические навыки и умение решать сложные задачи.",
      ],
    },
  },
};
