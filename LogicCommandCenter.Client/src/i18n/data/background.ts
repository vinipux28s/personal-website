import type { SiteLocale } from '../site-copy';

export type BackgroundItem = {
  date: string;
  title: string;
  organization: string;
  description: string;
};

type LocalizedBackgroundItem = BackgroundItem & {
  summary: string;
  details: string[];
  focus?: string;
  skills: string[];
};

export type BackgroundCategory = 'work' | 'education';

const backgroundEntries = [
  { id: 'atomity', category: 'work', startDate: '2026-06', sortDate: '2026-09' },
  { id: 'coding-kids', category: 'work', startDate: '2026-06', sortDate: '2026-07' },
  { id: 'technologica-2026', category: 'work', startDate: '2025-12', sortDate: '2026-06' },
  { id: 'vectant', category: 'work', startDate: '2025-10', sortDate: '2026-04' },
  { id: 'technologica-2025', category: 'work', startDate: '2024-12', sortDate: '2025-07' },
  { id: 'vscpi', category: 'education', sortDate: '2027' },
  { id: 'kharkiv-lyceum', category: 'education', sortDate: '2026-05' },
] as const;

type BackgroundEntryId = (typeof backgroundEntries)[number]['id'];

export type BackgroundTimelineItem = LocalizedBackgroundItem & {
  id: BackgroundEntryId;
  category: BackgroundCategory;
  sortDate: string;
  startDate?: string;
  endDate: string;
};

// YYYY or YYYY-MM keys use the stated end/completion date, not translated labels.
export function getBackgroundTimelineItems(locale: SiteLocale): BackgroundTimelineItem[] {
  return backgroundEntries
    .map((entry) => ({ ...entry, ...backgroundData[locale][entry.id], endDate: entry.sortDate, skills: [...backgroundData[locale][entry.id].skills], details: [...backgroundData[locale][entry.id].details] }))
    .sort((a, b) => b.sortDate.localeCompare(a.sortDate) || a.id.localeCompare(b.id));
}

// Shared identities keep translations aligned and presentation independent.
export function getBackgroundItems(locale: SiteLocale): {
  experience: BackgroundItem[];
  education: BackgroundItem[];
} {
  const items = (category: BackgroundCategory) => backgroundEntries
    .filter((entry) => entry.category === category)
    .map((entry) => {
      const { date, title, organization, description } = backgroundData[locale][entry.id];
      return { date, title, organization, description };
    });
  return { experience: items('work'), education: items('education') };
}

