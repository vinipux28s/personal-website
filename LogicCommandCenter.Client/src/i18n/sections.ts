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
    educationShort: string;
    trajectory: string;
    skillsLabel: string;
    showDetails: string;
    hideDetails: string;
    allFilter: string;
    filtersLabel: string;
    timelineSubtitle: string;
    scrollHint: string;
    empty: string;
    badge: string;
    title: string;
    experienceTitle: string;
    experienceSubtitle: string;
    experienceBadge: string;
    educationTitle: string;
    educationSubtitle: string;
    educationBadge: string;
  };
  projects: {
    galleryLabel: string;
    previous: string;
    next: string;
    showProject: string;
    pauseAutoscroll: string;
    resumeAutoscroll: string;
    autoscrollOn: string;
    autoscrollOff: string;
    moreFeatures: string;
    about: string;
    features: string;
    techStack: string;
    liveDemo: string;
    viewSource: string;
  };
  vault: {
    topHighlights: string;
    firstPlace: string;
    secondPlace: string;
    competition: string;
    certification: string;
    spotlights: Array<{ title: string; description: string }>;
    hackathon: string;
    viewDetails: string;
    expandArchive: string;
    collapseArchive: string;
    archiveCounts: string;
    total: string;
    clearSearch: string;
    sortedByPrestige: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    featured: string;
    all: string;
    items: string;
    empty: string;
    columnAchievement: string;
    columnCategory: string;
    columnScope: string;
    columnYear: string;
    context: string;
    notes: string;
    tags: string;
    open: string;
    bundle: string;
  };
  feedback: {
    title: string;
    subtitle: string;
    description: string;
    signIn: string;
    signedInAs: string;
    signOut: string;
    newIssue: string;
    createIssue: string;
    draft: string;
    submitIssue: string;
    submitting: string;
    cancel: string;
    searchPlaceholder: string;
    filterPlaceholder: string;
    noResults: string;
    clearSearch: string;
    titleLabel: string;
    bodyPlaceholder: string;
    markdownSupported: string;
    publishing: string;
    assignees: string;
    labels: string;
    projects: string;
    noAssignee: string;
    noneYet: string;
    openDefault: string;
    markOpen: string;
    markClosed: string;
    openCount: string;
    closedCount: string;
    selected: string;
    selectAll: string;
    author: string;
    label: string;
    assignee: string;
    sort: string;
    filterByAuthor: string;
    filterByLabel: string;
    filterByProject: string;
    filterByAssignee: string;
    filterAuthors: string;
    filterLabels: string;
    filterProjects: string;
    filterPeople: string;
    noAuthorsFound: string;
    noLabelsFound: string;
    noProjectsFound: string;
    noAssigneesFound: string;
    noResultsHint: string;
    loadingMore: string;
    selectAllMatching: string;
    sortNewest: string;
    sortOldest: string;
    sortMostCommented: string;
    sortRecentlyUpdated: string;
    replyToIssue: string;
    submitReply: string;
    edit: string;
    linkedCount: string;
    noOne: string;
    createIssueHint: string;
    clearAssignees: string;
    selectAllIssues: string;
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
  };
  carousel: {
    prefix: string;
    values: string[];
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
  systemStatus: {
    liveStatus: string;
    commandCenter: string;
    subtitle: string;
    syncing: string;
    refresh: string;
    close: string;
    development: string;
    productivity: string;
    gym: string;
    shareFeedback: string;
    contribute: string;
    gotThoughts: string;
    statusLive: string;
    statusOffline: string;
    noContributions: string;
    githubUnavailable: string;
    noTasks: string;
    notionMigrationBadge: string;
    notionMigrationTitle: string;
    notionMigrationBody: string;
    notionMigrationCta: string;
    noPrs: string;
    contributions: string;
    noData: string;
    synced: string;
    commits2w: string;
    streak: string;
    best: string;
    last3Weeks: string;
    buildHealth: string;
    recentActivity: string;
    activeProjects: string;
    dailyVelocity: string;
    tasksPerDay: string;
    done: string;
    taskCompletion: string;
    recovery: string;
    total: string;
    avg: string;
    recentPrs: string;
    emptyContributions: string;
    refreshData: string;
    printCv: string;
  };
  toasts: {
    metricsOpened: string;
    metricsDescription: string;
    languageUpdated: string;
    languageDescription: string;
    darkMode: string;
    lightMode: string;
  };
  social: {
    github: string;
    linkedin: string;
    email: string;
  };
  aria: {
    sectionNavigation: string;
  };
  rateLimit: {
    wait: string;
    dailyLimit: string;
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
      educationShort: 'Edu',
      trajectory: 'Trajectory',
      skillsLabel: 'Skills and technologies',
      showDetails: 'Show details',
      hideDetails: 'Hide details',
      allFilter: 'All',
      filtersLabel: 'Filter background entries',
      timelineSubtitle: 'Work and education, most recent first.',
      scrollHint: 'Scroll to follow the timeline',
      empty: 'No entries in this category yet.',
      badge: 'Background',
      title: 'Experience & Education',
      experienceTitle: 'Experience',
      experienceSubtitle: 'Product engineering, backend systems, and startup building.',
      experienceBadge: 'Work',
      educationTitle: 'Education',
      educationSubtitle: 'Formal training and analytical foundations.',
      educationBadge: 'Study',
    },
    projects: {
      autoscrollOn: 'Autoscroll On',
      galleryLabel: 'Project gallery', previous: 'Previous project', next: 'Next project', showProject: 'Show project', pauseAutoscroll: 'Pause automatic project scrolling', resumeAutoscroll: 'Resume automatic project scrolling',
      autoscrollOff: 'Autoscroll Off',
      moreFeatures: 'more',
      about: 'About',
      features: 'Features',
      techStack: 'Tech Stack',
      liveDemo: 'Live Demo',
      viewSource: 'View Source',
    },
    vault: {
      topHighlights: 'Top highlights',
      firstPlace: '1st place',
      secondPlace: '2nd place',
      competition: 'Competition',
      certification: 'Certification',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Amateurs category · Algorithms, data structures, and problem solving under time pressure.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead, team Hades · 20 teams and 150+ participants.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · 202/210 overall, with 210/210 in Reading and Use of English.' },
      ],
      hackathon: 'Hackathon',
      viewDetails: 'View details',
      expandArchive: 'Expand full archive',
      collapseArchive: 'Collapse archive',
      archiveCounts: '{featured} featured / {total} total',
      total: 'Total',
      clearSearch: 'Clear search',
      sortedByPrestige: 'Ranked results first · scope, placement, year',
      title: 'Achievement Ledger',
      subtitle: 'Featured results and archive rows from competitions, certifications, and academic milestones.',
      searchPlaceholder: 'Search titles, tags, years, or notes...',
      featured: 'Featured',
      all: 'All',
      items: 'items',
      empty: 'No achievements found for the current filters.',
      columnAchievement: 'Achievement',
      columnCategory: 'Category',
      columnScope: 'Scope',
      columnYear: 'Year',
      context: 'Context',
      notes: 'Notes',
      tags: 'Tags',
      open: 'Open',
      bundle: 'bundle',
    },
    feedback: {
      title: 'Feedback',
      subtitle: 'Issues & Discussion',
      description: 'Found a bug? Have a suggestion? Open an issue and let me know.',
      signIn: 'Sign in',
      signedInAs: 'Signed in as',
      signOut: 'Sign out',
      newIssue: 'New issue',
      createIssue: 'Create New Issue',
      draft: 'Draft',
      submitIssue: 'Submit new issue',
      submitting: 'Submitting...',
      cancel: 'Cancel',
      searchPlaceholder: 'is:issue label:bug',
      filterPlaceholder: 'Filter authors/labels/projects/users/people',
      noResults: 'No results matched your search.',
      clearSearch: 'Clear current search',
      titleLabel: 'Title',
      bodyPlaceholder: 'Describe the issue...',
      markdownSupported: 'Styling with Markdown is supported',
      publishing: 'Publishing',
      assignees: 'Assignees',
      labels: 'Labels',
      projects: 'Projects',
      noAssignee: 'No one assigned',
      noneYet: 'None yet',
      openDefault: 'New issues are created as open by default. Add labels, projects, and an assignee before publishing.',
      markOpen: 'Mark as Open',
      markClosed: 'Mark as Closed',
      openCount: 'Open',
      closedCount: 'Closed',
      selected: 'selected',
      selectAll: 'Select all',
      author: 'Author',
      label: 'Label',
      assignee: 'Assignee',
      sort: 'Sort',
      filterByAuthor: 'Filter by author',
      filterByLabel: 'Filter by label',
      filterByProject: 'Filter by project',
      filterByAssignee: "Filter by who's assigned",
      filterAuthors: 'Filter authors',
      filterLabels: 'Filter labels',
      filterProjects: 'Filter projects',
      filterPeople: 'Filter people',
      noAuthorsFound: 'No authors found',
      noLabelsFound: 'No labels found',
      noProjectsFound: 'No projects found',
      noAssigneesFound: 'No assignees found',
      noResultsHint: 'You could search for a broad term or remove filters to broaden your search.',
      loadingMore: 'Loading more issues...',
      selectAllMatching: 'Select all {count} issues matching filters',
      sortNewest: 'Newest',
      sortOldest: 'Oldest',
      sortMostCommented: 'Most commented',
      sortRecentlyUpdated: 'Recently updated',
      replyToIssue: 'Reply to Issue',
      submitReply: 'Submit reply',
      edit: 'Edit',
      linkedCount: '{count} linked',
      noOne: 'No one - assign yourself',
      createIssueHint: 'Use the same workflow as the issue detail view: write clearly, attach metadata, and publish when ready.',
      clearAssignees: 'Clear assignees',
      selectAllIssues: 'Select all issues',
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
      errorTitle: 'Oops!',
      responseTime: 'Response time: Usually within 24 hours',
      copy: 'Copy',
      open: 'Open',
      emailDesc: 'Best for detailed inquiries',
      linkedinDesc: 'Professional networking',
      githubDesc: 'Check out my code',
      telegramDesc: 'Quick messages',
    },
    map: { city: 'Burgas', country: 'Bulgaria', localTime: 'Local time' },
    carousel: {
      prefix: 'Engineering with',
      values: ['precision', 'passion', 'creativity', 'excellence', 'innovation', 'dedication', 'vision', 'purpose'],
    },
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
    systemStatus: {
      liveStatus: 'Live Status',
      commandCenter: 'Command Center',
      subtitle: 'Real-time life metrics',
      syncing: 'Syncing...',
      refresh: 'Refresh all data',
      close: 'Close',
      development: 'Development',
      productivity: 'Productivity',
      gym: 'Gym & Recovery',
      shareFeedback: 'Share Feedback',
      contribute: 'Contribute',
      gotThoughts: 'Got thoughts?',
      statusLive: 'status: live',
      statusOffline: 'status: offline',
      noContributions: 'No contribution data yet. Sync GitHub to populate this view.',
      githubUnavailable: 'GitHub data not available right now.',
      noTasks: 'No tasks synced yet.',
      notionMigrationBadge: 'Notion → Motion',
      notionMigrationTitle: 'Migrating from Notion to Motion',
      notionMigrationBody: 'Productivity metrics are paused while I migrate my task workflow from Notion to Motion, my local-first CRDT workspace.',
      notionMigrationCta: 'Open Motion project card',
      noPrs: 'No PRs yet... the iron awaits its champion!',
      contributions: 'contributions',
      noData: 'No data',
      synced: 'Synced {time}',
      commits2w: 'Commits (2w)',
      streak: 'Streak',
      best: 'Best: {days}d',
      last3Weeks: 'Last 3 Weeks',
      buildHealth: 'Build Health',
      recentActivity: 'Recent Activity',
      activeProjects: 'Active Projects',
      dailyVelocity: 'Daily Velocity',
      tasksPerDay: 'tasks/day',
      done: 'Done',
      taskCompletion: 'Task Completion',
      recovery: 'Recovery',
      total: 'Total',
      avg: 'Avg',
      recentPrs: 'Recent PRs',
      emptyContributions: 'No contribution data yet. Time to write some code!',
      refreshData: 'Refresh data',
      printCv: 'Print / Save PDF',
    },
    toasts: {
      metricsOpened: 'Live metrics opened',
      metricsDescription: 'Showing GitHub/GitLab, Notion, and Hevy-backed activity streams.',
      languageUpdated: 'Language preference updated',
      languageDescription: 'Website layout locale set to {language}.',
      darkMode: 'Dark mode engaged',
      lightMode: 'Light mode engaged',
    },
    social: { github: 'GitHub', linkedin: 'LinkedIn', email: 'Email' },
    aria: { sectionNavigation: 'Section navigation' },
    rateLimit: {
      wait: 'Please wait {minutes} minutes before submitting again.',
      dailyLimit: 'Daily limit reached. Please try again tomorrow or contact me directly.',
    },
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
      educationShort: 'Образ.',
      trajectory: 'Път',
      skillsLabel: 'Умения и технологии',
      showDetails: 'Показване на подробности',
      hideDetails: 'Скриване на подробности',
      allFilter: 'Всички',
      filtersLabel: 'Филтриране на опита и образованието',
      timelineSubtitle: 'Работа и образование, от най-новите към най-старите.',
      scrollHint: 'Превъртете, за да проследите пътя',
      empty: 'Все още няма записи в тази категория.',
      badge: 'Опит',
      title: 'Опит и образование',
      experienceTitle: 'Опит',
      experienceSubtitle: 'Продуктова разработка, backend системи и стартиращи проекти.',
      experienceBadge: 'Работа',
      educationTitle: 'Образование',
      educationSubtitle: 'Формално обучение и аналитични основи.',
      educationBadge: 'Учение',
    },
    projects: {
      autoscrollOn: 'Авто-скрол включен',
      galleryLabel: 'Галерия с проекти', previous: 'Предишен проект', next: 'Следващ проект', showProject: 'Показване на проект', pauseAutoscroll: 'Пауза на автоматичното превъртане', resumeAutoscroll: 'Възобновяване на автоматичното превъртане',
      autoscrollOff: 'Авто-скрол изключен',
      moreFeatures: 'още',
      about: 'За проекта',
      features: 'Функции',
      techStack: 'Технологии',
      liveDemo: 'Демо на живо',
      viewSource: 'Виж кода',
    },
    vault: {
      topHighlights: 'Водещи постижения',
      firstPlace: '1-во място',
      secondPlace: '2-ро място',
      competition: 'Състезание',
      certification: 'Сертификат',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Категория Amateurs · Алгоритми, структури от данни и решаване на задачи под времеви натиск.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead на отбор Hades · 20 отбора и над 150 участници.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · Общ резултат 202/210, с 210/210 по Reading и Use of English.' },
      ],
      hackathon: 'Хакатон',
      viewDetails: 'Виж подробности',
      expandArchive: 'Разгъни целия архив',
      collapseArchive: 'Свий архива',
      archiveCounts: '{featured} избрани / {total} общо',
      total: 'Общо',
      clearSearch: 'Изчисти търсенето',
      sortedByPrestige: 'Първо класиранията · обхват, място, година',
      title: 'Регистър на постижения',
      subtitle: 'Избрани резултати и архивни записи от състезания, сертификати и академични етапи.',
      searchPlaceholder: 'Търси заглавия, тагове, години или бележки...',
      featured: 'Избрани',
      all: 'Всички',
      items: 'записа',
      empty: 'Няма постижения за текущите филтри.',
      columnAchievement: 'Постижение',
      columnCategory: 'Категория',
      columnScope: 'Обхват',
      columnYear: 'Година',
      context: 'Контекст',
      notes: 'Бележки',
      tags: 'Тагове',
      open: 'Отвори',
      bundle: 'пакет',
    },
    feedback: {
      title: 'Обратна връзка',
      subtitle: 'Issues и дискусия',
      description: 'Намери бъг? Имаш предложение? Отвори issue и ми кажи.',
      signIn: 'Вход',
      signedInAs: 'Влязъл като',
      signOut: 'Изход',
      newIssue: 'Нов issue',
      createIssue: 'Създай нов issue',
      draft: 'Чернова',
      submitIssue: 'Публикувай issue',
      submitting: 'Изпращане...',
      cancel: 'Отказ',
      searchPlaceholder: 'is:issue label:bug',
      filterPlaceholder: 'Филтрирай автори/етикети/проекти/хора',
      noResults: 'Няма резултати за търсенето.',
      clearSearch: 'Изчисти търсенето',
      titleLabel: 'Заглавие',
      bodyPlaceholder: 'Опиши проблема...',
      markdownSupported: 'Поддържа се Markdown форматиране',
      publishing: 'Публикуване',
      assignees: 'Отговорници',
      labels: 'Етикети',
      projects: 'Проекти',
      noAssignee: 'Няма отговорник',
      noneYet: 'Все още няма',
      openDefault: 'Новите issues се създават като отворени по подразбиране. Добави етикети, проекти и отговорник преди публикуване.',
      markOpen: 'Маркирай като отворен',
      markClosed: 'Маркирай като затворен',
      openCount: 'Отворени',
      closedCount: 'Затворени',
      selected: 'избрани',
      selectAll: 'Избери всички',
      author: 'Автор',
      label: 'Етикет',
      assignee: 'Отговорник',
      sort: 'Сортиране',
      filterByAuthor: 'Филтрирай по автор',
      filterByLabel: 'Филтрирай по етикет',
      filterByProject: 'Филтрирай по проект',
      filterByAssignee: 'Филтрирай по отговорник',
      filterAuthors: 'Филтрирай автори',
      filterLabels: 'Филтрирай етикети',
      filterProjects: 'Филтрирай проекти',
      filterPeople: 'Филтрирай хора',
      noAuthorsFound: 'Няма намерени автори',
      noLabelsFound: 'Няма намерени етикети',
      noProjectsFound: 'Няма намерени проекти',
      noAssigneesFound: 'Няма намерени отговорници',
      noResultsHint: 'Опитай с по-широк термин или премахни филтрите.',
      loadingMore: 'Зареждане на още issues...',
      selectAllMatching: 'Избери всички {count} issues по филтрите',
      sortNewest: 'Най-нови',
      sortOldest: 'Най-стари',
      sortMostCommented: 'Най-коментирани',
      sortRecentlyUpdated: 'Наскоро обновени',
      replyToIssue: 'Отговори на issue',
      submitReply: 'Изпрати отговор',
      edit: 'Редакция',
      linkedCount: '{count} свързани',
      noOne: 'Никой - назначи себе си',
      createIssueHint: 'Използвай същия процес като при детайлния изглед: пиши ясно, добави метаданни и публикувай, когато си готов.',
      clearAssignees: 'Премахни отговорниците',
      selectAllIssues: 'Избери всички issues',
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
      errorTitle: 'Опа!',
      responseTime: 'Време за отговор: обикновено до 24 часа',
      copy: 'Копирай',
      open: 'Отвори',
      emailDesc: 'Най-добре за подробни запитвания',
      linkedinDesc: 'Професионална мрежа',
      githubDesc: 'Разгледай кода ми',
      telegramDesc: 'Бързи съобщения',
    },
    map: { city: 'Бургас', country: 'България', localTime: 'Местно време' },
    carousel: {
      prefix: 'Инженерство с',
      values: ['прецизност', 'страст', 'творчество', 'отличие', 'иновация', 'отдаденост', 'визия', 'цел'],
    },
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
    systemStatus: {
      liveStatus: 'Статус на живо',
      commandCenter: 'Команден център',
      subtitle: 'Метрики в реално време',
      syncing: 'Синхронизиране...',
      refresh: 'Обнови всички данни',
      close: 'Затвори',
      development: 'Разработка',
      productivity: 'Продуктивност',
      gym: 'Фитнес и възстановяване',
      shareFeedback: 'Сподели обратна връзка',
      contribute: 'Допринеси',
      gotThoughts: 'Имаш идеи?',
      statusLive: 'статус: на живо',
      statusOffline: 'статус: офлайн',
      noContributions: 'Все още няма данни за приноси. Синхронизирай GitHub.',
      githubUnavailable: 'GitHub данните не са налични в момента.',
      noTasks: 'Все още няма синхронизирани задачи.',
      notionMigrationBadge: 'Notion → Motion',
      notionMigrationTitle: 'Мигриране от Notion към Motion',
      notionMigrationBody: 'Метриките за продуктивност са временно спрени, докато прехвърлям задачите си от Notion към Motion — моето local-first CRDT приложение.',
      notionMigrationCta: 'Виж проекта Motion',
      noPrs: 'Все още няма PR-и...',
      contributions: 'приноса',
      noData: 'Няма данни',
      synced: 'Синхронизирано {time}',
      commits2w: 'Комити (2 седм.)',
      streak: 'Серия',
      best: 'Най-добра: {days}д',
      last3Weeks: 'Последните 3 седмици',
      buildHealth: 'Здраве на билдовете',
      recentActivity: 'Скорошна активност',
      activeProjects: 'Активни проекти',
      dailyVelocity: 'Дневна скорост',
      tasksPerDay: 'задачи/ден',
      done: 'Готово',
      taskCompletion: 'Завършване на задачи',
      recovery: 'Възстановяване',
      total: 'Общо',
      avg: 'Средно',
      recentPrs: 'Скорошни PR',
      emptyContributions: 'Все още няма данни за приноси. Време за код!',
      refreshData: 'Обнови данните',
      printCv: 'Печат / Запази PDF',
    },
    toasts: {
      metricsOpened: 'Отворени са метриките на живо',
      metricsDescription: 'Показват се GitHub/GitLab, Notion и Hevy потоци.',
      languageUpdated: 'Езикът е обновен',
      languageDescription: 'Езикът на сайта е зададен на {language}.',
      darkMode: 'Тъмният режим е активиран',
      lightMode: 'Светлият режим е активиран',
    },
    social: { github: 'GitHub', linkedin: 'LinkedIn', email: 'Имейл' },
    aria: { sectionNavigation: 'Навигация по секции' },
    rateLimit: {
      wait: 'Моля, изчакай {minutes} минути преди повторно изпращане.',
      dailyLimit: 'Дневният лимит е достигнат. Опитай утре или се свържи директно.',
    },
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
      educationShort: 'Ausb.',
      trajectory: 'Werdegang',
      skillsLabel: 'Kenntnisse und Technologien',
      showDetails: 'Details anzeigen',
      hideDetails: 'Details ausblenden',
      allFilter: 'Alle',
      filtersLabel: 'Werdegang filtern',
      timelineSubtitle: 'Arbeit und Ausbildung, das Neueste zuerst.',
      scrollHint: 'Scrollen, um dem Werdegang zu folgen',
      empty: 'Noch keine Einträge in dieser Kategorie.',
      badge: 'Werdegang',
      title: 'Erfahrung & Ausbildung',
      experienceTitle: 'Erfahrung',
      experienceSubtitle: 'Produktentwicklung, Backend-Systeme und Startup-Aufbau.',
      experienceBadge: 'Arbeit',
      educationTitle: 'Ausbildung',
      educationSubtitle: 'Formale Ausbildung und analytische Grundlagen.',
      educationBadge: 'Studium',
    },
    projects: {
      autoscrollOn: 'Autoscroll an',
      galleryLabel: 'Projektgalerie', previous: 'Vorheriges Projekt', next: 'Nächstes Projekt', showProject: 'Projekt anzeigen', pauseAutoscroll: 'Automatischen Projektwechsel pausieren', resumeAutoscroll: 'Automatischen Projektwechsel fortsetzen',
      autoscrollOff: 'Autoscroll aus',
      moreFeatures: 'mehr',
      about: 'Über',
      features: 'Funktionen',
      techStack: 'Tech-Stack',
      liveDemo: 'Live-Demo',
      viewSource: 'Quellcode',
    },
    vault: {
      topHighlights: 'Herausragende Erfolge',
      firstPlace: '1. Platz',
      secondPlace: '2. Platz',
      competition: 'Wettbewerb',
      certification: 'Zertifikat',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Kategorie Amateurs · Algorithmen, Datenstrukturen und Problemlösung unter Zeitdruck.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead von Team Hades · 20 Teams und über 150 Teilnehmende.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · 202/210 insgesamt, mit 210/210 in Reading und Use of English.' },
      ],
      hackathon: 'Hackathon',
      viewDetails: 'Details ansehen',
      expandArchive: 'Gesamtes Archiv anzeigen',
      collapseArchive: 'Archiv einklappen',
      archiveCounts: '{featured} Highlights / {total} insgesamt',
      total: 'Insgesamt',
      clearSearch: 'Suche löschen',
      sortedByPrestige: 'Platzierungen zuerst · Bereich, Platzierung, Jahr',
      title: 'Erfolgsregister',
      subtitle: 'Ausgewählte Ergebnisse und Archivzeilen aus Wettbewerben, Zertifikaten und akademischen Meilensteinen.',
      searchPlaceholder: 'Titel, Tags, Jahre oder Notizen suchen...',
      featured: 'Highlights',
      all: 'Alle',
      items: 'Einträge',
      empty: 'Keine Erfolge für die aktuellen Filter gefunden.',
      columnAchievement: 'Erfolg',
      columnCategory: 'Kategorie',
      columnScope: 'Bereich',
      columnYear: 'Jahr',
      context: 'Kontext',
      notes: 'Notizen',
      tags: 'Tags',
      open: 'Öffnen',
      bundle: 'Paket',
    },
    feedback: {
      title: 'Feedback',
      subtitle: 'Issues & Diskussion',
      description: 'Bug gefunden? Vorschlag? Erstelle ein Issue und sag Bescheid.',
      signIn: 'Anmelden',
      signedInAs: 'Angemeldet als',
      signOut: 'Abmelden',
      newIssue: 'Neues Issue',
      createIssue: 'Neues Issue erstellen',
      draft: 'Entwurf',
      submitIssue: 'Issue veröffentlichen',
      submitting: 'Wird gesendet...',
      cancel: 'Abbrechen',
      searchPlaceholder: 'is:issue label:bug',
      filterPlaceholder: 'Autoren/Labels/Projekte/Personen filtern',
      noResults: 'Keine Ergebnisse für die Suche.',
      clearSearch: 'Suche löschen',
      titleLabel: 'Titel',
      bodyPlaceholder: 'Issue beschreiben...',
      markdownSupported: 'Markdown-Formatierung wird unterstützt',
      publishing: 'Veröffentlichen',
      assignees: 'Zuständige',
      labels: 'Labels',
      projects: 'Projekte',
      noAssignee: 'Niemand zugewiesen',
      noneYet: 'Noch keine',
      openDefault: 'Neue Issues werden standardmäßig als offen erstellt. Labels, Projekte und Zuständige vor dem Veröffentlichen hinzufügen.',
      markOpen: 'Als offen markieren',
      markClosed: 'Als geschlossen markieren',
      openCount: 'Offen',
      closedCount: 'Geschlossen',
      selected: 'ausgewählt',
      selectAll: 'Alle auswählen',
      author: 'Autor',
      label: 'Label',
      assignee: 'Zuständig',
      sort: 'Sortieren',
      filterByAuthor: 'Nach Autor filtern',
      filterByLabel: 'Nach Label filtern',
      filterByProject: 'Nach Projekt filtern',
      filterByAssignee: 'Nach Zuständigen filtern',
      filterAuthors: 'Autoren filtern',
      filterLabels: 'Labels filtern',
      filterProjects: 'Projekte filtern',
      filterPeople: 'Personen filtern',
      noAuthorsFound: 'Keine Autoren gefunden',
      noLabelsFound: 'Keine Labels gefunden',
      noProjectsFound: 'Keine Projekte gefunden',
      noAssigneesFound: 'Keine Zuständigen gefunden',
      noResultsHint: 'Versuche einen breiteren Suchbegriff oder entferne Filter.',
      loadingMore: 'Weitere Issues werden geladen...',
      selectAllMatching: 'Alle {count} passenden Issues auswählen',
      sortNewest: 'Neueste',
      sortOldest: 'Älteste',
      sortMostCommented: 'Meiste Kommentare',
      sortRecentlyUpdated: 'Kürzlich aktualisiert',
      replyToIssue: 'Auf Issue antworten',
      submitReply: 'Antwort senden',
      edit: 'Bearbeiten',
      linkedCount: '{count} verknüpft',
      noOne: 'Niemand - dir zuweisen',
      createIssueHint: 'Nutze denselben Ablauf wie in der Issue-Detailansicht: klar schreiben, Metadaten setzen und veröffentlichen.',
      clearAssignees: 'Zuständige entfernen',
      selectAllIssues: 'Alle Issues auswählen',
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
      errorTitle: 'Ups!',
      responseTime: 'Antwortzeit: normalerweise innerhalb von 24 Stunden',
      copy: 'Kopieren',
      open: 'Öffnen',
      emailDesc: 'Am besten für ausführliche Anfragen',
      linkedinDesc: 'Professionelles Networking',
      githubDesc: 'Meinen Code ansehen',
      telegramDesc: 'Kurze Nachrichten',
    },
    map: { city: 'Burgas', country: 'Bulgarien', localTime: 'Ortszeit' },
    carousel: {
      prefix: 'Engineering mit',
      values: ['Präzision', 'Leidenschaft', 'Kreativität', 'Exzellenz', 'Innovation', 'Hingabe', 'Vision', 'Ziel'],
    },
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
    systemStatus: {
      liveStatus: 'Live-Status',
      commandCenter: 'Command Center',
      subtitle: 'Echtzeit-Lebensmetriken',
      syncing: 'Synchronisiere...',
      refresh: 'Alle Daten aktualisieren',
      close: 'Schließen',
      development: 'Entwicklung',
      productivity: 'Produktivität',
      gym: 'Fitness & Erholung',
      shareFeedback: 'Feedback teilen',
      contribute: 'Mitwirken',
      gotThoughts: 'Gedanken?',
      statusLive: 'status: live',
      statusOffline: 'status: offline',
      noContributions: 'Noch keine Beitragsdaten. GitHub synchronisieren.',
      githubUnavailable: 'GitHub-Daten derzeit nicht verfügbar.',
      noTasks: 'Noch keine synchronisierten Aufgaben.',
      notionMigrationBadge: 'Notion → Motion',
      notionMigrationTitle: 'Migration von Notion zu Motion',
      notionMigrationBody: 'Produktivitätsmetriken pausieren vorübergehend, während ich meinen Aufgaben-Workflow von Notion zu Motion, meinem Local-First-CRDT-Workspace, migriere.',
      notionMigrationCta: 'Motion-Projektkarte öffnen',
      noPrs: 'Noch keine PRs...',
      contributions: 'Beiträge',
      noData: 'Keine Daten',
      synced: 'Synchronisiert {time}',
      commits2w: 'Commits (2 Wo.)',
      streak: 'Serie',
      best: 'Beste: {days}T',
      last3Weeks: 'Letzte 3 Wochen',
      buildHealth: 'Build-Status',
      recentActivity: 'Letzte Aktivität',
      activeProjects: 'Aktive Projekte',
      dailyVelocity: 'Tägliche Velocity',
      tasksPerDay: 'Aufgaben/Tag',
      done: 'Erledigt',
      taskCompletion: 'Aufgabenabschluss',
      recovery: 'Erholung',
      total: 'Gesamt',
      avg: 'Ø',
      recentPrs: 'Letzte PRs',
      emptyContributions: 'Noch keine Beitragsdaten. Zeit zum Coden!',
      refreshData: 'Daten aktualisieren',
      printCv: 'Drucken / PDF speichern',
    },
    toasts: {
      metricsOpened: 'Live-Metriken geöffnet',
      metricsDescription: 'GitHub-, Notion- und Hevy-Aktivitätsstreams werden angezeigt.',
      languageUpdated: 'Sprache aktualisiert',
      languageDescription: 'Website-Sprache auf {language} gesetzt.',
      darkMode: 'Dunkelmodus aktiviert',
      lightMode: 'Hellmodus aktiviert',
    },
    social: { github: 'GitHub', linkedin: 'LinkedIn', email: 'E-Mail' },
    aria: { sectionNavigation: 'Abschnittsnavigation' },
    rateLimit: {
      wait: 'Bitte {minutes} Minuten warten, bevor du erneut sendest.',
      dailyLimit: 'Tageslimit erreicht. Bitte morgen erneut versuchen oder direkt kontaktieren.',
    },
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
      educationShort: 'Освіта',
      trajectory: 'Шлях',
      skillsLabel: 'Навички та технології',
      showDetails: 'Показати подробиці',
      hideDetails: 'Приховати подробиці',
      allFilter: 'Усі',
      filtersLabel: 'Фільтрувати досвід та освіту',
      timelineSubtitle: 'Робота й освіта, від найновіших до найдавніших.',
      scrollHint: 'Гортайте, щоб простежити шлях',
      empty: 'У цій категорії ще немає записів.',
      badge: 'Досвід',
      title: 'Досвід і освіта',
      experienceTitle: 'Досвід',
      experienceSubtitle: 'Продуктова розробка, backend-системи та стартапи.',
      experienceBadge: 'Робота',
      educationTitle: 'Освіта',
      educationSubtitle: 'Формальна підготовка та аналітична база.',
      educationBadge: 'Навчання',
    },
    projects: {
      autoscrollOn: 'Автоскрол увімк.',
      galleryLabel: 'Галерея проєктів', previous: 'Попередній проєкт', next: 'Наступний проєкт', showProject: 'Показати проєкт', pauseAutoscroll: 'Призупинити автоматичне гортання', resumeAutoscroll: 'Відновити автоматичне гортання',
      autoscrollOff: 'Автоскрол вимк.',
      moreFeatures: 'ще',
      about: 'Про проєкт',
      features: 'Функції',
      techStack: 'Технології',
      liveDemo: 'Живе демо',
      viewSource: 'Переглянути код',
    },
    vault: {
      topHighlights: 'Найвагоміші досягнення',
      firstPlace: '1-ше місце',
      secondPlace: '2-ге місце',
      competition: 'Змагання',
      certification: 'Сертифікат',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Категорія Amateurs · Алгоритми, структури даних і розв’язання задач в умовах обмеженого часу.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead команди Hades · 20 команд і понад 150 учасників.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · Загальний результат 202/210, з 210/210 за Reading та Use of English.' },
      ],
      hackathon: 'Хакатон',
      viewDetails: 'Переглянути подробиці',
      expandArchive: 'Розгорнути весь архів',
      collapseArchive: 'Згорнути архів',
      archiveCounts: '{featured} вибраних / {total} загалом',
      total: 'Загалом',
      clearSearch: 'Очистити пошук',
      sortedByPrestige: 'Спочатку призові результати · рівень, місце, рік',
      title: 'Реєстр досягнень',
      subtitle: 'Вибрані результати та архівні записи зі змагань, сертифікатів і академічних етапів.',
      searchPlaceholder: 'Шукати заголовки, теги, роки або нотатки...',
      featured: 'Вибрані',
      all: 'Усі',
      items: 'записів',
      empty: 'Немає досягнень для поточних фільтрів.',
      columnAchievement: 'Досягнення',
      columnCategory: 'Категорія',
      columnScope: 'Рівень',
      columnYear: 'Рік',
      context: 'Контекст',
      notes: 'Нотатки',
      tags: 'Теги',
      open: 'Відкрити',
      bundle: 'пакет',
    },
    feedback: {
      title: 'Зворотний звʼязок',
      subtitle: 'Issues і обговорення',
      description: 'Знайшов баг? Є пропозиція? Створи issue і повідом мене.',
      signIn: 'Увійти',
      signedInAs: 'Увійшли як',
      signOut: 'Вийти',
      newIssue: 'Новий issue',
      createIssue: 'Створити новий issue',
      draft: 'Чернетка',
      submitIssue: 'Опублікувати issue',
      submitting: 'Надсилання...',
      cancel: 'Скасувати',
      searchPlaceholder: 'is:issue label:bug',
      filterPlaceholder: 'Фільтр авторів/міток/проєктів/людей',
      noResults: 'Нічого не знайдено за запитом.',
      clearSearch: 'Очистити пошук',
      titleLabel: 'Заголовок',
      bodyPlaceholder: 'Опиши проблему...',
      markdownSupported: 'Підтримується Markdown',
      publishing: 'Публікація',
      assignees: 'Відповідальні',
      labels: 'Мітки',
      projects: 'Проєкти',
      noAssignee: 'Нікого не призначено',
      noneYet: 'Поки немає',
      openDefault: 'Нові issues створюються відкритими за замовчуванням. Додай мітки, проєкти та відповідального перед публікацією.',
      markOpen: 'Позначити відкритим',
      markClosed: 'Позначити закритим',
      openCount: 'Відкриті',
      closedCount: 'Закриті',
      selected: 'обрано',
      selectAll: 'Обрати всі',
      author: 'Автор',
      label: 'Мітка',
      assignee: 'Відповідальний',
      sort: 'Сортування',
      filterByAuthor: 'Фільтр за автором',
      filterByLabel: 'Фільтр за міткою',
      filterByProject: 'Фільтр за проєктом',
      filterByAssignee: 'Фільтр за відповідальним',
      filterAuthors: 'Фільтрувати авторів',
      filterLabels: 'Фільтрувати мітки',
      filterProjects: 'Фільтрувати проєкти',
      filterPeople: 'Фільтрувати людей',
      noAuthorsFound: 'Авторів не знайдено',
      noLabelsFound: 'Міток не знайдено',
      noProjectsFound: 'Проєктів не знайдено',
      noAssigneesFound: 'Відповідальних не знайдено',
      noResultsHint: 'Спробуй ширший запит або прибери фільтри.',
      loadingMore: 'Завантаження ще issues...',
      selectAllMatching: 'Обрати всі {count} issues за фільтрами',
      sortNewest: 'Найновіші',
      sortOldest: 'Найстаріші',
      sortMostCommented: 'Найбільше коментарів',
      sortRecentlyUpdated: 'Нещодавно оновлені',
      replyToIssue: 'Відповісти на issue',
      submitReply: 'Надіслати відповідь',
      edit: 'Редагувати',
      linkedCount: '{count} повʼязано',
      noOne: 'Нікого - признач себе',
      createIssueHint: 'Використовуй той самий процес, що й у детальному перегляді issue: пиши чітко, додай метадані та опублікуй, коли готовий.',
      clearAssignees: 'Прибрати відповідальних',
      selectAllIssues: 'Обрати всі issues',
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
      errorTitle: 'Ой!',
      responseTime: 'Час відповіді: зазвичай протягом 24 годин',
      copy: 'Копіювати',
      open: 'Відкрити',
      emailDesc: 'Найкраще для детальних запитів',
      linkedinDesc: 'Професійна мережа',
      githubDesc: 'Переглянути мій код',
      telegramDesc: 'Швидкі повідомлення',
    },
    map: { city: 'Бургас', country: 'Болгарія', localTime: 'Місцевий час' },
    carousel: {
      prefix: 'Інженерія з',
      values: ['точністю', 'пристрастю', 'творчістю', 'до досконалості', 'інноваціями', 'відданістю', 'баченням', 'метою'],
    },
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
    systemStatus: {
      liveStatus: 'Статус наживо',
      commandCenter: 'Командний центр',
      subtitle: 'Метрики в реальному часі',
      syncing: 'Синхронізація...',
      refresh: 'Оновити всі дані',
      close: 'Закрити',
      development: 'Розробка',
      productivity: 'Продуктивність',
      gym: 'Зал і відновлення',
      shareFeedback: 'Поділитися відгуком',
      contribute: 'Долучитися',
      gotThoughts: 'Є думки?',
      statusLive: 'статус: live',
      statusOffline: 'статус: offline',
      noContributions: 'Ще немає даних про внески. Синхронізуй GitHub.',
      githubUnavailable: 'Дані GitHub зараз недоступні.',
      noTasks: 'Ще немає синхронізованих задач.',
      notionMigrationBadge: 'Notion → Motion',
      notionMigrationTitle: 'Міграція з Notion на Motion',
      notionMigrationBody: 'Метрики продуктивності тимчасово призупинені, поки я переношу задачі з Notion у Motion — мій local-first CRDT workspace.',
      notionMigrationCta: 'Відкрити картку проєкту Motion',
      noPrs: 'Ще немає PR...',
      contributions: 'внесків',
      noData: 'Немає даних',
      synced: 'Синхронізовано {time}',
      commits2w: 'Коміти (2 тиж.)',
      streak: 'Серія',
      best: 'Найкраща: {days}д',
      last3Weeks: 'Останні 3 тижні',
      buildHealth: 'Стан білдів',
      recentActivity: 'Нещодавня активність',
      activeProjects: 'Активні проєкти',
      dailyVelocity: 'Денна швидкість',
      tasksPerDay: 'задач/день',
      done: 'Готово',
      taskCompletion: 'Завершення задач',
      recovery: 'Відновлення',
      total: 'Усього',
      avg: 'Сер.',
      recentPrs: 'Нещодавні PR',
      emptyContributions: 'Ще немає даних про внески. Час писати код!',
      refreshData: 'Оновити дані',
      printCv: 'Друк / Зберегти PDF',
    },
    toasts: {
      metricsOpened: 'Відкрито live-метрики',
      metricsDescription: 'Показуються потоки GitHub/GitLab, Notion і Hevy.',
      languageUpdated: 'Мову оновлено',
      languageDescription: 'Мову сайту встановлено на {language}.',
      darkMode: 'Темний режим увімкнено',
      lightMode: 'Світлий режим увімкнено',
    },
    social: { github: 'GitHub', linkedin: 'LinkedIn', email: 'Email' },
    aria: { sectionNavigation: 'Навігація по секціях' },
    rateLimit: {
      wait: 'Зачекай {minutes} хвилин перед повторним надсиланням.',
      dailyLimit: 'Денний ліміт досягнуто. Спробуй завтра або звʼяжись напряму.',
    },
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
      educationShort: 'Образ.',
      trajectory: 'Путь',
      skillsLabel: 'Навыки и технологии',
      showDetails: 'Показать подробности',
      hideDetails: 'Скрыть подробности',
      allFilter: 'Все',
      filtersLabel: 'Фильтровать опыт и образование',
      timelineSubtitle: 'Работа и образование, от новых к более ранним.',
      scrollHint: 'Прокрутите, чтобы проследить путь',
      empty: 'В этой категории пока нет записей.',
      badge: 'Опыт',
      title: 'Опыт и образование',
      experienceTitle: 'Опыт',
      experienceSubtitle: 'Продуктовая разработка, backend-системы и стартапы.',
      experienceBadge: 'Работа',
      educationTitle: 'Образование',
      educationSubtitle: 'Формальное обучение и аналитическая база.',
      educationBadge: 'Учёба',
    },
    projects: {
      autoscrollOn: 'Автоскрол вкл.',
      galleryLabel: 'Галерея проектов', previous: 'Предыдущий проект', next: 'Следующий проект', showProject: 'Показать проект', pauseAutoscroll: 'Приостановить автоматическую прокрутку', resumeAutoscroll: 'Возобновить автоматическую прокрутку',
      autoscrollOff: 'Автоскрол выкл.',
      moreFeatures: 'ещё',
      about: 'О проекте',
      features: 'Функции',
      techStack: 'Технологии',
      liveDemo: 'Живое демо',
      viewSource: 'Исходный код',
    },
    vault: {
      topHighlights: 'Главные достижения',
      firstPlace: '1-е место',
      secondPlace: '2-е место',
      competition: 'Соревнование',
      certification: 'Сертификат',
      spotlights: [
        { title: 'International Proggy-Buggy Contest 2026', description: 'Категория Amateurs · Алгоритмы, структуры данных и решение задач в условиях ограниченного времени.' },
        { title: 'AIBEST Tech Academy 2026', description: 'Tech Lead команды Hades · 20 команд и более 150 участников.' },
        { title: 'Cambridge C1 Advanced', description: 'Grade A · Общий результат 202/210, с 210/210 за Reading и Use of English.' },
      ],
      hackathon: 'Хакатон',
      viewDetails: 'Посмотреть подробности',
      expandArchive: 'Развернуть весь архив',
      collapseArchive: 'Свернуть архив',
      archiveCounts: '{featured} избранных / {total} всего',
      total: 'Всего',
      clearSearch: 'Очистить поиск',
      sortedByPrestige: 'Сначала призовые результаты · уровень, место, год',
      title: 'Реестр достижений',
      subtitle: 'Избранные результаты и архивные записи из соревнований, сертификатов и академических этапов.',
      searchPlaceholder: 'Искать заголовки, теги, годы или заметки...',
      featured: 'Избранные',
      all: 'Все',
      items: 'записей',
      empty: 'Нет достижений для текущих фильтров.',
      columnAchievement: 'Достижение',
      columnCategory: 'Категория',
      columnScope: 'Уровень',
      columnYear: 'Год',
      context: 'Контекст',
      notes: 'Заметки',
      tags: 'Теги',
      open: 'Открыть',
      bundle: 'пакет',
    },
    feedback: {
      title: 'Обратная связь',
      subtitle: 'Issues и обсуждение',
      description: 'Нашёл баг? Есть предложение? Создай issue и сообщи мне.',
      signIn: 'Войти',
      signedInAs: 'Вошли как',
      signOut: 'Выйти',
      newIssue: 'Новый issue',
      createIssue: 'Создать новый issue',
      draft: 'Черновик',
      submitIssue: 'Опубликовать issue',
      submitting: 'Отправка...',
      cancel: 'Отмена',
      searchPlaceholder: 'is:issue label:bug',
      filterPlaceholder: 'Фильтр авторов/меток/проектов/людей',
      noResults: 'Ничего не найдено по запросу.',
      clearSearch: 'Очистить поиск',
      titleLabel: 'Заголовок',
      bodyPlaceholder: 'Опиши проблему...',
      markdownSupported: 'Поддерживается Markdown',
      publishing: 'Публикация',
      assignees: 'Ответственные',
      labels: 'Метки',
      projects: 'Проекты',
      noAssignee: 'Никто не назначен',
      noneYet: 'Пока нет',
      openDefault: 'Новые issues создаются открытыми по умолчанию. Добавь метки, проекты и ответственного перед публикацией.',
      markOpen: 'Отметить открытым',
      markClosed: 'Отметить закрытым',
      openCount: 'Открытые',
      closedCount: 'Закрытые',
      selected: 'выбрано',
      selectAll: 'Выбрать все',
      author: 'Автор',
      label: 'Метка',
      assignee: 'Ответственный',
      sort: 'Сортировка',
      filterByAuthor: 'Фильтр по автору',
      filterByLabel: 'Фильтр по метке',
      filterByProject: 'Фильтр по проекту',
      filterByAssignee: 'Фильтр по ответственному',
      filterAuthors: 'Фильтровать авторов',
      filterLabels: 'Фильтровать метки',
      filterProjects: 'Фильтровать проекты',
      filterPeople: 'Фильтровать людей',
      noAuthorsFound: 'Авторы не найдены',
      noLabelsFound: 'Метки не найдены',
      noProjectsFound: 'Проекты не найдены',
      noAssigneesFound: 'Ответственные не найдены',
      noResultsHint: 'Попробуй более широкий запрос или убери фильтры.',
      loadingMore: 'Загрузка issues...',
      selectAllMatching: 'Выбрать все {count} issues по фильтрам',
      sortNewest: 'Сначала новые',
      sortOldest: 'Сначала старые',
      sortMostCommented: 'Больше комментариев',
      sortRecentlyUpdated: 'Недавно обновлённые',
      replyToIssue: 'Ответить на issue',
      submitReply: 'Отправить ответ',
      edit: 'Редактировать',
      linkedCount: '{count} связано',
      noOne: 'Никого - назначь себя',
      createIssueHint: 'Используй тот же процесс, что и в детальном просмотре issue: пиши ясно, добавь метаданные и опубликуй, когда готов.',
      clearAssignees: 'Снять ответственных',
      selectAllIssues: 'Выбрать все issues',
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
      errorTitle: 'Ой!',
      responseTime: 'Время ответа: обычно в течение 24 часов',
      copy: 'Копировать',
      open: 'Открыть',
      emailDesc: 'Лучше для подробных запросов',
      linkedinDesc: 'Профессиональная сеть',
      githubDesc: 'Посмотреть мой код',
      telegramDesc: 'Быстрые сообщения',
    },
    map: { city: 'Бургас', country: 'Болгария', localTime: 'Местное время' },
    carousel: {
      prefix: 'Инженерия с',
      values: ['точностью', 'страстью', 'творчеством', 'совершенством', 'инновациями', 'преданностью', 'видением', 'целью'],
    },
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
    systemStatus: {
      liveStatus: 'Статус в реальном времени',
      commandCenter: 'Командный центр',
      subtitle: 'Метрики жизни в реальном времени',
      syncing: 'Синхронизация...',
      refresh: 'Обновить все данные',
      close: 'Закрыть',
      development: 'Разработка',
      productivity: 'Продуктивность',
      gym: 'Зал и восстановление',
      shareFeedback: 'Поделиться отзывом',
      contribute: 'Внести вклад',
      gotThoughts: 'Есть мысли?',
      statusLive: 'статус: live',
      statusOffline: 'статус: offline',
      noContributions: 'Пока нет данных о вкладах. Синхронизируй GitHub.',
      githubUnavailable: 'Данные GitHub сейчас недоступны.',
      noTasks: 'Пока нет синхронизированных задач.',
      notionMigrationBadge: 'Notion → Motion',
      notionMigrationTitle: 'Миграция с Notion на Motion',
      notionMigrationBody: 'Метрики продуктивности временно приостановлены, пока я переношу задачи из Notion в Motion — мой local-first CRDT workspace.',
      notionMigrationCta: 'Открыть карточку проекта Motion',
      noPrs: 'Пока нет PR...',
      contributions: 'вкладов',
      noData: 'Нет данных',
      synced: 'Синхронизировано {time}',
      commits2w: 'Коммиты (2 нед.)',
      streak: 'Серия',
      best: 'Лучшая: {days}д',
      last3Weeks: 'Последние 3 недели',
      buildHealth: 'Состояние билдов',
      recentActivity: 'Недавняя активность',
      activeProjects: 'Активные проекты',
      dailyVelocity: 'Дневная скорость',
      tasksPerDay: 'задач/день',
      done: 'Готово',
      taskCompletion: 'Завершение задач',
      recovery: 'Восстановление',
      total: 'Всего',
      avg: 'Сред.',
      recentPrs: 'Недавние PR',
      emptyContributions: 'Пока нет данных о вкладах. Пора писать код!',
      refreshData: 'Обновить данные',
      printCv: 'Печать / Сохранить PDF',
    },
    toasts: {
      metricsOpened: 'Открыты live-метрики',
      metricsDescription: 'Показываются потоки GitHub/GitLab, Notion и Hevy.',
      languageUpdated: 'Язык обновлён',
      languageDescription: 'Язык сайта установлен на {language}.',
      darkMode: 'Тёмный режим включён',
      lightMode: 'Светлый режим включён',
    },
    social: { github: 'GitHub', linkedin: 'LinkedIn', email: 'Email' },
    aria: { sectionNavigation: 'Навигация по разделам' },
    rateLimit: {
      wait: 'Подожди {minutes} минут перед повторной отправкой.',
      dailyLimit: 'Дневной лимит достигнут. Попробуй завтра или свяжись напрямую.',
    },
  },
};
