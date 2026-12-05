import { formatTimeLabel } from './dates';
import {
  EXERCISE_BY_NAME,
  LIBRARY,
  parseGoals,
  parseInjuries,
  type Exercise,
  type ExerciseCategory,
  type GoalKey,
  type InjuryKey,
} from './library';
import type { Equipment, FitnessLevel, Profile, WorkoutLocation, WorkoutPreference } from '../model';

export interface SuggestionItem {
  name: string;
  detail: string;
}

export interface SuggestionBlock {
  name: string;
  minutes: number;
  detail?: string;
  items: SuggestionItem[];
}

export type SuggestionStyle = 'steady' | 'strength' | 'mobility' | 'intervals';

export interface WorkoutSuggestion {
  id: string;
  title: string;
  location: WorkoutLocation;
  durationMin: 45;
  style: SuggestionStyle;
  workoutType: string;
  equipment: string[];
  blocks: SuggestionBlock[];
  why: string;
}

const LEVEL_RANK: Record<FitnessLevel, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

const EQUIPMENT_LABEL: Record<string, string> = {
  dumbbells: 'dumbbells',
  bench: 'a bench',
  bike: 'your bike',
  treadmill: 'the treadmill',
  bands: 'a band',
  'full-gym': 'the gym',
  outdoors: 'outdoor space',
};

