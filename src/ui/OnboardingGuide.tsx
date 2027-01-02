import { useState } from 'react';
import { ONBOARDING_TOTAL_STEPS } from '../sim/engine';
import { IconBook, IconChevronRight, IconClose } from './Icons';
import { Badge, Button } from './kit';

interface OnboardingGuideProps {
  step: number;
  onPrev: () => void;
  onNext: () => void;
  onDismiss: () => void;
  onOpenBuild: () => void;
  onOpenLines: () => void;
  onOpenFares: () => void;
  onOpenManual: () => void;
}

interface GuideStepMeta {
  title: string;
  body: string;
  tip: string;
  actionLabel?: string;
  actionId?: 'build' | 'lines' | 'fares' | 'manual';
}

const GUIDE_STEPS: GuideStepMeta[] = [
  {
    title: 'Build Your First Depot & Line',
    body: 'Open Build, tap land beside a road to preview a Depot and confirm Build Depot, then place 2–3 stops connected to the Central Hub and launch your line.',
    tip: 'Once built, deploy your first vehicle in Lines (or tap + on the route badge) to start carrying commuters!',
    actionLabel: 'Open Build',
    actionId: 'build',
  },
  {
    title: 'Hold to Boost & Tap Drones',
    body: 'Press and hold the Boost bar (or hold Space) to speed up vehicles, Hub clearing, and fare income. It settles at a 25% sustain floor while held.',
    tip: 'Tap drifting Courier Drones for instant cash — Golden Drones double fares briefly!',
  },
  {
    title: 'Plan & Build Live (E)',
    body: 'Open Build to place stations, drag existing stops, create new corridors, or place per-mode Depots. The city keeps running while you preview!',
    tip: 'Changes only charge cash when you tap Apply. Panning & drafting also work while Paused.',
    actionLabel: 'Open Build',
    actionId: 'build',
  },
  {
    title: 'Lines, Schedules & Pressure',
    body: 'Deploy flat-cost vehicles in Lines and sort by Code, Pressure, or Income. Inside Schedule, dial Morning–Night fleet ratios and Night Fare Surcharges.',
    tip: 'Amber/coral dots on the top route quick-bar highlight congested or under-scheduled rush lines.',
    actionLabel: 'Open Lines',
    actionId: 'lines',
  },
  {
    title: 'Depots, Zone Fares & Happiness',
    body: 'Per-mode Depots (Build → + Depot) unlock bays, scheduling, auto-repair (Lv 2+), and track maintenance (Lv 3+) with $0 passive upkeep.',
    tip: 'Choose Flat, Zone, or Distance tariffs in Fares — multi-district Zone Passes scale up automatically!',
    actionLabel: 'Open Fares',
    actionId: 'fares',
  },
  {
    title: 'City Hub, Research & Worlds',
    body: 'Open City (U) to upgrade Priority Lanes, your Gateway, District Charters, and Depots. Spend Blueprints in Research for new modes, Traffic Signals & Calming, and Offline Vault cap.',
    tip: 'Commission your International Gateway to Lv 1 to unlock all 5 built-in cities and custom maps in Worlds.',
    actionLabel: 'Field Manual',
    actionId: 'manual',
  },
];

export function OnboardingGuide({
  step,
  onPrev,
  onNext,
  onDismiss,
  onOpenBuild,
  onOpenLines,
  onOpenFares,
  onOpenManual,
}: OnboardingGuideProps) {
  const [minimized, setMinimized] = useState(false);
  const safeIdx = Math.max(0, Math.min(ONBOARDING_TOTAL_STEPS - 1, step));
  const meta = GUIDE_STEPS[safeIdx];
  const isLast = safeIdx === ONBOARDING_TOTAL_STEPS - 1;

  const runAction = () => {
    if (meta.actionId === 'build') onOpenBuild();
    else if (meta.actionId === 'lines') onOpenLines();
    else if (meta.actionId === 'fares') onOpenFares();
    else if (meta.actionId === 'manual') onOpenManual();
  };

  if (minimized) {
    return (
      <div className="guide-mini-pill" id="onboarding-hint-pill" role="status">
        <button
          id="onboarding-expand-btn"
          type="button"
          className="guide-mini-expand mono"
          onClick={() => setMinimized(false)}
          aria-label="Expand Starter Guide"
        >
          <IconBook size={13} />
          <span>Guide {safeIdx + 1}/{ONBOARDING_TOTAL_STEPS}</span>
        </button>
        <button
          id="onboarding-dismiss-btn"
          type="button"
          className="onboarding-icon-btn"
          onClick={onDismiss}
          aria-label="Skip Starter Guide"
        >
          <IconClose size={13} />
        </button>
      </div>
    );
  }

  return (
    <div className="guide-card" id="onboarding-hint-pill" role="region" aria-label="Starter Guide">
      <div className="guide-card-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
          <Badge tone="cyan">GUIDE {safeIdx + 1}/{ONBOARDING_TOTAL_STEPS}</Badge>
          <strong className="guide-card-title">{meta.title}</strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <button
            id="onboarding-minimize-btn"
            type="button"
            className="onboarding-icon-btn"
            onClick={() => setMinimized(true)}
            aria-label="Minimize guide"
            title="Minimize"
          >
            _
          </button>
          <button
            id="onboarding-dismiss-btn"
            type="button"
            className="onboarding-icon-btn"
            onClick={onDismiss}
            aria-label="Skip Starter Guide"
            title="Skip Guide"
          >
            <IconClose size={13} />
          </button>
        </div>
      </div>

      <p className="guide-card-body">{meta.body}</p>
      <p className="guide-card-tip">{meta.tip}</p>

      <div className="guide-card-dots" aria-hidden="true">
        {GUIDE_STEPS.map((_, idx) => (
          <span
            key={idx}
            className={`guide-dot ${idx === safeIdx ? 'is-active' : idx < safeIdx ? 'is-done' : ''}`}
          />
        ))}
      </div>

      <div className="guide-card-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Button
            id="onboarding-prev-btn"
            size="sm"
            variant="surface"
            disabled={safeIdx === 0}
            onClick={onPrev}
          >
            Back
          </Button>
          {meta.actionLabel && (
            <Button
              id={`onboarding-action-${meta.actionId}`}
              size="sm"
              variant="surface"
              onClick={runAction}
            >
              {meta.actionLabel}
            </Button>
          )}
        </div>
        <Button
          id="onboarding-next-btn"
          size="sm"
          variant="primary"
          onClick={isLast ? onDismiss : onNext}
        >
          <span>{isLast ? 'Finish' : 'Next'}</span>
          {!isLast && <IconChevronRight size={13} />}
        </Button>
      </div>
    </div>
  );
}
