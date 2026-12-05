import { describe, expect, it } from 'vitest';
import { sampleProfile } from '../test/helpers';
import { EXERCISE_BY_NAME } from './library';
import { buildSuggestion } from './suggest';

function items(seed: number, profile = sampleProfile(), location: 'indoor' | 'outdoor' = 'indoor') {
  const suggestion = buildSuggestion(profile, location, seed);
  return { suggestion, names: suggestion.blocks.flatMap((block) => block.items.map((item) => item.name)) };
}

describe('workout suggestions', () => {
  it('builds a 45-minute indoor workout and a 45-minute outdoor workout', () => {
    for (let seed = 0; seed < 6; seed += 1) {
      for (const location of ['indoor', 'outdoor'] as const) {
        const { suggestion } = items(seed, sampleProfile(), location);
        expect(suggestion.location).toBe(location);
        expect(suggestion.durationMin).toBe(45);
        expect(suggestion.blocks.reduce((sum, block) => sum + block.minutes, 0)).toBe(45);
        expect(suggestion.blocks.every((block) => block.items.length > 0)).toBe(true);
      }
    }
  });

  it('avoids moves that load an injured area', () => {
    const profile = sampleProfile({
      injuries: 'bad knees and a cranky lower back',
      fitnessLevel: 'advanced',
      likedWorkouts: ['hiit', 'running', 'strength'],
      equipment: { presets: ['dumbbells', 'full-gym', 'outdoors'], dumbbellWeights: [30], weightUnit: 'lb', custom: [] },
    });
    for (let seed = 0; seed < 8; seed += 1) {
      for (const location of ['indoor', 'outdoor'] as const) {
        const { names } = items(seed, profile, location);
        for (const name of names) {
          const exercise = EXERCISE_BY_NAME.get(name);
          expect(exercise, name).toBeTruthy();
          expect(exercise?.avoidIf.includes('knee')).toBe(false);
          expect(exercise?.avoidIf.includes('back')).toBe(false);
        }
      }
    }
  });

  it('does not prescribe equipment the person does not have', () => {
    const profile = sampleProfile({
      equipment: { presets: [], dumbbellWeights: [], weightUnit: 'lb', custom: [] },
      dislikedWorkouts: ['running'],
    });
    for (let seed = 0; seed < 6; seed += 1) {
      const { names, suggestion } = items(seed, profile, 'indoor');
      expect(suggestion.blocks.flatMap((block) => block.items).some((item) => item.name === 'Easy jog')).toBe(false);
      for (const name of names) {
        const exercise = EXERCISE_BY_NAME.get(name);
        expect(exercise?.equipment ?? []).toEqual([]);
        expect(exercise?.category).not.toBe('running');
      }
    }
  });

  it('keeps beginners off advanced impact and names the dumbbell weight', () => {
    const profile = sampleProfile({
      fitnessLevel: 'beginner',
      mainGoal: 'Build muscle and get stronger',
      likedWorkouts: ['strength'],
      dislikedWorkouts: ['running', 'hiit', 'yoga', 'walking'],
      equipment: { presets: ['dumbbells'], dumbbellWeights: [15, 25], weightUnit: 'lb', custom: [] },
    });
    let sawWeight = false;
    const signatures = new Set<string>();
    for (let seed = 0; seed < 8; seed += 1) {
      const { suggestion, names } = items(seed, profile, 'indoor');
      signatures.add(JSON.stringify(suggestion.blocks));
      expect(names).not.toContain('Burpees');
      for (const block of suggestion.blocks) {
        for (const item of block.items) {
          const exercise = EXERCISE_BY_NAME.get(item.name);
          expect(exercise?.minLevel).toBe('beginner');
          if (exercise?.equipment.includes('dumbbells')) {
            expect(item.detail).toContain('15 lb');
            sawWeight = true;
          }
        }
      }
    }
    expect(sawWeight).toBe(true);
    expect(signatures.size).toBeGreaterThan(1);
  });

  it('is stable for the same seed', () => {
    const profile = sampleProfile();
    expect(buildSuggestion(profile, 'outdoor', 3)).toEqual(buildSuggestion(profile, 'outdoor', 3));
  });
});
