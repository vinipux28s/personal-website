import type { SiteLocale } from './site-copy';

export type ExtendedSiteCopy = {
  auth: {
    signInTitle: string;
    signUpTitle: string;
    signInSubtitle: string;
    signUpSubtitle: string;
    continueWithGitHub: string;
    continueWithGoogle: string;
    switchToSignUp: string;
    switchToSignIn: string;
    privacyNote: string;
  };
  background: {
    filtersLabel: string;
    title: string;
    experienceBadge: string;
    educationTitle: string;
  };
  projects: {
    previous: string;
    next: string;
    showProject: string;
    about: string;
    features: string;
    techStack: string;
    liveDemo: string;
    viewSource: string;
  };
  vault: {
    firstPlace: string;
    secondPlace: string;
    spotlights: Array<{ title: string; description: string }>;
    viewDetails: string;
    searchPlaceholder: string;
    all: string;
    empty: string;
    columnCategory: string;
    context: string;
    notes: string;
    tags: string;
    open: string;
  };
  contact: {
    getInTouch: string;
    chooseMethod: string;
    quickTitle: string;
    fullName: string;
    email: string;
    subject: string;
    message: string;
    namePlaceholder: string;
    emailPlaceholder: string;
    subjectPlaceholder: string;
    messagePlaceholder: string;
    cancel: string;
    send: string;
    sending: string;
    successTitle: string;
    successBody: string;
    errorTitle: string;
    rateLimited: string;
    responseTime: string;
    copy: string;
    open: string;
    emailDesc: string;
    linkedinDesc: string;
    githubDesc: string;
    telegramDesc: string;
  };
  map: {
    city: string;
    country: string;
    localTime: string;
    explore: string;
    close: string;
  };
  assistant: {
    welcome: string;
    thinking: string;
    streaming: string;
    error: string;
    ready: string;
    mascotReact: string;
    unavailable: string;
    emptyResponse: string;
    browseBlog: string;
    readArticle: string;
    placeholder: string;
    open: string;
    close: string;
    send: string;
    reset: string;
    attach: string;
    dropFiles: string;
    removeAttachment: string;
    attachmentInvalid: string;
    attachmentLimit: string;
  };
  showcase: {
    about: string;
    details: string;
    tags: string;
    open: string;
    viewSource: string;
    liveDemo: string;
    clickToZoom: string;
    openPdf: string;
    mediaPreview: string;
    closePreview: string;
  };
  toasts: {
    languageUpdated: string;
    languageDescription: string;
    darkMode: string;
    lightMode: string;
  };
  aria: {
    sectionNavigation: string;
  };
};

