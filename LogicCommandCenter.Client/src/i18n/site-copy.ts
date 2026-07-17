import { extendedCopy, type ExtendedSiteCopy } from './sections';

export type SiteLocale = 'en' | 'bg' | 'de' | 'uk' | 'ru';

export const siteLocales: SiteLocale[] = ['en', 'bg', 'de', 'uk', 'ru'];

export const languageNames: Record<SiteLocale, string> = {
  en: 'English',
  bg: 'Bulgarian',
  de: 'German',
  uk: 'Ukrainian',
  ru: 'Russian',
};

type SiteCopy = {
  nav: {
    about: string;
    background: string;
    projects: string;
    achievements: string;
    contact: string;
    descriptions: {
      about: string;
      background: string;
      projects: string;
      achievements: string;
      contact: string;
    };
  };
  hero: {
    title: string;
    specializationPrefix: string;
    specializationSuffix: string;
    available: string;
    openTo: string;
    role: string;
    stack: string;
    responseTime: string;
    downloadCv: string;
    quickContact: string;
    scheduleMeeting: string;
    techStack: string;
    featuredWork: string;
    recentProjects: string;
    projectsSubtitle: string;
  };
  footer: {
    availability: string;
    responseTime: string;
    getInTouch: string;
    getInTouchSubtitle: string;
    quickContact: string;
    scheduleMeeting: string;
    downloadCv: string;
    connect: string;
    connectSubtitle: string;
    basedIn: string;
    timezone: string;
    rights: string;
  };
  controls: {
    open: string;
    collapse: string;
    theme: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    language: string;
    assistant: string;
  };
} & ExtendedSiteCopy;

