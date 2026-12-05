import type { EquipmentPreset, FitnessLevel, WorkoutPreference } from '../model';

export type InjuryKey = 'knee' | 'back' | 'shoulder' | 'wrist' | 'ankle' | 'neck' | 'hip' | 'elbow';

export type GoalKey = 'fat-loss' | 'strength' | 'endurance' | 'mobility' | 'general' | 'muscle';

export type ExerciseCategory = WorkoutPreference | 'conditioning';

export type ExerciseRole = 'warmup' | 'cooldown' | 'main' | 'steady';

export interface Exercise {
  id: string;
  name: string;
  category: ExerciseCategory;
  equipment: EquipmentPreset[];
  unlock?: string[];
  environment: 'indoor' | 'outdoor' | 'either';
  minLevel: FitnessLevel;
  avoidIf: InjuryKey[];
  impact: 'low' | 'medium' | 'high';
  goals: GoalKey[];
  role: ExerciseRole;
  cue: string;
  flavors?: string[];
}

function m(
  id: string,
  name: string,
  category: ExerciseCategory,
  role: ExerciseRole,
  environment: Exercise['environment'],
  cue: string,
  extra?: Partial<Exercise>,
): Exercise {
  return {
    id,
    name,
    category,
    role,
    environment,
    cue,
    equipment: [],
    minLevel: 'beginner',
    avoidIf: [],
    impact: 'low',
    goals: ['general'],
    ...extra,
  };
}

const walkFlavors = [
  'Keep a pace where you can talk in short sentences.',
  'Alternate two brisk minutes with two easier minutes.',
  'Add a gentle hill if one is nearby. Walk it, don’t charge it.',
  'Count 100 steps, ease off, and repeat until the time is up.',
];

