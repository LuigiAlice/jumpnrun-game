/**
 * Callbacks a world scene may use, passed as one named object so the three
 * channels can never be swapped silently at a positional call site.
 * `reward` pays main-scene bonuses; `discoveryReward` pays completed
 * optional finds (the play probes count those). When `discoveryReward` is
 * omitted it falls back to `reward`.
 */
export interface SceneRewardCallbacks {
  note?: (step: number) => void;
  reward?: () => void;
  discoveryReward?: () => void;
}

export interface ResolvedSceneRewards {
  note: (step: number) => void;
  reward: () => void;
  discoveryReward: () => void;
}

export function resolveSceneRewards(callbacks: SceneRewardCallbacks = {}): ResolvedSceneRewards {
  const noop = () => {};
  const reward = callbacks.reward ?? noop;
  return {
    note: callbacks.note ?? noop,
    reward,
    discoveryReward: callbacks.discoveryReward ?? reward,
  };
}
