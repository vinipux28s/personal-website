export type ShowcaseMediaType = 'image' | 'video' | 'pdf';

export interface ShowcaseMedia {
  id: string;
  type: ShowcaseMediaType;
  src?: string;
  thumbnail?: string;
  caption?: string;
  alt?: string;
}

export interface ShowcaseLinks {
  nuget?: string;
  audit?: string;
  demo?: string;
  source?: { url: string; provider: 'github' | 'gitlab' };
  github?: string;
  live?: string;
}

export interface ShowcaseItem {
  id: string;
  title: string;
  description: string;
  longDescription?: string;
  metrics?: string;
  media?: ShowcaseMedia[];
  bullets?: string[];
  tags?: string[];
  links?: ShowcaseLinks;
}