const backgroundData: Record<SiteLocale, Record<BackgroundEntryId, LocalizedBackgroundItem>> = {
  en: {
    'atomity': {
      date: 'Jun 2026 - Sep 2026',
      title: 'Fullstack Engineer Intern',
      organization: 'Atomity',
      summary: 'Web platform and product frontend for sovereign cloud management.',
      details: [
        'Built and deployed the official web platform and product frontend for a sovereign cloud management startup.',
        'Implemented modular UI components to render multi-cloud cost optimization workflows and compliance metrics.',
        'Shipped end-to-end features using TypeScript and Node.js that improved prospective client conversion and helped founders secure initial investment interest.',
      ],
      skills: ['React', 'TypeScript', 'Node.js', 'UI/UX', 'Cloud Architecture'],
      description: 'Built and deployed the official web platform and product frontend for a sovereign cloud management startup.',
    },
    'coding-kids': {
      date: 'Jun 2026 - Jul 2026',
      title: 'STEM & AI Instructor',
      organization: 'Coding Kids',
      summary: 'AI curriculum and interactive Python coursework for children aged 6–12.',
      details: [
        'Designed a beginner-friendly AI curriculum and overhauled existing Python coursework for 6–12-year-olds.',
        'Taught foundational programming concepts through interactive visual tools (Scratch, Turtle, Teachable Machine).',
        'Evaluated as the top-performing instructor of the summer cohort based on student feedback and final project completion rates.',
      ],
      skills: ['Python', 'Machine Learning', 'Curriculum Design', 'Teaching'],
      description: 'Designed a beginner-friendly AI curriculum and overhauled existing Python coursework for 6–12-year-olds.',
    },
    'technologica-2026': {
      date: 'Dec 2025 - June 2026',
      title: 'Software Engineering Intern',
      organization: 'Technologica',
      focus: 'Backend development',
      summary: 'Backend services with ASP.NET and Java Spring Boot.',
      details: ['Built backend services with ASP.NET and Java Spring Boot through the VSCPI training course.'],
      skills: ['ASP.NET', 'Spring Boot'],
      description:
        'Built backend services with ASP.NET and Java Spring Boot through the VSCPI training course.',
    },
    'vectant': {
      date: 'Oct 2025 - Apr 2026',
      title: 'Co-founder',
      organization: 'Vectant (formerly Synthi)',
      summary: 'AI infrastructure and collaborative IDE environments.',
      details: ['Led development of scalable AI infrastructure and collaborative IDE environments.'],
      skills: ['AI infrastructure', 'Collaborative tooling'],
      description:
        'Led development of scalable AI infrastructure and collaborative IDE environments.',
    },
    'technologica-2025': {
      date: 'Dec 2024 - July 2025',
      title: 'Software Engineering Intern',
      organization: 'Technologica',
      focus: 'C++ foundations',
      summary: 'Low-level programming with C++.',
      details: ['Learned low-level programming with C++ through the VSCPI training course.'],
      skills: ['C++', 'Low-level programming'],
      description:
        'Learned low-level programming with C++ through the VSCPI training course.',
    },
    'vscpi': {
      date: 'Expected 2027',
      title: 'Vocational School of Computer Programming and Innovation (VSCPI)',
      organization: 'Burgas',
      summary: 'Software development, modern architectures, and full-stack engineering.',
      details: ['Studying advanced software development, modern architectures, and full-stack engineering.'],
      skills: ['Software development', 'Architecture', 'Full-stack'],
      description:
        'Studying advanced software development, modern architectures, and full-stack engineering.',
    },
    'kharkiv-lyceum': {
      date: 'Graduated May 2026',
      title: 'Kharkiv Physics and Mathematics Lyceum No. 27',
      organization: 'Kharkiv',
      summary: 'Advanced mathematics, physics, and analytical problem solving.',
      details: ['Studied advanced mathematics and physics, developing analytical and complex problem-solving skills.'],
      skills: ['Mathematics', 'Physics', 'Problem solving'],
      description:
        'Studied advanced mathematics and physics, developing analytical and complex problem-solving skills.',
    },
  },
  bg: {
    'atomity': {
      date: 'Юни 2026 - Сеп 2026',
      title: 'Стажант full-stack инженер',
      organization: 'Atomity',
      summary: 'Уеб платформа и продуктов frontend за управление на суверенен облак.',
      details: [
        'Изградих и внедрих официалната уеб платформа и продуктовия frontend на стартъп за управление на суверенен облак.',
        'Разработих модулни UI компоненти за работни процеси по оптимизация на разходите и показатели за съответствие в множество облачни среди.',
        'Реализирах цялостни функционалности с TypeScript и Node.js, които подобриха превръщането на потенциални клиенти в реални и помогнаха на основателите да привлекат първоначален инвестиционен интерес.',
      ],
      skills: ['React', 'TypeScript', 'Node.js', 'UI/UX', 'Облачна архитектура'],
      description: 'Изградих и внедрих официалната уеб платформа и продуктовия frontend на стартъп за управление на суверенен облак.',
    },
    'coding-kids': {
      date: 'Юни 2026 - Юли 2026',
      title: 'Преподавател по STEM и AI',
      organization: 'Coding Kids',
      summary: 'Учебна програма по AI и интерактивни Python занятия за деца на 6–12 години.',
      details: [
        'Създадох учебна програма по AI за начинаещи и обнових съществуващите Python занятия за деца на 6–12 години.',
        'Преподавах основи на програмирането чрез интерактивни визуални инструменти (Scratch, Turtle, Teachable Machine).',
        'Бях оценен като най-добре представилия се преподавател в лятната група въз основа на обратната връзка от учениците и процента завършени финални проекти.',
      ],
      skills: ['Python', 'Машинно обучение', 'Учебни програми', 'Преподаване'],
      description: 'Създадох учебна програма по AI за начинаещи и обнових съществуващите Python занятия за деца на 6–12 години.',
    },
    'technologica-2026': {
      date: 'Дек 2025 - Юни 2026',
      title: 'Стажант софтуерен инженер',
      organization: 'Technologica',
      focus: 'Backend разработка',
      summary: 'Backend услуги с ASP.NET и Java Spring Boot.',
      details: ['Разработвах backend услуги с ASP.NET и Java Spring Boot в рамките на обучението във VSCPI.'],
      skills: ['ASP.NET', 'Spring Boot'],
      description:
        'Разработвах backend услуги с ASP.NET и Java Spring Boot в рамките на обучението във VSCPI.',
    },
    'vectant': {
      date: 'Окт 2025 - Апр 2026',
      title: 'Съосновател',
      organization: 'Vectant (преди Synthi)',
      summary: 'AI инфраструктура и IDE среди за съвместна работа.',
      details: ['Ръководих разработката на мащабируема AI инфраструктура и IDE среди за съвместна работа.'],
      skills: ['AI инфраструктура', 'Съвместна разработка'],
      description:
        'Ръководих разработката на мащабируема AI инфраструктура и IDE среди за съвместна работа.',
    },
    'technologica-2025': {
      date: 'Дек 2024 - Юли 2025',
      title: 'Стажант софтуерен инженер',
      organization: 'Technologica',
      focus: 'Основи на C++',
      summary: 'Програмиране на ниско ниво с C++.',
      details: ['Изучавах програмиране на ниско ниво с C++ в рамките на обучението във VSCPI.'],
      skills: ['C++', 'Ниско ниво'],
      description:
        'Изучавах програмиране на ниско ниво с C++ в рамките на обучението във VSCPI.',
    },
    'vscpi': {
      date: 'Очаквано 2027',
      title: 'Професионална гимназия по компютърно програмиране и иновации (VSCPI)',
      organization: 'Бургас',
      summary: 'Разработка на софтуер, съвременни архитектури и full-stack инженерство.',
      details: ['Изучавам напреднала софтуерна разработка, съвременни архитектури и full-stack инженерство.'],
      skills: ['Разработка на софтуер', 'Архитектура', 'Full-stack'],
      description:
        'Изучавам напреднала софтуерна разработка, съвременни архитектури и full-stack инженерство.',
    },
    'kharkiv-lyceum': {
      date: 'Завършил май 2026',
      title: 'ХФМНЛ №27 (Харковска физико-математическа научна гимназия №27)',
      organization: 'Харков',
      summary: 'Напреднала математика, физика и аналитично решаване на задачи.',
      details: ['Изучавах напреднала математика и физика, развивайки аналитични умения и умения за решаване на сложни задачи.'],
      skills: ['Математика', 'Физика', 'Решаване на задачи'],
      description:
        'Изучавах напреднала математика и физика, развивайки аналитични умения и умения за решаване на сложни задачи.',
    },
  },
  de: {
    'atomity': {
      date: 'Juni 2026 - Sept 2026',
      title: 'Praktikant Fullstack-Engineering',
      organization: 'Atomity',
      summary: 'Webplattform und Produkt-Frontend für souveränes Cloud-Management.',
      details: [
        'Die offizielle Webplattform und das Produkt-Frontend eines Startups für souveränes Cloud-Management entwickelt und bereitgestellt.',
        'Modulare UI-Komponenten für Multi-Cloud-Kostenoptimierung und Compliance-Kennzahlen implementiert.',
        'Durchgängige Funktionen mit TypeScript und Node.js ausgeliefert, die die Kundengewinnung verbesserten und den Gründern halfen, erstes Investoreninteresse zu wecken.',
      ],
      skills: ['React', 'TypeScript', 'Node.js', 'UI/UX', 'Cloud-Architektur'],
      description: 'Die offizielle Webplattform und das Produkt-Frontend eines Startups für souveränes Cloud-Management entwickelt und bereitgestellt.',
    },
    'coding-kids': {
      date: 'Juni 2026 - Juli 2026',
      title: 'MINT- und KI-Dozent',
      organization: 'Coding Kids',
      summary: 'KI-Lehrplan und interaktiver Python-Unterricht für Kinder von 6–12 Jahren.',
      details: [
        'Einen einsteigerfreundlichen KI-Lehrplan entwickelt und bestehende Python-Kurse für Kinder von 6–12 Jahren überarbeitet.',
        'Grundlagen der Programmierung mit interaktiven visuellen Werkzeugen vermittelt (Scratch, Turtle, Teachable Machine).',
        'Auf Grundlage des Schülerfeedbacks und der Abschlussquote bei den finalen Projekten als bester Dozent der Sommergruppe bewertet.',
      ],
      skills: ['Python', 'Maschinelles Lernen', 'Lehrplanentwicklung', 'Unterricht'],
      description: 'Einen einsteigerfreundlichen KI-Lehrplan entwickelt und bestehende Python-Kurse für Kinder von 6–12 Jahren überarbeitet.',
    },
    'technologica-2026': {
      date: 'Dez 2025 - Juni 2026',
      title: 'Praktikant Softwareentwicklung',
      organization: 'Technologica',
      focus: 'Backend-Entwicklung',
      summary: 'Backend-Dienste mit ASP.NET und Java Spring Boot.',
      details: ['Backend-Dienste mit ASP.NET und Java Spring Boot im Rahmen der VSCPI-Ausbildung entwickelt.'],
      skills: ['ASP.NET', 'Spring Boot'],
      description:
        'Backend-Dienste mit ASP.NET und Java Spring Boot im Rahmen der VSCPI-Ausbildung entwickelt.',
    },
    'vectant': {
      date: 'Okt 2025 - Apr 2026',
      title: 'Mitgründer',
      organization: 'Vectant (ehemals Synthi)',
      summary: 'KI-Infrastruktur und kollaborative IDE-Umgebungen.',
      details: ['Entwicklung skalierbarer KI-Infrastruktur und kollaborativer IDE-Umgebungen geleitet.'],
      skills: ['KI-Infrastruktur', 'Kollaborative Werkzeuge'],
      description:
        'Entwicklung skalierbarer KI-Infrastruktur und kollaborativer IDE-Umgebungen geleitet.',
    },
    'technologica-2025': {
      date: 'Dez 2024 - Juli 2025',
      title: 'Praktikant Softwareentwicklung',
      organization: 'Technologica',
      focus: 'C++-Grundlagen',
      summary: 'Low-Level-Programmierung mit C++.',
      details: ['Low-Level-Programmierung mit C++ im Rahmen der VSCPI-Ausbildung erlernt.'],
      skills: ['C++', 'Low-Level-Programmierung'],
      description:
        'Low-Level-Programmierung mit C++ im Rahmen der VSCPI-Ausbildung erlernt.',
    },
    'vscpi': {
      date: 'Voraussichtlich 2027',
      title: 'Berufsschule für Computerprogrammierung und Innovation (VSCPI)',
      organization: 'Burgas',
      summary: 'Softwareentwicklung, moderne Architekturen und Full-Stack-Engineering.',
      details: ['Vertiefe Softwareentwicklung, moderne Architekturen und Full-Stack-Engineering.'],
      skills: ['Softwareentwicklung', 'Architektur', 'Full-Stack'],
      description:
        'Vertiefe Softwareentwicklung, moderne Architekturen und Full-Stack-Engineering.',
    },
    'kharkiv-lyceum': {
      date: 'Abschluss Mai 2026',
      title: 'Physik-Mathematik-Lyzeum Nr. 27 Charkiw',
      organization: 'Charkiw',
      summary: 'Vertiefte Mathematik, Physik und analytische Problemlösung.',
      details: ['Vertiefte Mathematik und Physik studiert und analytische Fähigkeiten zur Lösung komplexer Probleme entwickelt.'],
      skills: ['Mathematik', 'Physik', 'Problemlösung'],
      description:
        'Vertiefte Mathematik und Physik studiert und analytische Fähigkeiten zur Lösung komplexer Probleme entwickelt.',
    },
  },
  uk: {
    'atomity': {
      date: 'Черв 2026 - Вер 2026',
      title: 'Стажер full-stack інженер',
      organization: 'Atomity',
      summary: 'Вебплатформа та продуктовий frontend для керування суверенною хмарою.',
      details: [
        'Створив і розгорнув офіційну вебплатформу та продуктовий frontend стартапу з керування суверенною хмарою.',
        'Реалізував модульні UI-компоненти для процесів оптимізації витрат і показників відповідності в кількох хмарних середовищах.',
        'Випустив наскрізні функції з TypeScript і Node.js, які покращили конверсію потенційних клієнтів і допомогли засновникам залучити початковий інвестиційний інтерес.',
      ],
      skills: ['React', 'TypeScript', 'Node.js', 'UI/UX', 'Хмарна архітектура'],
      description: 'Створив і розгорнув офіційну вебплатформу та продуктовий frontend стартапу з керування суверенною хмарою.',
    },
    'coding-kids': {
      date: 'Черв 2026 - Лип 2026',
      title: 'Викладач STEM та AI',
      organization: 'Coding Kids',
      summary: 'Навчальна програма з AI та інтерактивні заняття з Python для дітей 6–12 років.',
      details: [
        'Розробив навчальну програму з AI для початківців та оновив наявні курси Python для дітей 6–12 років.',
        'Викладав основи програмування за допомогою інтерактивних візуальних інструментів (Scratch, Turtle, Teachable Machine).',
        'Визнаний найкращим викладачем літньої групи за відгуками учнів та часткою завершених фінальних проєктів.',
      ],
      skills: ['Python', 'Машинне навчання', 'Навчальні програми', 'Викладання'],
      description: 'Розробив навчальну програму з AI для початківців та оновив наявні курси Python для дітей 6–12 років.',
    },
    'technologica-2026': {
      date: 'Гру 2025 - Черв 2026',
      title: 'Стажер з розробки програмного забезпечення',
      organization: 'Technologica',
      focus: 'Backend-розробка',
      summary: 'Backend-сервіси з ASP.NET і Java Spring Boot.',
      details: ['Розробляв backend-сервіси з ASP.NET і Java Spring Boot у межах навчання у VSCPI.'],
      skills: ['ASP.NET', 'Spring Boot'],
      description:
        'Розробляв backend-сервіси з ASP.NET і Java Spring Boot у межах навчання у VSCPI.',
    },
    'vectant': {
      date: 'Жов 2025 - Кві 2026',
      title: 'Співзасновник',
      organization: 'Vectant (раніше Synthi)',
      summary: 'AI-інфраструктура та IDE-середовища для спільної роботи.',
      details: ['Керував розробкою масштабованої AI-інфраструктури та IDE-середовищ для спільної роботи.'],
      skills: ['AI-інфраструктура', 'Спільна розробка'],
      description:
        'Керував розробкою масштабованої AI-інфраструктури та IDE-середовищ для спільної роботи.',
    },
    'technologica-2025': {
      date: 'Гру 2024 - Лип 2025',
      title: 'Стажер з розробки програмного забезпечення',
      organization: 'Technologica',
      focus: 'Основи C++',
      summary: 'Низькорівневе програмування з C++.',
      details: ['Вивчав низькорівневе програмування з C++ у межах навчання у VSCPI.'],
      skills: ['C++', 'Низькорівневе програмування'],
      description:
        'Вивчав низькорівневе програмування з C++ у межах навчання у VSCPI.',
    },
    'vscpi': {
      date: 'Очікується 2027',
      title: 'Професійна гімназія з комп\'ютерного програмування та інновацій (VSCPI)',
      organization: 'Бургас',
      summary: 'Розробка ПЗ, сучасні архітектури та full-stack інженерія.',
      details: ['Вивчаю поглиблену розробку ПЗ, сучасні архітектури та full-stack інженерію.'],
      skills: ['Розробка ПЗ', 'Архітектура', 'Full-stack'],
      description:
        'Вивчаю поглиблену розробку ПЗ, сучасні архітектури та full-stack інженерію.',
    },
    'kharkiv-lyceum': {
      date: 'Випуск травень 2026',
      title: 'ХФМНЛ №27 (Харківський фізико-математичний науковий ліцей №27)',
      organization: 'Харків',
      summary: 'Поглиблена математика, фізика й аналітичне розв’язування задач.',
      details: ['Вивчав поглиблену математику та фізику, розвиваючи аналітичні навички й уміння розв’язувати складні задачі.'],
      skills: ['Математика', 'Фізика', 'Розв’язування задач'],
      description:
        'Вивчав поглиблену математику та фізику, розвиваючи аналітичні навички й уміння розв’язувати складні задачі.',
    },
  },
  ru: {
    'atomity': {
      date: 'Июн 2026 - Сен 2026',
      title: 'Стажёр full-stack инженер',
      organization: 'Atomity',
      summary: 'Веб-платформа и продуктовый frontend для управления суверенным облаком.',
      details: [
        'Создал и развернул официальную веб-платформу и продуктовый frontend стартапа по управлению суверенным облаком.',
        'Реализовал модульные UI-компоненты для процессов оптимизации затрат и показателей соответствия в нескольких облачных средах.',
        'Выпустил сквозные функции с TypeScript и Node.js, которые улучшили конверсию потенциальных клиентов и помогли основателям привлечь первоначальный инвестиционный интерес.',
      ],
      skills: ['React', 'TypeScript', 'Node.js', 'UI/UX', 'Облачная архитектура'],
      description: 'Создал и развернул официальную веб-платформу и продуктовый frontend стартапа по управлению суверенным облаком.',
    },
    'coding-kids': {
      date: 'Июн 2026 - Июл 2026',
      title: 'Преподаватель STEM и AI',
      organization: 'Coding Kids',
      summary: 'Учебная программа по AI и интерактивные занятия по Python для детей 6–12 лет.',
      details: [
        'Разработал учебную программу по AI для начинающих и обновил существующие курсы Python для детей 6–12 лет.',
        'Преподавал основы программирования с помощью интерактивных визуальных инструментов (Scratch, Turtle, Teachable Machine).',
        'Признан лучшим преподавателем летней группы по отзывам учеников и доле завершённых финальных проектов.',
      ],
      skills: ['Python', 'Машинное обучение', 'Учебные программы', 'Преподавание'],
      description: 'Разработал учебную программу по AI для начинающих и обновил существующие курсы Python для детей 6–12 лет.',
    },
    'technologica-2026': {
      date: 'Дек 2025 - Июн 2026',
      title: 'Стажёр по разработке ПО',
      organization: 'Technologica',
      focus: 'Backend-разработка',
      summary: 'Backend-сервисы с ASP.NET и Java Spring Boot.',
      details: ['Разрабатывал backend-сервисы с ASP.NET и Java Spring Boot в рамках обучения в VSCPI.'],
      skills: ['ASP.NET', 'Spring Boot'],
      description:
        'Разрабатывал backend-сервисы с ASP.NET и Java Spring Boot в рамках обучения в VSCPI.',
    },
    'vectant': {
      date: 'Окт 2025 - Апр 2026',
      title: 'Сооснователь',
      organization: 'Vectant (ранее Synthi)',
      summary: 'AI-инфраструктура и IDE-среды для совместной работы.',
      details: ['Руководил разработкой масштабируемой AI-инфраструктуры и IDE-сред для совместной работы.'],
      skills: ['AI-инфраструктура', 'Совместная разработка'],
      description:
        'Руководил разработкой масштабируемой AI-инфраструктуры и IDE-сред для совместной работы.',
    },
    'technologica-2025': {
      date: 'Дек 2024 - Июл 2025',
      title: 'Стажёр по разработке ПО',
      organization: 'Technologica',
      focus: 'Основы C++',
      summary: 'Низкоуровневое программирование с C++.',
      details: ['Изучал низкоуровневое программирование с C++ в рамках обучения в VSCPI.'],
      skills: ['C++', 'Низкоуровневое программирование'],
      description:
        'Изучал низкоуровневое программирование с C++ в рамках обучения в VSCPI.',
    },
    'vscpi': {
      date: 'Ожидается 2027',
      title: 'Профессиональная гимназия компьютерного программирования и инноваций (VSCPI)',
      organization: 'Бургас',
      summary: 'Разработка ПО, современные архитектуры и full-stack инженерия.',
      details: ['Изучаю углублённую разработку ПО, современные архитектуры и full-stack инженерию.'],
      skills: ['Разработка ПО', 'Архитектура', 'Full-stack'],
      description:
        'Изучаю углублённую разработку ПО, современные архитектуры и full-stack инженерию.',
    },
    'kharkiv-lyceum': {
      date: 'Выпуск май 2026',
      title: 'ХФМНЛ №27 (Харьковский физико-математический научный лицей №27)',
      organization: 'Харьков',
      summary: 'Углублённая математика, физика и аналитическое решение задач.',
      details: ['Изучал углублённую математику и физику, развивая аналитические навыки и умение решать сложные задачи.'],
      skills: ['Математика', 'Физика', 'Решение задач'],
      description:
        'Изучал углублённую математику и физику, развивая аналитические навыки и умение решать сложные задачи.',
    },
  },
};
