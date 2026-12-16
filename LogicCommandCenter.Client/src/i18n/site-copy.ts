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

export type SiteCopy = {
  nav: {
    about: string;
    background: string;
    projects: string;
    achievements: string;
    contact: string;
  };
  hero: {
    available: string;
    openTo: string;
    responseTime: string;
    role: string;
    bio: string;
    pronunciation: string;
    downloadCv: string;
    viewWork: string;
    highlights: string;
    cloudIntern: string;
    backendIntern: string;
    award: string;
    copyEmail: string;
    copied: string;
    source: string;
    caseStudy: string;
    guest: string;
    feedDemo: string;
    companySite: string;
    watch: string;
    former: string;
    company: string;
    moreCode: string;
    awards: string;
    moreAwards: string;
    lessAwards: string;
    contactIntro: string;
    quickContact: string;
    scheduleMeeting: string;
    techStack: string;
    featuredWork: string;
  };
  footer: {
    getInTouch: string;
    quickContact: string;
    scheduleMeeting: string;
  };
  controls: {
    open: string;
    theme: string;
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
      achievements: 'Awards',
      contact: 'Contact',
    },
    hero: {
      role: "Full-stack & systems engineer",
      bio: "I build .NET and React apps that work offline and sync in real time. I interned at Atomity and Technologica and co-founded Vectant.",
      pronunciation: "Listen to my name",
      downloadCv: "Resume (PDF)",
      viewWork: "View experience",
      highlights: "Career highlights",
      cloudIntern: "Cloud dashboards",
      backendIntern: ".NET and C++ internships",
      award: "2nd place, international",
      copyEmail: "Copy email address",
      copied: "Email copied",
      source: "Architecture & source",
      caseStudy: "Case study",
      guest: "Try workspace",
      feedDemo: "Try feed demo",
      companySite: "Current company site",
      watch: "Watch demo",
      former: "Former co-founder",
      company: "I’m a former co-founder of Vectant. The current team manages vectant.dev and keeps the source code private.",
      moreCode: "More on GitLab",
      awards: "Awards & credentials",
      moreAwards: "View all awards",
      lessAwards: "Show highlights",
      contactIntro: "I’m open to remote roles worldwide and on-site or hybrid work in Burgas.",
      available: 'Available',
      openTo: 'Open to opportunities',
      responseTime: '< 24h reply',
      quickContact: 'Quick Contact',
      scheduleMeeting: 'Schedule Meeting',
      techStack: 'Tech Stack',
      featuredWork: 'Featured projects',
    },
    footer: {
      getInTouch: 'Get In Touch',
      quickContact: 'Quick Contact',
      scheduleMeeting: 'Schedule Meeting',
    },
    controls: {
      open: 'Site controls',
      theme: 'Toggle theme',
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
    },
    hero: {
      role: "Full-stack и системен инженер",
      bio: "Създавам приложения с .NET и React, които работят офлайн и се синхронизират в реално време. Бях стажант в Atomity и Technologica и съосновател на Vectant.",
      pronunciation: "Чуй как се произнася името ми",
      downloadCv: "CV (PDF)",
      viewWork: "Виж опита ми",
      highlights: "Професионален опит",
      cloudIntern: "Облачни табла",
      backendIntern: "Стажове по .NET и C++",
      award: "2-ро място в света",
      copyEmail: "Копирай имейла",
      copied: "Имейлът е копиран",
      source: "Архитектура и код",
      caseStudy: "Подробно описание",
      guest: "Пробвай приложението",
      feedDemo: "Демо на емисията",
      companySite: "Сайт на компанията",
      watch: "Гледай демо",
      former: "Бивш съосновател",
      company: "Бях съосновател на Vectant. Екипът управлява vectant.dev и кодът е частен.",
      moreCode: "Още в GitLab",
      awards: "Награди и сертификати",
      moreAwards: "Всички награди",
      lessAwards: "Само избраните",
      contactIntro: "Търся дистанционна работа навсякъде или присъствена и хибридна работа в Бургас.",
      available: 'Свободен',
      openTo: 'Отворен за възможности',
      responseTime: '< 24 ч. отговор',
      quickContact: 'Бърз контакт',
      scheduleMeeting: 'Запази среща',
      techStack: 'Технологии',
      featuredWork: 'Избрани проекти',
    },
    footer: {
      getInTouch: 'Свържи се',
      quickContact: 'Бърз контакт',
      scheduleMeeting: 'Запази среща',
    },
    controls: {
      open: 'Контроли на сайта',
      theme: 'Смени темата',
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
    },
    hero: {
      role: "Full-Stack- und Systementwickler",
      bio: "Ich entwickle mit .NET und React Apps, die offline funktionieren und sich in Echtzeit synchronisieren. Ich habe Praktika bei Atomity und Technologica absolviert und Vectant mitgegründet.",
      pronunciation: "Aussprache meines Namens anhören",
      downloadCv: "Lebenslauf (PDF)",
      viewWork: "Berufserfahrung",
      highlights: "Stationen und Erfolge",
      cloudIntern: "Cloud-Dashboards",
      backendIntern: "Praktika in .NET und C++",
      award: "2. Platz international",
      copyEmail: "E-Mail-Adresse kopieren",
      copied: "E-Mail-Adresse kopiert",
      source: "Architektur & Quellcode",
      caseStudy: "Fallstudie",
      guest: "Workspace testen",
      feedDemo: "Feed-Demo",
      companySite: "Heutige Firmenwebsite",
      watch: "Demo ansehen",
      former: "Ehemaliger Mitgründer",
      company: "Ich war Mitgründer von Vectant. Das Team betreibt vectant.dev und der Quellcode ist nicht öffentlich.",
      moreCode: "Mehr auf GitLab",
      awards: "Auszeichnungen & Zertifikate",
      moreAwards: "Alle Auszeichnungen",
      lessAwards: "Auswahl anzeigen",
      contactIntro: "Ich bin offen für Remote-Stellen weltweit und für hybride Arbeit oder Stellen vor Ort in Burgas.",
      available: 'Verfügbar',
      openTo: 'Offen für Möglichkeiten',
      responseTime: '< 24h Antwort',
      quickContact: 'Schnellkontakt',
      scheduleMeeting: 'Meeting planen',
      techStack: 'Tech-Stack',
      featuredWork: 'Ausgewählte Arbeiten',
    },
    footer: {
      getInTouch: 'Kontakt aufnehmen',
      quickContact: 'Schnellkontakt',
      scheduleMeeting: 'Meeting planen',
    },
    controls: {
      open: 'Website-Steuerung',
      theme: 'Theme wechseln',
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
    },
    hero: {
      role: "Full-stack та системний інженер",
      bio: "Створюю застосунки на .NET і React, які працюють офлайн і синхронізуються в реальному часі. Стажувався в Atomity та Technologica і був співзасновником Vectant.",
      pronunciation: "Послухати, як звучить моє ім’я",
      downloadCv: "Резюме (PDF)",
      viewWork: "Досвід роботи",
      highlights: "Основні здобутки",
      cloudIntern: "Хмарні панелі",
      backendIntern: "Стажування з .NET і C++",
      award: "2-ге місце у світі",
      copyEmail: "Скопіювати адресу",
      copied: "Адресу скопійовано",
      source: "Архітектура та код",
      caseStudy: "Огляд проєкту",
      guest: "Спробувати",
      feedDemo: "Демо стрічки",
      companySite: "Сайт компанії",
      watch: "Переглянути демо",
      former: "Колишній співзасновник",
      company: "Я був співзасновником Vectant. Сайт vectant.dev належить команді, код закритий.",
      moreCode: "Більше на GitLab",
      awards: "Нагороди та сертифікати",
      moreAwards: "Усі нагороди",
      lessAwards: "Лише вибрані",
      contactIntro: "Відкритий до віддаленої роботи у світі та гібридної або офісної роботи в Бургасі.",
      available: 'Доступний',
      openTo: 'Відкритий до можливостей',
      responseTime: '< 24 год відповідь',
      quickContact: 'Швидкий контакт',
      scheduleMeeting: 'Запланувати зустріч',
      techStack: 'Технології',
      featuredWork: 'Вибрані роботи',
    },
    footer: {
      getInTouch: 'Звʼязатися',
      quickContact: 'Швидкий контакт',
      scheduleMeeting: 'Запланувати зустріч',
    },
    controls: {
      open: 'Керування сайтом',
      theme: 'Змінити тему',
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
    },
    hero: {
      role: "Full-stack и системный инженер",
      bio: "Создаю приложения на .NET и React, которые работают офлайн и синхронизируются в реальном времени. Стажировался в Atomity и Technologica и был сооснователем Vectant.",
      pronunciation: "Послушать, как звучит моё имя",
      downloadCv: "Резюме (PDF)",
      viewWork: "Опыт работы",
      highlights: "Ключевые достижения",
      cloudIntern: "Облачные панели",
      backendIntern: "Стажировки по .NET и C++",
      award: "2-е место в мире",
      copyEmail: "Скопировать адрес",
      copied: "Адрес скопирован",
      source: "Архитектура и код",
      caseStudy: "Разбор проекта",
      guest: "Открыть редактор",
      feedDemo: "Демо ленты",
      companySite: "Сайт компании",
      watch: "Смотреть демо",
      former: "Бывший сооснователь",
      company: "Я был сооснователем Vectant. Сайтом vectant.dev управляет команда, код закрыт.",
      moreCode: "Другие проекты на GitLab",
      awards: "Награды и сертификаты",
      moreAwards: "Все награды",
      lessAwards: "Только избранные",
      contactIntro: "Открыт к удалённой работе по всему миру и к гибридной или офисной работе в Бургасе.",
      available: 'Доступен',
      openTo: 'Открыт к возможностям',
      responseTime: '< 24 ч. ответ',
      quickContact: 'Быстрый контакт',
      scheduleMeeting: 'Запланировать встречу',
      techStack: 'Технологии',
      featuredWork: 'Избранные работы',
    },
    footer: {
      getInTouch: 'Связаться',
      quickContact: 'Быстрый контакт',
      scheduleMeeting: 'Запланировать встречу',
    },
    controls: {
      open: 'Управление сайтом',
      theme: 'Сменить тему',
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
  return locale === 'en' ? '/cv.pdf' : `/cv-${locale}.pdf`;
}

export const getNextLocale = (locale: SiteLocale) => {
  const currentIndex = siteLocales.indexOf(locale);
  return siteLocales[(currentIndex + 1) % siteLocales.length] ?? 'en';
};