export const extendedCopy: Record<SiteLocale, ExtendedSiteCopy> = {
  en: {
    auth: {
      signInTitle: 'Welcome back',
      signUpTitle: 'Create your account',
      signInSubtitle: 'Sign in to comment, react, and join the discussion.',
      signUpSubtitle: 'One click and you are in — no passwords, no forms.',
      continueWithGitHub: 'Continue with GitHub',
      continueWithGoogle: 'Continue with Google',
      switchToSignUp: 'New here? Create an account',
      switchToSignIn: 'Already have an account? Sign in',
      privacyNote: 'Only your name, email and avatar are stored.',
    },
    background: {
      filtersLabel: 'Filter background entries',
      title: 'Experience & Education',
      experienceBadge: 'Work',
      educationTitle: 'Education',
    },
    projects: {
      previous: 'Previous item', next: 'Next item', showProject: 'Show project',
      about: 'About',
      features: 'Features',
      techStack: 'Tech Stack',
      liveDemo: 'Live Demo',
      viewSource: 'View Source',
    },
    vault: {
      firstPlace: '1st place',
      secondPlace: '2nd place',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Amateurs category · Algorithms, data structures, and problem solving under time pressure.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead, team Hades · 20 teams and 150+ participants.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · 202/210 overall, with 210/210 in Reading and Use of English.' },
      ],
      viewDetails: 'View details',
      searchPlaceholder: 'Search titles, tags, years, or notes...',
      all: 'All',
      empty: 'No achievements found for the current filters.',
      columnCategory: 'Category',
      context: 'Context',
      notes: 'Notes',
      tags: 'Tags',
      open: 'Open',
    },
    contact: {
      getInTouch: 'Get in Touch',
      chooseMethod: 'Choose your preferred way to connect',
      quickTitle: 'Quick Contact',
      fullName: 'Full Name',
      email: 'Email Address',
      subject: 'Subject',
      message: 'Message',
      namePlaceholder: 'John Doe',
      emailPlaceholder: 'john@example.com',
      subjectPlaceholder: 'Project collaboration opportunity',
      messagePlaceholder: 'Tell me about your project...',
      cancel: 'Cancel',
      send: 'Send Message',
      sending: 'Sending...',
      successTitle: 'Message Sent!',
      successBody: "Thank you for reaching out. I'll get back to you within 24 hours.",
      errorTitle: 'This message couldn’t be sent. Please email me directly at',
      rateLimited: 'Please try again later or email me at',
      responseTime: 'Response time: Usually within 24 hours',
      copy: 'Copy',
      open: 'Open',
      emailDesc: 'Best for detailed inquiries',
      linkedinDesc: 'Professional networking',
      githubDesc: 'Check out my code',
      telegramDesc: 'Quick messages',
    },
    map: { city: 'Burgas', country: 'Bulgaria', localTime: 'Local time', explore: 'Explore map', close: 'Close map' },
    assistant: {
      welcome: "Hi, I'm Vini jr. Ask me about Oleksandr's skills, projects, work history, or blog articles.",
      thinking: 'Thinking',
      streaming: 'Streaming',
      error: 'Issue detected',
      ready: 'Ready',
      mascotReact: 'Play with Vini jr.',
      unavailable: 'The assistant is unavailable right now. Please try again shortly.',
      emptyResponse: 'I could not generate a response. Please try again.',
      placeholder: 'Ask about Oleksandr...',
      open: 'Open Vini jr. assistant',
      close: 'Close Vini jr. assistant',
      send: 'Send message to Vini jr.',
      reset: 'Reset conversation',
      attach: 'Attach, paste, or drop files',
      dropFiles: 'Drop files to attach',
      removeAttachment: 'Remove {name}',
      attachmentInvalid: 'Use .txt or .md up to 100 KB, selectable-text PDFs, or JPEG, PNG, and WebP images. PDFs and images must total 14 MB or less.',
      attachmentLimit: 'Attach no more than three files.',
      browseBlog: 'Browse blog',
      readArticle: 'Read {title}',
    },
    showcase: {
      about: 'About',
      details: 'Details',
      tags: 'Tags',
      open: 'Open',
      viewSource: 'View Source',
      liveDemo: 'Live Demo',
      clickToZoom: 'Click to zoom',
      openPdf: 'Open PDF',
      mediaPreview: 'Media preview',
      closePreview: 'Close image preview',
    },
    toasts: {
      languageUpdated: 'Language preference updated',
      languageDescription: 'Website layout locale set to {language}.',
      darkMode: 'Dark mode engaged',
      lightMode: 'Light mode engaged',
    },
    aria: { sectionNavigation: 'Section navigation' },
  },
  bg: {
    auth: {
      signInTitle: 'Добре дошъл отново',
      signUpTitle: 'Създай акаунт',
      signInSubtitle: 'Влез, за да коментираш, реагираш и участваш в дискусията.',
      signUpSubtitle: 'Едно кликване и си вътре — без пароли и формуляри.',
      continueWithGitHub: 'Продължи с GitHub',
      continueWithGoogle: 'Продължи с Google',
      switchToSignUp: 'Нов си тук? Създай акаунт',
      switchToSignIn: 'Вече имаш акаунт? Влез',
      privacyNote: 'Съхраняваме само име, имейл и аватар.',
    },
    background: {
      filtersLabel: 'Филтриране на опита и образованието',
      title: 'Опит и образование',
      experienceBadge: 'Работа',
      educationTitle: 'Образование',
    },
    projects: {
      previous: 'Предишен файл', next: 'Следващ файл', showProject: 'Показване на проект',
      about: 'За проекта',
      features: 'Функции',
      techStack: 'Технологии',
      liveDemo: 'Демо на живо',
      viewSource: 'Виж кода',
    },
    vault: {
      firstPlace: '1-во място',
      secondPlace: '2-ро място',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Категория Amateurs · Алгоритми, структури от данни и решаване на задачи под времеви натиск.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead на отбор Hades · 20 отбора и над 150 участници.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · Общ резултат 202/210, с 210/210 по Reading и Use of English.' },
      ],
      viewDetails: 'Виж подробности',
      searchPlaceholder: 'Търси заглавия, тагове, години или бележки...',
      all: 'Всички',
      empty: 'Няма постижения за текущите филтри.',
      columnCategory: 'Категория',
      context: 'Контекст',
      notes: 'Бележки',
      tags: 'Тагове',
      open: 'Отвори',
    },
    contact: {
      getInTouch: 'Свържи се',
      chooseMethod: 'Избери предпочитан начин за контакт',
      quickTitle: 'Бърз контакт',
      fullName: 'Пълно име',
      email: 'Имейл адрес',
      subject: 'Тема',
      message: 'Съобщение',
      namePlaceholder: 'Иван Иванов',
      emailPlaceholder: 'ivan@example.com',
      subjectPlaceholder: 'Възможност за съвместен проект',
      messagePlaceholder: 'Разкажи ми за проекта си...',
      cancel: 'Отказ',
      send: 'Изпрати съобщение',
      sending: 'Изпращане...',
      successTitle: 'Съобщението е изпратено!',
      successBody: 'Благодаря, че се свърза. Ще отговоря в рамките на 24 часа.',
      errorTitle: 'Съобщението не беше изпратено. Пиши ми на',
      rateLimited: 'Опитай по-късно или ми пиши на',
      responseTime: 'Време за отговор: обикновено до 24 часа',
      copy: 'Копирай',
      open: 'Отвори',
      emailDesc: 'Най-добре за подробни запитвания',
      linkedinDesc: 'Професионална мрежа',
      githubDesc: 'Разгледай кода ми',
      telegramDesc: 'Бързи съобщения',
    },
    map: { city: 'Бургас', country: 'България', localTime: 'Местно време', explore: 'Карта', close: 'Затвори' },
    assistant: {
      welcome: 'Здравей, аз съм Vini jr. Питай ме за уменията, проектите, опита или статиите на Олександр.',
      thinking: 'Мисля',
      streaming: 'Пиша',
      error: 'Открит проблем',
      ready: 'Готов',
      mascotReact: 'Поиграй с Vini jr.',
      unavailable: 'Асистентът не е наличен в момента. Опитай отново скоро.',
      emptyResponse: 'Не успях да генерирам отговор. Опитай отново.',
      placeholder: 'Питай за Олександр...',
      open: 'Отвори асистента Vini jr.',
      close: 'Затвори асистента Vini jr.',
      send: 'Изпрати съобщение до Vini jr.',
      reset: 'Нулирай разговора',
      attach: 'Прикачи, постави или пусни файл',
      dropFiles: 'Пусни файловете тук, за да ги прикачиш',
      removeAttachment: 'Премахни {name}',
      attachmentInvalid: 'Използвай .txt или .md до 100 KB, PDF с избираем текст или JPEG, PNG и WebP изображения. PDF файловете и изображенията трябва да са общо до 14 MB.',
      attachmentLimit: 'Прикачи най-много три файла.',
      browseBlog: 'Разгледай блога',
      readArticle: 'Прочети {title}',
    },
    showcase: {
      about: 'За проекта',
      details: 'Детайли',
      tags: 'Тагове',
      open: 'Отвори',
      viewSource: 'Виж кода',
      liveDemo: 'Демо на живо',
      clickToZoom: 'Кликни за увеличение',
      openPdf: 'Отвори PDF',
      mediaPreview: 'Преглед на медия',
      closePreview: 'Затвори прегледа',
    },
    toasts: {
      languageUpdated: 'Езикът е обновен',
      languageDescription: 'Езикът на сайта е зададен на {language}.',
      darkMode: 'Тъмният режим е активиран',
      lightMode: 'Светлият режим е активиран',
    },
    aria: { sectionNavigation: 'Навигация по секции' },
  },
  de: {
    auth: {
      signInTitle: 'Willkommen zurück',
      signUpTitle: 'Konto erstellen',
      signInSubtitle: 'Melde dich an, um zu kommentieren, zu reagieren und mitzudiskutieren.',
      signUpSubtitle: 'Ein Klick und du bist drin — keine Passwörter, keine Formulare.',
      continueWithGitHub: 'Mit GitHub fortfahren',
      continueWithGoogle: 'Mit Google fortfahren',
      switchToSignUp: 'Neu hier? Konto erstellen',
      switchToSignIn: 'Schon ein Konto? Anmelden',
      privacyNote: 'Es werden nur Name, E-Mail und Avatar gespeichert.',
    },
    background: {
      filtersLabel: 'Werdegang filtern',
      title: 'Erfahrung & Ausbildung',
      experienceBadge: 'Arbeit',
      educationTitle: 'Ausbildung',
    },
    projects: {
      previous: 'Zurück', next: 'Weiter', showProject: 'Projekt anzeigen',
      about: 'Über',
      features: 'Funktionen',
      techStack: 'Tech-Stack',
      liveDemo: 'Live-Demo',
      viewSource: 'Quellcode',
    },
    vault: {
      firstPlace: '1. Platz',
      secondPlace: '2. Platz',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Kategorie Amateurs · Algorithmen, Datenstrukturen und Problemlösung unter Zeitdruck.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead von Team Hades · 20 Teams und über 150 Teilnehmende.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · 202/210 insgesamt, mit 210/210 in Reading und Use of English.' },
      ],
      viewDetails: 'Details ansehen',
      searchPlaceholder: 'Titel, Tags, Jahre oder Notizen suchen...',
      all: 'Alle',
      empty: 'Keine Erfolge für die aktuellen Filter gefunden.',
      columnCategory: 'Kategorie',
      context: 'Kontext',
      notes: 'Notizen',
      tags: 'Tags',
      open: 'Öffnen',
    },
    contact: {
      getInTouch: 'Kontakt aufnehmen',
      chooseMethod: 'Bevorzugte Kontaktmethode wählen',
      quickTitle: 'Schnellkontakt',
      fullName: 'Vollständiger Name',
      email: 'E-Mail-Adresse',
      subject: 'Betreff',
      message: 'Nachricht',
      namePlaceholder: 'Max Mustermann',
      emailPlaceholder: 'max@example.com',
      subjectPlaceholder: 'Projektzusammenarbeit',
      messagePlaceholder: 'Erzähl mir von deinem Projekt...',
      cancel: 'Abbrechen',
      send: 'Nachricht senden',
      sending: 'Wird gesendet...',
      successTitle: 'Nachricht gesendet!',
      successBody: 'Danke für deine Nachricht. Ich melde mich innerhalb von 24 Stunden.',
      errorTitle: 'Die Nachricht konnte nicht gesendet werden. Schreib mir bitte an',
      rateLimited: 'Versuche es später erneut oder schreib mir an',
      responseTime: 'Antwortzeit: normalerweise innerhalb von 24 Stunden',
      copy: 'Kopieren',
      open: 'Öffnen',
      emailDesc: 'Am besten für ausführliche Anfragen',
      linkedinDesc: 'Professionelles Networking',
      githubDesc: 'Meinen Code ansehen',
      telegramDesc: 'Kurze Nachrichten',
    },
    map: { city: 'Burgas', country: 'Bulgarien', localTime: 'Ortszeit', explore: 'Karte öffnen', close: 'Schließen' },
    assistant: {
      welcome: 'Hallo, ich bin Vini jr. Frag mich nach Oleksandrs Skills, Projekten, Werdegang oder Blogartikeln.',
      thinking: 'Denkt nach',
      streaming: 'Schreibt',
      error: 'Problem erkannt',
      ready: 'Bereit',
      mascotReact: 'Mit Vini jr. spielen',
      unavailable: 'Der Assistent ist gerade nicht verfügbar. Bitte später erneut versuchen.',
      emptyResponse: 'Ich konnte keine Antwort generieren. Bitte erneut versuchen.',
      placeholder: 'Frag nach Oleksandr...',
      open: 'Vini jr. Assistent öffnen',
      close: 'Vini jr. Assistent schließen',
      send: 'Nachricht an Vini jr. senden',
      reset: 'Unterhaltung zurücksetzen',
      attach: 'Dateien anhängen, einfügen oder ablegen',
      dropFiles: 'Dateien hier ablegen, um sie anzuhängen',
      removeAttachment: '{name} entfernen',
      attachmentInvalid: 'Nutze .txt oder .md bis 100 KB, PDFs mit auswählbarem Text oder JPEG-, PNG- und WebP-Bilder. PDFs und Bilder dürfen zusammen höchstens 14 MB groß sein.',
      attachmentLimit: 'Hänge höchstens drei Dateien an.',
      browseBlog: 'Blog ansehen',
      readArticle: '{title} lesen',
    },
    showcase: {
      about: 'Über',
      details: 'Details',
      tags: 'Tags',
      open: 'Öffnen',
      viewSource: 'Quellcode',
      liveDemo: 'Live-Demo',
      clickToZoom: 'Zum Vergrößern klicken',
      openPdf: 'PDF öffnen',
      mediaPreview: 'Medienvorschau',
      closePreview: 'Vorschau schließen',
    },
    toasts: {
      languageUpdated: 'Sprache aktualisiert',
      languageDescription: 'Website-Sprache auf {language} gesetzt.',
      darkMode: 'Dunkelmodus aktiviert',
      lightMode: 'Hellmodus aktiviert',
    },
    aria: { sectionNavigation: 'Abschnittsnavigation' },
  },
  uk: {
    auth: {
      signInTitle: 'З поверненням',
      signUpTitle: 'Створи акаунт',
      signInSubtitle: 'Увійди, щоб коментувати, реагувати та долучатися до обговорення.',
      signUpSubtitle: 'Один клік — і ти всередині, без паролів і форм.',
      continueWithGitHub: 'Продовжити з GitHub',
      continueWithGoogle: 'Продовжити з Google',
      switchToSignUp: 'Вперше тут? Створи акаунт',
      switchToSignIn: 'Вже є акаунт? Увійти',
      privacyNote: 'Зберігаються лише ім’я, email та аватар.',
    },
    background: {
      filtersLabel: 'Фільтрувати досвід та освіту',
      title: 'Досвід і освіта',
      experienceBadge: 'Робота',
      educationTitle: 'Освіта',
    },
    projects: {
      previous: 'Попередній файл', next: 'Наступний файл', showProject: 'Показати проєкт',
      about: 'Про проєкт',
      features: 'Функції',
      techStack: 'Технології',
      liveDemo: 'Живе демо',
      viewSource: 'Переглянути код',
    },
    vault: {
      firstPlace: '1-ше місце',
      secondPlace: '2-ге місце',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Категорія Amateurs · Алгоритми, структури даних і розв’язання задач в умовах обмеженого часу.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead команди Hades · 20 команд і понад 150 учасників.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · Загальний результат 202/210, з 210/210 за Reading та Use of English.' },
      ],
      viewDetails: 'Переглянути подробиці',
      searchPlaceholder: 'Шукати заголовки, теги, роки або нотатки...',
      all: 'Усі',
      empty: 'Немає досягнень для поточних фільтрів.',
      columnCategory: 'Категорія',
      context: 'Контекст',
      notes: 'Нотатки',
      tags: 'Теги',
      open: 'Відкрити',
    },
    contact: {
      getInTouch: 'Звʼязатися',
      chooseMethod: 'Обери зручний спосіб контакту',
      quickTitle: 'Швидкий контакт',
      fullName: "Повне ім'я",
      email: 'Email-адреса',
      subject: 'Тема',
      message: 'Повідомлення',
      namePlaceholder: 'Іван Петренко',
      emailPlaceholder: 'ivan@example.com',
      subjectPlaceholder: 'Можливість співпраці над проєктом',
      messagePlaceholder: 'Розкажи про свій проєкт...',
      cancel: 'Скасувати',
      send: 'Надіслати повідомлення',
      sending: 'Надсилання...',
      successTitle: 'Повідомлення надіслано!',
      successBody: 'Дякую за звернення. Відповім протягом 24 годин.',
      errorTitle: 'Не вдалося надіслати повідомлення. Напиши мені на',
      rateLimited: 'Спробуй пізніше або напиши мені на',
      responseTime: 'Час відповіді: зазвичай протягом 24 годин',
      copy: 'Копіювати',
      open: 'Відкрити',
      emailDesc: 'Найкраще для детальних запитів',
      linkedinDesc: 'Професійна мережа',
      githubDesc: 'Переглянути мій код',
      telegramDesc: 'Швидкі повідомлення',
    },
    map: { city: 'Бургас', country: 'Болгарія', localTime: 'Місцевий час', explore: 'Карта', close: 'Закрити' },
    assistant: {
      welcome: 'Привіт, я Vini jr. Запитай мене про навички, проєкти, досвід чи статті Олександра.',
      thinking: 'Думаю',
      streaming: 'Пишу',
      error: 'Виявлено проблему',
      ready: 'Готовий',
      mascotReact: 'Пограти з Vini jr.',
      unavailable: 'Асистент зараз недоступний. Спробуй пізніше.',
      emptyResponse: 'Не вдалося згенерувати відповідь. Спробуй ще раз.',
      placeholder: 'Запитай про Олександра...',
      open: 'Відкрити асистента Vini jr.',
      close: 'Закрити асистента Vini jr.',
      send: 'Надіслати повідомлення Vini jr.',
      reset: 'Скинути розмову',
      attach: 'Прикріпити, вставити або перетягнути файл',
      dropFiles: 'Перетягни файли сюди, щоб прикріпити',
      removeAttachment: 'Видалити {name}',
      attachmentInvalid: 'Використовуй .txt або .md до 100 КБ, PDF із виділюваним текстом або зображення JPEG, PNG і WebP. PDF і зображення мають бути загальним розміром до 14 МБ.',
      attachmentLimit: 'Прикріпи не більше трьох файлів.',
      browseBlog: 'Переглянути блог',
      readArticle: 'Прочитати {title}',
    },
    showcase: {
      about: 'Про проєкт',
      details: 'Деталі',
      tags: 'Теги',
      open: 'Відкрити',
      viewSource: 'Переглянути код',
      liveDemo: 'Живе демо',
      clickToZoom: 'Натисни для збільшення',
      openPdf: 'Відкрити PDF',
      mediaPreview: 'Перегляд медіа',
      closePreview: 'Закрити перегляд',
    },
    toasts: {
      languageUpdated: 'Мову оновлено',
      languageDescription: 'Мову сайту встановлено на {language}.',
      darkMode: 'Темний режим увімкнено',
      lightMode: 'Світлий режим увімкнено',
    },
    aria: { sectionNavigation: 'Навігація по секціях' },
  },
  ru: {
    auth: {
      signInTitle: 'С возвращением',
      signUpTitle: 'Создай аккаунт',
      signInSubtitle: 'Войди, чтобы комментировать, реагировать и участвовать в обсуждении.',
      signUpSubtitle: 'Один клик — и ты внутри, без паролей и форм.',
      continueWithGitHub: 'Продолжить с GitHub',
      continueWithGoogle: 'Продолжить с Google',
      switchToSignUp: 'Впервые здесь? Создай аккаунт',
      switchToSignIn: 'Уже есть аккаунт? Войти',
      privacyNote: 'Храним только имя, email и аватар.',
    },
    background: {
      filtersLabel: 'Фильтровать опыт и образование',
      title: 'Опыт и образование',
      experienceBadge: 'Работа',
      educationTitle: 'Образование',
    },
    projects: {
      previous: 'Предыдущий файл', next: 'Следующий файл', showProject: 'Показать проект',
      about: 'О проекте',
      features: 'Функции',
      techStack: 'Технологии',
      liveDemo: 'Живое демо',
      viewSource: 'Исходный код',
    },
    vault: {
      firstPlace: '1-е место',
      secondPlace: '2-е место',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Категория Amateurs · Алгоритмы, структуры данных и решение задач в условиях ограниченного времени.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead команды Hades · 20 команд и более 150 участников.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · Общий результат 202/210, с 210/210 за Reading и Use of English.' },
      ],
      viewDetails: 'Посмотреть подробности',
      searchPlaceholder: 'Искать заголовки, теги, годы или заметки...',
      all: 'Все',
      empty: 'Нет достижений для текущих фильтров.',
      columnCategory: 'Категория',
      context: 'Контекст',
      notes: 'Заметки',
      tags: 'Теги',
      open: 'Открыть',
    },
    contact: {
      getInTouch: 'Связаться',
      chooseMethod: 'Выбери удобный способ связи',
      quickTitle: 'Быстрый контакт',
      fullName: 'Полное имя',
      email: 'Email-адрес',
      subject: 'Тема',
      message: 'Сообщение',
      namePlaceholder: 'Иван Иванов',
      emailPlaceholder: 'ivan@example.com',
      subjectPlaceholder: 'Возможность совместного проекта',
      messagePlaceholder: 'Расскажи о своём проекте...',
      cancel: 'Отмена',
      send: 'Отправить сообщение',
      sending: 'Отправка...',
      successTitle: 'Сообщение отправлено!',
      successBody: 'Спасибо за обращение. Отвечу в течение 24 часов.',
      errorTitle: 'Не удалось отправить сообщение. Напиши мне на',
      rateLimited: 'Попробуй позже или напиши мне на',
      responseTime: 'Время ответа: обычно в течение 24 часов',
      copy: 'Копировать',
      open: 'Открыть',
      emailDesc: 'Лучше для подробных запросов',
      linkedinDesc: 'Профессиональная сеть',
      githubDesc: 'Посмотреть мой код',
      telegramDesc: 'Быстрые сообщения',
    },
    map: { city: 'Бургас', country: 'Болгария', localTime: 'Местное время', explore: 'Карта', close: 'Закрыть' },
    assistant: {
      welcome: 'Привет, я Vini jr. Спроси меня о навыках, проектах, опыте или статьях Oleksandr.',
      thinking: 'Думаю',
      streaming: 'Пишу',
      error: 'Обнаружена проблема',
      ready: 'Готов',
      mascotReact: 'Поиграть с Vini jr.',
      unavailable: 'Ассистент сейчас недоступен. Попробуй позже.',
      emptyResponse: 'Не удалось сгенерировать ответ. Попробуй снова.',
      placeholder: 'Спроси об Oleksandr...',
      open: 'Открыть ассистента Vini jr.',
      close: 'Закрыть ассистента Vini jr.',
      send: 'Отправить сообщение Vini jr.',
      reset: 'Сбросить разговор',
      attach: 'Прикрепить, вставить или перетащить файл',
      dropFiles: 'Перетащите файлы сюда, чтобы прикрепить',
      removeAttachment: 'Удалить {name}',
      attachmentInvalid: 'Используй .txt или .md до 100 КБ, PDF с выделяемым текстом или изображения JPEG, PNG и WebP. PDF и изображения должны занимать не более 14 МБ.',
      attachmentLimit: 'Прикрепи не более трёх файлов.',
      browseBlog: 'Открыть блог',
      readArticle: 'Прочитать {title}',
    },
    showcase: {
      about: 'О проекте',
      details: 'Детали',
      tags: 'Теги',
      open: 'Открыть',
      viewSource: 'Исходный код',
      liveDemo: 'Живое демо',
      clickToZoom: 'Нажми для увеличения',
      openPdf: 'Открыть PDF',
      mediaPreview: 'Просмотр медиа',
      closePreview: 'Закрыть просмотр',
    },
    toasts: {
      languageUpdated: 'Язык обновлён',
      languageDescription: 'Язык сайта установлен на {language}.',
      darkMode: 'Тёмный режим включён',
      lightMode: 'Светлый режим включён',
    },
    aria: { sectionNavigation: 'Навигация по разделам' },
  },
};
