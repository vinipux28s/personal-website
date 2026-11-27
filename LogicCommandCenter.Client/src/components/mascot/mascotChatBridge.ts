import { useSyncExternalStore } from 'react';
import type { AssistantPhase } from '../../types/assistant';
import type { MascotChatSnapshot } from './types';

let snapshot: MascotChatSnapshot = {
  isOpen: false,
  isStreaming: false,
  phase: 'idle',
  completionSeq: 0,
  errorSeq: 0,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function getMascotChatSnapshot(): MascotChatSnapshot {
  return snapshot;
}

export function setMascotChatState(
  next: Partial<Pick<MascotChatSnapshot, 'isOpen' | 'isStreaming' | 'phase'>>,
): void {
  const updated: MascotChatSnapshot = {
    ...snapshot,
    ...next,
  };
  if (
    updated.isOpen === snapshot.isOpen &&
    updated.isStreaming === snapshot.isStreaming &&
    updated.phase === snapshot.phase
  ) {
    return;
  }
  snapshot = updated;
  emit();
}

export function notifyMascotChatCompleted(): void {
  snapshot = {
    ...snapshot,
    isStreaming: false,
    completionSeq: snapshot.completionSeq + 1,
  };
  emit();
}

export function notifyMascotChatError(): void {
  snapshot = {
    ...snapshot,
    isStreaming: false,
    phase: 'error',
    errorSeq: snapshot.errorSeq + 1,
  };
  emit();
}

export function subscribeMascotChat(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useMascotChatState(): MascotChatSnapshot {
  return useSyncExternalStore(subscribeMascotChat, getMascotChatSnapshot, getMascotChatSnapshot);
}

/** Convenience helper used by ?mascotDebug=1 controls to test chat sub-states. */
export function simulateMascotChatTransition(
  action: 'open' | 'thinking' | 'ready' | 'close',
): void {
  if (action === 'open') {
    window.dispatchEvent(new Event('lcc:assistant-open'));
    setMascotChatState({ isOpen: true, isStreaming: false, phase: 'idle' });
    return;
  }
  if (action === 'thinking') {
    if (!snapshot.isOpen) {
      window.dispatchEvent(new Event('lcc:assistant-open'));
    }
    setMascotChatState({ isOpen: true, isStreaming: true, phase: 'thinking' });
    return;
  }
  if (action === 'ready') {
    if (!snapshot.isOpen) {
      window.dispatchEvent(new Event('lcc:assistant-open'));
    }
    snapshot = {
      ...snapshot,
      isOpen: true,
      isStreaming: false,
      phase: 'idle',
      completionSeq: snapshot.completionSeq + 1,
    };
    emit();
    return;
  }
  window.dispatchEvent(new Event('lcc:assistant-close'));
  setMascotChatState({ isOpen: false, isStreaming: false, phase: 'idle' });
}

export function deriveChatStatusFromPhase(
  isStreaming: boolean,
  phase: AssistantPhase,
): boolean {
  return isStreaming || phase === 'thinking';
}
