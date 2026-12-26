import type { PrismaClient } from '../../generated/prisma/client.js';
import { defaultHabits, defaultSymptoms } from './default-data.js';

export async function seedDefaults(db: PrismaClient) {
  for (const { id, ...data } of defaultSymptoms) {
    await db.symptom.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
  for (const { id, ...data } of defaultHabits) {
    await db.habit.upsert({ where: { id }, create: { id, ...data }, update: data });
  }
}
