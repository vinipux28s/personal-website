import type { ComponentType } from 'react';
import { Globe, Rocket, Tag } from 'lucide-react';
import {
  SiCaddy,
  SiDocker,
  SiDotnet,
  SiFastapi,
  SiGithubactions,
  SiGitlab,
  SiGooglecloud,
  SiKubernetes,
  SiLinux,
  SiNextdotjs,
  SiNodedotjs,
  SiOpenai,
  SiOpencv,
  SiOpenscad,
  SiPostgresql,
  SiPrisma,
  SiPython,
  SiRaspberrypi,
  SiReact,
  SiRedis,
  SiRust,
  SiSignal,
  SiSqlite,
  SiTauri,
  SiTypescript,
  SiVite,
} from 'react-icons/si';
import { PiBrainBold, PiBracketsCurlyBold } from 'react-icons/pi';
import { TbBinaryTree2, TbBrandCSharp, TbBrandFramerMotion, TbBrandOauth, TbTopologyStar3 } from 'react-icons/tb';

export type TagIconComponent = ComponentType<{ className?: string }>;

function OpenAiVisionProxyIcon(props: { className?: string }) {
  return <SiOpenai className={props.className} />;
}

const tagIconMap: Record<string, TagIconComponent> = {
  react: SiReact,
  typescript: SiTypescript,
  'next.js': SiNextdotjs,
  'node.js': SiNodedotjs,
  'asp.net core': SiDotnet,
  '.net': SiDotnet,
  '.net 8': SiDotnet,
  postgresql: SiPostgresql,
  sqlite: SiSqlite,
  prisma: SiPrisma,
  'ef core': TbBrandCSharp,
  signalr: SiSignal,
  sse: TbTopologyStar3,
  yjs: PiBracketsCurlyBold,
  crdt: PiBracketsCurlyBold,
  rust: SiRust,
  tauri: SiTauri,
  tiptap: PiBracketsCurlyBold,
  docker: SiDocker,
  'github actions': SiGithubactions,
  'gitlab ci': SiGitlab,
  oauth: TbBrandOauth,
  monaco: PiBracketsCurlyBold,
  fastapi: SiFastapi,
  kubernetes: SiKubernetes,
  'cloud run': SiGooglecloud,
  redis: SiRedis,
  cqrs: TbBinaryTree2,
  'ai ide': PiBrainBold,
  llm: PiBrainBold,
  groq: PiBrainBold,
  'computer vision': OpenAiVisionProxyIcon,
  gamification: Rocket,
  'local-first': Globe,
  'framer motion': TbBrandFramerMotion,
  openai: SiOpenai,
  python: SiPython,
  opencv: SiOpencv,
  'raspberry pi': SiRaspberrypi,
  openscad: SiOpenscad,
  caddy: SiCaddy,
  vite: SiVite,
  linux: SiLinux,
};

export function getTagIcon(tag: string): TagIconComponent {
  return tagIconMap[tag.trim().toLowerCase()] ?? Tag;
}
