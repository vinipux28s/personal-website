import type { AssistantPhase } from '../../types/assistant';

export type MascotTopState =
  | 'DORMANT'
  | 'ROAMING'
  | 'FLYING_TO_CHAT'
  | 'PERCHED_ON_CHAT'
  | 'FREE_FALLING'
  | 'HIDDEN_COOLDOWN'
  | 'CUTE_REACTION';

export type ChatSubState = 'chat_idle' | 'chat_thinking' | 'chat_ready';

export type MascotExpression = 'idle' | 'flight' | 'thinking' | 'happy' | 'surprised';

export type MascotArmPose = 'idle' | 'flight' | 'seatedGrip' | 'thinking' | 'faceTouch';

export type MascotLegPose = 'flight' | 'dangling';

export type ThrusterMode = 'off' | 'hover' | 'flight' | 'cutoffPuff';

export type CuteReactionKind = 'head_shake' | 'paw_face_touch';

export type MascotScenarioId =
  | 'thruster_fly_perch'
  | 'card_edge_peek'
  | 'vanish_and_reappear'
  | 'multi_card_hop'
  | 'curious_hover';

export interface MascotFxState {
  exclamation: boolean;
  exclamationSeq: number;
  thinkingOrbit: boolean;
  lightbulb: boolean;
  lightbulbSeq: number;
  cutoffPuff: boolean;
  cutoffPuffSeq: number;
  blush: boolean;
}

export interface MascotPose {
  expression: MascotExpression;
  armPose: MascotArmPose;
  legPose: MascotLegPose;
  thrusterMode: ThrusterMode;
  thrusterIntensity: number;
  bankAngle: number;
  headTilt: number;
}

export interface MascotChatSnapshot {
  isOpen: boolean;
  isStreaming: boolean;
  phase: AssistantPhase;
  completionSeq: number;
  errorSeq: number;
}

export interface AnchorBox {
  id: string;
  kind: 'card' | 'heading';
  element: HTMLElement;
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface ChatPerchTarget {
  x: number;
  y: number;
  size: number;
  cardRect: {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  };
}

export interface MascotClipMask {
  /** CSS clip-path applied to the fixed viewport overlay to hide behind a card. */
  clipPath: string;
  anchorElement: HTMLElement;
}

export interface ScenarioContext {
  viewportWidth: number;
  viewportHeight: number;
  mascotSize: number;
  seatOffsetY: number;
  cardAnchors: AnchorBox[];
  headingAnchors: AnchorBox[];
}

export interface ScenarioMotionOptions {
  duration: number;
  ease?: 'linear' | 'easeIn' | 'easeOut' | 'easeInOut' | [number, number, number, number];
}

export interface ScenarioController {
  isCancelled: () => boolean;
  wait: (ms: number) => Promise<boolean>;
  moveTo: (
    target: { x?: number; y?: number; rotate?: number; scale?: number; opacity?: number },
    options: ScenarioMotionOptions,
  ) => Promise<boolean>;
  arcTo: (
    from: { x: number; y: number },
    to: { x: number; y: number },
    arcHeight: number,
    options: ScenarioMotionOptions,
  ) => Promise<boolean>;
  setPosition: (pos: { x?: number; y?: number; rotate?: number; scale?: number; opacity?: number }) => void;
  setPose: (patch: Partial<MascotPose>) => void;
  setFx: (patch: Partial<MascotFxState>) => void;
  setClipMask: (mask: MascotClipMask | null) => void;
  setAnchorAttachment: (anchor: HTMLElement | null) => void;
  setVisible: (visible: boolean) => void;
}

export interface MascotScenario {
  id: MascotScenarioId;
  label: string;
  weight: number;
  isEligible: (ctx: ScenarioContext) => boolean;
  run: (ctx: ScenarioContext, ctrl: ScenarioController) => Promise<void>;
}

export interface MascotDebugOverride {
  expression?: MascotExpression;
  armPose?: MascotArmPose;
  legPose?: MascotLegPose;
  thrusterMode?: ThrusterMode;
  thrusterIntensity?: number;
  exclamation?: boolean;
  thinkingOrbit?: boolean;
  lightbulb?: boolean;
  blush?: boolean;
}
