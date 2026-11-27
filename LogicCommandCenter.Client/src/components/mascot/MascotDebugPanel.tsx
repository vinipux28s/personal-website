import { useState } from 'react';
import { simulateMascotChatTransition } from './mascotChatBridge';
import { MASCOT_SCENARIOS } from './scenarios';
import type {
  ChatSubState,
  CuteReactionKind,
  MascotArmPose,
  MascotDebugOverride,
  MascotExpression,
  MascotLegPose,
  MascotPose,
  MascotScenarioId,
  MascotTopState,
  ThrusterMode,
} from './types';

interface MascotDebugPanelProps {
  topState: MascotTopState;
  chatSubState: ChatSubState;
  activeScenarioId: MascotScenarioId | null;
  pose: MascotPose;
  visibleCounts: { cards: number; headings: number };
  override: MascotDebugOverride | null;
  onOverrideChange: (next: MascotDebugOverride | null) => void;
  onTriggerScenario: (id: MascotScenarioId) => Promise<{ started: boolean; reason?: string }>;
  onTriggerReaction: (kind: CuteReactionKind) => void;
  onResetIdle: () => void;
}

const EXPRESSIONS: MascotExpression[] = ['idle', 'flight', 'thinking', 'happy', 'surprised'];
const ARM_POSES: MascotArmPose[] = ['idle', 'flight', 'seatedGrip', 'thinking', 'faceTouch'];
const LEG_POSES: MascotLegPose[] = ['dangling', 'flight'];
const THRUSTERS: ThrusterMode[] = ['off', 'hover', 'flight'];