export const LIBRARY: Exercise[] = [
  m('march', 'March in place', 'mobility', 'warmup', 'either', 'Easy pace. Swing your arms.'),
  m('arm-swings', 'Easy arm swings', 'mobility', 'warmup', 'either', 'Small swings, shoulders relaxed.'),
  m('hip-circles', 'Hip circles', 'mobility', 'warmup', 'either', 'Slow circles, both directions.', {
    avoidIf: ['hip'],
  }),
  m('ankle-rocks', 'Ankle rocks', 'mobility', 'warmup', 'either', 'Rock gently from heel to toe.', {
    avoidIf: ['ankle'],
  }),
  m('easy-bridge', 'Easy glute bridge', 'mobility', 'warmup', 'either', 'Lift the hips, pause, lower slowly.'),
  m('dead-bug', 'Dead bug', 'mobility', 'warmup', 'either', 'Low back stays heavy on the floor. Move slowly.'),
  m('shoulder-rolls', 'Shoulder rolls', 'mobility', 'warmup', 'either', 'Small circles, then reverse.', {
    avoidIf: ['shoulder'],
  }),
  m('calm-breathing', 'Calm breathing', 'mobility', 'warmup', 'either', 'In through the nose, out a little longer.'),

  m('hip-flexor', 'Hip flexor stretch', 'mobility', 'cooldown', 'either', 'A low kneel or a standing version. Breathe.'),
  m('calf-stretch', 'Calf stretch', 'mobility', 'cooldown', 'either', 'Back heel down, a gentle lean.'),
  m('chest-opener', 'Chest opener', 'mobility', 'cooldown', 'either', 'Hands on your hips or a doorway. Open the chest.', {
    avoidIf: ['shoulder'],
  }),
  m('figure-four', 'Figure-four stretch', 'mobility', 'cooldown', 'either', 'Seated or on your back. Stop if the knee complains.', {
    avoidIf: ['knee', 'hip'],
  }),
  m('childs-pose', "Child's pose", 'mobility', 'cooldown', 'either', 'Knees apart, arms resting. Skip if kneeling bothers you.', {
    avoidIf: ['knee'],
  }),
  m('hamstring', 'Hamstring stretch', 'mobility', 'cooldown', 'either', 'One leg long, hinge from the hips, not the low back.', {
    avoidIf: ['back'],
  }),
  m('settle', 'Settle the breath', 'mobility', 'cooldown', 'either', 'Walk slowly or sit. Let the heart rate come down.'),

  m('brisk-walk', 'Brisk walk', 'walking', 'steady', 'outdoor', 'A purposeful outdoor walk.', {
    goals: ['endurance', 'fat-loss', 'general'],
    flavors: walkFlavors,
  }),
  m('easy-walk', 'Easy walk', 'walking', 'steady', 'outdoor', 'Unhurried. This still counts as the outdoor workout.', {
    goals: ['general', 'endurance'],
    flavors: walkFlavors,
  }),
  m('hike', 'Easy hike', 'hiking', 'steady', 'outdoor', 'A trail, a park loop, or a long neighborhood route.', {
    equipment: ['outdoors'],
    goals: ['endurance', 'general'],
    flavors: ['Stay on even ground.', 'Take the scenic way. Time matters more than distance.'],
  }),
  m('hills', 'Hill walk', 'hiking', 'steady', 'outdoor', 'Walk the uphills. Recover on the way down.', {
    equipment: ['outdoors'],
    avoidIf: ['knee', 'ankle'],
    impact: 'medium',
    goals: ['endurance', 'fat-loss'],
  }),
  m('easy-jog', 'Easy jog', 'running', 'steady', 'outdoor', 'Conversational pace. Walk the hills if you need to.', {
    minLevel: 'intermediate',
    avoidIf: ['knee', 'ankle', 'hip'],
    impact: 'high',
    goals: ['endurance', 'fat-loss'],
  }),
  m('run-walk', 'Run / walk', 'running', 'steady', 'outdoor', 'One minute easy jog, two minutes walk.', {
    minLevel: 'intermediate',
    avoidIf: ['knee', 'ankle'],
    impact: 'high',
    goals: ['endurance', 'fat-loss'],
    flavors: ['1 minute jog, 2 minutes walk.', '90 seconds jog, 2 minutes walk. Keep the jog light.'],
  }),
  m('outdoor-bike', 'Outdoor ride', 'cycling', 'steady', 'outdoor', 'Spin easy enough to talk. Obey the road.', {
    equipment: ['bike'],
    goals: ['endurance', 'fat-loss', 'general'],
    flavors: ['Flat route, steady cadence.', 'A few short pickups, then easy spinning.'],
  }),
  m('tread-walk', 'Treadmill walk', 'walking', 'steady', 'indoor', 'A slight incline if it feels good. No hands on the rail.', {
    equipment: ['treadmill'],
    goals: ['endurance', 'general', 'fat-loss'],
    flavors: walkFlavors,
  }),
  m('tread-incline', 'Incline walk', 'walking', 'steady', 'indoor', 'A steady incline you can hold without holding on.', {
    equipment: ['treadmill'],
    avoidIf: ['knee'],
    impact: 'medium',
    goals: ['fat-loss', 'endurance'],
  }),
  m('tread-jog', 'Treadmill jog', 'running', 'steady', 'indoor', 'Easy pace. Step off and walk if your form gets sloppy.', {
    equipment: ['treadmill'],
    minLevel: 'intermediate',
    avoidIf: ['knee', 'ankle'],
    impact: 'high',
    goals: ['endurance', 'fat-loss'],
  }),
  m('bike-spin', 'Bike spin', 'cycling', 'steady', 'indoor', 'Smooth circles. Light resistance you can hold.', {
    equipment: ['bike'],
    goals: ['endurance', 'fat-loss', 'general'],
    flavors: ['Steady and easy.', '5 minutes easy, 1 minute a little harder, repeat.'],
  }),
  m('walk-place', 'Walk in place', 'walking', 'steady', 'indoor', 'Lift the feet. Swing the arms. Put on a show or a podcast.', {
    goals: ['general', 'endurance'],
    flavors: ['Steady the whole time.', 'Faster for a song, easier for a song.'],
  }),
  m('swim', 'Easy swim', 'conditioning', 'steady', 'either', 'Any stroke you can keep up. Rest at the wall as needed.', {
    unlock: ['pool', 'swim'],
    goals: ['endurance', 'general'],
  }),
  m('rower', 'Rowing machine', 'conditioning', 'steady', 'indoor', 'Legs, then hips, then arms. Easy pace.', {
    unlock: ['rower', 'rowing'],
    avoidIf: ['back'],
    goals: ['endurance', 'fat-loss'],
  }),

  m('squat', 'Squat', 'strength', 'main', 'either', 'Sit the hips back. Knees track over the toes.', {
    avoidIf: ['knee'],
    impact: 'medium',
    goals: ['strength', 'muscle', 'general'],
  }),
  m('sit-stand', 'Sit to stand', 'strength', 'main', 'either', 'Use a sturdy chair. Stand up, sit down with control. No plopping.', {
    goals: ['strength', 'general'],
  }),
  m('lunge', 'Reverse lunge', 'strength', 'main', 'either', 'Step back, light front knee, push through the front heel.', {
    avoidIf: ['knee', 'ankle'],
    impact: 'medium',
    goals: ['strength', 'muscle'],
  }),
  m('bridge', 'Glute bridge', 'strength', 'main', 'either', 'Squeeze at the top for a breath.', {
    goals: ['strength', 'muscle', 'general'],
  }),
  m('suitcase', 'Suitcase march', 'strength', 'main', 'either', 'March slowly and brace your ribs, as if you were carrying a heavy bag.', {
    goals: ['strength', 'general'],
  }),
  m('glute-squeeze', 'Glute squeeze', 'strength', 'main', 'either', 'Stand tall and squeeze the glutes for a few seconds, then release.', {
    goals: ['strength', 'general'],
  }),
  m('wall-push', 'Wall push-up', 'strength', 'main', 'either', 'Hands on a wall, body in a line. Bend the elbows, press back.', {
    avoidIf: ['shoulder'],
    goals: ['strength', 'general'],
  }),
  m('pushup', 'Push-up', 'strength', 'main', 'either', 'From toes or knees. Chest moves, hips stay quiet.', {
    minLevel: 'intermediate',
    avoidIf: ['wrist', 'shoulder', 'elbow'],
    impact: 'medium',
    goals: ['strength', 'muscle'],
  }),
  m('plank', 'Plank', 'strength', 'main', 'either', 'Forearms or hands. Don’t let the low back sag.', {
    avoidIf: ['shoulder', 'wrist'],
    goals: ['strength', 'general'],
  }),
  m('side-leg', 'Side-lying leg lift', 'strength', 'main', 'either', 'Lie on your side. Lift the top leg without rolling the hips.', {
    avoidIf: ['hip'],
    goals: ['strength', 'general'],
  }),
  m('step-bench', 'Bench step-up', 'strength', 'main', 'either', 'Whole foot on the bench. Drive up, tap down quietly.', {
    equipment: ['bench'],
    avoidIf: ['knee', 'ankle'],
    impact: 'medium',
    goals: ['strength', 'muscle'],
  }),
  m('step-park', 'Park step-up', 'strength', 'main', 'outdoor', 'Use a low wall or sturdy bench in the park.', {
    equipment: ['outdoors'],
    avoidIf: ['knee', 'ankle'],
    impact: 'medium',
    goals: ['strength', 'general'],
  }),
  m('db-goblet', 'Goblet squat', 'strength', 'main', 'either', 'Hold one dumbbell at your chest.', {
    equipment: ['dumbbells'],
    avoidIf: ['knee'],
    impact: 'medium',
    goals: ['strength', 'muscle'],
  }),
  m('db-rdl', 'Dumbbell deadlift', 'strength', 'main', 'either', 'Soft knees, hinge the hips, weights stay close to the legs.', {
    equipment: ['dumbbells'],
    avoidIf: ['back'],
    goals: ['strength', 'muscle'],
  }),
  m('db-row', 'Dumbbell row', 'strength', 'main', 'either', 'One hand on a wall or bench. Pull the elbow toward the hip.', {
    equipment: ['dumbbells'],
    goals: ['strength', 'muscle'],
  }),
  m('db-floor', 'Floor press', 'strength', 'main', 'either', 'Lie on the floor. Press the dumbbells up over the chest.', {
    equipment: ['dumbbells'],
    avoidIf: ['shoulder'],
    goals: ['strength', 'muscle'],
  }),
  m('db-bench', 'Bench press', 'strength', 'main', 'either', 'Feet on the floor. Lower with control.', {
    equipment: ['dumbbells', 'bench'],
    avoidIf: ['shoulder'],
    goals: ['strength', 'muscle'],
  }),
  m('db-press', 'Shoulder press', 'strength', 'main', 'either', 'Press only as high as the shoulders allow. Stop if it pinches.', {
    equipment: ['dumbbells'],
    minLevel: 'intermediate',
    avoidIf: ['shoulder', 'neck'],
    goals: ['strength', 'muscle'],
  }),
  m('db-curl', 'Dumbbell curl', 'strength', 'main', 'either', 'Elbows stay near the ribs.', {
    equipment: ['dumbbells'],
    avoidIf: ['elbow'],
    goals: ['muscle', 'strength'],
  }),
  m('db-raise', 'Lateral raise', 'strength', 'main', 'either', 'Soft elbows. Lift to shoulder height, not higher.', {
    equipment: ['dumbbells'],
    avoidIf: ['shoulder'],
    goals: ['muscle', 'strength'],
  }),
  m('carry', 'Farmer carry', 'strength', 'main', 'either', 'Heavy walk, tall posture, short steps.', {
    equipment: ['dumbbells'],
    goals: ['strength', 'general'],
  }),
  m('band-row', 'Band row', 'strength', 'main', 'either', 'Anchor the band. Pull the elbows back and squeeze.', {
    equipment: ['bands'],
    goals: ['strength', 'muscle'],
  }),
  m('band-squat', 'Band squat', 'strength', 'main', 'either', 'Band above the knees. Knees press out gently as you stand.', {
    equipment: ['bands'],
    avoidIf: ['knee'],
    goals: ['strength', 'general'],
  }),
  m('band-press', 'Band press', 'strength', 'main', 'either', 'Anchor behind you and press forward.', {
    equipment: ['bands'],
    avoidIf: ['shoulder'],
    goals: ['strength'],
  }),
  m('band-kick', 'Band kickback', 'strength', 'main', 'either', 'Band around the ankles or feet. Small kicks, hips square.', {
    equipment: ['bands'],
    goals: ['strength', 'general'],
  }),
  m('dip', 'Bench dip', 'strength', 'main', 'either', 'Hands on the bench, feet closer if you need it easier. Shoulders stay down.', {
    equipment: ['bench'],
    avoidIf: ['shoulder', 'wrist'],
    minLevel: 'intermediate',
    goals: ['strength', 'muscle'],
  }),
  m('kb-dead', 'Kettlebell deadlift', 'strength', 'main', 'either', 'Hinge, brace, stand tall.', {
    unlock: ['kettlebell'],
    avoidIf: ['back'],
    goals: ['strength', 'muscle'],
  }),
  m('pulldown', 'Lat pulldown', 'strength', 'main', 'indoor', 'Pull the bar toward the chest. Don’t lean way back.', {
    equipment: ['full-gym'],
    avoidIf: ['shoulder'],
    goals: ['strength', 'muscle'],
  }),
  m('cable-row', 'Seated row', 'strength', 'main', 'indoor', 'Sit tall. Pull to the ribs.', {
    equipment: ['full-gym'],
    goals: ['strength', 'muscle'],
  }),
  m('leg-press', 'Leg press', 'strength', 'main', 'indoor', 'Feet mid-plate. Don’t lock the knees hard.', {
    equipment: ['full-gym'],
    avoidIf: ['knee'],
    goals: ['strength', 'muscle'],
  }),
  m('pullup', 'Pull-up', 'strength', 'main', 'either', 'Use a band or a machine assist if a full pull-up is too much.', {
    unlock: ['pull-up', 'pullup', 'pull up bar'],
    minLevel: 'intermediate',
    avoidIf: ['shoulder', 'elbow'],
    goals: ['strength', 'muscle'],
  }),

  m('jacks', 'Jumping jacks', 'hiit', 'main', 'either', 'A steady rhythm. Step them out if jumping is too much — but then pick another move.', {
    minLevel: 'intermediate',
    avoidIf: ['knee', 'ankle', 'shoulder'],
    impact: 'high',
    goals: ['fat-loss', 'endurance'],
  }),
  m('high-knees', 'High knees', 'hiit', 'main', 'either', 'Light feet. Lift the knees only as high as feels okay.', {
    minLevel: 'intermediate',
    avoidIf: ['knee', 'ankle', 'hip'],
    impact: 'high',
    goals: ['fat-loss', 'endurance'],
  }),
  m('burpee', 'Burpees', 'hiit', 'main', 'either', 'Step or jump. Only if everything feels good.', {
    minLevel: 'advanced',
    avoidIf: ['knee', 'back', 'shoulder', 'wrist', 'ankle'],
    impact: 'high',
    goals: ['fat-loss', 'endurance'],
  }),
  m('step-burpee', 'Step-back burpee', 'hiit', 'main', 'either', 'Step the feet back, no jump. Press the floor away.', {
    minLevel: 'intermediate',
    avoidIf: ['wrist', 'shoulder', 'back'],
    impact: 'medium',
    goals: ['fat-loss', 'endurance'],
  }),
  m('shadow', 'Shadow boxing', 'hiit', 'main', 'either', 'Light punches, soft knees, stay tall.', {
    avoidIf: ['shoulder'],
    impact: 'medium',
    goals: ['fat-loss', 'general'],
  }),

  m('yoga-flow', 'Yoga flow', 'yoga', 'main', 'either', 'A slow flow you already know, or follow a 30-minute video and finish with quiet breathing.', {
    avoidIf: ['wrist'],
    goals: ['mobility', 'general'],
  }),
  m('sun-sal', 'Sun salutation', 'yoga', 'main', 'either', 'Move with the breath. Bend the knees in the folds.', {
    minLevel: 'intermediate',
    avoidIf: ['wrist', 'shoulder', 'back'],
    goals: ['mobility'],
  }),
  m('hip-flow', 'Hip mobility flow', 'mobility', 'main', 'either', 'Circles, rocks, and easy lunges that stay pain-free.', {
    goals: ['mobility', 'general'],
  }),
  m('balance', 'Standing balance', 'mobility', 'main', 'either', 'Stand on one foot near a wall. Switch sides often.', {
    avoidIf: ['ankle'],
    goals: ['mobility', 'general'],
  }),
  m('open-book', 'Open-book rotation', 'mobility', 'main', 'either', 'Lie on your side and open the top arm like a book. Move slowly.', {
    goals: ['mobility'],
  }),
  m('dance', 'Follow-along dance', 'dance', 'main', 'indoor', 'Three or four songs you like. Keep moving the whole time. Low-impact steps are perfect.', {
    goals: ['fat-loss', 'general'],
  }),
  m('jump-rope', 'Jump rope', 'conditioning', 'main', 'either', 'Easy bounce. Rest when the form gets heavy.', {
    unlock: ['jump rope', 'rope'],
    minLevel: 'intermediate',
    avoidIf: ['knee', 'ankle'],
    impact: 'high',
    goals: ['fat-loss', 'endurance'],
  }),
];

