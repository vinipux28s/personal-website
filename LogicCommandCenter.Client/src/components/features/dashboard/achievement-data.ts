import type { ShowcaseItem } from '../showcase/showcase-types';

export type AchievementCategory =
  | 'Physics'
  | 'Mathematics'
  | 'Programming'
  | 'Languages'
  | 'Certifications'
  | 'Academic';

export interface AchievementRecord extends ShowcaseItem {
  id: string;
  title: string;
  category: AchievementCategory;
  yearLabel: string;
  featured: boolean;
  placement?: number;
  bundleCount?: number;
  scope: 'School' | 'Regional' | 'National' | 'International' | 'Academic';
  issuer?: string;
  tags: string[];
}

const asset = (fileName: string) => encodeURI(`/${fileName}`);

export const achievementCategories: AchievementCategory[] = [
  'Physics',
  'Mathematics',
  'Programming',
  'Languages',
  'Certifications',
  'Academic',
];

export const achievementSpotlightIds = [
  'proggy-buggy-amateurs-second-2026',
  'aibest-tech-academy-2026-winner-tech-lead',
  'cambridge-c1-advanced-grade-a-c2-2026',
] as const;

const scopeOrder: Record<AchievementRecord['scope'], number> = {
  International: 0, National: 1, Regional: 2, School: 3, Academic: 4,
};

// Ranked results lead credentials; facts, never translated titles, determine prestige.
export function compareAchievements(left: AchievementRecord, right: AchievementRecord) {
  return Number(left.placement === undefined) - Number(right.placement === undefined)
    || scopeOrder[left.scope] - scopeOrder[right.scope]
    || (left.placement ?? Infinity) - (right.placement ?? Infinity)
    || Number(right.yearLabel) - Number(left.yearLabel)
    || left.id.localeCompare(right.id);
}

