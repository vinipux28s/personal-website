import type { ShowcaseItem } from '../showcase/showcase-types';

export type AchievementCategory =
  | 'Physics'
  | 'Mathematics'
  | 'Programming'
  | 'English'
  | 'Academic';

export interface AchievementRecord extends ShowcaseItem {
  id: string;
  title: string;
  category: AchievementCategory;
  yearLabel: string;
  featured: boolean;
  bundleCount?: number;
  scope: 'School' | 'Regional' | 'National' | 'International' | 'Academic';
  issuer?: string;
  tags: string[];
}

export const achievementCategories: AchievementCategory[] = [
  'Physics',
  'Mathematics',
  'Programming',
  'English',
  'Academic',
];

export const achievementsData: AchievementRecord[] = [
  {
    id: 'national-physics-bronze',
    title: '3rd Place, National Physics Olympiad',
    description: 'National-level physics distinction earned after advancing through school and regional rounds.',
    longDescription: 'A flagship competitive result that represents the strongest point in the Olympiad record. This entry is intentionally kept standalone and featured because it carries more weight than routine participation certificates.',
    category: 'Physics',
    yearLabel: '2023',
    featured: true,
    scope: 'National',
    issuer: 'National Physics Olympiad',
    metrics: 'Top national placement',
    media: [
      { id: 'physics-national-award', type: 'image', caption: 'National Physics Olympiad diploma' },
      { id: 'physics-national-ceremony', type: 'image', caption: 'Award ceremony certificate photo' },
    ],
    bullets: [
      'Advanced through local and regional qualification rounds',
      'Placed 3rd at the national final stage',
      'Core focus areas included mechanics, electromagnetism, and problem solving',
    ],
    tags: ['Physics', 'Olympiad', 'National', 'Medalist'],
  },
  {
    id: 'regional-physics-bundles',
    title: 'Regional Physics Olympiads (4x)',
    description: 'Bundled regional physics certificates grouped into one archive row to keep the ledger readable.',
    longDescription: 'This row groups multiple regional placements and qualification certificates that matter as a pattern rather than as separate top-level entries. The bundled format keeps the section concise while preserving access to the underlying media and notes.',
    category: 'Physics',
    yearLabel: '2020-2023',
    featured: true,
    bundleCount: 4,
    scope: 'Regional',
    issuer: 'Regional Physics Olympiad',
    metrics: '4 certificates bundled',
    media: [
      { id: 'physics-regional-2020', type: 'image', caption: 'Regional Physics Olympiad certificate, 2020' },
      { id: 'physics-regional-2021', type: 'image', caption: 'Regional Physics Olympiad certificate, 2021' },
      { id: 'physics-regional-2022', type: 'image', caption: 'Regional Physics Olympiad certificate, 2022' },
      { id: 'physics-regional-2023', type: 'image', caption: 'Regional Physics Olympiad certificate, 2023' },
    ],
    bullets: [
      'Represents consistent qualification and participation across multiple years',
      'Grouped intentionally to avoid inflating the archive with near-identical entries',
      'Good place to attach scans for each yearly diploma',
    ],
    tags: ['Physics', 'Regional', 'Bundle', 'Consistency'],
  },
  {
    id: 'regional-math-bundle',
    title: 'Regional Mathematics Competitions (5x)',
    description: 'Five regional mathematics competition results grouped into a single row item.',
    longDescription: 'Mathematics certificates tend to arrive in clusters and become noisy when listed one-by-one. This grouped entry is meant for exactly that case: one concise row, all relevant evidence inside the modal.',
    category: 'Mathematics',
    yearLabel: '2019-2023',
    featured: false,
    bundleCount: 5,
    scope: 'Regional',
    issuer: 'Regional Mathematics Olympiad',
    metrics: '5 certificates bundled',
    media: [
      { id: 'math-regional-2019', type: 'image', caption: 'Regional mathematics certificate, 2019' },
      { id: 'math-regional-2020', type: 'image', caption: 'Regional mathematics certificate, 2020' },
      { id: 'math-regional-2021', type: 'image', caption: 'Regional mathematics certificate, 2021' },
      { id: 'math-regional-2022', type: 'image', caption: 'Regional mathematics certificate, 2022' },
      { id: 'math-regional-2023', type: 'image', caption: 'Regional mathematics certificate, 2023' },
    ],
    bullets: [
      'Structured as one summary record instead of five repetitive rows',
      'Useful for showing depth without sacrificing readability',
      'Can be expanded later with per-year notes if one result deserves to break out',
    ],
    tags: ['Mathematics', 'Regional', 'Bundle'],
  },
  {
    id: 'programming-certificates',
    title: 'Programming Certifications & Course Distinctions (3x)',
    description: 'Grouped programming-related certificates, coursework recognitions, and class distinctions.',
    longDescription: 'This record consolidates smaller programming certificates that support the technical story but do not each need individual screen real estate in the main ledger.',
    category: 'Programming',
    yearLabel: '2023-2024',
    featured: true,
    bundleCount: 3,
    scope: 'Academic',
    issuer: 'VSCPI Burgas',
    metrics: 'Technical coursework',
    media: [
      { id: 'programming-certificate-1', type: 'image', caption: 'Advanced programming distinction' },
      { id: 'programming-certificate-2', type: 'image', caption: 'Algorithms coursework certificate' },
      { id: 'programming-certificate-3', type: 'image', caption: 'Top performance classroom award' },
    ],
    bullets: [
      'Covers advanced programming, algorithmic reasoning, and technical coursework',
      'Supports the engineering side of the portfolio outside competition results',
      'Good candidate for adding actual certificate scans later',
    ],
    tags: ['Programming', 'Academic', 'Certificates'],
  },
  {
    id: 'english-olympiads',
    title: 'English Olympiads & Language Competitions (4x)',
    description: 'Bundled language competition certificates across school and regional formats.',
    longDescription: 'Language competitions matter for communication breadth, but they should not dominate a technical ledger. This grouped record keeps them visible and compact.',
    category: 'English',
    yearLabel: '2019-2022',
    featured: false,
    bundleCount: 4,
    scope: 'Regional',
    issuer: 'Regional English Competition Circuit',
    metrics: '4 certificates bundled',
    media: [
      { id: 'english-1', type: 'image', caption: 'English competition certificate, 2019' },
      { id: 'english-2', type: 'image', caption: 'English competition certificate, 2020' },
      { id: 'english-3', type: 'image', caption: 'English competition certificate, 2021' },
      { id: 'english-4', type: 'image', caption: 'English competition certificate, 2022' },
    ],
    bullets: [
      'Shows communication range beyond STEM competitions',
      'Bundled to preserve balance in the archive',
    ],
    tags: ['English', 'Regional', 'Bundle'],
  },
  {
    id: 'lyceum-honors',
    title: 'Physics & Math Lyceum Honor Graduate',
    description: 'Graduated with distinction from a physics and mathematics lyceum.',
    longDescription: 'This record serves as the strongest academic summary line outside Olympiads and helps explain the depth behind the competition timeline.',
    category: 'Academic',
    yearLabel: '2023',
    featured: true,
    scope: 'School',
    issuer: 'Kharkiv Physics & Math Lyceum No. 27',
    metrics: 'Graduated with distinction',
    media: [
      { id: 'lyceum-diploma', type: 'image', caption: 'Honor graduate diploma' },
    ],
    bullets: [
      'Strong academic foundation in mathematics and physics',
      'Pairs naturally with Olympiad achievements in the same period',
    ],
    tags: ['Academic', 'Graduation', 'Honors'],
  },
];
