export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';

export type EquipmentPreset =
  | 'dumbbells'
  | 'bench'
  | 'bike'
  | 'treadmill'
  | 'bands'
  | 'full-gym'
  | 'outdoors';

export type WeightUnit = 'lb' | 'kg';

export interface Equipment {
  presets: EquipmentPreset[];
  dumbbellWeights: number[];
  weightUnit: WeightUnit;
  custom: string[];
}

export type WorkoutPreference =
  | 'strength'
  | 'walking'
  | 'running'
  | 'cycling'
  | 'hiit'
  | 'yoga'
  | 'mobility'
  | 'hiking'
  | 'dance';

export type CustomItemKind = 'steps' | 'sleep' | 'vitamins' | 'custom';

export interface CustomItem {
  id: string;
  label: string;
  kind: CustomItemKind;
  target: string;
}

export interface Profile {
  id: string;
  name: string;
  startDate: string;
  dietDescription: string;
  foodsToAvoid: string;
  equipment: Equipment;
  fitnessLevel: FitnessLevel;
  injuries: string;
  mainGoal: string;
  likedWorkouts: WorkoutPreference[];
  dislikedWorkouts: WorkoutPreference[];
  preferredWorkoutTime: string;
  customItems: CustomItem[];
  createdAt: string;
  updatedAt: string;
}

export type AttemptReason = 'active' | 'restart' | 'completed';

export interface Attempt {
  id: string;
  number: number;
  startDate: string;
  endDate: string | null;
  reason: AttemptReason;
}

export interface MealEntry {
  id: string;
  name: string;
}

export interface Pour {
  id: string;
  oz: number;
  at: string;
}

export type WorkoutLocation = 'indoor' | 'outdoor';

export interface WorkoutEntry {
  done: boolean;
  type: string;
  durationMin: number;
  location: WorkoutLocation;
  note: string;
}

export interface CustomCheck {
  done: boolean;
  note: string;
}

export interface DayLog {
  date: string;
  attemptId: string;
  workout1: WorkoutEntry;
  workout2: WorkoutEntry;
  dietFollowed: boolean;
  meals: MealEntry[];
  dietNote: string;
  noAlcohol: boolean;
  alcoholNote: string;
  waterOz: number;
  pours: Pour[];
  waterNote: string;
  bookTitle: string;
  pagesRead: number;
  readingNote: string;
  photoId: string | null;
  photoNote: string;
  custom: Record<string, CustomCheck>;
  updatedAt: string;
}

export interface Reminder {
  id: string;
  label: string;
  time: string;
  enabled: boolean;
  body: string;
}

export type ThemeChoice = 'system' | 'light' | 'dark';

export type AccentId = 'orange' | 'blue' | 'purple' | 'red' | 'ocean';

export interface Settings {
  theme: ThemeChoice;
  accent: AccentId;
  remindersEnabled: boolean;
  reminders: Reminder[];
  onboardingComplete: boolean;
}

export interface SuggestionSalt {
  date: string;
  indoor: number;
  outdoor: number;
}

export interface Persisted {
  version: 1;
  profile: Profile | null;
  settings: Settings;
  attempts: Attempt[];
  logs: DayLog[];
  salt: SuggestionSalt;
}

export const WATER_OZ = 128;
export const READING_PAGES = 10;
export const WORKOUT_MIN = 45;
export const CHALLENGE_DAYS = 75;
