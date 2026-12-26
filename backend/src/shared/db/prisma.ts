import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../generated/prisma/client.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error('DATABASE_URL is not set');

// One shared client, so the whole app uses one connection pool.
export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
