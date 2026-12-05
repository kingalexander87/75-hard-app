import { todayISO } from '../domain/dates';
import { uid } from '../lib/id';
import type { Equipment, Persisted, Profile, Reminder, Settings } from '../model';

export function emptyEquipment(): Equipment {
  return { presets: ['outdoors'], dumbbellWeights: [], weightUnit: 'lb', custom: [] };
}

export function defaultReminders(workoutTime = '07:00'): Reminder[] {
  return [
    {
      id: 'workout',
      label: 'First workout',
      time: workoutTime,
      enabled: true,
      body: 'Time for your first 45-minute workout.',
    },
    {
      id: 'water',
      label: 'Water check',
      time: '12:00',
      enabled: true,
      body: 'How is the gallon of water going?',
    },
    {
      id: 'outdoor',
      label: 'Outdoor workout',
      time: '17:30',
      enabled: true,
      body: 'Your second workout is the one outside.',
    },
    {
      id: 'evening',
      label: 'Reading and photo',
      time: '21:00',
      enabled: true,
      body: 'Ten pages, a progress photo, and the rest of your water.',
    },
  ];
}

export function defaultSettings(): Settings {
  return {
    theme: 'system',
    accent: 'orange',
    remindersEnabled: false,
    reminders: defaultReminders(),
    onboardingComplete: false,
  };
}

export function freshData(now = new Date()): Persisted {
  return {
    version: 1,
    profile: null,
    settings: defaultSettings(),
    attempts: [],
    logs: [],
    salt: { date: todayISO(now), indoor: 0, outdoor: 0 },
  };
}

export function draftProfile(startDate = todayISO()): Profile {
  const now = new Date().toISOString();
  return {
    id: uid(),
    name: '',
    startDate,
    dietDescription: '',
    foodsToAvoid: '',
    equipment: emptyEquipment(),
    fitnessLevel: 'beginner',
    injuries: '',
    mainGoal: '',
    likedWorkouts: [],
    dislikedWorkouts: [],
    preferredWorkoutTime: '07:00',
    customItems: [],
    createdAt: now,
    updatedAt: now,
  };
}
