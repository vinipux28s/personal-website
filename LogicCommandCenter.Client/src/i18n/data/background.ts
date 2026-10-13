import type { SiteLocale } from '../site-copy';

export type BackgroundItem = {
  date: string;
  title: string;
  organization: string;
  description: string;
};

export type BackgroundCategory = 'work' | 'education';

const backgroundEntries = [
  { id: 'technologica-2026', category: 'work', sortDate: '2026-06' },
  { id: 'vectant', category: 'work', sortDate: '2026-04' },
  { id: 'technologica-2025', category: 'work', sortDate: '2025-07' },
  { id: 'vscpi', category: 'education', sortDate: '2027' },
  { id: 'kharkiv-lyceum', category: 'education', sortDate: '2026-05' },
] as const;

type BackgroundEntryId = (typeof backgroundEntries)[number]['id'];

export type BackgroundTimelineItem = BackgroundItem & {
  id: BackgroundEntryId;
  category: BackgroundCategory;
  sortDate: string;
};

// YYYY or YYYY-MM keys use the stated end/completion date, not translated labels.
export function getBackgroundTimelineItems(locale: SiteLocale): BackgroundTimelineItem[] {
  return backgroundEntries
    .map((entry) => ({ ...entry, ...backgroundData[locale][entry.id] }))
    .sort((a, b) => b.sortDate.localeCompare(a.sortDate) || a.id.localeCompare(b.id));
}

// Shared identities keep translations aligned and presentation independent.
export function getBackgroundItems(locale: SiteLocale): {
  experience: BackgroundItem[];
  education: BackgroundItem[];
} {
  const items = (category: BackgroundCategory) => backgroundEntries
    .filter((entry) => entry.category === category)
    .map((entry) => backgroundData[locale][entry.id]);
  return { experience: items('work'), education: items('education') };
}