export function MascotDebugPanel({
  topState,
  chatSubState,
  activeScenarioId,
  pose,
  visibleCounts,
  override,
  onOverrideChange,
  onTriggerScenario,
  onTriggerReaction,
  onResetIdle,
}: MascotDebugPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [statusNote, setStatusNote] = useState<string>('');

  const patchOverride = (patch: Partial<MascotDebugOverride>) => {
    onOverrideChange({ ...(override ?? {}), ...patch });
  };

  if (collapsed) {
    return (
      <div className="pointer-events-auto fixed bottom-4 left-4 z-[90]">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="rounded-xl border border-sky-400/40 bg-slate-950/92 px-3 py-2 font-mono text-xs font-medium text-sky-300 shadow-xl backdrop-blur-md hover:border-sky-300"
        >
          Vini jr. Debug ({topState})
        </button>
      </div>
    );
  }

  return (
    <aside
      data-mascot-debug-panel
      aria-label="Vini jr. Mascot Debug Panel"
      className="pointer-events-auto fixed bottom-4 left-4 z-[90] max-h-[75vh] w-[min(calc(100vw-2rem),340px)] overflow-y-auto rounded-2xl border border-sky-400/30 bg-slate-950/94 p-3.5 text-xs text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-300">
            Vini jr. Director
          </p>
          <p className="text-[11px] text-slate-300">
            State: <strong className="text-white">{topState}</strong>
            {topState === 'PERCHED_ON_CHAT' ? ` (${chatSubState})` : ''}
            {activeScenarioId ? ` · ${activeScenarioId}` : ''}
          </p>
          <p className="text-[10px] text-slate-400">
            Visible anchors: {visibleCounts.cards} cards · {visibleCounts.headings} headings · Pose: {pose.expression}/{pose.armPose}/{pose.legPose}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/10"
        >
          Hide
        </button>
      </div>

      {statusNote ? (
        <p className="mb-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-1.5 text-[11px] text-amber-200">
          {statusNote}
        </p>
      ) : null}

      <div className="space-y-3">
        <div>
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Chat States
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(['open', 'thinking', 'ready', 'close'] as const).map((action) => (
              <button
                key={action}
                type="button"
                data-debug-chat={action}
                onClick={() => {
                  onOverrideChange(null);
                  setStatusNote('');
                  simulateMascotChatTransition(action);
                }}
                className="rounded-lg border border-sky-400/30 bg-sky-500/15 px-2.5 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/25"
              >
                {action}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Scenarios
          </p>
          <div className="flex flex-wrap gap-1.5">
            {MASCOT_SCENARIOS.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                data-debug-scenario={scenario.id}
                onClick={() => {
                  onOverrideChange(null);
                  void onTriggerScenario(scenario.id).then((res) => {
                    setStatusNote(res.started ? '' : (res.reason ?? 'Scenario skipped'));
                  });
                }}
                className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:border-sky-400/40 hover:bg-sky-500/15"
              >
                {scenario.id}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Click Reactions
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              data-debug-reaction="head_shake"
              onClick={() => onTriggerReaction('head_shake')}
              className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/10"
            >
              head_shake
            </button>
            <button
              type="button"
              data-debug-reaction="paw_face_touch"
              onClick={() => onTriggerReaction('paw_face_touch')}
              className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-slate-200 hover:bg-white/10"
            >
              paw_face_touch
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Expressions (Override)
          </p>
          <div className="flex flex-wrap gap-1">
            {EXPRESSIONS.map((expr) => (
              <button
                key={expr}
                type="button"
                data-debug-expression={expr}
                onClick={() => patchOverride({ expression: expr })}
                className={`rounded-md border px-2 py-0.5 text-[11px] ${
                  override?.expression === expr
                    ? 'border-sky-400 bg-sky-500/25 text-white'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                {expr}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Arms &amp; Legs &amp; Thrusters
          </p>
          <div className="flex flex-wrap gap-1">
            {ARM_POSES.map((arm) => (
              <button
                key={arm}
                type="button"
                data-debug-arm={arm}
                onClick={() => patchOverride({ armPose: arm })}
                className={`rounded-md border px-2 py-0.5 text-[11px] ${
                  override?.armPose === arm
                    ? 'border-sky-400 bg-sky-500/25 text-white'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                arm:{arm}
              </button>
            ))}
            {LEG_POSES.map((leg) => (
              <button
                key={leg}
                type="button"
                data-debug-leg={leg}
                onClick={() => patchOverride({ legPose: leg })}
                className={`rounded-md border px-2 py-0.5 text-[11px] ${
                  override?.legPose === leg
                    ? 'border-sky-400 bg-sky-500/25 text-white'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                leg:{leg}
              </button>
            ))}
            {THRUSTERS.map((mode) => (
              <button
                key={mode}
                type="button"
                data-debug-thruster={mode}
                onClick={() =>
                  patchOverride({
                    thrusterMode: mode,
                    thrusterIntensity: mode === 'flight' ? 1 : mode === 'hover' ? 0.5 : 0,
                  })
                }
                className={`rounded-md border px-2 py-0.5 text-[11px] ${
                  override?.thrusterMode === mode
                    ? 'border-sky-400 bg-sky-500/25 text-white'
                    : 'border-white/15 bg-white/5 text-slate-300'
                }`}
              >
                jet:{mode}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-slate-400">
            FX Toggles
          </p>
          <div className="flex flex-wrap gap-1">
            {(['exclamation', 'thinkingOrbit', 'lightbulb', 'blush'] as const).map((key) => {
              const active = Boolean(override?.[key]);
              return (
                <button
                  key={key}
                  type="button"
                  data-debug-fx={key}
                  onClick={() => patchOverride({ [key]: !active })}
                  className={`rounded-md border px-2 py-0.5 text-[11px] ${
                    active
                      ? 'border-amber-300 bg-amber-400/20 text-amber-100'
                      : 'border-white/15 bg-white/5 text-slate-300'
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex gap-2 border-t border-white/10 pt-2">
          <button
            type="button"
            data-debug-clear
            onClick={() => {
              onOverrideChange(null);
              setStatusNote('');
            }}
            className="flex-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
          >
            Clear Overrides
          </button>
          <button
            type="button"
            data-debug-reset
            onClick={() => {
              onOverrideChange(null);
              setStatusNote('');
              onResetIdle();
            }}
            className="flex-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:bg-white/10"
          >
            Reset Idle
          </button>
        </div>
      </div>
    </aside>
  );
}
