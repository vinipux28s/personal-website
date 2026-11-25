import type { MotionValue } from 'motion/react';
export type MascotMode = 'ROAMING' | 'FLYING_TO_CHAT' | 'PERCHED_ON_CHAT' | 'FREE_FALLING' | 'HIDDEN_COOLDOWN';
export type MascotExpression = 'idle' | 'flight' | 'thinking' | 'happy' | 'surprised';
export type ArmPose = 'idle' | 'flight' | 'seatedGrip' | 'thinking' | 'faceTouch';
export type LegPose = 'idle' | 'flight' | 'dangling';
export type CuteReaction = 'head_shake' | 'paw_face_touch';
export type ChatActivity = 'chat_idle' | 'chat_thinking' | 'chat_ready';
export interface MascotChatState { busy: boolean; completed: number }
export interface MascotPose { arms: ArmPose; legs: LegPose; headTilt?: number }
export interface ThrusterIntensity { power: number | MotionValue<number>; tilt: number }
export interface Point { x: number; y: number }
export interface MascotAnchor { element: HTMLElement; rect: DOMRect }
export type MascotAction = 'fly' | 'perch' | 'peek' | 'hide' | 'hop' | 'hover' | 'depart';
export interface MascotScenario {
  id: string;
  weight: number;
  minimumAnchors: number;
  adjacent?: boolean;
  steps: readonly { action: MascotAction; duration: number }[];
}
export interface ScenarioRun { scenario: MascotScenario; anchors: MascotAnchor[] }
export const MASCOT_SIZE = 96;
// The torso's lower edge is y=70; feet extend to y=88 in front of the card.
export const SEAT_Y = 70;
