import type { TrackingType } from '../../generated/prisma/client.js';

// The ids are fixed so that seeding again updates the same rows instead of adding duplicates.
const systemId = (group: number, n: number) =>
  `00000000-0000-4000-8${group}00-${String(n).padStart(12, '0')}`;

const symptoms: [name: string, category: string][] = [
  ['Headache', 'pain'],
  ['Fatigue', 'general'],
  ['Joint Pain', 'pain'],
  ['Muscle Pain', 'pain'],
  ['Nausea', 'digestive'],
  ['Brain Fog', 'neurological'],
  ['Dizziness', 'neurological'],
  ['Insomnia', 'sleep'],
  ['Anxiety', 'mental'],
  ['Stomach Pain', 'digestive'],
  ['Back Pain', 'pain'],
];

const habits: [name: string, trackingType: TrackingType, unit: string | null][] = [
  ['Sleep Duration', 'duration', 'hours'],
  ['Water Intake', 'numeric', 'glasses'],
  ['Exercise', 'boolean', null],
  ['Alcohol', 'boolean', null],
  ['Caffeine', 'numeric', 'cups'],
];

export const defaultSymptoms = symptoms.map(([name, category], i) => ({
  id: systemId(1, i + 1),
  name,
  category,
}));

export const defaultHabits = habits.map(([name, trackingType, unit], i) => ({
  id: systemId(2, i + 1),
  name,
  trackingType,
  unit,
}));
