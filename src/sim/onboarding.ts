import type { GameState } from './types';

export const ONBOARDING_TOTAL_STEPS = 6;

export function advanceOnboarding(state: GameState): void {
  if (!state.company) return;
  state.company.onboardingStep = Math.min(ONBOARDING_TOTAL_STEPS, (state.company.onboardingStep ?? 0) + 1);
}

export function retreatOnboarding(state: GameState): void {
  if (!state.company) return;
  state.company.onboardingStep = Math.max(0, (state.company.onboardingStep ?? 0) - 1);
}

export function dismissOnboarding(state: GameState): void {
  if (!state.company) return;
  state.company.onboardingStep = ONBOARDING_TOTAL_STEPS;
}

export function resetOnboarding(state: GameState): void {
  if (!state.company) return;
  state.company.onboardingStep = 0;
}
