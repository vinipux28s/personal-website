import { useReducer } from 'react';
import type { ChatActivity, CuteReaction, MascotMode, ScenarioRun } from './types';

export interface MascotState {
  mode: MascotMode;
  activity: ChatActivity;
  open: boolean;
  reaction: CuteReaction | null;
  reactionId: number;
  burst: number;
  scenario: ScenarioRun | null;
}
export type MascotEvent =
  | { type: 'OPEN'; reduced: boolean } | { type: 'CLOSE'; reduced: boolean }
  | { type: 'LANDED' } | { type: 'THINK' } | { type: 'READY' } | { type: 'IDLE' }
  | { type: 'FALLEN' } | { type: 'COOLED' } | { type: 'CUTE'; reaction: CuteReaction }
  | { type: 'CUTE_DONE' } | { type: 'SCENARIO'; run: ScenarioRun } | { type: 'SCENARIO_DONE' };
export const initialMascotState: MascotState = {
  mode: 'ROAMING', activity: 'chat_idle', open: false, reaction: null, reactionId: 0, burst: 0, scenario: null,
};

export function mascotReducer(state: MascotState, event: MascotEvent): MascotState {
  switch (event.type) {
    case 'OPEN': return { ...state, open: true, mode: event.reduced ? 'PERCHED_ON_CHAT' : 'FLYING_TO_CHAT', burst: state.burst + 1, reaction: null, scenario: null };
    case 'CLOSE': return state.open ? { ...state, open: false, mode: event.reduced ? 'HIDDEN_COOLDOWN' : 'FREE_FALLING', activity: 'chat_idle', burst: state.burst + 1, reaction: null, scenario: null } : state;
    case 'LANDED': return state.mode === 'FLYING_TO_CHAT' && state.open ? { ...state, mode: 'PERCHED_ON_CHAT' } : state;
    case 'THINK': return state.open ? { ...state, activity: 'chat_thinking', reaction: null } : state;
    case 'READY': return { ...state, activity: state.open ? 'chat_ready' : 'chat_idle', reaction: null };
    case 'IDLE': return { ...state, activity: 'chat_idle' };
    case 'FALLEN': return state.mode === 'FREE_FALLING' ? { ...state, mode: 'HIDDEN_COOLDOWN' } : state;
    case 'COOLED': return state.mode === 'HIDDEN_COOLDOWN' && !state.open ? { ...state, mode: 'ROAMING' } : state;
    case 'CUTE': return (state.mode === 'PERCHED_ON_CHAT' || (state.mode === 'ROAMING' && state.scenario)) && state.activity !== 'chat_thinking' ? { ...state, reaction: event.reaction, reactionId: state.reactionId + 1 } : state;
    case 'CUTE_DONE': return { ...state, reaction: null };
    case 'SCENARIO': return !state.open && state.mode === 'ROAMING' && !state.scenario ? { ...state, scenario: event.run } : state;
    case 'SCENARIO_DONE': return state.mode === 'ROAMING' ? { ...state, scenario: null, reaction: null } : state;
  }
}

export function useMascotMachine() { return useReducer(mascotReducer, initialMascotState); }