const baseSiteCopy: Record<SiteLocale, Omit<SiteCopy, keyof ExtendedSiteCopy>> = {
  en: {
    nav: {
      about: 'About',
      background: 'Background',
      projects: 'Projects',
      achievements: 'Vault',
      contact: 'Contact',
      descriptions: {
        about: 'Intro, availability, and tech stack at a glance.',
        background: 'Work history, education, and career timeline.',
        projects: 'Featured builds, demos, and shipped products.',
        achievements: 'Competitions, certifications, and milestones.',
        contact: 'Reach out, leave feedback, or schedule a meeting.',
      },
    },
    hero: {
      title: "Hey, I'm Oleksandr",
      specializationPrefix: 'Creative software developer specializing in',
      specializationSuffix: 'building scalable AI-native infrastructure.',
      available: 'Available',
      openTo: 'Open to opportunities',
      role: 'Full-stack',
      stack: '.NET & React',
      responseTime: '< 24h reply',
      downloadCv: 'Download CV',
      quickContact: 'Quick Contact',
      scheduleMeeting: 'Schedule Meeting',
      techStack: 'Tech Stack',
      featuredWork: 'Featured Work',
      recentProjects: 'Recent Projects',
      projectsSubtitle: 'Building the future of collaborative development and AI-native infrastructure',
    },
    footer: {
      availability: 'Available for opportunities',
      responseTime: 'Responds within 24 hours',
      getInTouch: 'Get In Touch',
      getInTouchSubtitle: "Let's build something useful together",
      quickContact: 'Quick Contact',
      scheduleMeeting: 'Schedule Meeting',
      downloadCv: 'Download CV',
      connect: 'Connect',
      connectSubtitle: 'Find me on these platforms',
      basedIn: 'Based in Burgas, Bulgaria',
      timezone: 'UTC+2 (EET)',
      rights: 'All rights reserved.',
    },
    controls: {
      open: 'Open site controls',
      collapse: 'Collapse site controls',
      theme: 'Toggle theme',
      themeSystem: 'Use system theme',
      themeLight: 'Use light theme',
      themeDark: 'Use dark theme',
      language: 'Change language',
      assistant: 'Open AI chatbot',
    },
  },
  bg: {
    nav: {
      about: 'За мен',
      background: 'Опит',
      projects: 'Проекти',
      achievements: 'Постижения',
      contact: 'Контакт',
      descriptions: {
        about: 'Въведение, наличност и технологии на един поглед.',
        background: 'Трудов опит, образование и кариерен път.',
        projects: 'Избрани проекти, демота и реални продукти.',
        achievements: 'Състезания, сертификати и постижения.',
        contact: 'Свържи се, остави обратна връзка или запази среща.',
      },
    },
    hero: {
      title: 'Здравей, аз съм Олександр',
      specializationPrefix: 'Креативен софтуерен разработчик, специализиран в',
      specializationSuffix: 'и изграждане на мащабируема AI-native инфраструктура.',
      available: 'Свободен',
      openTo: 'Отворен за възможности',
      role: 'Full-stack',
      stack: '.NET и React',
      responseTime: '< 24 ч. отговор',
      downloadCv: 'Изтегли CV',
      quickContact: 'Бърз контакт',
      scheduleMeeting: 'Запази среща',
      techStack: 'Технологии',
      featuredWork: 'Избрани проекти',
      recentProjects: 'Последни проекти',
      projectsSubtitle: 'Изграждане на бъдещето на колаборативната разработка и AI-native инфраструктурата',
    },
    footer: {
      availability: 'Отворен за възможности',
      responseTime: 'Отговаря до 24 часа',
      getInTouch: 'Свържи се',
      getInTouchSubtitle: 'Нека изградим нещо полезно заедно',
      quickContact: 'Бърз контакт',
      scheduleMeeting: 'Запази среща',
      downloadCv: 'Изтегли CV',
      connect: 'Връзки',
      connectSubtitle: 'Намери ме в тези платформи',
      basedIn: 'Базиран в Бургас, България',
      timezone: 'UTC+2 (EET)',
      rights: 'Всички права запазени.',
    },
    controls: {
      open: 'Отвори контролите',
      collapse: 'Скрий контролите',
      theme: 'Смени темата',
      themeSystem: 'Системна тема',
      themeLight: 'Светла тема',
      themeDark: 'Тъмна тема',
      language: 'Смени езика',
      assistant: 'Отвори AI чатбота',
    },
  },
  de: {
    nav: {
      about: 'Profil',
      background: 'Werdegang',
      projects: 'Projekte',
      achievements: 'Auszeichnungen',
      contact: 'Kontakt',
      descriptions: {
        about: 'Intro, Verfügbarkeit und Tech-Stack auf einen Blick.',
        background: 'Berufserfahrung, Ausbildung und Karriereverlauf.',
        projects: 'Ausgewählte Projekte, Demos und ausgelieferte Produkte.',
        achievements: 'Wettbewerbe, Zertifikate und Meilensteine.',
        contact: 'Kontakt aufnehmen, Feedback hinterlassen oder Meeting planen.',
      },
    },
    hero: {
      title: 'Hallo, ich bin Oleksandr',
      specializationPrefix: 'Kreativer Softwareentwickler mit Fokus auf',
      specializationSuffix: 'und skalierbare AI-native Infrastruktur.',
      available: 'Verfügbar',
      openTo: 'Offen für Möglichkeiten',
      role: 'Full-stack',
      stack: '.NET & React',
      responseTime: '< 24h Antwort',
      downloadCv: 'CV herunterladen',
      quickContact: 'Schnellkontakt',
      scheduleMeeting: 'Meeting planen',
      techStack: 'Tech-Stack',
      featuredWork: 'Ausgewählte Arbeiten',
      recentProjects: 'Aktuelle Projekte',
      projectsSubtitle: 'Zukunftsfähige kollaborative Entwicklung und AI-native Infrastruktur',
    },
    footer: {
      availability: 'Offen für Möglichkeiten',
      responseTime: 'Antwortet innerhalb von 24 Stunden',
      getInTouch: 'Kontakt aufnehmen',
      getInTouchSubtitle: 'Lass uns gemeinsam etwas Nützliches bauen',
      quickContact: 'Schnellkontakt',
      scheduleMeeting: 'Meeting planen',
      downloadCv: 'CV herunterladen',
      connect: 'Vernetzen',
      connectSubtitle: 'Du findest mich auf diesen Plattformen',
      basedIn: 'Ansässig in Burgas, Bulgarien',
      timezone: 'UTC+2 (EET)',
      rights: 'Alle Rechte vorbehalten.',
    },
    controls: {
      open: 'Website-Steuerung öffnen',
      collapse: 'Website-Steuerung schließen',
      theme: 'Theme wechseln',
      themeSystem: 'System-Theme verwenden',
      themeLight: 'Helles Theme verwenden',
      themeDark: 'Dunkles Theme verwenden',
      language: 'Sprache wechseln',
      assistant: 'AI-Chatbot öffnen',
    },
  },
  uk: {
    nav: {
      about: 'Про мене',
      background: 'Досвід',
      projects: 'Проєкти',
      achievements: 'Досягнення',
      contact: 'Контакт',
      descriptions: {
        about: 'Вступ, доступність і технології одним поглядом.',
        background: 'Досвід роботи, освіта та карʼєрний шлях.',
        projects: 'Вибрані проєкти, демо та реальні продукти.',
        achievements: 'Змагання, сертифікати та досягнення.',
        contact: 'Звʼязатися, залишити відгук або запланувати зустріч.',
      },
    },
    hero: {
      title: 'Привіт, я Олександр',
      specializationPrefix: 'Креативний розробник, який спеціалізується на',
      specializationSuffix: 'і створює масштабовану AI-native інфраструктуру.',
      available: 'Доступний',
      openTo: 'Відкритий до можливостей',
      role: 'Full-stack',
      stack: '.NET і React',
      responseTime: '< 24 год відповідь',
      downloadCv: 'Завантажити CV',
      quickContact: 'Швидкий контакт',
      scheduleMeeting: 'Запланувати зустріч',
      techStack: 'Технології',
      featuredWork: 'Вибрані роботи',
      recentProjects: 'Останні проєкти',
      projectsSubtitle: 'Створення майбутнього колаборативної розробки та AI-native інфраструктури',
    },
    footer: {
      availability: 'Відкритий до можливостей',
      responseTime: 'Відповідає протягом 24 годин',
      getInTouch: 'Звʼязатися',
      getInTouchSubtitle: 'Побудуймо щось корисне разом',
      quickContact: 'Швидкий контакт',
      scheduleMeeting: 'Запланувати зустріч',
      downloadCv: 'Завантажити CV',
      connect: 'Соцмережі',
      connectSubtitle: 'Знайди мене на цих платформах',
      basedIn: 'Базується в Бургасі, Болгарія',
      timezone: 'UTC+2 (EET)',
      rights: 'Усі права захищено.',
    },
    controls: {
      open: 'Відкрити керування сайтом',
      collapse: 'Згорнути керування сайтом',
      theme: 'Змінити тему',
      themeSystem: 'Системна тема',
      themeLight: 'Світла тема',
      themeDark: 'Темна тема',
      language: 'Змінити мову',
      assistant: 'Відкрити AI-чатбот',
    },
  },
  ru: {
    nav: {
      about: 'Обо мне',
      background: 'Опыт',
      projects: 'Проекты',
      achievements: 'Достижения',
      contact: 'Контакт',
      descriptions: {
        about: 'Введение, доступность и стек технологий с первого взгляда.',
        background: 'Опыт работы, образование и карьерный путь.',
        projects: 'Избранные проекты, демо и реальные продукты.',
        achievements: 'Соревнования, сертификаты и достижения.',
        contact: 'Связаться, оставить отзыв или запланировать встречу.',
      },
    },
    hero: {
      title: 'Привет, я Олександр',
      specializationPrefix: 'Креативный разработчик, специализирующийся на',
      specializationSuffix: 'и создании масштабируемой AI-native инфраструктуры.',
      available: 'Доступен',
      openTo: 'Открыт к возможностям',
      role: 'Full-stack',
      stack: '.NET и React',
      responseTime: '< 24 ч. ответ',
      downloadCv: 'Скачать CV',
      quickContact: 'Быстрый контакт',
      scheduleMeeting: 'Запланировать встречу',
      techStack: 'Технологии',
      featuredWork: 'Избранные работы',
      recentProjects: 'Недавние проекты',
      projectsSubtitle: 'Создание будущего совместной разработки и AI-native инфраструктуры',
    },
    footer: {
      availability: 'Открыт к возможностям',
      responseTime: 'Отвечает в течение 24 часов',
      getInTouch: 'Связаться',
      getInTouchSubtitle: 'Давайте построим что-то полезное вместе',
      quickContact: 'Быстрый контакт',
      scheduleMeeting: 'Запланировать встречу',
      downloadCv: 'Скачать CV',
      connect: 'Связи',
      connectSubtitle: 'Найди меня на этих платформах',
      basedIn: 'Находится в Бургасе, Болгария',
      timezone: 'UTC+2 (EET)',
      rights: 'Все права защищены.',
    },
    controls: {
      open: 'Открыть управление сайтом',
      collapse: 'Свернуть управление сайтом',
      theme: 'Сменить тему',
      themeSystem: 'Системная тема',
      themeLight: 'Светлая тема',
      themeDark: 'Тёмная тема',
      language: 'Сменить язык',
      assistant: 'Открыть AI-чатбот',
    },
  },
};

export const siteCopy: Record<SiteLocale, SiteCopy> = siteLocales.reduce(
  (acc, locale) => {
    acc[locale] = { ...baseSiteCopy[locale], ...extendedCopy[locale] };
    return acc;
  },
  {} as Record<SiteLocale, SiteCopy>,
);

export function getSiteCopy(locale: SiteLocale): SiteCopy {
  return siteCopy[locale];
}

export function getCvHref(locale: SiteLocale): string {
  return `/cv.html?lang=${locale}`;
}

export const getNextLocale = (locale: SiteLocale) => {
  const currentIndex = siteLocales.indexOf(locale);
  return siteLocales[(currentIndex + 1) % siteLocales.length] ?? 'en';
};