export const EXERCISE_BY_NAME = new Map(LIBRARY.map((exercise) => [exercise.name, exercise]));

const INJURY_WORDS: Record<InjuryKey, string[]> = {
  knee: ['knee', 'knees', 'meniscus', 'acl', 'mcl', 'patella'],
  back: ['back', 'spine', 'sciatica', 'lumbar', 'disc'],
  shoulder: ['shoulder', 'shoulders', 'rotator', 'impingement'],
  wrist: ['wrist', 'wrists', 'carpal'],
  ankle: ['ankle', 'ankles', 'achilles'],
  neck: ['neck', 'cervical'],
  hip: ['hip', 'hips', 'bursitis'],
  elbow: ['elbow', 'elbows', 'tendonitis', 'tendinitis'],
};

export function parseInjuries(text: string): Set<InjuryKey> {
  const found = new Set<InjuryKey>();
  for (const [key, words] of Object.entries(INJURY_WORDS) as [InjuryKey, string[]][]) {
    if (words.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(text))) found.add(key);
  }
  return found;
}

export function parseGoals(text: string): Set<GoalKey> {
  const goals = new Set<GoalKey>();
  if (/\b(lose|loss|fat|weight|lean|cut|slimmer)\b/i.test(text)) goals.add('fat-loss');
  if (/\b(strong|strength|lift|lifting|tone|toning)\b/i.test(text)) goals.add('strength');
  if (/\b(muscle|muscles|hypertrophy|size|bigger)\b/i.test(text)) goals.add('muscle');
  if (/\b(endurance|cardio|run|running|5k|10k|stamina|race|conditioning)\b/i.test(text)) goals.add('endurance');
  if (/\b(flex|flexibility|mobile|mobility|yoga|tight|pain|stretch)\b/i.test(text)) goals.add('mobility');
  if (/\b(energy|habit|health|healthy|consistent|feel better)\b/i.test(text)) goals.add('general');
  if (goals.size === 0) goals.add('general');
  return goals;
}
