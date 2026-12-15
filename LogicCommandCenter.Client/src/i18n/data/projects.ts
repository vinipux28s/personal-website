import type { SiteLocale } from '../site-copy';

type ProjectTranslation = Partial<{
  title: string;
  description: string;
  longDescription: string;
  features: string[];
  bullets: string[];
  metrics: string;
  media: Array<{ caption?: string }>;
}>;

export function getProjectTranslations(locale: SiteLocale): Record<string, ProjectTranslation> {
  if (locale === 'en') return {};
  return projectTranslations[locale];
}

const projectTranslations: Record<Exclude<SiteLocale, 'en'>, Record<string, ProjectTranslation>> = {
  bg: {
    'personal-website': {
      title: 'Портфолио уебсайт',
      description:
        'Публичен личен уебсайт, който е едновременно команден център в реално време за портфолио съдържание, GitHub активност, тренировъчни данни, синхронизация на задачи, обратна връзка от посетители и self-hosted наблюдаемост.',
      longDescription:
        'Logic Command Center превръща портфолиото в жив продукт вместо статична брошура. Обединява React SPA, ASP.NET Core API, PostgreSQL, SignalR hubs, SSE известия и фонови sync workers за GitHub/GitLab, Hevy и Notion в една цялостна лична операционна система. Свързах и всички проекти към self-hosted Umami за проследяване на потребителска активност, а self-hosted Beszel и GoAccess покриват наблюдаемост на хост, контейнери и трафик.',
      features: [
        'Dashboard в реално време за GitHub/GitLab, тренировки и метрики на задачи',
        'Issue tracker в GitHub стил и guestbook с етикети, реакции и отговори',
        'Live известия през SSE плюс SignalR актуализации',
        'GitHub и Google OAuth с JWT сесии',
        'Self-hosted Umami, Beszel и GoAccess за активност и операции',
        'Интерактивна карта, showcase на проекти, постижения и CV изтегляне',
        'Ръчен sync pipeline с cooldowns и кеширани snapshots',
      ],
      metrics: 'Мобилен PageSpeed: производителност 100 · достъпност 100 · добри практики 100 · SEO 100 · Agentic browsing 3/3 · /en/ · ное. 2026',
      media: [
        { caption: 'Начално портфолио изживяване' },
        { caption: 'Секции за проекти и dashboard' },
        { caption: 'Live статус и системни повърхности' },
        { caption: 'Проекти и представена работа' },
        { caption: 'Допълнителен детайлен изглед на портфолиото' },
        { caption: 'Self-hosted Umami аналитика на портфолиото' },
        { caption: 'Self-hosted Beszel мониторинг на хост и контейнери' },
        { caption: 'Self-hosted GoAccess аналитика на трафика' },
      ],
      bullets: [
        'Хибридна real-time архитектура с SignalR и SSE',
        'Фонови sync workers за GitHub/GitLab, Hevy и Notion с дедупликация и cache-first четения',
        'Персонализирана issue система с вложени отговори, реакции, етикети, проекти и timeline история',
        'Self-hosted Umami проследява потребителска активност в проектите, а Beszel и GoAccess покриват здравето на сървъра и логовете на трафика',
        'Rate-limited sync triggers, startup migrations, OAuth flows и containerized deployment',
        '170 проследявани файла, 58 frontend source файла и 40 backend C# файла',
      ],
    },
    'autonomous-driving-car': {
      title: 'AUTOCAR #009 — Автономен автомобил',
      description:
        '4WD диференциална автономна робот-платформа за IROC Vienna 2026/27, комбинираща 332 FPS OpenCV перцепция, приоритетно behavior tree, управление на мотори през Raspberry Pi 5 lgpio, параметричен OpenSCAD CAD и React showcase.',
      longDescription:
        'AUTOCAR #009 е цялостен инженерен робототехнически проект, създаден за 28-ата Международна олимпиада по роботика (IROC Vienna 2026/27 — Autonomous Robot Driving). Той съчетава двуетажно 3D-принтирано PETG шаси (149 × 176 × 116.73 мм, 35/35 дигитални CAD проверки) с детерминистичен pixel-only OpenCV perception pipeline, bird-view хомография за следене на лентата, приоритетно behavior tree (Emergency Stop → Barrier Wait → Missing Lane Hold → PID) и неблокиращ 100 Hz Raspberry Pi 5 lgpio моторен контролер. Включва и калибриран 60 FPS метричен симулатор и интерактивен React + TypeScript showcase, разгърнат с multi-arch ARM64 Docker, Caddy TLS и GitLab CI.',
      features: [
        '332 FPS локална OpenCV перцепция с асиметрични ROI зони за сигнали и път',
        'Bird-view хомография за следене на лентата с максимално отклонение 7.47 мм',
        'Приоритетно behavior tree за бариера, светофар на пешеходна пътека, пешеходец и 15 см прекъсване',
        'Raspberry Pi 5 lgpio 10 kHz PWM драйвер с 50% 3S лимит, soft-start и watchdog',
        'Параметрично OpenSCAD PETG шаси (v009/v010) с 8 watertight STL файла и 34 окабелени сегмента',
        'Калибриран 60 FPS метричен симулатор и React + TypeScript case-study уебсайт',
      ],
      metrics: '332 FPS визия · 7.47 мм макс. отклонение · 31/31 теста · 7/7 acceptance · 35/35 CAD проверки',
      media: [
        { caption: 'Сглобен двуетажен PETG v009 автономен робот (IMX219-120, Pi 5, TB6612FNG, XL4015)' },
        { caption: 'Ultimate Demo: кадри от трасето, синхронизирани на живо с OpenCV Vision HUD' },
        { caption: '60 FPS OpenCV симулатор, изпълняващ последователно четирите IROC мисии' },
        { caption: 'Мисия 01: Разпознаване и изчакване пред стартова бариера (Клауза 3.4.3 / 5.2)' },
        { caption: 'Мисия 02: Спиране на червен светофар пред пешеходна пътека (Клауза 3.4.1)' },
        { caption: 'Мисия 02b: Потегляне при зелен сигнал през пешеходната пътека' },
        { caption: 'Мисия 03: Аварийно спиране пред внезапен 4.5 см LEGO пешеходец (<20 см)' },
        { caption: 'Мисия 04: Задържане при 15 см прекъсване на маркировката и завой на 90°' },
        { caption: 'Страничен профил с 8.0 мм просвет и 25° наклон на камерата надолу' },
        { caption: 'Горно ниво с електроника: Pi 5 с активен охладител, TB6612FNG и XL4015' },
        { caption: 'Макро изглед отпред: M3 ос на IMX219-120 и M2 държач на TB6612FNG' },
        { caption: 'Разглобен OpenSCAD v009 монтаж от 8 watertight STL групи (11 физически части)' },
        { caption: 'Валидация на 34-сегментно окабеляване (0 колизии > 0.45 мм)' },
        { caption: 'Диагностичен OpenCV viewport в реално време с bird-view и behavior state' },
        { caption: 'Пълна телеметрия от мисията: отклонение от центъра, PWM команди и латентност на кадър' },
      ],
      bullets: [
        'Python 3.12 и OpenCV 4 perception pipeline, разделящ горен signal ROI (редове 0..143) и долен road ROI (редове 144..239) при средно 2.45 ms на кадър',
        'Детерминистично приоритетно behavior tree (EmergencyStop → BarrierWait → MissingLaneHold → PID) с 3-кадров хистерезис и без изтичане на ground-truth поза',
        'Raspberry Pi 5 lgpio 10 kHz моторен контролер с един TB6612FNG за паралелни двойки мотори, 50% 3S PWM таван, 100 Hz MotorRamp и 250 ms watchdog',
        'Параметрично OpenSCAD PETG шаси (149 × 176 × 116.73 мм, 621.45 г общо) с 35/35 дигитални геометрични проверки и 13/13 CAD регресионни теста',
        'Офлайн верификация с 31/31 unit теста (GPIO doubles), 7/7 IROC acceptance сценария (260–332 FPS) и 100% колела в 20 см лента',
        'Интерактивен React + TypeScript showcase на autonomous-car.oleksandr-vinichenko.com с multi-arch ARM64 Docker, Caddy TLS и GitLab CI',
      ],
    },
    synthi: {
      title: 'Synthi IDE / Vectant',
      description:
        'Роля като бивш съосновател на browser-based AI IDE, комбиниращ real-time сътрудничество, remote workspaces и WebRTC hot reload за native и web проекти.',
      longDescription:
        'Synthi, сега Vectant, е browser IDE, изграден около developer workflows с ниска латентност. Участвах като бивш съосновател и вече не съм активен contributor. Продуктът комбинира Next.js editor shell, Node collaboration и workspace orchestration, Rust runtime и hot-reload услуги през WebRTC, и FastAPI AI engine за code intelligence, repair и retrieval-backed assistance.',
      features: [
        'Monaco-based browser IDE с workspace management',
        'Real-time multiplayer editing с Yjs и shared presence',
        'Remote terminal, git операции, repo caching и workspace pod spawning',
        'WebRTC compile и run pipeline за native workloads',
        'AI-assisted analysis, structured suggestions, streaming fixes и runtime healing',
        'VS Code server и extension-host bridge за по-богати инструменти',
      ],
      metrics: '204k+ LOC - 2 289 commits - документиран HMR path 50-200 ms',
      media: [
        { caption: 'IDE shell и workspace изглед' },
        { caption: 'Editor и collaboration surface' },
        { caption: 'AI и runtime инструменти' },
        { caption: 'Remote workspace workflow' },
        { caption: 'Състояние на проекта и изпълнение' },
        { caption: 'Допълнителен детайл на IDE интерфейса' },
        { caption: 'Текущо визуално състояние на продукта' },
      ],
      bullets: [
        'Роля в проекта: бивш съосновател',
        'Текущ статус: вече не съм активен contributor',
        'Next.js 15 и React 19 frontend с Monaco, Redux и Tailwind',
        'Node.js collaboration server, координиращ sessions, files, terminals и pods',
        'Rust HMR система с incremental compilation, state migration и runner supervision',
        'FastAPI AI stack за retrieval, code intelligence, runtime repair и validation',
        'Инфраструктура с Kubernetes, Cloud Run, GCS, Y-Sweet, Redis, LevelDB и Postgres',
        'Текущата публична референция на продукта е vectant.dev',
      ],
    },
    motion: {
      title: 'Motion',
      description:
        'Local-first, CRDT-powered Notion-style workspace app с offline editing, real-time sync и вградени AI writing tools.',
      longDescription:
        'Motion е desktop-first workspace приложение, изградено с Tauri. Комбинира TipTap block editor, on-device SQLite persistence, Yjs CRDT документи, optional SignalR sync и ASP.NET Core backend, за да запази редактирането бързо локално, като поддържа collaboration, media workflows и AI-assisted writing.',
      features: [
        'Block-based rich text editor с custom nodes за media, embeds, math, comments и synced content',
        'Local-first page editing с Yjs persistence към SQLite',
        'Optional real-time remote sync през SignalR с queued offline recovery',
        'Nested pages, breadcrumbs, tabs, command palette, recents и keyboard shortcuts',
        'Export flows за plain text, HTML, Markdown и print/PDF',
        'S3-style asset upload с paste и drag-and-drop media support',
      ],
      metrics: '19 custom editor extensions - 150 проследявани файла - React + Rust + .NET',
      media: [
        { caption: 'Motion editor и workspace изглед' },
        { caption: 'Допълнителен детайл на Motion интерфейса' },
        { caption: 'Motion landing page и позициониране на продукта' },
        { caption: 'Motion local-first collaborative workspace preview' },
      ],
      bullets: [
        'React 19, TypeScript, TipTap, Tailwind 4, Zustand, TanStack Query, Framer Motion и Yjs на frontend',
        'Tauri 2 и Rust bridge свързват desktop capabilities с local SQLite data store',
        'ASP.NET Core 8 Minimal API и SignalR поддържат remote workspace и sync services',
        'Remote PostgreSQL поддържа server state, докато local SQLite запазва редактирането бързо offline',
        'Най-трудната инженерна област е local-first CRDT sync model от editor state до local persistence до remote reconciliation',
        'Публичният source е на vinipux28/motion',
      ],
    },
    dotlink: {
      title: 'DotLink',
      description:
        'Full-stack social platform за developer communities с personalized feeds, real-time messaging, community spaces и AI-assisted post analysis.',
      longDescription:
        'DotLink е широк social продукт за developers, а не тесен CRUD app. Използва layered .NET backend с CQRS, validation, background processing, caching и SignalR, съпроводен от отделен React frontend за feed, profile, messaging, community и moderation workflows.',
      features: [
        'Personalized и public feeds с trending posts и tags',
        'JWT auth, password reset и two-factor authentication',
        'Rich user profiles с onboarding, followers, skills и links',
        'Real-time direct messaging, live activity и notifications през SignalR',
        'Community creation, discovery, trending communities и join flows',
        'Post publishing с media upload, voting, comments и threaded replies',
      ],
      metrics: '446 commits - 335 проследявани файла - 4-layer backend + React frontend',
      media: [
        { caption: 'Основна DotLink application surface' },
        { caption: 'Допълнителен DotLink workflow изглед' },
      ],
      bullets: [
        'ASP.NET Core 8 backend с MediatR, FluentValidation, Serilog и SignalR',
        'Layered architecture през API, Application, Domain и Infrastructure',
        'PostgreSQL с EF Core, Redis caching, Hangfire jobs и Docker Compose infra',
        'Flexible file storage abstraction с local storage и Cloudinary',
        'AI-assisted post analysis чрез Groq-backed service',
        'Няма production traffic metrics в repo, но инженерният обхват е значителен',
      ],
    },
    'atomity-frontend-challenge': {
      title: 'Atomity Frontend Challenge',
      description:
        'Полирана, анимирана single-section реконструкция на Atomity cost-allocation drilldown flow, изградена като фокусирано frontend engineering упражнение.',
      longDescription:
        'Проектът демонстрира как cloud-optimization UI може да премине от high-level cost allocation към product-level и metric-level investigation без загуба на яснота, responsiveness или motion quality. Изградих hierarchy и motion system от нулата в една секция, с shared-layout drilldowns, staged count-up animation, responsive card/table/chart behavior и explicit loading, error и success states. Code-quality constraints от brief-а са имплементирани директно: само self-built components, без pre-made UI library, token-driven styling, reusable structure, caching и prefers-reduced-motion support.',
      features: [
        'Animated scroll-triggered section',
        'Category-to-product-to-metric drilldown',
        '7D, 30D и 90D range controls',
        'Cached async API loading states',
        'Dark/light theme toggle',
        'Accessible keyboard-friendly interactions',
      ],
      metrics: '4 часа фокусирана разработка - 17 commits - 17 source files',
      media: [
        { caption: 'Atomity cost-allocation drilldown surface' },
        { caption: 'Atomity responsive drilldown и metrics изглед' },
      ],
      bullets: [
        'Solo implementation с 100% ownership на interaction design, components, data fetching, animation, layout, docs и deployment',
        'Next.js 16 frontend с React 19, TypeScript, Tailwind CSS, Framer Motion и TanStack Query',
        'DummyJSON public API data, трансформирани в three-level allocation model с cached loading states',
        'Vercel deployment с localStorage-based theme persistence без backend или database',
        'Accessible, responsive behavior на desktop, tablet и mobile с reduced-motion support',
        'Public demo и source завършени за около 4 часа фокусирана работа',
      ],
    },
    hivemind: {
      title: 'HiveMind: Connect. Conquer. Thrive.',
      description:
        'AI-assisted social productivity app, който превръща лични цели в gamified milestones, quests и verifiable real-world progress.',
      longDescription:
        'HiveMind беше изграден като hackathon проект за два дни, но архитектурата вече обхваща Next.js app, PostgreSQL с Prisma и два FastAPI services. Комбинира roadmap generation, task verification, social features, progression systems и direct messaging в един coherent prototype.',
      features: [
        'AI roadmap generation от user profile и current goals',
        'Manual goal management с milestones, quests и tasks',
        'XP, leveling и recent activity tracking',
        'AI-based task verification от uploaded proof images и notes',
        'Community discovery и follow system',
        'Direct messaging с image attachments',
      ],
      metrics: '40 commits - 110 проследявани файла - 3-service hackathon architecture',
      media: [
        { caption: 'HiveMind application screenshot' },
        { caption: 'Hackathon demo video' },
      ],
      bullets: [
        'Next.js full-stack app с React 19, TypeScript, Tailwind, shadcn/ui и NextAuth',
        'FastAPI services за roadmap analysis и image-based task verification',
        'Prisma и PostgreSQL за app data, с SQLite в AI companion service',
        'Cloudinary-backed proof upload flow към verifier pipeline',
        'Изграден за 2 дни с 5 contributors в git history, включително 35 commits, attributed на мен',
        'Силен пример за превръщане на LLM-heavy concept в working multi-service prototype бързо',
      ],
    },
  },
  de: {
    'personal-website': {
      title: 'Portfolio-Website',
      description:
        'Eine öffentliche persönliche Website, die gleichzeitig als Echtzeit-Kommandozentrale für Portfolio-Inhalte, GitHub-Aktivität, Trainingsdaten, Task-Sync, Besucherfeedback und Self-Hosted-Observability dient.',
      longDescription:
        'Logic Command Center verwandelt ein Portfolio in ein lebendiges Produkt statt in eine statische Broschüre. Es vereint eine React-SPA, eine ASP.NET-Core-API, PostgreSQL-Persistenz, SignalR-Hubs, SSE-Benachrichtigungen und Hintergrund-Sync-Worker für GitHub/GitLab, Hevy und Notion in einem kohärenten persönlichen Betriebssystem. Alle Projekte sind zudem an Self-Hosted-Umami für Nutzeraktivität angebunden, während Self-Hosted-Beszel und GoAccess Host-, Container- und Traffic-Observability abdecken.',
      features: [
        'Echtzeit-Dashboard für GitHub/GitLab, Workouts und Task-Metriken',
        'Issue-Tracker im GitHub-Stil und Gästebuch mit Labels, Reaktionen und Antworten',
        'Live-Benachrichtigungen über SSE plus SignalR-gestützte Updates',
        'GitHub- und Google-OAuth mit JWT-Sitzungen',
        'Self-Hosted Umami, Beszel und GoAccess für Projektaktivität und Betrieb',
        'Interaktive Karte, Projekt-Showcase, Erfolge und CV-Download',
        'Manuelle Sync-Pipeline mit Cooldowns und gecachten Snapshots',
      ],
      metrics: 'Mobiler PageSpeed: Leistung 100 · Barrierefreiheit 100 · Best Practices 100 · SEO 100 · Agentic Browsing 3/3 · /en/ · Nov. 2026',
      media: [
        { caption: 'Portfolio-Landing-Erlebnis' },
        { caption: 'Projekt- und Dashboard-Bereiche' },
        { caption: 'Live-Status und Systemoberflächen' },
        { caption: 'Projekte und ausgewählte Arbeiten' },
        { caption: 'Zusätzliche Portfolio-Detailansicht' },
        { caption: 'Self-Hosted-Umami-Portfolio-Analytik' },
        { caption: 'Self-Hosted-Beszel-Host- und Container-Monitoring' },
        { caption: 'Self-Hosted-GoAccess-Traffic-Analytik' },
      ],
      bullets: [
        'Hybride Echtzeit-Architektur mit SignalR und SSE',
        'Hintergrund-Sync-Worker für GitHub/GitLab, Hevy und Notion mit Deduplizierung und Cache-First-Lesevorgängen',
        'Eigenes Issue-System mit verschachtelten Antworten, Reaktionen, Labels, Projekten und Timeline-Verlauf',
        'Self-Hosted Umami verfolgt Nutzeraktivität über alle Projekte, während Beszel und GoAccess Serverzustand und Traffic-Logs abdecken',
        'Rate-limitierte Sync-Trigger, Startup-Migrationen, OAuth-Flows und containerisiertes Deployment',
        '170 verfolgte Dateien, 58 Frontend-Quelldateien und 40 Backend-C#-Dateien',
      ],
    },
    'autonomous-driving-car': {
      title: 'AUTOCAR #009 — Autonomes Fahrzeug',
      description:
        'Eine 4WD-Differentialantrieb-Roboterplattform für die IROC Vienna 2026/27 mit 332-FPS-OpenCV-Perzeption, Prioritäts-Behavior-Tree, Raspberry-Pi-5-lgpio-Motorsteuerung, parametrischem OpenSCAD-CAD und React-Showcase.',
      longDescription:
        'AUTOCAR #009 ist ein vollständiges Robotik-Engineering-Projekt für die 28. International Robot Olympiad (IROC Vienna 2026/27 — Autonomous Robot Driving). Es verbindet ein zweistöckiges 3D-gedrucktes PETG-Chassis (149 × 176 × 116,73 mm, 35/35 digitale CAD-Checks) mit einer rein pixelbasierten OpenCV-Perzeptionspipeline ohne Ground-Truth-Leakage, Bird-View-Homografie zur Spurführung, einem deterministischen Prioritäts-Behavior-Tree (Emergency Stop → Barrier Wait → Missing Lane Hold → PID) sowie einem nicht-blockierenden 100-Hz-Raspberry-Pi-5-lgpio-Motortreiber. Das Repository enthält zudem einen kalibrierten 60-FPS-Simulator und eine interaktive React-+TypeScript-Case-Study mit Multi-Arch-ARM64-Docker-, Caddy-TLS- und GitLab-CI-Deployment.',
      features: [
        'Lokale 332-FPS-OpenCV-Perzeption mit asymmetrischen Signal- und Fahrbahn-ROIs',
        'Bird-View-Homografie-Spurführung mit maximal 7,47 mm Mittenabweichung',
        'Prioritäts-Behavior-Tree für Schranke, Zebrastreifen-Ampel, Fußgänger und 15-cm-Lücke',
        'Raspberry-Pi-5-lgpio-10-kHz-PWM-Treiber mit 50 % 3S-Limit, Soft-Start und Watchdog',
        'Parametrisches OpenSCAD-PETG-Chassis (v009/v010) mit 8 wasserdichten STLs und 34 Leitungssegmenten',
        'Kalibrierter 60-FPS-Simulator sowie React-+TypeScript-Case-Study-Website',
      ],
      metrics: '332 FPS Vision · 7,47 mm max. Spurabweichung · 31/31 Tests · 7/7 Acceptance · 35/35 CAD-Checks',
      media: [
        { caption: 'Montierter zweistöckiger PETG-v009-Autonomroboter (IMX219-120, Pi 5, TB6612FNG, XL4015)' },
        { caption: 'Ultimate Demo: Handkamera-Streckenfahrt synchronisiert mit Live-OpenCV-Vision-HUD' },
        { caption: '60-FPS-OpenCV-Simulator bei der sequentiellen Ausführung aller vier IROC-Missionen' },
        { caption: 'Mission 01: Erkennung und Warten vor der Startschranke (Klausel 3.4.3 / 5.2)' },
        { caption: 'Mission 02: Halt bei roter Ampel vor dem Zebrastreifen (Klausel 3.4.1)' },
        { caption: 'Mission 02b: Freigabe und Überfahrt bei grünem Ampelsignal' },
        { caption: 'Mission 03: Notstopp vor plötzlichem 4,5-cm-LEGO-Fußgänger (<20 cm)' },
        { caption: 'Mission 04: Spurhalte-Überbrückung über 15-cm-Lücke und 90°-Kurve' },
        { caption: 'Seitenprofil mit 8,0 mm Bodenfreiheit und 25° nach unten geneigter Kamera' },
        { caption: 'Oberdeck-Elektronik: Pi 5 mit aktivem Kühler, TB6612FNG und XL4015' },
        { caption: 'Nahaufnahme der Front: M3-Schwenkachse der IMX219-120 und M2-TB6612FNG-Halterung' },
        { caption: 'Explosionsansicht der OpenSCAD-v009-Baugruppe aus 8 STL-Gruppen (11 Bauteile)' },
        { caption: 'Validierung von 34 Kabelbaum-Segmenten (0 Kollisionen > 0,45 mm)' },
        { caption: 'Echtzeit-OpenCV-Diagnoseansicht mit Bird-View-Spuranpassung und Behavior-Status' },
        { caption: 'Vollständige Missions-Telemetrie: Spurabweichung, PWM-Befehle und Frame-Latenz' },
      ],
      bullets: [
        'Python-3.12- und OpenCV-4-Perzeptionspipeline trennt obere Signal-ROI (Zeilen 0..143) und untere Fahrbahn-ROI (Zeilen 144..239) bei 2,45 ms mittlerer Frame-Zeit',
        'Deterministischer Prioritäts-Behavior-Tree (EmergencyStop → BarrierWait → MissingLaneHold → PID) mit 3-Frame-Hysterese ohne Ground-Truth-Pose-Leakage',
        'Raspberry-Pi-5-lgpio-10-kHz-Motorsteuerung mit einem TB6612FNG für parallele Motorpaare, 50 % 3S-PWM-Limit, 100-Hz-MotorRamp und 250-ms-Watchdog',
        'Parametrisches OpenSCAD-PETG-Chassis (149 × 176 × 116,73 mm, 621,45 g Gesamtmasse) mit 35/35 digitalen Geometrie-Checks und 13/13 CAD-Regressionstests',
        'Offline verifiziert mit 31/31 Unit-Tests (GPIO-Doubles), 7/7 IROC-Acceptance-Szenarien (260–332 FPS) und 100 % Rädern innerhalb der 20-cm-Spur',
        'Interaktiver React-+TypeScript-Showcase auf autonomous-car.oleksandr-vinichenko.com via Multi-Arch-ARM64-Docker, Caddy TLS und GitLab CI',
      ],
    },
    synthi: {
      title: 'Synthi IDE / Vectant',
      description:
        'Ehemalige Mitgründer-Rolle an einer browserbasierten KI-IDE mit Echtzeit-Kollaboration, Remote-Workspaces und WebRTC-gestütztem Hot Reload für native und Web-Projekte.',
      longDescription:
        'Synthi, heute Vectant, ist eine Browser-IDE für latenzarme Entwickler-Workflows. Ich war als ehemaliger Mitgründer beteiligt und bin kein aktiver Contributor mehr. Das Produkt vereint eine Next.js-Editor-Shell, Node-Kollaboration und Workspace-Orchestrierung, Rust-Runtime- und Hot-Reload-Dienste über WebRTC sowie eine FastAPI-KI-Engine für Code Intelligence, Repair und retrieval-gestützte Assistenz.',
      features: [
        'Monaco-basierte Browser-IDE mit Workspace-Management',
        'Echtzeit-Multiplayer-Editing mit Yjs und Shared Presence',
        'Remote-Terminal, Git-Operationen, Repo-Caching und Workspace-Pod-Spawning',
        'WebRTC-basierte Compile- und Run-Pipeline für native Workloads',
        'KI-gestützte Analyse, strukturierte Vorschläge, Streaming-Fixes und Runtime Healing',
        'VS-Code-Server- und Extension-Host-Bridge für reichere Tooling',
      ],
      metrics: '204k+ LOC - 2.289 Commits - dokumentierter HMR-Pfad 50-200 ms',
      media: [
        { caption: 'IDE-Shell und Workspace-Ansicht' },
        { caption: 'Editor- und Kollaborations-Oberfläche' },
        { caption: 'KI- und Runtime-Tooling' },
        { caption: 'Remote-Workspace-Workflow' },
        { caption: 'Projekt- und Ausführungsstatus' },
        { caption: 'Zusätzliches IDE-Oberflächendetail' },
        { caption: 'Aktueller visueller Produktzustand' },
      ],
      bullets: [
        'Rolle im Projekt: ehemaliger Mitgründer',
        'Aktueller Status: kein aktiver Contributor mehr',
        'Next.js-15- und React-19-Frontend mit Monaco, Redux und Tailwind',
        'Node.js-Kollaborationsserver koordiniert Sessions, Dateien, Terminals und Pods',
        'Rust-HMR-System mit inkrementeller Kompilierung, State Migration und Runner Supervision',
        'FastAPI-KI-Stack für Retrieval, Code Intelligence, Runtime Repair und Validation',
        'Infrastruktur mit Kubernetes, Cloud Run, GCS, Y-Sweet, Redis, LevelDB und Postgres',
        'Aktuelle öffentliche Produktreferenz: vectant.dev',
      ],
    },
    motion: {
      title: 'Motion',
      description:
        'Eine Local-First-, CRDT-gestützte Notion-ähnliche Workspace-App mit Offline-Editing, Echtzeit-Sync und integrierten KI-Schreibtools.',
      longDescription:
        'Motion ist eine Desktop-First-Workspace-Anwendung mit Tauri. Sie vereint einen TipTap-Block-Editor, On-Device-SQLite-Persistenz, Yjs-CRDT-Dokumente, optionalen SignalR-Sync und ein ASP.NET-Core-Backend, um lokales Editing schnell zu halten und gleichzeitig Kollaboration, Media-Workflows und KI-gestütztes Schreiben zu unterstützen.',
      features: [
        'Blockbasierter Rich-Text-Editor mit Custom Nodes für Media, Embeds, Math, Comments und Synced Content',
        'Local-First-Page-Editing mit Yjs-Persistenz in SQLite',
        'Optionaler Echtzeit-Remote-Sync über SignalR mit queued Offline Recovery',
        'Verschachtelte Seiten, Breadcrumbs, Tabs, Command Palette, Recents und Tastenkürzel',
        'Export-Flows für Plain Text, HTML, Markdown und Print/PDF',
        'S3-Style-Asset-Upload mit Paste- und Drag-and-Drop-Media-Support',
      ],
      metrics: '19 Custom-Editor-Extensions - 150 verfolgte Dateien - React + Rust + .NET',
      media: [
        { caption: 'Motion-Editor- und Workspace-Ansicht' },
        { caption: 'Zusätzliches Motion-Oberflächendetail' },
        { caption: 'Motion-Landingpage und Produktpositionierung' },
        { caption: 'Motion Local-First Collaborative Workspace Preview' },
      ],
      bullets: [
        'React 19, TypeScript, TipTap, Tailwind 4, Zustand, TanStack Query, Framer Motion und Yjs im Frontend',
        'Tauri 2 und Rust-Bridge verbinden Desktop-Fähigkeiten mit lokalem SQLite-Datastore',
        'ASP.NET Core 8 Minimal API und SignalR unterstützen Remote-Workspace- und Sync-Dienste',
        'Remote PostgreSQL hält Server-State, während lokales SQLite Offline-Editing schnell hält',
        'Der schwierigste Engineering-Bereich ist das Local-First-CRDT-Sync-Modell vom Editor-State über lokale Persistenz bis zur Remote-Reconciliation',
        'Öffentlicher Source verfügbar unter vinipux28/motion',
      ],
    },
    dotlink: {
      title: 'DotLink',
      description:
        'Eine Full-Stack-Social-Plattform für Developer-Communities mit personalisierten Feeds, Echtzeit-Messaging, Community-Spaces und KI-gestützter Post-Analyse.',
      longDescription:
        'DotLink ist ein breites Social-Produkt für Entwickler statt einer schmalen CRUD-App. Es nutzt ein geschichtetes .NET-Backend mit CQRS, Validation, Background Processing, Caching und SignalR, gepaart mit einem separaten React-Frontend für Feed-, Profil-, Messaging-, Community- und Moderations-Workflows.',
      features: [
        'Personalisierte und öffentliche Feeds mit Trending Posts und Tags',
        'JWT-Auth, Passwort-Reset und Zwei-Faktor-Authentifizierung',
        'Reichhaltige Nutzerprofile mit Onboarding, Followern, Skills und Links',
        'Echtzeit-Direct-Messaging, Live-Aktivität und Benachrichtigungen über SignalR',
        'Community-Erstellung, Discovery, Trending Communities und Join-Flows',
        'Post-Publishing mit Media-Upload, Voting, Comments und Threaded Replies',
      ],
      metrics: '446 Commits - 335 verfolgte Dateien - 4-Layer-Backend + React-Frontend',
      media: [
        { caption: 'DotLink-Hauptanwendungsoberfläche' },
        { caption: 'Zusätzliche DotLink-Workflow-Ansicht' },
      ],
      bullets: [
        'ASP.NET Core 8 Backend mit MediatR, FluentValidation, Serilog und SignalR',
        'Geschichtete Architektur über API, Application, Domain und Infrastructure',
        'PostgreSQL mit EF Core, Redis Caching, Hangfire Jobs und Docker-Compose-Infra',
        'Flexible File-Storage-Abstraktion mit Local Storage und Cloudinary',
        'KI-gestützte Post-Analyse über einen Groq-gestützten Service',
        'Keine Production-Traffic-Metriken im Repo verfügbar, aber der Engineering-Umfang ist beträchtlich',
      ],
    },
    'atomity-frontend-challenge': {
      title: 'Atomity Frontend Challenge',
      description:
        'Eine polierte, animierte Single-Section-Nachbildung des Atomity-Cost-Allocation-Drilldown-Flows, gebaut als fokussierte Frontend-Engineering-Übung.',
      longDescription:
        'Dieses Projekt zeigt, wie eine Cloud-Optimization-UI von High-Level-Cost-Allocation zu Product-Level- und Metric-Level-Untersuchung wechseln kann, ohne Klarheit, Responsiveness oder Motion-Qualität zu verlieren. Ich habe Hierarchie und Motion-System von Grund auf in einer Section gebaut, mit Shared-Layout-Drilldowns, gestaffelter Count-up-Animation, responsivem Card/Table/Chart-Verhalten und expliziten Loading-, Error- und Success-States. Die Code-Quality-Constraints aus dem Brief wurden direkt umgesetzt: nur selbst gebaute Components, keine vorgefertigte UI-Library, token-getriebenes Styling, wiederverwendbare Struktur, Caching und prefers-reduced-motion-Support.',
      features: [
        'Animierte scroll-getriggerte Section',
        'Category-to-Product-to-Metric-Drilldown',
        '7D-, 30D- und 90D-Range-Controls',
        'Gecachte async API-Loading-States',
        'Dark/Light-Theme-Toggle',
        'Barrierefreie, tastaturfreundliche Interaktionen',
      ],
      metrics: '4 Stunden fokussierter Build - 17 Commits - 17 Source Files',
      media: [
        { caption: 'Atomity Cost-Allocation-Drilldown-Oberfläche' },
        { caption: 'Atomity responsive Drilldown- und Metrics-Ansicht' },
      ],
      bullets: [
        'Solo-Implementation mit 100 % Ownership für Interaction Design, Components, Data Fetching, Animation, Layout, Docs und Deployment',
        'Next.js-16-Frontend mit React 19, TypeScript, Tailwind CSS, Framer Motion und TanStack Query',
        'DummyJSON-Public-API-Daten in ein Three-Level-Allocation-Model mit gecachten Loading-States transformiert',
        'Vercel-Deployment mit localStorage-basierter Theme-Persistenz ohne Backend oder Database',
        'Barrierefreies, responsives Verhalten auf Desktop, Tablet und Mobile mit Reduced-Motion-Support',
        'Public Demo und Source in etwa 4 Stunden fokussierter Arbeit abgeschlossen',
      ],
    },
    hivemind: {
      title: 'HiveMind: Connect. Conquer. Thrive.',
      description:
        'Eine KI-gestützte Social-Productivity-App, die persönliche Ziele in gamifizierte Meilensteine, Quests und verifizierbaren Fortschritt in der realen Welt verwandelt.',
      longDescription:
        'HiveMind wurde in zwei Tagen als Hackathon-Projekt gebaut, aber die Architektur umfasst bereits eine Next.js-App, PostgreSQL mit Prisma und zwei FastAPI-Services. Es vereint Roadmap-Generierung, Task-Verification, Social Features, Progression Systems und Direct Messaging in einem kohärenten Prototyp.',
      features: [
        'KI-Roadmap-Generierung aus Nutzerprofil und aktuellen Zielen',
        'Manuelles Goal-Management mit Meilensteinen, Quests und Tasks',
        'XP, Leveling und Recent-Activity-Tracking',
        'KI-basierte Task-Verification aus hochgeladenen Proof-Images und Notes',
        'Community Discovery und Follow-System',
        'Direct Messaging mit Bild-Anhängen',
      ],
      metrics: '40 Commits - 110 verfolgte Dateien - 3-Service-Hackathon-Architektur',
      media: [
        { caption: 'HiveMind-Anwendungs-Screenshot' },
        { caption: 'Hackathon-Demo-Video' },
      ],
      bullets: [
        'Next.js-Full-Stack-App mit React 19, TypeScript, Tailwind, shadcn/ui und NextAuth',
        'FastAPI-Services für Roadmap-Analyse und bildbasierte Task-Verification',
        'Prisma und PostgreSQL für App-Daten, SQLite im KI-Companion-Service',
        'Cloudinary-gestützter Proof-Upload-Flow in die Verifier-Pipeline',
        'In 2 Tagen mit 5 Contributors in der Git-History gebaut, davon 35 Commits von mir',
        'Starkes Beispiel dafür, wie ein LLM-lastiges Konzept schnell in einen funktionierenden Multi-Service-Prototyp verwandelt wird',
      ],
    },
  },
  uk: {
    'personal-website': {
      title: 'Сайт-портфоліо',
      description:
        'Публічний особистий сайт, який одночасно є командним центром у реальному часі для контенту портфоліо, активності GitHub/GitLab, даних тренувань, синхронізації задач, відгуків відвідувачів і self-hosted спостереження.',
      longDescription:
        'Logic Command Center перетворює портфоліо на живий продукт замість статичної брошури. Він поєднує React SPA, ASP.NET Core API, PostgreSQL, SignalR hubs, SSE-сповіщення та фонові sync workers для GitHub/GitLab, Hevy і Notion в одну цілісну особисту операційну систему. Я також підключив усі проєкти до self-hosted Umami для відстеження активності користувачів, а self-hosted Beszel і GoAccess покривають спостереження за хостом, контейнерами та трафіком.',
      features: [
        'Dashboard у реальному часі для GitHub/GitLab, тренувань і метрик задач',
        'Issue tracker у стилі GitHub і guestbook з мітками, реакціями та відповідями',
        'Live-сповіщення через SSE плюс оновлення на SignalR',
        'GitHub і Google OAuth з JWT-сесіями',
        'Self-hosted Umami, Beszel і GoAccess для активності проєктів і операцій',
        'Інтерактивна карта, showcase проєктів, досягнення та завантаження CV',
        'Ручний sync pipeline з cooldowns і кешованими snapshots',
      ],
      metrics: 'Мобільний PageSpeed: продуктивність 100 · доступність 100 · найкращі практики 100 · SEO 100 · Agentic browsing 3/3 · /en/ · лист. 2026',
      media: [
        { caption: 'Головна сторінка портфоліо' },
        { caption: 'Розділи проєктів і dashboard' },
        { caption: 'Live-статус і системні поверхні' },
        { caption: 'Проєкти та обрані роботи' },
        { caption: 'Додатковий детальний вигляд портфоліо' },
        { caption: 'Self-hosted Umami аналітика портфоліо' },
        { caption: 'Self-hosted Beszel моніторинг хоста та контейнерів' },
        { caption: 'Self-hosted GoAccess аналітика трафіку' },
      ],
      bullets: [
        'Гібридна real-time архітектура з SignalR і SSE',
        'Фонові sync workers для GitHub/GitLab, Hevy і Notion з дедуплікацією та cache-first читанням',
        'Власна issue-система з вкладеними відповідями, реакціями, мітками, проєктами та timeline-історією',
        'Self-hosted Umami відстежує активність користувачів у проєктах, а Beszel і GoAccess покривають стан сервера та логи трафіку',
        'Rate-limited sync triggers, startup migrations, OAuth flows і containerized deployment',
        '170 відстежуваних файлів, 58 frontend source files і 40 backend C# files',
      ],
    },
    'autonomous-driving-car': {
      title: 'AUTOCAR #009 — Автономний автомобіль',
      description:
        '4WD диференціальна автономна робот-платформа для IROC Vienna 2026/27, що поєднує 332 FPS OpenCV-перцепцію, пріоритетне behavior tree, керування моторами на Raspberry Pi 5 lgpio, параметричний OpenSCAD CAD і React-вітрину.',
      longDescription:
        'AUTOCAR #009 — комплексний інженерний проєкт з робототехніки для 28-ї Міжнародної олімпіади з робототехніки (IROC Vienna 2026/27 — Autonomous Robot Driving). Він поєднує двоярусне 3D-друковане PETG-шасі (149 × 176 × 116.73 мм, 35/35 цифрових CAD-перевірок) із детермінованим pixel-only OpenCV-пайплайном сприйняття, bird-view гомографією для відстеження смуги, пріоритетним деревом поведінки (Emergency Stop → Barrier Wait → Missing Lane Hold → PID) і неблокуючим 100 Hz контролером моторів на Raspberry Pi 5 lgpio. Репозиторій також містить калібрований 60 FPS метричний симулятор і інтерактивну React + TypeScript вітрину з multi-arch ARM64 Docker, Caddy TLS та GitLab CI.',
      features: [
        'Локальне OpenCV-сприйняття 332 FPS з асиметричними ROI для сигналів і дороги',
        'Bird-view гомографія смуги з максимальним відхиленням 7.47 мм',
        'Пріоритетне behavior tree для шлагбаума, світлофора на переході, пішохода та розриву 15 см',
        'Raspberry Pi 5 lgpio 10 kHz PWM-драйвер з обмеженням 50% 3S, soft-start і watchdog',
        'Параметричне OpenSCAD PETG-шасі (v009/v010) з 8 watertight STL і 34 сегментами проводки',
        'Калібрований 60 FPS метричний симулятор та React + TypeScript case-study сайт',
      ],
      metrics: '332 FPS зір · 7.47 мм макс. відхилення · 31/31 тестів · 7/7 acceptance · 35/35 CAD-перевірок',
      media: [
        { caption: 'Зібраний двоярусний PETG v009 автономний робот (IMX219-120, Pi 5, TB6612FNG, XL4015)' },
        { caption: 'Ultimate Demo: зйомка заїзду на трасі, синхронізована з живим OpenCV Vision HUD' },
        { caption: '60 FPS OpenCV симулятор, що послідовно виконує всі чотири місії IROC' },
        { caption: 'Місія 01: Розпізнавання та очікування перед стартовим шлагбаумом (Пункт 3.4.3 / 5.2)' },
        { caption: 'Місія 02: Зупинка на червоне світло перед пішохідним переходом (Пункт 3.4.1)' },
        { caption: 'Місія 02b: Продовження руху через перехід після зеленого сигналу' },
        { caption: 'Місія 03: Екстрена зупинка перед раптовим 4.5 см LEGO-пішоходом (<20 см)' },
        { caption: 'Місія 04: Утримання курсу через 15 см розрив розмітки та поворот на 90°' },
        { caption: 'Бічний профіль з кліренсом 8.0 мм і нахилом камери 25° вниз' },
        { caption: 'Компонування верхньої палуби: Pi 5 з активним кулером, TB6612FNG і XL4015' },
        { caption: 'Макрозйомка спереду: шарнір M3 камери IMX219-120 і M2 тримач TB6612FNG' },
        { caption: 'Вибух-схема OpenSCAD v009 з 8 watertight STL-груп (11 деталей)' },
        { caption: 'Валідація 34-сегментного джгута проводів (0 колізій > 0.45 мм)' },
        { caption: 'Діагностичний OpenCV viewport у реальному часі з bird-view і станом behavior tree' },
        { caption: 'Повна телеметрія місії: похибка центру смуги, PWM-команди та затримка кадру' },
      ],
      bullets: [
        'Пайплайн сприйняття на Python 3.12 та OpenCV 4 розділяє верхній signal ROI (рядки 0..143) і нижній road ROI (рядки 144..239) із середнім часом 2.45 ms на кадр',
        'Детерміноване пріоритетне behavior tree (EmergencyStop → BarrierWait → MissingLaneHold → PID) з 3-кадровим гістерезисом і без витоку ground-truth пози',
        'Контролер моторів Raspberry Pi 5 lgpio 10 kHz з одним TB6612FNG для паралельних пар, стелею 50% 3S PWM, 100 Hz MotorRamp і 250 ms watchdog',
        'Параметричне OpenSCAD PETG-шасі (149 × 176 × 116.73 мм, загальна маса 621.45 г), що пройшло 35/35 цифрових перевірок геометрії та 13/13 CAD-тестів',
        'Офлайн-верифікація: 31/31 unit-тестів (GPIO doubles), 7/7 acceptance-сценаріїв IROC (260–332 FPS) і 100% коліс у межах 20 см смуги',
        'Інтерактивна вітрина на React + TypeScript за адресою autonomous-car.oleksandr-vinichenko.com з multi-arch ARM64 Docker, Caddy TLS та GitLab CI',
      ],
    },
    synthi: {
      title: 'Synthi IDE / Vectant',
      description:
        'Роль колишнього співзасновника browser-based AI IDE з real-time співпрацею, remote workspaces і WebRTC hot reload для native та web проєктів.',
      longDescription:
        'Synthi, нині Vectant, — browser IDE, побудований навколо developer workflows з низькою латентністю. Я брав участь як колишній співзасновник і більше не є активним contributor. Продукт поєднує Next.js editor shell, Node collaboration і workspace orchestration, Rust runtime і hot-reload сервіси через WebRTC, а також FastAPI AI engine для code intelligence, repair і retrieval-backed assistance.',
      features: [
        'Monaco-based browser IDE з workspace management',
        'Real-time multiplayer editing з Yjs і shared presence',
        'Remote terminal, git operations, repo caching і workspace pod spawning',
        'WebRTC compile і run pipeline для native workloads',
        'AI-assisted analysis, structured suggestions, streaming fixes і runtime healing',
        'VS Code server і extension-host bridge для розширеного tooling',
      ],
      metrics: '204k+ LOC - 2 289 commits - задокументований HMR path 50-200 ms',
      media: [
        { caption: 'IDE shell і workspace view' },
        { caption: 'Editor і collaboration surface' },
        { caption: 'AI і runtime tooling' },
        { caption: 'Remote workspace workflow' },
        { caption: 'Стан проєкту та виконання' },
        { caption: 'Додаткова деталь IDE інтерфейсу' },
        { caption: 'Поточний візуальний стан продукту' },
      ],
      bullets: [
        'Роль у проєкті: колишній співзасновник',
        'Поточний статус: більше не активний contributor',
        'Next.js 15 і React 19 frontend з Monaco, Redux і Tailwind',
        'Node.js collaboration server координує sessions, files, terminals і pods',
        'Rust HMR system з incremental compilation, state migration і runner supervision',
        'FastAPI AI stack для retrieval, code intelligence, runtime repair і validation',
        'Інфраструктура з Kubernetes, Cloud Run, GCS, Y-Sweet, Redis, LevelDB і Postgres',
        'Поточне публічне посилання на продукт: vectant.dev',
      ],
    },
    motion: {
      title: 'Motion',
      description:
        'Local-first, CRDT-powered Notion-style workspace app з offline editing, real-time sync і вбудованими AI writing tools.',
      longDescription:
        'Motion — desktop-first workspace application, побудований з Tauri. Він поєднує TipTap block editor, on-device SQLite persistence, Yjs CRDT documents, optional SignalR sync і ASP.NET Core backend, щоб редагування залишалося швидким локально, водночас підтримуючи collaboration, media workflows і AI-assisted writing.',
      features: [
        'Block-based rich text editor з custom nodes для media, embeds, math, comments і synced content',
        'Local-first page editing з Yjs persistence у SQLite',
        'Optional real-time remote sync через SignalR з queued offline recovery',
        'Nested pages, breadcrumbs, tabs, command palette, recents і keyboard shortcuts',
        'Export flows для plain text, HTML, Markdown і print/PDF',
        'S3-style asset upload з paste і drag-and-drop media support',
      ],
      metrics: '19 custom editor extensions - 150 відстежуваних файлів - React + Rust + .NET',
      media: [
        { caption: 'Motion editor і workspace view' },
        { caption: 'Додаткова деталь інтерфейсу Motion' },
        { caption: 'Motion landing page і позиціонування продукту' },
        { caption: 'Motion local-first collaborative workspace preview' },
      ],
      bullets: [
        'React 19, TypeScript, TipTap, Tailwind 4, Zustand, TanStack Query, Framer Motion і Yjs на frontend',
        'Tauri 2 і Rust bridge з\'єднують desktop capabilities з local SQLite data store',
        'ASP.NET Core 8 Minimal API і SignalR підтримують remote workspace і sync services',
        'Remote PostgreSQL зберігає server state, тоді як local SQLite робить offline editing швидким',
        'Найскладніша інженерна область — local-first CRDT sync model від editor state до local persistence і remote reconciliation',
        'Публічний source доступний на vinipux28/motion',
      ],
    },
    dotlink: {
      title: 'DotLink',
      description:
        'Full-stack social platform для developer communities з personalized feeds, real-time messaging, community spaces і AI-assisted post analysis.',
      longDescription:
        'DotLink — широкий social product для developers, а не вузький CRUD app. Він використовує layered .NET backend з CQRS, validation, background processing, caching і SignalR, разом із окремим React frontend для feed, profile, messaging, community і moderation workflows.',
      features: [
        'Personalized і public feeds з trending posts і tags',
        'JWT auth, password reset і two-factor authentication',
        'Rich user profiles з onboarding, followers, skills і links',
        'Real-time direct messaging, live activity і notifications через SignalR',
        'Community creation, discovery, trending communities і join flows',
        'Post publishing з media upload, voting, comments і threaded replies',
      ],
      metrics: '446 commits - 335 відстежуваних файлів - 4-layer backend + React frontend',
      media: [
        { caption: 'Головна DotLink application surface' },
        { caption: 'Додатковий DotLink workflow view' },
      ],
      bullets: [
        'ASP.NET Core 8 backend з MediatR, FluentValidation, Serilog і SignalR',
        'Layered architecture через API, Application, Domain і Infrastructure',
        'PostgreSQL з EF Core, Redis caching, Hangfire jobs і Docker Compose infra',
        'Flexible file storage abstraction з local storage і Cloudinary',
        'AI-assisted post analysis через Groq-backed service',
        'Production traffic metrics у repo не було, але інженерний обсяг значний',
      ],
    },
    'atomity-frontend-challenge': {
      title: 'Atomity Frontend Challenge',
      description:
        'Відполірована, анімована single-section реконструкція Atomity cost-allocation drilldown flow, створена як зосереджена frontend engineering вправа.',
      longDescription:
        'Цей проєкт демонструє, як cloud-optimization UI може переходити від high-level cost allocation до product-level і metric-level investigation без втрати ясності, responsiveness або motion quality. Я побудував hierarchy і motion system з нуля в одній секції з shared-layout drilldowns, staged count-up animation, responsive card/table/chart behavior і explicit loading, error та success states. Code-quality constraints з brief реалізовано напряму: лише self-built components, без pre-made UI library, token-driven styling, reusable structure, caching і prefers-reduced-motion support.',
      features: [
        'Animated scroll-triggered section',
        'Category-to-product-to-metric drilldown',
        '7D, 30D і 90D range controls',
        'Cached async API loading states',
        'Dark/light theme toggle',
        'Accessible keyboard-friendly interactions',
      ],
      metrics: '4 години зосередженої розробки - 17 commits - 17 source files',
      media: [
        { caption: 'Atomity cost-allocation drilldown surface' },
        { caption: 'Atomity responsive drilldown і metrics view' },
      ],
      bullets: [
        'Solo implementation з 100% ownership interaction design, components, data fetching, animation, layout, docs і deployment',
        'Next.js 16 frontend з React 19, TypeScript, Tailwind CSS, Framer Motion і TanStack Query',
        'DummyJSON public API data перетворено на three-level allocation model з cached loading states',
        'Vercel deployment з localStorage-based theme persistence без backend або database',
        'Accessible, responsive behavior на desktop, tablet і mobile з reduced-motion support',
        'Public demo і source завершено за близько 4 години зосередженої роботи',
      ],
    },
    hivemind: {
      title: 'HiveMind: Connect. Conquer. Thrive.',
      description:
        'AI-assisted social productivity app, який перетворює особисті цілі на gamified milestones, quests і verifiable real-world progress.',
      longDescription:
        'HiveMind було створено як hackathon project за два дні, але архітектура вже охоплює Next.js app, PostgreSQL з Prisma і два FastAPI services. Він поєднує roadmap generation, task verification, social features, progression systems і direct messaging в один coherent prototype.',
      features: [
        'AI roadmap generation з user profile і current goals',
        'Manual goal management з milestones, quests і tasks',
        'XP, leveling і recent activity tracking',
        'AI-based task verification з uploaded proof images і notes',
        'Community discovery і follow system',
        'Direct messaging з image attachments',
      ],
      metrics: '40 commits - 110 відстежуваних файлів - 3-service hackathon architecture',
      media: [
        { caption: 'HiveMind application screenshot' },
        { caption: 'Hackathon demo video' },
      ],
      bullets: [
        'Next.js full-stack app з React 19, TypeScript, Tailwind, shadcn/ui і NextAuth',
        'FastAPI services для roadmap analysis і image-based task verification',
        'Prisma і PostgreSQL для app data, SQLite у AI companion service',
        'Cloudinary-backed proof upload flow у verifier pipeline',
        'Створено за 2 дні з 5 contributors у git history, включно з 35 commits, attributed мені',
        'Сильний приклад швидкого перетворення LLM-heavy concept у working multi-service prototype',
      ],
    },
  },
  ru: {
    'personal-website': {
      title: 'Сайт-портфолио',
      description:
        'Публичный личный сайт, который одновременно служит командным центром в реальном времени для контента портфолио, активности GitHub/GitLab, данных тренировок, синхронизации задач, отзывов посетителей и self-hosted наблюдаемости.',
      longDescription:
        'Logic Command Center превращает портфолио в живой продукт вместо статичной брошюры. Он объединяет React SPA, ASP.NET Core API, PostgreSQL, SignalR hubs, SSE-уведомления и фоновые sync workers для GitHub/GitLab, Hevy и Notion в единую персональную операционную систему. Я также подключил все проекты к self-hosted Umami для отслеживания активности пользователей, а self-hosted Beszel и GoAccess покрывают наблюдаемость хоста, контейнеров и трафика.',
      features: [
        'Dashboard в реальном времени для GitHub/GitLab, тренировок и метрик задач',
        'Issue tracker в стиле GitHub и guestbook с метками, реакциями и ответами',
        'Live-уведомления через SSE плюс обновления на SignalR',
        'GitHub и Google OAuth с JWT-сессиями',
        'Self-hosted Umami, Beszel и GoAccess для активности проектов и операций',
        'Интерактивная карта, showcase проектов, достижения и загрузка CV',
        'Ручной sync pipeline с cooldowns и кешированными snapshots',
      ],
      metrics: 'Мобильный PageSpeed: производительность 100 · доступность 100 · лучшие практики 100 · SEO 100 · Agentic browsing 3/3 · /en/ · нояб. 2026',
      media: [
        { caption: 'Главная страница портфолио' },
        { caption: 'Разделы проектов и dashboard' },
        { caption: 'Live-статус и системные поверхности' },
        { caption: 'Проекты и избранные работы' },
        { caption: 'Дополнительный детальный вид портфолио' },
        { caption: 'Self-hosted Umami аналитика портфолио' },
        { caption: 'Self-hosted Beszel мониторинг хоста и контейнеров' },
        { caption: 'Self-hosted GoAccess аналитика трафика' },
      ],
      bullets: [
        'Гибридная real-time архитектура с SignalR и SSE',
        'Фоновые sync workers для GitHub/GitLab, Hevy и Notion с дедупликацией и cache-first чтением',
        'Собственная issue-система с вложенными ответами, реакциями, метками, проектами и timeline-историей',
        'Self-hosted Umami отслеживает активность пользователей в проектах, а Beszel и GoAccess покрывают состояние сервера и логи трафика',
        'Rate-limited sync triggers, startup migrations, OAuth flows и containerized deployment',
        '170 отслеживаемых файлов, 58 frontend source files и 40 backend C# files',
      ],
    },
    'autonomous-driving-car': {
      title: 'AUTOCAR #009 — Автономный автомобиль',
      description:
        '4WD дифференциальная автономная робот-платформа для IROC Vienna 2026/27, объединяющая 332 FPS OpenCV-перцепцию, приоритетное behavior tree, управление моторами на Raspberry Pi 5 lgpio, параметрический OpenSCAD CAD и React-витрину.',
      longDescription:
        'AUTOCAR #009 — комплексный инженерный проект по робототехнике для 28-й Международной олимпиады по робототехнике (IROC Vienna 2026/27 — Autonomous Robot Driving). Он сочетает двухъярусное 3D-печатное PETG-шасси (149 × 176 × 116.73 мм, 35/35 цифровых CAD-проверок) с детерминированным pixel-only OpenCV-пайплайном восприятия, bird-view гомографией для удержания полосы, приоритетным деревом поведения (Emergency Stop → Barrier Wait → Missing Lane Hold → PID) и неблокирующим 100 Hz контроллером моторов на Raspberry Pi 5 lgpio. Репозиторий также включает калиброванный 60 FPS метрический симулятор и интерактивную витрину на React + TypeScript с multi-arch ARM64 Docker, Caddy TLS и GitLab CI.',
      features: [
        'Локальное OpenCV-восприятие 332 FPS с асимметричными ROI для сигналов и дороги',
        'Bird-view гомография полосы с максимальным отклонением 7.47 мм',
        'Приоритетное behavior tree для шлагбаума, светофора на переходе, пешехода и разрыва 15 см',
        'Raspberry Pi 5 lgpio 10 kHz PWM-драйвер с лимитом 50% 3S, soft-start и watchdog',
        'Параметрическое OpenSCAD PETG-шасси (v009/v010) с 8 watertight STL и 34 сегментами проводки',
        'Калиброванный 60 FPS метрический симулятор и React + TypeScript case-study сайт',
      ],
      metrics: '332 FPS зрение · 7.47 мм макс. отклонение · 31/31 тестов · 7/7 acceptance · 35/35 CAD-проверок',
      media: [
        { caption: 'Собранный двухъярусный PETG v009 автономный робот (IMX219-120, Pi 5, TB6612FNG, XL4015)' },
        { caption: 'Ultimate Demo: съёмка заезда на трассе, синхронизированная с живым OpenCV Vision HUD' },
        { caption: '60 FPS OpenCV симулятор, последовательно выполняющий все четыре миссии IROC' },
        { caption: 'Миссия 01: Распознавание и ожидание перед стартовым шлагбаумом (Пункт 3.4.3 / 5.2)' },
        { caption: 'Миссия 02: Остановка на красный свет перед пешеходным переходом (Пункт 3.4.1)' },
        { caption: 'Миссия 02b: Продолжение движения через переход при зелёном сигнале' },
        { caption: 'Миссия 03: Экстренная остановка перед внезапным 4.5 см LEGO-пешеходом (<20 см)' },
        { caption: 'Миссия 04: Удержание курса через 15 см разрыв разметки и поворот на 90°' },
        { caption: 'Боковой профиль с клиренсом 8.0 мм и наклоном камеры 25° вниз' },
        { caption: 'Компоновка верхней палубы: Pi 5 с активным кулером, TB6612FNG и XL4015' },
        { caption: 'Макросъёмка спереди: шарнир M3 камеры IMX219-120 и M2 держатель TB6612FNG' },
        { caption: 'Взрыв-схема OpenSCAD v009 из 8 watertight STL-групп (11 деталей)' },
        { caption: 'Валидация 34-сегментного жгута проводов (0 коллизий > 0.45 мм)' },
        { caption: 'Диагностический OpenCV viewport в реальном времени с bird-view и состоянием behavior tree' },
        { caption: 'Полная телеметрия миссии: ошибка центра полосы, PWM-команды и задержка кадра' },
      ],
      bullets: [
        'Пайплайн восприятия на Python 3.12 и OpenCV 4 разделяет верхний signal ROI (строки 0..143) и нижний road ROI (строки 144..239) со средним временем 2.45 ms на кадр',
        'Детерминированное приоритетное behavior tree (EmergencyStop → BarrierWait → MissingLaneHold → PID) с 3-кадровым гистерезисом и без утечки ground-truth позы',
        'Контроллер моторов Raspberry Pi 5 lgpio 10 kHz с одним TB6612FNG для параллельных пар, потолком 50% 3S PWM, 100 Hz MotorRamp и 250 ms watchdog',
        'Параметрическое OpenSCAD PETG-шасси (149 × 176 × 116.73 мм, общая масса 621.45 г), прошедшее 35/35 цифровых проверок геометрии и 13/13 CAD-тестов',
        'Офлайн-верификация: 31/31 unit-тестов (GPIO doubles), 7/7 acceptance-сценариев IROC (260–332 FPS) и 100% колёс внутри 20 см полосы',
        'Интерактивная витрина на React + TypeScript по адресу autonomous-car.oleksandr-vinichenko.com с multi-arch ARM64 Docker, Caddy TLS и GitLab CI',
      ],
    },
    synthi: {
      title: 'Synthi IDE / Vectant',
      description:
        'Роль бывшего сооснователя browser-based AI IDE с real-time сотрудничеством, remote workspaces и WebRTC hot reload для native и web проектов.',
      longDescription:
        'Synthi, ныне Vectant, — browser IDE, построенный вокруг developer workflows с низкой латентностью. Я участвовал как бывший сооснователь и больше не являюсь активным contributor. Продукт сочетает Next.js editor shell, Node collaboration и workspace orchestration, Rust runtime и hot-reload сервисы через WebRTC, а также FastAPI AI engine для code intelligence, repair и retrieval-backed assistance.',
      features: [
        'Monaco-based browser IDE с workspace management',
        'Real-time multiplayer editing с Yjs и shared presence',
        'Remote terminal, git operations, repo caching и workspace pod spawning',
        'WebRTC compile и run pipeline для native workloads',
        'AI-assisted analysis, structured suggestions, streaming fixes и runtime healing',
        'VS Code server и extension-host bridge для расширенного tooling',
      ],
      metrics: '204k+ LOC - 2 289 commits - задокументированный HMR path 50-200 ms',
      media: [
        { caption: 'IDE shell и workspace view' },
        { caption: 'Editor и collaboration surface' },
        { caption: 'AI и runtime tooling' },
        { caption: 'Remote workspace workflow' },
        { caption: 'Состояние проекта и выполнения' },
        { caption: 'Дополнительная деталь IDE интерфейса' },
        { caption: 'Текущее визуальное состояние продукта' },
      ],
      bullets: [
        'Роль в проекте: бывший сооснователь',
        'Текущий статус: больше не активный contributor',
        'Next.js 15 и React 19 frontend с Monaco, Redux и Tailwind',
        'Node.js collaboration server координирует sessions, files, terminals и pods',
        'Rust HMR system с incremental compilation, state migration и runner supervision',
        'FastAPI AI stack для retrieval, code intelligence, runtime repair и validation',
        'Инфраструктура с Kubernetes, Cloud Run, GCS, Y-Sweet, Redis, LevelDB и Postgres',
        'Текущая публичная ссылка на продукт: vectant.dev',
      ],
    },
    motion: {
      title: 'Motion',
      description:
        'Local-first, CRDT-powered Notion-style workspace app с offline editing, real-time sync и встроенными AI writing tools.',
      longDescription:
        'Motion — desktop-first workspace application, построенный на Tauri. Он сочетает TipTap block editor, on-device SQLite persistence, Yjs CRDT documents, optional SignalR sync и ASP.NET Core backend, чтобы редактирование оставалось быстрым локально, одновременно поддерживая collaboration, media workflows и AI-assisted writing.',
      features: [
        'Block-based rich text editor с custom nodes для media, embeds, math, comments и synced content',
        'Local-first page editing с Yjs persistence в SQLite',
        'Optional real-time remote sync через SignalR с queued offline recovery',
        'Nested pages, breadcrumbs, tabs, command palette, recents и keyboard shortcuts',
        'Export flows для plain text, HTML, Markdown и print/PDF',
        'S3-style asset upload с paste и drag-and-drop media support',
      ],
      metrics: '19 custom editor extensions - 150 отслеживаемых файлов - React + Rust + .NET',
      media: [
        { caption: 'Motion editor и workspace view' },
        { caption: 'Дополнительная деталь интерфейса Motion' },
        { caption: 'Motion landing page и позиционирование продукта' },
        { caption: 'Motion local-first collaborative workspace preview' },
      ],
      bullets: [
        'React 19, TypeScript, TipTap, Tailwind 4, Zustand, TanStack Query, Framer Motion и Yjs на frontend',
        'Tauri 2 и Rust bridge связывают desktop capabilities с local SQLite data store',
        'ASP.NET Core 8 Minimal API и SignalR поддерживают remote workspace и sync services',
        'Remote PostgreSQL хранит server state, тогда как local SQLite делает offline editing быстрым',
        'Самая сложная инженерная область — local-first CRDT sync model от editor state до local persistence и remote reconciliation',
        'Публичный source доступен на vinipux28/motion',
      ],
    },
    dotlink: {
      title: 'DotLink',
      description:
        'Full-stack social platform для developer communities с personalized feeds, real-time messaging, community spaces и AI-assisted post analysis.',
      longDescription:
        'DotLink — широкий social product для developers, а не узкий CRUD app. Он использует layered .NET backend с CQRS, validation, background processing, caching и SignalR, вместе с отдельным React frontend для feed, profile, messaging, community и moderation workflows.',
      features: [
        'Personalized и public feeds с trending posts и tags',
        'JWT auth, password reset и two-factor authentication',
        'Rich user profiles с onboarding, followers, skills и links',
        'Real-time direct messaging, live activity и notifications через SignalR',
        'Community creation, discovery, trending communities и join flows',
        'Post publishing с media upload, voting, comments и threaded replies',
      ],
      metrics: '446 commits - 335 отслеживаемых файлов - 4-layer backend + React frontend',
      media: [
        { caption: 'Главная DotLink application surface' },
        { caption: 'Дополнительный DotLink workflow view' },
      ],
      bullets: [
        'ASP.NET Core 8 backend с MediatR, FluentValidation, Serilog и SignalR',
        'Layered architecture через API, Application, Domain и Infrastructure',
        'PostgreSQL с EF Core, Redis caching, Hangfire jobs и Docker Compose infra',
        'Flexible file storage abstraction с local storage и Cloudinary',
        'AI-assisted post analysis через Groq-backed service',
        'Production traffic metrics в repo не было, но инженерный объём значителен',
      ],
    },
    'atomity-frontend-challenge': {
      title: 'Atomity Frontend Challenge',
      description:
        'Отполированная, анимированная single-section реконструкция Atomity cost-allocation drilldown flow, созданная как сфокусированное frontend engineering упражнение.',
      longDescription:
        'Этот проект демонстрирует, как cloud-optimization UI может переходить от high-level cost allocation к product-level и metric-level investigation без потери ясности, responsiveness или motion quality. Я построил hierarchy и motion system с нуля в одной секции с shared-layout drilldowns, staged count-up animation, responsive card/table/chart behavior и explicit loading, error и success states. Code-quality constraints из brief реализованы напрямую: только self-built components, без pre-made UI library, token-driven styling, reusable structure, caching и prefers-reduced-motion support.',
      features: [
        'Animated scroll-triggered section',
        'Category-to-product-to-metric drilldown',
        '7D, 30D и 90D range controls',
        'Cached async API loading states',
        'Dark/light theme toggle',
        'Accessible keyboard-friendly interactions',
      ],
      metrics: '4 часа сфокусированной разработки - 17 commits - 17 source files',
      media: [
        { caption: 'Atomity cost-allocation drilldown surface' },
        { caption: 'Atomity responsive drilldown и metrics view' },
      ],
      bullets: [
        'Solo implementation с 100% ownership interaction design, components, data fetching, animation, layout, docs и deployment',
        'Next.js 16 frontend с React 19, TypeScript, Tailwind CSS, Framer Motion и TanStack Query',
        'DummyJSON public API data преобразованы в three-level allocation model с cached loading states',
        'Vercel deployment с localStorage-based theme persistence без backend или database',
        'Accessible, responsive behavior на desktop, tablet и mobile с reduced-motion support',
        'Public demo и source завершены за около 4 часа сфокусированной работы',
      ],
    },
    hivemind: {
      title: 'HiveMind: Connect. Conquer. Thrive.',
      description:
        'AI-assisted social productivity app, который превращает личные цели в gamified milestones, quests и verifiable real-world progress.',
      longDescription:
        'HiveMind был создан как hackathon project за два дня, но архитектура уже охватывает Next.js app, PostgreSQL с Prisma и два FastAPI services. Он сочетает roadmap generation, task verification, social features, progression systems и direct messaging в один coherent prototype.',
      features: [
        'AI roadmap generation из user profile и current goals',
        'Manual goal management с milestones, quests и tasks',
        'XP, leveling и recent activity tracking',
        'AI-based task verification из uploaded proof images и notes',
        'Community discovery и follow system',
        'Direct messaging с image attachments',
      ],
      metrics: '40 commits - 110 отслеживаемых файлов - 3-service hackathon architecture',
      media: [
        { caption: 'HiveMind application screenshot' },
        { caption: 'Hackathon demo video' },
      ],
      bullets: [
        'Next.js full-stack app с React 19, TypeScript, Tailwind, shadcn/ui и NextAuth',
        'FastAPI services для roadmap analysis и image-based task verification',
        'Prisma и PostgreSQL для app data, SQLite в AI companion service',
        'Cloudinary-backed proof upload flow в verifier pipeline',
        'Создан за 2 дня с 5 contributors в git history, включая 35 commits, attributed мне',
        'Сильный пример быстрого превращения LLM-heavy concept в working multi-service prototype',
      ],
    },
  },
};
