import type { EquipmentPreset, FitnessLevel, WorkoutPreference } from '../model';

export const EQUIPMENT_OPTIONS: { id: EquipmentPreset; label: string }[] = [
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'bench', label: 'Bench' },
  { id: 'bike', label: 'Bike' },
  { id: 'treadmill', label: 'Treadmill' },
  { id: 'bands', label: 'Bands' },
  { id: 'full-gym', label: 'Full gym' },
  { id: 'outdoors', label: 'Outdoors' },
];

export const WORKOUT_OPTIONS: { id: WorkoutPreference; label: string }[] = [
  { id: 'strength', label: 'Strength' },
  { id: 'walking', label: 'Walking' },
  { id: 'running', label: 'Running' },
  { id: 'cycling', label: 'Cycling' },
  { id: 'hiit', label: 'HIIT' },
  { id: 'yoga', label: 'Yoga' },
  { id: 'mobility', label: 'Mobility' },
  { id: 'hiking', label: 'Hiking' },
  { id: 'dance', label: 'Dance' },
];

export const LEVELS: { id: FitnessLevel; label: string; detail: string }[] = [
  { id: 'beginner', label: 'Beginner', detail: 'Newer to exercise, or coming back after a break.' },
  { id: 'intermediate', label: 'Intermediate', detail: 'Comfortable working out a few days a week.' },
  { id: 'advanced', label: 'Advanced', detail: 'You train hard and recover well.' },
];

export const GOAL_CHIPS = ['Feel stronger', 'Lose weight', 'More energy', 'Build the habit', 'General health'];

export const TIME_PRESETS: { time: string; label: string }[] = [
  { time: '07:00', label: 'Morning' },
  { time: '12:00', label: 'Midday' },
  { time: '17:30', label: 'After work' },
  { time: '20:00', label: 'Evening' },
];