const backgroundData: Record<SiteLocale, Record<BackgroundEntryId, BackgroundItem>> = {
  en: {
    'technologica-2026': {
        date: 'Dec 2025 - June 2026',
        title: 'Software Engineering Intern',
        organization: 'Technologica',
        description:
          'Part of the VSCPI educational course. Built backend services utilizing ASP.NET and Java Spring Boot.',
    },
    'vectant': {
        date: 'Oct 2025 - Apr 2026',
        title: 'Co-founder',
        organization: 'Vectant (formerly Synthi)',
        description:
          'Spearheaded the development of scalable AI-native infrastructure and collaborative IDE environments.',
    },
    'technologica-2025': {
        date: 'Dec 2024 - July 2025',
        title: 'Software Engineering Intern',
        organization: 'Technologica',
        description:
          'Part of the VSCPI educational course. Gained foundational low-level programming experience working with C++.',
    },
    'vscpi': {
        date: 'Expected 2027',
        title: 'Vocational School of Computer Programming and Innovation (VSCPI)',
        organization: 'Burgas',
        description:
          'Honing advanced software development, modern architectures, and full-stack engineering.',
    },
    'kharkiv-lyceum': {
        date: 'Graduated May 2026',
        title: 'Kharkiv Physics and Mathematics Lyceum No. 27',
        organization: 'Kharkiv',
        description:
          'Developed a rigorous foundation in advanced mathematics and physics, building the analytical and complex problem-solving skills required for high-level software architecture.',
    },
  },
  bg: {
    'technologica-2026': {
        date: 'Дек 2025 - Юни 2026',
        title: 'Стажант софтуерен инженер',
        organization: 'Technologica',
        description:
          'Част от образователния курс на VSCPI. Разработвах backend услуги с ASP.NET и Java Spring Boot.',
    },
    'vectant': {
        date: 'Окт 2025 - Апр 2026',
        title: 'Съосновател',
        organization: 'Vectant (преди Synthi)',
        description:
          'Ръководих разработката на мащабируема AI-native инфраструктура и среда за съвместна IDE разработка.',
    },
    'technologica-2025': {
        date: 'Дек 2024 - Юли 2025',
        title: 'Стажант софтуерен инженер',
        organization: 'Technologica',
        description:
          'Част от образователния курс на VSCPI. Придобих фундаментален опит в ниско ниво програмиране с C++.',
    },
    'vscpi': {
        date: 'Очаквано 2027',
        title: 'Професионална гимназия по компютърно програмиране и иновации (VSCPI)',
        organization: 'Burgas',
        description:
          'Задълбочавам напреднала софтуерна разработка, съвременни архитектури и full-stack инженерство.',
    },
    'kharkiv-lyceum': {
        date: 'Завършил май 2026',
        title: 'ХФМНЛ №27 (Харковска физико-математическа научна гимназия №27)',
        organization: 'Kharkiv',
        description:
          'Изградих солидна основа в напреднала математика и физика, развивайки аналитични умения и способност за решаване на сложни задачи, необходими за високо ниво софтуерна архитектура.',
    },
  },
  de: {
    'technologica-2026': {
        date: 'Dez 2025 - Juni 2026',
        title: 'Praktikant Softwareentwicklung',
        organization: 'Technologica',
        description:
          'Teil des VSCPI-Ausbildungskurses. Entwicklung von Backend-Diensten mit ASP.NET und Java Spring Boot.',
    },
    'vectant': {
        date: 'Okt 2025 - Apr 2026',
        title: 'Mitgründer',
        organization: 'Vectant (ehemals Synthi)',
        description:
          'Leitung der Entwicklung skalierbarer KI-nativer Infrastruktur und kollaborativer IDE-Umgebungen.',
    },
    'technologica-2025': {
        date: 'Dez 2024 - Juli 2025',
        title: 'Praktikant Softwareentwicklung',
        organization: 'Technologica',
        description:
          'Teil des VSCPI-Ausbildungskurses. Grundlagen der Low-Level-Programmierung mit C++ erworben.',
    },
    'vscpi': {
        date: 'Voraussichtlich 2027',
        title: 'Berufsschule für Computerprogrammierung und Innovation (VSCPI)',
        organization: 'Burgas',
        description:
          'Vertiefung in fortgeschrittene Softwareentwicklung, moderne Architekturen und Full-Stack-Engineering.',
    },
    'kharkiv-lyceum': {
        date: 'Abschluss Mai 2026',
        title: 'Physik-Mathematik-Lyzeum Nr. 27 Charkiw',
        organization: 'Kharkiv',
        description:
          'Fundament in höherer Mathematik und Physik aufgebaut sowie analytische und komplexe Problemlösungsfähigkeiten für Softwarearchitektur auf hohem Niveau entwickelt.',
    },
  },
  uk: {
    'technologica-2026': {
        date: 'Гру 2025 - Черв 2026',
        title: 'Стажер з розробки програмного забезпечення',
        organization: 'Technologica',
        description:
          'Участь у навчальному курсі VSCPI. Розробляв backend-сервіси з використанням ASP.NET та Java Spring Boot.',
    },
    'vectant': {
        date: 'Жов 2025 - Кві 2026',
        title: 'Співзасновник',
        organization: 'Vectant (раніше Synthi)',
        description:
          'Керував розробкою масштабованої AI-native інфраструктури та середовищ для спільної IDE-розробки.',
    },
    'technologica-2025': {
        date: 'Гру 2024 - Лип 2025',
        title: 'Стажер з розробки програмного забезпечення',
        organization: 'Technologica',
        description:
          'Участь у навчальному курсі VSCPI. Отримав фундаментальний досвід низькорівневого програмування на C++.',
    },
    'vscpi': {
        date: 'Очікується 2027',
        title: 'Професійна гімназія з комп\'ютерного програмування та інновацій (VSCPI)',
        organization: 'Burgas',
        description:
          'Поглиблюю знання з просунутої розробки ПЗ, сучасних архітектур і full-stack інженерії.',
    },
    'kharkiv-lyceum': {
        date: 'Випуск травень 2026',
        title: 'ХФМНЛ №27 (Харківський фізико-математичний науковий ліцей №27)',
        organization: 'Kharkiv',
        description:
          'Сформував міцну основу з просунутої математики та фізики, розвиваючи аналітичні навички та вміння вирішувати складні задачі, необхідні для високорівневої програмної архітектури.',
    },
  },
  ru: {
    'technologica-2026': {
        date: 'Дек 2025 - Июн 2026',
        title: 'Стажёр по разработке ПО',
        organization: 'Technologica',
        description:
          'Участие в образовательном курсе VSCPI. Разрабатывал backend-сервисы с использованием ASP.NET и Java Spring Boot.',
    },
    'vectant': {
        date: 'Окт 2025 - Апр 2026',
        title: 'Сооснователь',
        organization: 'Vectant (ранее Synthi)',
        description:
          'Руководил разработкой масштабируемой AI-native инфраструктуры и сред для совместной IDE-разработки.',
    },
    'technologica-2025': {
        date: 'Дек 2024 - Июл 2025',
        title: 'Стажёр по разработке ПО',
        organization: 'Technologica',
        description:
          'Участие в образовательном курсе VSCPI. Получил фундаментальный опыт низкоуровневого программирования на C++.',
    },
    'vscpi': {
        date: 'Ожидается 2027',
        title: 'Профессиональная гимназия компьютерного программирования и инноваций (VSCPI)',
        organization: 'Burgas',
        description:
          'Углубляю знания в продвинутой разработке ПО, современных архитектурах и full-stack инженерии.',
    },
    'kharkiv-lyceum': {
        date: 'Выпуск май 2026',
        title: 'ХФМНЛ №27 (Харьковский физико-математический научный лицей №27)',
        organization: 'Kharkiv',
        description:
          'Сформировал прочную основу в продвинутой математике и физике, развивая аналитические навыки и умение решать сложные задачи, необходимые для высокоуровневой программной архитектуры.',
    },
  },
};