function hashString(value: string): number {
  let hash = 2_166_136_261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 1_677_7619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function availableEquipment(equipment: Equipment): Set<string> {
  const have = new Set<string>(equipment.presets);
  if (have.has('full-gym')) {
    for (const extra of ['dumbbells', 'bench', 'bands', 'bike', 'treadmill']) have.add(extra);
  }
  return have;
}

function equipmentOk(exercise: Exercise, have: Set<string>, custom: string): boolean {
  if (exercise.unlock?.length && !exercise.unlock.some((keyword) => custom.includes(keyword))) return false;
  return exercise.equipment.every((required) => have.has(required));
}

function envOk(exercise: Exercise, location: WorkoutLocation): boolean {
  if (location === 'outdoor') return exercise.environment === 'outdoor' || exercise.environment === 'either';
  return exercise.environment === 'indoor' || exercise.environment === 'either';
}

function disliked(exercise: Exercise, dislikes: WorkoutPreference[]): boolean {
  return dislikes.includes(exercise.category as WorkoutPreference);
}

function levelOk(exercise: Exercise, level: FitnessLevel): boolean {
  return LEVEL_RANK[level] >= LEVEL_RANK[exercise.minLevel];
}

function eligible(profile: Profile, location: WorkoutLocation): Exercise[] {
  const injuries = parseInjuries(profile.injuries);
  const have = availableEquipment(profile.equipment);
  const custom = profile.equipment.custom.join(' ').toLowerCase();
  return LIBRARY.filter((exercise) => {
    if (!envOk(exercise, location)) return false;
    if (!equipmentOk(exercise, have, custom)) return false;
    if (exercise.avoidIf.some((key) => injuries.has(key))) return false;
    const preparatory = exercise.role === 'warmup' || exercise.role === 'cooldown';
    if (!preparatory && !levelOk(exercise, profile.fitnessLevel)) return false;
    if (!preparatory && disliked(exercise, profile.dislikedWorkouts)) return false;
    return true;
  });
}

function pickWeighted<T>(rng: () => number, items: { item: T; weight: number }[]): T | null {
  if (!items.length) return null;
  const total = items.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rng() * total;
  for (const entry of items) {
    roll -= entry.weight;
    if (roll <= 0) return entry.item;
  }
  return items[items.length - 1]?.item ?? null;
}

function scoreExercise(exercise: Exercise, profile: Profile, goals: Set<GoalKey>): number {
  let score = 1;
  if (profile.likedWorkouts.includes(exercise.category as WorkoutPreference)) score += 3;
  if (exercise.goals.some((goal) => goals.has(goal))) score += 2;
  return score;
}

function pickN(rng: () => number, exercises: Exercise[], count: number, profile: Profile): Exercise[] {
  const goals = parseGoals(profile.mainGoal);
  const pool = exercises.map((exercise) => ({ item: exercise, weight: scoreExercise(exercise, profile, goals) }));
  const chosen: Exercise[] = [];
  while (pool.length && chosen.length < count) {
    const next = pickWeighted(rng, pool);
    if (!next) break;
    chosen.push(next);
    const index = pool.findIndex((entry) => entry.item === next);
    if (index >= 0) pool.splice(index, 1);
  }
  return chosen;
}

function stylePossible(style: SuggestionStyle, pool: Exercise[]): boolean {
  if (style === 'steady') return pool.some((exercise) => exercise.role === 'steady');
  if (style === 'strength') {
    return pool.filter((exercise) => exercise.role === 'main' && exercise.category === 'strength').length >= 3;
  }
  if (style === 'mobility') {
    return (
      pool.filter(
        (exercise) =>
          exercise.role === 'main' && (exercise.category === 'yoga' || exercise.category === 'mobility'),
      ).length >= 2
    );
  }
  const burst = pool.some(
    (exercise) =>
      exercise.role === 'main' &&
      (exercise.category === 'hiit' || exercise.category === 'conditioning' || exercise.category === 'dance'),
  );
  const run = pool.some((exercise) => exercise.category === 'running' && exercise.role === 'steady');
  const strength = pool.filter((exercise) => exercise.role === 'main' && exercise.category === 'strength').length >= 3;
  return burst || run || strength;
}

function styleOrder(profile: Profile, location: WorkoutLocation, pool: Exercise[], rng: () => number): SuggestionStyle[] {
  const goals = parseGoals(profile.mainGoal);
  const likes = new Set(profile.likedWorkouts);
  const score: Record<SuggestionStyle, number> = {
    steady: 2,
    strength: 2,
    mobility: 1.2,
    intervals: profile.fitnessLevel === 'beginner' ? 0.2 : 0.8,
  };
  if (goals.has('endurance')) score.steady += 3;
  if (goals.has('fat-loss')) {
    score.intervals += 2.2;
    score.steady += 1;
  }
  if (goals.has('strength') || goals.has('muscle')) score.strength += 3;
  if (goals.has('mobility')) score.mobility += 3;
  if (goals.has('general')) score.steady += 0.6;
  if (likes.has('walking') || likes.has('hiking') || likes.has('running') || likes.has('cycling')) score.steady += 2.5;
  if (likes.has('strength')) score.strength += 2.5;
  if (likes.has('yoga') || likes.has('mobility')) score.mobility += 2.5;
  if (likes.has('hiit') || likes.has('dance')) score.intervals += 2.8;
  for (const dislike of profile.dislikedWorkouts) {
    if (dislike === 'walking' || dislike === 'hiking' || dislike === 'running' || dislike === 'cycling') {
      score.steady -= 2;
    }
    if (dislike === 'strength') score.strength -= 3;
    if (dislike === 'yoga' || dislike === 'mobility') score.mobility -= 3;
    if (dislike === 'hiit' || dislike === 'dance') score.intervals -= 3;
  }
  if (location === 'outdoor') score.steady += 0.8;

  const possible = (['steady', 'strength', 'mobility', 'intervals'] as SuggestionStyle[]).filter(
    (style) => score[style] > 0 && stylePossible(style, pool),
  );
  const remaining = [...possible];
  const order: SuggestionStyle[] = [];
  while (remaining.length) {
    const next = pickWeighted(
      rng,
      remaining.map((style) => ({ item: style, weight: Math.max(0.05, score[style]) })),
    );
    if (!next) break;
    order.push(next);
    remaining.splice(remaining.indexOf(next), 1);
  }
  return order;
}

function pickWeight(profile: Profile): number | null {
  const weights = profile.equipment.dumbbellWeights.filter((weight) => weight > 0).sort((a, b) => a - b);
  if (!weights.length) return null;
  if (profile.fitnessLevel === 'beginner') return weights[0] ?? null;
  if (profile.fitnessLevel === 'advanced') return weights[weights.length - 1] ?? null;
  return weights[Math.floor((weights.length - 1) / 2)] ?? null;
}

function itemDetail(exercise: Exercise, profile: Profile): string {
  if (!exercise.equipment.includes('dumbbells')) return exercise.cue;
  const weight = pickWeight(profile);
  if (!weight) return `${exercise.cue} Use a weight you can control.`;
  return `${exercise.cue} Use your ${weight} ${profile.equipment.weightUnit} dumbbells.`;
}

function toItem(exercise: Exercise, profile: Profile): SuggestionItem {
  return { name: exercise.name, detail: itemDetail(exercise, profile) };
}

function warmupBlock(rng: () => number, pool: Exercise[], profile: Profile): SuggestionBlock {
  const warm = pickN(
    rng,
    pool.filter((exercise) => exercise.role === 'warmup'),
    2,
    profile,
  );
  const items = (warm.length ? warm : safeByRole('warmup')).map((exercise) => toItem(exercise, profile));
  return { name: 'Warm-up', minutes: 5, items };
}

function cooldownBlock(rng: () => number, pool: Exercise[], profile: Profile): SuggestionBlock {
  const cool = pickN(
    rng,
    pool.filter((exercise) => exercise.role === 'cooldown'),
    2,
    profile,
  );
  const items = (cool.length ? cool : safeByRole('cooldown')).map((exercise) => toItem(exercise, profile));
  return { name: 'Cool-down', minutes: 5, items };
}

function safeByRole(role: 'warmup' | 'cooldown'): Exercise[] {
  const preferred = role === 'warmup' ? ['Calm breathing', 'March in place'] : ['Settle the breath', 'Calf stretch'];
  return preferred.map((name) => EXERCISE_BY_NAME.get(name)).filter((exercise): exercise is Exercise => Boolean(exercise));
}

function equipmentLabels(exercises: Exercise[], profile: Profile): string[] {
  const labels: string[] = [];
  const seen = new Set<string>();
  const add = (label: string) => {
    if (!seen.has(label)) {
      seen.add(label);
      labels.push(label);
    }
  };
  for (const exercise of exercises) {
    if (exercise.equipment.includes('dumbbells')) {
      const weight = pickWeight(profile);
      add(weight ? `${weight} ${profile.equipment.weightUnit} dumbbells` : 'dumbbells');
    }
    for (const required of exercise.equipment) {
      if (required === 'dumbbells') continue;
      add(EQUIPMENT_LABEL[required] ?? required);
    }
    if (exercise.unlock?.length) add(exercise.name.toLowerCase());
  }
  return labels;
}

function matchingLikes(style: SuggestionStyle, likes: Profile['likedWorkouts']): string[] {
  return likes.filter((like) => {
    if (style === 'strength') return like === 'strength';
    if (style === 'mobility') return like === 'yoga' || like === 'mobility';
    if (style === 'intervals') return like === 'hiit' || like === 'dance';
    return like === 'walking' || like === 'hiking' || like === 'running' || like === 'cycling';
  });
}

function whyText(
  profile: Profile,
  location: WorkoutLocation,
  style: SuggestionStyle,
  injuries: Set<InjuryKey>,
  labels: string[],
  backup: boolean,
): string {
  const parts = [
    location === 'outdoor'
      ? 'This one is outside, so it can be the outdoor workout.'
      : 'This one can stay indoors.',
  ];
  if (backup) {
    parts.push(
      location === 'outdoor'
        ? 'It’s a walk, so the day still has an outside session even with the limits you set.'
        : 'It’s a gentle indoor backup that stays inside the limits you set.',
    );
  }
  if (injuries.size) parts.push(`It skips moves that load your ${[...injuries].join(' and ')}.`);
  if (profile.mainGoal.trim()) parts.push(`Pointed at your goal: ${profile.mainGoal.trim()}.`);
  const likes = matchingLikes(style, profile.likedWorkouts);
  if (likes.length && !backup) parts.push(`Leans toward ${likes.join(' and ')}.`);
  if (labels.length) parts.push(`Uses ${labels.join(', ')}.`);
  else parts.push('Just your body for this one.');
  if (profile.preferredWorkoutTime) {
    parts.push(`Planned as 45 minutes around ${formatTimeLabel(profile.preferredWorkoutTime)}.`);
  }
  return parts.join(' ');
}

function packageSuggestion(input: {
  profile: Profile;
  location: WorkoutLocation;
  seed: number;
  style: SuggestionStyle;
  title: string;
  workoutType: string;
  blocks: SuggestionBlock[];
  used: Exercise[];
  backup?: boolean;
}): WorkoutSuggestion {
  const labels = equipmentLabels(input.used, input.profile);
  return {
    id: `${input.location}-${input.seed}-${input.style}`,
    title: input.title,
    location: input.location,
    durationMin: 45,
    style: input.style,
    workoutType: input.workoutType,
    equipment: labels,
    blocks: input.blocks,
    why: whyText(
      input.profile,
      input.location,
      input.style,
      parseInjuries(input.profile.injuries),
      labels,
      Boolean(input.backup),
    ),
  };
}

function buildSteady(
  rng: () => number,
  pool: Exercise[],
  profile: Profile,
  location: WorkoutLocation,
  seed: number,
): WorkoutSuggestion | null {
  const options = pool.filter((exercise) => exercise.role === 'steady');
  const [choice] = pickN(rng, options, 1, profile);
  if (!choice) return null;
  const flavor = choice.flavors?.[Math.floor(rng() * choice.flavors.length)] ?? choice.cue;
  const blocks = [
    warmupBlock(rng, pool, profile),
    {
      name: 'Main',
      minutes: 35,
      detail: flavor,
      items: [toItem(choice, profile)],
    },
    cooldownBlock(rng, pool, profile),
  ];
  return packageSuggestion({
    profile,
    location,
    seed,
    style: 'steady',
    title: choice.name,
    workoutType: choice.name,
    blocks,
    used: [choice],
  });
}

function strengthTitle(moves: Exercise[], location: WorkoutLocation): string {
  const uses = (id: string) => moves.some((exercise) => exercise.equipment.includes(id as Exercise['equipment'][number]));
  if (location === 'outdoor' && !uses('dumbbells') && !uses('bands')) return 'Outdoor strength circuit';
  if (uses('dumbbells')) return 'Dumbbell strength circuit';
  if (uses('bands')) return 'Band strength circuit';
  if (uses('full-gym')) return 'Gym strength circuit';
  return location === 'outdoor' ? 'Outdoor strength circuit' : 'Bodyweight strength circuit';
}

function circuitDetail(level: FitnessLevel): string {
  if (level === 'beginner') {
    return '3 rounds. About 40 seconds of work and 40 seconds of rest on each move. Rest 2 minutes between rounds. Stop at 35 minutes.';
  }
  if (level === 'advanced') {
    return '5 rounds. 45 seconds on, 15 seconds off. Rest 60 seconds between rounds. Stop at 35 minutes.';
  }
  return '4 rounds. 40 seconds on, 20 seconds off. Rest 90 seconds between rounds. Stop at 35 minutes.';
}

function buildStrength(
  rng: () => number,
  pool: Exercise[],
  profile: Profile,
  location: WorkoutLocation,
  seed: number,
): WorkoutSuggestion | null {
  const moves = pickN(
    rng,
    pool.filter((exercise) => exercise.role === 'main' && exercise.category === 'strength'),
    4,
    profile,
  );
  if (moves.length < 3) return null;
  const blocks = [
    warmupBlock(rng, pool, profile),
    {
      name: 'Main circuit',
      minutes: 35,
      detail: circuitDetail(profile.fitnessLevel),
      items: moves.map((exercise) => toItem(exercise, profile)),
    },
    cooldownBlock(rng, pool, profile),
  ];
  const title = strengthTitle(moves, location);
  return packageSuggestion({
    profile,
    location,
    seed,
    style: 'strength',
    title,
    workoutType: title,
    blocks,
    used: moves,
  });
}

function buildMobility(
  rng: () => number,
  pool: Exercise[],
  profile: Profile,
  location: WorkoutLocation,
  seed: number,
): WorkoutSuggestion | null {
  const moves = pickN(
    rng,
    pool.filter(
      (exercise) => exercise.role === 'main' && (exercise.category === 'yoga' || exercise.category === 'mobility'),
    ),
    4,
    profile,
  );
  if (moves.length < 2) return null;
  const yoga = moves.some((exercise) => exercise.category === 'yoga');
  const title = yoga ? 'Yoga and mobility' : 'Mobility flow';
  const blocks = [
    warmupBlock(rng, pool, profile),
    {
      name: 'Main flow',
      minutes: 35,
      detail: 'Move slowly and breathe through your nose. Spend several minutes on each piece. Skip anything that hurts.',
      items: moves.map((exercise) => toItem(exercise, profile)),
    },
    cooldownBlock(rng, pool, profile),
  ];
  return packageSuggestion({
    profile,
    location,
    seed,
    style: 'mobility',
    title,
    workoutType: title,
    blocks,
    used: moves,
  });
}

function buildIntervals(
  rng: () => number,
  pool: Exercise[],
  profile: Profile,
  location: WorkoutLocation,
  seed: number,
): WorkoutSuggestion | null {
  const dance = pool.find((exercise) => exercise.id === 'dance');
  if (dance && profile.likedWorkouts.includes('dance') && rng() < 0.65) {
    const blocks = [
      warmupBlock(rng, pool, profile),
      {
        name: 'Dance',
        minutes: 35,
        detail: 'Keep moving for the full 35 minutes. March or sway when you need a breather.',
        items: [toItem(dance, profile)],
      },
      cooldownBlock(rng, pool, profile),
    ];
    return packageSuggestion({
      profile,
      location,
      seed,
      style: 'intervals',
      title: 'Dance session',
      workoutType: 'Dance session',
      blocks,
      used: [dance],
    });
  }

  const run = pool.find((exercise) => exercise.category === 'running' && exercise.role === 'steady');
  if (run && !profile.dislikedWorkouts.includes('running') && rng() < 0.55) {
    const blocks = [
      warmupBlock(rng, pool, profile),
      {
        name: 'Intervals',
        minutes: 35,
        detail: '1 minute easy effort, 2 minutes walk or very easy spin. Repeat until 35 minutes.',
        items: [toItem(run, profile)],
      },
      cooldownBlock(rng, pool, profile),
    ];
    return packageSuggestion({
      profile,
      location,
      seed,
      style: 'intervals',
      title: location === 'outdoor' ? 'Outdoor run / walk' : 'Run / walk intervals',
      workoutType: 'Run / walk',
      blocks,
      used: [run],
    });
  }

  const burst = pool.filter(
    (exercise) =>
      exercise.role === 'main' &&
      (exercise.category === 'hiit' || exercise.category === 'conditioning' || exercise.category === 'strength') &&
      exercise.impact !== 'low',
  );
  const gentle = pool.filter((exercise) => exercise.role === 'main' && exercise.category === 'strength');
  const moves = pickN(rng, burst.length >= 3 ? burst : gentle, 4, profile);
  if (moves.length < 3) return null;
  const title = profile.fitnessLevel === 'beginner' ? 'Gentle conditioning' : 'Conditioning circuit';
  const blocks = [
    warmupBlock(rng, pool, profile),
    {
      name: 'Intervals',
      minutes: 35,
      detail: circuitDetail(profile.fitnessLevel),
      items: moves.map((exercise) => toItem(exercise, profile)),
    },
    cooldownBlock(rng, pool, profile),
  ];
  return packageSuggestion({
    profile,
    location,
    seed,
    style: 'intervals',
    title,
    workoutType: title,
    blocks,
    used: moves,
  });
}

function fallback(profile: Profile, location: WorkoutLocation, seed: number): WorkoutSuggestion {
  const mainName = location === 'outdoor' ? 'Easy walk' : 'Walk in place';
  const main = EXERCISE_BY_NAME.get(mainName);
  const used = main ? [main] : [];
  const blocks: SuggestionBlock[] = [
    {
      name: 'Warm-up',
      minutes: 5,
      items: [{ name: 'Calm breathing', detail: 'Slow breaths for five minutes.' }],
    },
    {
      name: 'Main',
      minutes: 35,
      detail: 'Keep it easy enough to talk the whole time.',
      items: [{ name: mainName, detail: main?.cue ?? 'Steady and unhurried.' }],
    },
    {
      name: 'Cool-down',
      minutes: 5,
      items: [{ name: 'Settle the breath', detail: 'Let your heart rate come down.' }],
    },
  ];
  return packageSuggestion({
    profile,
    location,
    seed,
    style: 'steady',
    title: mainName,
    workoutType: mainName,
    blocks,
    used,
    backup: true,
  });
}

export function buildSuggestion(profile: Profile, location: WorkoutLocation, seed: number): WorkoutSuggestion {
  const rng = mulberry32(
    hashString(
      [
        location,
        String(seed),
        profile.fitnessLevel,
        profile.mainGoal,
        profile.likedWorkouts.join(','),
        profile.dislikedWorkouts.join(','),
        profile.equipment.presets.join(','),
        profile.equipment.custom.join(','),
        profile.injuries,
      ].join('|'),
    ),
  );
  const pool = eligible(profile, location);
  const styles = styleOrder(profile, location, pool, rng);
  for (const style of styles) {
    const built =
      style === 'steady'
        ? buildSteady(rng, pool, profile, location, seed)
        : style === 'strength'
          ? buildStrength(rng, pool, profile, location, seed)
          : style === 'mobility'
            ? buildMobility(rng, pool, profile, location, seed)
            : buildIntervals(rng, pool, profile, location, seed);
    if (built) return built;
  }
  return fallback(profile, location, seed);
}

export function suggestionSummary(suggestion: WorkoutSuggestion): string {
  return suggestion.blocks
    .map((block) => {
      const moves = block.items.map((item) => item.name).join(', ');
      return `${block.name} (${block.minutes} min): ${moves}`;
    })
    .join('\n');
}

export function categoriesIn(suggestion: WorkoutSuggestion): ExerciseCategory[] {
  const categories: ExerciseCategory[] = [];
  for (const block of suggestion.blocks) {
    for (const item of block.items) {
      const exercise = EXERCISE_BY_NAME.get(item.name);
      if (exercise && !categories.includes(exercise.category)) categories.push(exercise.category);
    }
  }
  return categories;
}

export function exerciseIdeas(profile: Profile): Exercise[] {
  const pool = [...eligible(profile, 'indoor'), ...eligible(profile, 'outdoor')].filter(
    (exercise) => exercise.role === 'main' || exercise.role === 'steady',
  );
  const seen = new Set<string>();
  const unique: Exercise[] = [];
  for (const exercise of pool) {
    if (seen.has(exercise.id)) continue;
    seen.add(exercise.id);
    unique.push(exercise);
  }
  const goals = parseGoals(profile.mainGoal);
  unique.sort((a, b) => scoreExercise(b, profile, goals) - scoreExercise(a, profile, goals));
  return unique.slice(0, 8);
}