export const achievementsData: AchievementRecord[] = [
  {
    id: 'autumn-national-physics-2024',
    title: 'III Prize, Autumn National Physics Competition',
    description: 'Third-prize result in the Bulgarian autumn national physics competition for IV competition group.',
    longDescription: 'Official certificate issued in Burgas for a third-prize finish at the autumn national physics competition. This is one of the strongest recent science competition results in the archive and merits a featured slot.',
    category: 'Physics',
    yearLabel: '2024',
    placement: 3,
    featured: true,
    scope: 'National',
    issuer: 'Ministry of Education and Science of Bulgaria / RUE Burgas',
    metrics: 'III prize, IV competition group',
    media: [
      {
        id: 'autumn-national-physics-2024-proof',
        type: 'image',
        src: asset('24-25_gr_physics_national_bg.jpg'),
        caption: 'Official certificate from the Autumn National Physics Competition, Burgas',
      },
    ],
    links: {
      live: asset('24-25_gr_physics_national_bg.jpg'),
    },
    bullets: [
      'Held in Burgas on 8-10 November 2024',
      'Awarded for IV competition group',
      'Issued under the Bulgarian national education competition circuit',
    ],
    tags: ['Physics', 'National', 'Bulgaria', 'Competition'],
  },
  {
    id: 'rotary-math-first-2024',
    title: '1st Place, Rotary Club Bourgas Math Competition',
    description: 'First place in the mathematics and applications of mathematics competition organized in Burgas.',
    longDescription: 'A first-place result from the Rotary Club Bourgas mathematics competition held on 26 October 2024. The certificate explicitly records the placement and school affiliation in Burgas.',
    category: 'Mathematics',
    yearLabel: '2024',
    placement: 1,
    featured: true,
    scope: 'Regional',
    issuer: 'Rotary Club Bourgas',
    metrics: '1st place',
    media: [
      {
        id: 'rotary-math-first-2024-proof',
        type: 'image',
        src: asset('24-25_math_burgas_rotary_club.jpg'),
        caption: 'Certificate for first place in the Rotary Club Bourgas mathematics competition',
      },
    ],
    links: {
      live: asset('24-25_math_burgas_rotary_club.jpg'),
    },
    bullets: [
      'Competition date listed as 26 October 2024',
      'Certificate issued in Burgas on 9 November 2024',
      'Awarded while studying at PGKPI, Burgas',
    ],
    tags: ['Mathematics', 'Regional', '1st Place', 'Burgas'],
  },
  {
    id: 'code-of-the-future-2025',
    title: 'Code of the Future Recognition',
    description: 'School recognition for strong results across mathematics, English, German, physics, and information technologies.',
    longDescription: 'This certificate from PGKPI Burgas recognizes high achievement across multiple academic and technical subjects during the 2024/2025 school year. It is broader than a single Olympiad result and works as a strong summary of sustained school performance.',
    category: 'Academic',
    yearLabel: '2025',
    featured: true,
    scope: 'School',
    issuer: 'PGKPI Burgas',
    metrics: 'Multi-subject honors',
    media: [
      {
        id: 'code-of-the-future-2025-proof',
        type: 'image',
        src: asset('code-of-the-future-24-25.jpg'),
        caption: 'Code of the Future certificate for the 2024/2025 school year',
      },
    ],
    links: {
      live: asset('code-of-the-future-24-25.jpg'),
    },
    bullets: [
      'Fields listed on the certificate include mathematics, English, German, physics, and IT',
      'Issued for the 2024/2025 учебна година',
      'Signed by the director of PGKPI Burgas',
    ],
    tags: ['Academic', 'School', 'Honors', 'Multi-Disciplinary'],
  },
  {
    id: 'microsoft-csharp-applied-skills-2025',
    title: 'Microsoft Applied Skills: C# Classes, Properties, and Methods',
    description: 'Microsoft Applied Skills credential for core object-oriented C# concepts.',
    longDescription: 'Verified Microsoft credential earned on 1 October 2025 for completing the Applied Skills assessment covering classes, properties, and methods in C#.',
    category: 'Certifications',
    yearLabel: '2025',
    featured: false,
    scope: 'International',
    issuer: 'Microsoft',
    metrics: 'Applied Skills credential',
    media: [
      {
        id: 'microsoft-csharp-applied-skills-2025-proof',
        type: 'image',
        src: asset('MicrosoftCS_Credential_2025.png'),
        caption: 'Microsoft Applied Skills credential for C# classes, properties, and methods',
      },
    ],
    links: {
      live: asset('MicrosoftCS_Credential_2025.png'),
    },
    bullets: [
      'Credential ID shown on the certificate: E48BD0905D7ABB74',
      'Earned on 1 October 2025',
      'Focuses on practical C# fundamentals rather than passive course completion',
    ],
    tags: ['Programming', 'C#', 'Microsoft', '.NET'],
  },
  {
    id: 'excel-associate-2026',
    title: 'Microsoft Office Specialist: Excel Associate',
    description: 'Microsoft 365 Excel Associate certification with a five-year validity window.',
    longDescription: 'Formal Excel Associate certification earned through Microsoft 365 Apps. The certificate records the issue date and certificate code and adds a recognized productivity credential to the technical portfolio.',
    category: 'Certifications',
    yearLabel: '2026',
    featured: false,
    scope: 'International',
    issuer: 'Microsoft',
    metrics: 'Excel Associate',
    media: [
      {
        id: 'excel-associate-badge',
        type: 'image',
        src: asset('microsoft-office-specialist-excel-associate-microsoft-365-apps.png'),
        caption: 'Microsoft Office Specialist Excel Associate badge',
      },
      {
        id: 'excel-associate-certificate',
        type: 'pdf',
        src: asset('Cert52883113524.pdf'),
        caption: 'Microsoft Office Specialist Excel Associate certificate',
      },
      {
        id: 'excel-associate-score',
        type: 'pdf',
        src: asset('Result368153837137.pdf'),
        caption: 'Microsoft Office Specialist Excel Associate Score Report',
      }
    ],
    links: {
      live: asset('Cert52883113524.pdf'),
    },
    bullets: [
      'Issued on 25 April 2026',
      'Certificate code shown on the credential: ySNQ-DkNY',
      'Certificate states a five-year validity period after issue',
    ],
    tags: ['Excel', 'Microsoft', 'Certification', 'Productivity'],
  },
  {
    id: 'it-essentials-2025',
    title: 'Cisco IT Essentials: PC Hardware and Software',
    description: 'Cisco Networking Academy completion certificate for IT Essentials.',
    longDescription: 'Completion certificate from the Cisco Networking Academy program covering PC hardware, software, and core support fundamentals. This is a clean, vendor-backed credential rather than a local participation note.',
    category: 'Certifications',
    yearLabel: '2025',
    featured: false,
    scope: 'International',
    issuer: 'Cisco Networking Academy',
    metrics: 'Completed 31 Jan 2025',
    media: [
      {
        id: 'it-essentials-2025-certificate',
        type: 'pdf',
        src: asset('24-25_IT_Essentials_certificate_vooleksandrov22-codingburgas-bg_68fd9354-bc6d-47c7-b973-cb4e5e6bd861.pdf'),
        caption: 'Cisco IT Essentials completion certificate',
      },
    ],
    links: {
      live: asset('24-25_IT_Essentials_certificate_vooleksandrov22-codingburgas-bg_68fd9354-bc6d-47c7-b973-cb4e5e6bd861.pdf'),
    },
    bullets: [
      'Awarded to Oleksandr Vinichenko through the Cisco Networking Academy program',
      'Certificate date: 31 January 2025',
      'Covers foundational hardware and software support knowledge',
    ],
    tags: ['Cisco', 'IT', 'Hardware', 'Networking'],
  },
  {
    id: 'network-defense-2024',
    title: 'Cisco Network Defense',
    description: 'Cisco Networking Academy certificate in network defense fundamentals.',
    longDescription: 'Certificate awarded through the Cisco Networking Academy program and issued via the Vocational School for Computer Programming and Innovation. It adds an applied cybersecurity signal to the achievement set.',
    category: 'Certifications',
    yearLabel: '2024',
    featured: false,
    scope: 'International',
    issuer: 'Cisco Networking Academy / VSCPI Burgas',
    metrics: 'Completed 30 Oct 2024',
    media: [
      {
        id: 'network-defense-2024-certificate',
        type: 'pdf',
        src: asset('Network_Defense_certificate_vooleksandrov22-codingburgas-bg_d9856d1e-17da-4366-b954-95bc29583712.pdf'),
        caption: 'Cisco Network Defense certificate',
      },
    ],
    links: {
      live: asset('Network_Defense_certificate_vooleksandrov22-codingburgas-bg_d9856d1e-17da-4366-b954-95bc29583712.pdf'),
    },
    bullets: [
      'Awarded through Cisco Networking Academy',
      'Instructor listed on the certificate: Krasimir Vatev',
      'Completion date: 30 October 2024',
    ],
    tags: ['Cybersecurity', 'Cisco', 'Networking', 'Defense'],
  },
  {
    id: 'python-qt-school-2022',
    title: 'Python Programming Foundations, 128 Hours',
    description: 'Completed a 128-hour professional programming foundations program in Python at Kit IT School.',
    longDescription: 'The certificate states that the program ran from 5 September 2021 to 30 May 2022 and covered the foundations of professional programming in Python. This is one of the earliest concrete programming artifacts in the archive.',
    category: 'Programming',
    yearLabel: '2022',
    featured: false,
    scope: 'Academic',
    issuer: 'Навчальний центр комп’ютерних технологій «Кит»',
    metrics: '128 hours',
    links: {
      live: asset('Сертификат_Python_2022_Вініченку_Олександру_ — копия.pdf'),
    },
    bullets: [
      'Training period listed as 05.09.2021 to 30.05.2022',
      'Program title: Основи професійного програмування на мові Python',
      'Certificate issued by Kit IT School',
    ],
    tags: ['Python', 'Programming', 'Coursework', '2022'],
  },
  {
    id: 'javascript-sololearn-2024',
    title: 'JavaScript Certificate',
    description: 'JavaScript certificate earned on SoloLearn.',
    longDescription: 'A short-form JavaScript credential showing completed assessment work and recorded issue date. It is lighter than the Microsoft and Cisco credentials, but still a real, verifiable artifact.',
    category: 'Certifications',
    yearLabel: '2024',
    featured: false,
    scope: 'International',
    issuer: 'SoloLearn',
    metrics: 'Issued 18 Jun 2024',
    media: [
      {
        id: 'javascript-sololearn-2024-certificate',
        type: 'pdf',
        src: asset('Cert7618322268.pdf'),
        caption: 'SoloLearn JavaScript certificate',
      },
    ],
    links: {
      live: asset('Cert7618322268.pdf'),
    },
    bullets: [
      'Certificate holder: Vinichenko Oleksandr Oleksandrov',
      'Issue date shown on the certificate: 18 June 2024',
      'Certificate code shown on the PDF: 5x9a-4wbN',
    ],
    tags: ['JavaScript', 'SoloLearn', 'Frontend', 'Certificate'],
  },
  {
    id: 'java-sololearn-2025',
    title: 'Java Certificate',
    description: 'Java certificate earned on SoloLearn.',
    longDescription: 'A verifiable Java certificate issued through SoloLearn. It supports general-purpose programming breadth alongside the stronger web and systems credentials in the vault.',
    category: 'Certifications',
    yearLabel: '2025',
    featured: false,
    scope: 'International',
    issuer: 'SoloLearn',
    metrics: 'Issued 18 Dec 2025',
    media: [
      {
        id: 'java-sololearn-2025-certificate',
        type: 'pdf',
        src: asset('Cert69283143599.pdf'),
        caption: 'SoloLearn Java certificate',
      },
    ],
    links: {
      live: asset('Cert69283143599.pdf'),
    },
    bullets: [
      'Issued on 18 December 2025',
      'Certificate code shown on the PDF: wam94-FaSp',
      'Certificate states a five-year validity window after issue',
    ],
    tags: ['Java', 'SoloLearn', 'Programming', 'Certificate'],
  },
  {
    id: 'cloud-intro-ibm-2026',
    title: 'IBM Introduction to Cloud',
    description: 'IBM Cognitive Class certificate in cloud fundamentals.',
    longDescription: 'Cloud fundamentals certificate from IBM Developer Skills Network via Cognitive Class, issued on 11 March 2026.',
    category: 'Certifications',
    yearLabel: '2026',
    featured: false,
    scope: 'International',
    issuer: 'IBM / Cognitive Class',
    metrics: 'Issued 11 Mar 2026',
    media: [
      {
        id: 'cloud-intro-ibm-2026-certificate',
        type: 'pdf',
        src: asset('IBM CC0101EN Certificate _ Cognitive Class.pdf'),
        caption: 'IBM Introduction to Cloud certificate',
      },
    ],
    links: {
      live: asset('IBM CC0101EN Certificate _ Cognitive Class.pdf'),
    },
    bullets: [
      'Course code: CC0101EN',
      'Powered by IBM Developer Skills Network',
      'Verifiable via the Cognitive Class certificate page',
    ],
    tags: ['Cloud', 'IBM', 'Cognitive Class', 'Certificate'],
  },
  {
    id: 'docker-essentials-ibm-2026',
    title: 'IBM Docker Essentials: A Developer Introduction',
    description: 'IBM Cognitive Class certificate in Docker fundamentals.',
    longDescription: 'Containerization-focused IBM course certificate issued by Cognitive Class. It complements the broader cloud and Kubernetes entries with a more concrete developer tooling layer.',
    category: 'Certifications',
    yearLabel: '2026',
    featured: false,
    scope: 'International',
    issuer: 'IBM / Cognitive Class',
    metrics: 'Issued 11 Mar 2026',
    media: [
      {
        id: 'docker-essentials-ibm-2026-certificate',
        type: 'pdf',
        src: asset('IBM CO0101EN Certificate _ Cognitive Class.pdf'),
        caption: 'IBM Docker Essentials certificate',
      },
    ],
    links: {
      live: asset('IBM CO0101EN Certificate _ Cognitive Class.pdf'),
    },
    bullets: [
      'Course code: CO0101EN',
      'Course title explicitly names Docker developer fundamentals',
      'Issued on 11 March 2026',
    ],
    tags: ['Docker', 'IBM', 'DevOps', 'Containers'],
  },
  {
    id: 'kubernetes-datacamp-2026',
    title: 'Introduction to Kubernetes',
    description: 'DataCamp certificate for introductory Kubernetes coursework.',
    longDescription: 'Short-form Kubernetes certificate from DataCamp completed on 10 March 2026. It is not a full platform certification, but it is a concrete, dated artifact showing exposure to container orchestration concepts.',
    category: 'Certifications',
    yearLabel: '2026',
    featured: false,
    scope: 'International',
    issuer: 'DataCamp',
    metrics: '3 hours',
    media: [
      {
        id: 'kubernetes-datacamp-2026-certificate',
        type: 'pdf',
        src: asset('certificate.pdf'),
        caption: 'DataCamp Introduction to Kubernetes certificate',
      },
    ],
    links: {
      live: asset('certificate.pdf'),
    },
    bullets: [
      'Completed on 10 March 2026',
      'Recorded course length: 3 hours',
      'Certificate number on the PDF: #46,684,185',
    ],
    tags: ['Kubernetes', 'DataCamp', 'DevOps', 'Containers'],
  },
  {
    id: 'data-science-methodology-ibm-2026',
    title: 'IBM Data Science Methodology',
    description: 'IBM Cognitive Class certificate in data science methodology.',
    longDescription: 'Certificate issued by Cognitive Class on behalf of IBM Developer Skills Network for Data Science Methodology. It broadens the portfolio slightly outside application engineering into structured analytical workflow.',
    category: 'Certifications',
    yearLabel: '2026',
    featured: false,
    scope: 'International',
    issuer: 'IBM / Cognitive Class',
    metrics: 'Issued 12 Mar 2026',
    media: [
      {
        id: 'data-science-methodology-ibm-2026-certificate',
        type: 'pdf',
        src: asset('IBM DS0103EN Certificate _ Cognitive Class.pdf'),
        caption: 'IBM Data Science Methodology certificate',
      },
    ],
    links: {
      live: asset('IBM DS0103EN Certificate _ Cognitive Class.pdf'),
    },
    bullets: [
      'Course code: DS0103EN',
      'Issued on 12 March 2026',
      'Powered by IBM Developer Skills Network',
    ],
    tags: ['Data Science', 'IBM', 'Methodology', 'Certificate'],
  },
  {
    id: 'aibest-tech-academy-2025',
    title: 'AIBEST Tech Academy Certificate',
    description: 'Certificate for participation and strong performance at the 3rd AIBEST Tech Academy in Burgas.',
    longDescription: 'Certificate awarded by AIBEST for participation and strong representation at the third Tech Academy in Burgas. It is not a vendor exam credential, but it is a meaningful local technology program recognition.',
    category: 'Programming',
    yearLabel: '2025',
    featured: false,
    scope: 'Regional',
    issuer: 'AIBEST',
    metrics: 'Burgas, 28 Jul 2025',
    media: [
      {
        id: 'aibest-tech-academy-2025-certificate',
        type: 'pdf',
        src: asset('2025_aibest_hackaton.pdf'),
        caption: 'AIBEST Tech Academy certificate',
      },
    ],
    links: {
      live: asset('2025_aibest_hackaton.pdf'),
    },
    bullets: [
      'Certificate text mentions participation and excellent presentation',
      'Issued in Burgas on 28 July 2025',
      'Signed by the executive director of AIBEST',
    ],
    tags: ['AIBEST', 'Tech Academy', 'Burgas', 'Programming'],
  },
  {
    id: 'lyceum-physics-intellect-27',
    title: 'I Degree, Physics Olympiad "Intellect-27"',
    description: 'First-degree diploma from the Kharkiv Physics and Mathematics Lyceum No. 27 physics olympiad.',
    longDescription: 'Diploma issued by Kharkiv Physics and Mathematics Scientific Lyceum No. 27 for a first-degree result in the school physics olympiad "Intellect-27". The scan does not show a clean year marker, so the entry keeps the school context explicit instead.',
    category: 'Physics',
    yearLabel: '2025',
    featured: true,
    scope: 'School',
    issuer: 'Kharkiv Physics and Mathematics Scientific Lyceum No. 27',
    metrics: 'I degree',
    media: [
      {
        id: 'lyceum-physics-intellect-27-certificate',
        type: 'pdf',
        src: asset('25-26-physics-1st.pdf'),
        caption: 'Physics Olympiad "Intellect-27" diploma',
      },
    ],
    links: {
      live: asset('25-26-physics-1st.pdf'),
    },
    bullets: [
      'Awarded to Oleksandr Vinichenko, class 11-2',
      'Issued for victory in the physics olympiad "Intellect-27"',
      'Signed by Yuliia Yeremenko',
    ],
    tags: ['Physics', 'Olympiad', 'Lyceum', 'Kharkiv'],
  },
  {
    id: 'lyceum-astronomy-intellect-27',
    title: 'III Degree, Astronomy Olympiad "Intellect-27"',
    description: 'Third-degree diploma from the Kharkiv Physics and Mathematics Lyceum No. 27 astronomy olympiad.',
    longDescription: 'Diploma issued by Kharkiv Physics and Mathematics Scientific Lyceum No. 27 for a third-degree result in the school astronomy olympiad "Intellect-27".',
    category: 'Physics',
    yearLabel: '2025',
    featured: true,
    scope: 'School',
    issuer: 'Kharkiv Physics and Mathematics Scientific Lyceum No. 27',
    metrics: 'III degree',
    media: [
      {
        id: 'lyceum-astronomy-intellect-27-certificate',
        type: 'pdf',
        src: asset('25-26-astronomiq-1st.pdf'),
        caption: 'Astronomy Olympiad "Intellect-27" diploma',
      },
    ],
    links: {
      live: asset('25-26-astronomiq-1st.pdf'),
    },
    bullets: [
      'Awarded to Oleksandr Vinichenko, class 11-2',
      'Issued for victory in the astronomy olympiad "Intellect-27"',
      'Signed by Yuliia Yeremenko',
    ],
    tags: ['Astronomy', 'Olympiad', 'Lyceum', 'Kharkiv'],
  },
  {
    id: 'chemistry-tournament-2022',
    title: 'Victory, XXIV Mechnikov Chemistry-Biology Tournament',
    description: 'University-issued congratulatory diploma recognizing victory in the XXIV chemistry-biology tournament named after I. I. Mechnikov.',
    longDescription: 'The diploma from V. N. Karazin Kharkiv National University congratulates Oleksandr Vinichenko on winning the XXIV chemistry-biology tournament named after I. I. Mechnikov, held on 27 November 2022 at the chemistry faculty.',
    category: 'Academic',
    yearLabel: '2022',
    placement: 1,
    featured: false,
    scope: 'Regional',
    issuer: 'V. N. Karazin Kharkiv National University, Chemistry Faculty',
    metrics: 'Tournament winner',
    media: [
      {
        id: 'chemistry-tournament-2022-proof',
        type: 'image',
        src: asset('Грамота2022_с_именами_химия — копия.jpg'),
        caption: 'Congratulatory diploma for victory in the XXIV Mechnikov chemistry-biology tournament',
      },
    ],
    links: {
      live: asset('Грамота2022_с_именами_химия — копия.jpg'),
    },
    bullets: [
      'Tournament held on 27 November 2022',
      'Issued by the chemistry faculty of Karazin University',
      'Text explicitly congratulates the recipient on the victory',
    ],
    tags: ['Chemistry', 'Biology', 'Tournament', 'University'],
  },
  {
    id: 'mos-bulgaria-national-2026',
    title: '4th Place, Microsoft Office Specialist Bulgaria National Championship',
    description: 'Placed fourth in the Bulgaria national championship for Microsoft Office Specialist in Microsoft Excel (Microsoft 365 Apps).',
    longDescription: 'The photographed certificate shows Oleksandr Vinichenko placing 4th in the Microsoft Office Specialist Bulgaria national championship in 2026 for Microsoft Excel (Microsoft 365 Apps). This is a strong competitive result on top of the underlying certification track.',
    category: 'Certifications',
    yearLabel: '2026',
    placement: 4,
    featured: false,
    scope: 'National',
    issuer: 'Microsoft Office Specialist / Certiport',
    metrics: '4th place, Bulgaria national championship',
    media: [
      {
        id: 'mos-bulgaria-national-2026-photo',
        type: 'image',
        src: asset('photo_2026-05-22_16-20-04.jpg'),
        caption: 'Photograph of the Microsoft Office Specialist championship certificate',
      },
    ],
    links: {
      live: asset('photo_2026-05-22_16-20-04.jpg'),
    },
    bullets: [
      'Certificate text shows Microsoft Excel (Microsoft 365 Apps)',
      'Placement shown on the document: 4 place',
      'Competition scope shown on the document: Bulgaria national championship 2026',
    ],
    tags: ['Microsoft', 'Excel', 'Office Specialist', 'National', 'Competition'],
  },
  {
    id: 'aibest-tech-academy-2026-winner-tech-lead',
    title: '1st Place, AIBEST Tech Academy 2026',
    description: 'Won AIBEST Tech Academy 2026 with team Hades while serving as proactive Tech Lead.',
    longDescription: 'Team Hades placed first at the intensive three-week AIBEST Tech Academy 2026 in Burgas, competing against 20 teams and more than 150 participants from 7 schools. The project was built in a real commercial IT production format and evaluated by a jury with representatives from SoftServe, EPAM, Scalefocus, educational institutions, and Burgas Municipality. Oleksandr led the technical architecture, task distribution, team momentum, and engineering direction, earning public mentor recognition for leadership and decisive contribution to the win.',
    category: 'Programming',
    yearLabel: '2026',
    placement: 1,
    featured: true,
    scope: 'Regional',
    issuer: 'AIBEST / SoftServe / Burgas Municipality',
    metrics: '1st place, Tech Lead, 20 teams, 150+ participants',
    media: [
      {
        id: 'aibest-tech-academy-2026-01',
        type: 'image',
        src: asset('aibest-tech-academy-2026-01.png'),
        caption: 'AIBEST Tech Academy 2026 award proof',
      },
      {
        id: 'aibest-tech-academy-2026-02',
        type: 'image',
        src: asset('aibest-tech-academy-2026-02.png'),
        caption: 'AIBEST Tech Academy 2026 team proof',
      },
      ...Array.from({ length: 10 }, (_, index) => ({
        id: `aibest-tech-academy-2026-${String(index + 3).padStart(2, '0')}`,
        type: 'image' as const,
        src: asset(`aibest-tech-academy-2026-${String(index + 3).padStart(2, '0')}.jpg`),
        caption: `AIBEST Tech Academy 2026 event photo ${index + 1}`,
      })),
    ],
    links: {
      source: { url: 'https://gitlab.com/vinipux28/hades-school-events', provider: 'gitlab' },
      live: 'https://www.linkedin.com/feed/update/urn:li:activity:7480332447788851200/',
    },
    bullets: [
      'Led team Hades through a three-week commercial-style software build',
      'Owned technical architecture, task distribution, and engineering guidance',
      'Received public recognition from mentor Eugene Voronko, Low-Code Engineer at SoftServe',
    ],
    tags: ['AIBEST', 'Tech Lead', 'Hackathon', 'SoftServe', 'Leadership'],
  },
  {
    id: 'proggy-buggy-amateurs-second-2026',
    title: '2nd Place, International Proggy-Buggy Contest 2026',
    description: 'Placed 2nd in the Amateurs category at the International Programming Proggy-Buggy Contest 2026.',
    longDescription: 'Competitive programming result recognized by DataArt Bulgaria. The contest required fast algorithmic thinking, strong data-structure fluency, and accurate mathematical and logical problem solving under time pressure.',
    category: 'Programming',
    yearLabel: '2026',
    placement: 2,
    featured: true,
    scope: 'International',
    issuer: 'DataArt Bulgaria',
    metrics: '2nd place, Amateurs category',
    media: [
      {
        id: 'proggy-buggy-2026-2nd-place-proof',
        type: 'image',
        src: asset('proggy-buggy-2026-2nd-place.png'),
        caption: 'International Proggy-Buggy Contest 2026 result proof',
      },
    ],
    links: {
      live: "https://www.facebook.com/share/p/1DGZgfnMUZ/",
    },
    bullets: [
      'International programming contest result in the Amateurs category',
      'Demonstrated speed across algorithmic, mathematical, and logic-heavy tasks',
      'Achievement was officially noted and published by DataArt Bulgaria',
    ],
    tags: ['Competitive Programming', 'Algorithms', 'DataArt', 'International'],
  },
  {
    id: 'cambridge-c1-advanced-grade-a-c2-2026',
    title: 'Cambridge C1 Advanced, Grade A - CEFR C2',
    description: 'Earned Cambridge C1 Advanced with Grade A and 202/210 overall, officially certifying CEFR C2 English proficiency.',
    longDescription: 'Passed the Cambridge C1 Advanced exam with Pass at Grade A and an overall Cambridge English Scale score of 202 out of 210, which formally maps to CEFR Level C2. The result includes perfect 210/210 scores in Reading and Use of English, supporting confident technical documentation, architecture discussion, and work in international engineering teams.',
    category: 'Languages',
    yearLabel: '2026',
    featured: true,
    scope: 'International',
    issuer: 'Cambridge English',
    metrics: '202/210 overall, Grade A, CEFR C2',
    media: [
      {
        id: 'cambridge-c1-advanced-c2-2026-proof',
        type: 'image',
        src: asset('cambridge-c1-advanced-c2-2026.png'),
        caption: 'Cambridge C1 Advanced Grade A / CEFR C2 result proof',
      },
    ],
    links: {
      live: asset('cambridge-c1-advanced-c2-2026.png'),
    },
    bullets: [
      'Perfect 210/210 in Reading and Use of English',
      'Exam preparation and organization supported by PGKPI Burgas',
      'Long-term language foundation developed from childhood with teacher Elena Koroleva',
    ],
    tags: ['English', 'Cambridge', 'C2', 'C1 Advanced', 'Languages'],
  },
  {
    id: 'goethe-zertifikat-b1-german-2026',
    title: 'Goethe-Zertifikat B1 in German',
    description: 'Earned the Goethe-Zertifikat B1 ahead of the standard school A2 track for 11th and 12th grade.',
    longDescription: 'Passed the international Goethe-Zertifikat B1 German exam ahead of the standard school level, which was still focused on A2 material for 11th and 12th grade. The result reflects independent discipline, academic growth focus, and additional study organized by teacher Nadejda Apostolova.',
    category: 'Languages',
    yearLabel: '2026',
    featured: false,
    scope: 'International',
    issuer: 'Goethe-Institut',
    metrics: 'B1 certified German',
    media: [
      {
        id: 'goethe-zertifikat-b1-2026-proof',
        type: 'image',
        src: asset('goethe-zertifikat-b1-2026.png'),
        caption: 'Goethe-Zertifikat B1 result proof',
      },
    ],
    links: {
      live: asset('goethe-zertifikat-b1-2026.png'),
    },
    bullets: [
      'International German-language certificate at CEFR B1',
      'Completed ahead of the regular school A2 progression',
      'Supported by additional classes organized by Nadejda Apostolova',
    ],
    tags: ['German', 'Goethe', 'B1', 'Languages', 'Certificate'],
  },
  {
    id: 'educative-highest-paid-engineer-2026',
    title: 'Educative: Become the Highest Paid Engineer at Your Company',
    description: 'Educative completion certificate for a 3-hour engineering career growth course.',
    longDescription: 'Completion certificate issued by Educative for the course "Become the Highest Paid Engineer at Your Company". The certificate is dated 10 March 2026 and records a 3-hour course duration, adding a concise professional-development artifact focused on engineering career leverage.',
    category: 'Academic',
    yearLabel: '2026',
    featured: false,
    scope: 'International',
    issuer: 'Educative',
    metrics: '3 hours, issued 10 Mar 2026',
    media: [
      {
        id: 'educative-highest-paid-engineer-2026-image',
        type: 'image',
        src: asset('educative-highest-paid-engineer-2026.jpg'),
        caption: 'Educative completion certificate preview',
      },
      {
        id: 'educative-highest-paid-engineer-2026-pdf',
        type: 'pdf',
        src: asset('educative-highest-paid-engineer-2026.pdf'),
        caption: 'Educative completion certificate PDF',
      },
    ],
    links: {
      live: asset('educative-highest-paid-engineer-2026.pdf'),
    },
    bullets: [
      'Certificate holder: Oleksandr Vinichenko',
      'Issue date shown on the certificate: 2026-03-10',
      'Certification ID shown on the certificate: X6EJPZiqrz5O6EpDmsMMKOnvKXOOhL',
    ],
    tags: ['Educative', 'Career Growth', 'Engineering', 'Certificate'],
  },
];
