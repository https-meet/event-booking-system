import path from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import dotenv from 'dotenv';
import { parseEnv } from '../src/config/env';
import { PrismaClient } from '../src/generated/prisma/client';
import { EventCategory } from '../src/modules/events/event.types';

dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });

interface DemoEventSeed {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  offsetHours: number;
  priceMinor: number;
  totalSeats: number;
  seatsAvailable: number;
  imageUrl: string | null;
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 60 * 60 * 1000);
}

const DEMO_EVENTS: DemoEventSeed[] = [
  {
    code: 'DEMO-CONC-01',
    name: 'Arijit Singh Symphony Tour',
    venue: 'Narendra Modi Stadium, Ahmedabad',
    category: 'CONCERT',
    offsetHours: 24 * 5,
    priceMinor: 250000,
    totalSeats: 500,
    seatsAvailable: 140,
    imageUrl: '/posters/concert-01.svg',
  },
  {
    code: 'DEMO-CONC-02',
    name: 'Midnight Indie Acoustic Session',
    venue: 'Prithvi Courtyard, Mumbai',
    category: 'CONCERT',
    offsetHours: 24 * 12,
    priceMinor: 89900,
    totalSeats: 80,
    seatsAvailable: 2,
    imageUrl: '/posters/concert-02.svg',
  },
  {
    code: 'DEMO-CONF-01',
    name: 'Full-Stack Craft & TDD Summit',
    venue: 'BIEC Convention Hall, Bengaluru',
    category: 'CONFERENCE',
    offsetHours: 24 * 18,
    priceMinor: 499900,
    totalSeats: 300,
    seatsAvailable: 185,
    imageUrl: '/posters/conference-01.svg',
  },
  {
    code: 'DEMO-CONF-02',
    name: 'Cloud Native Builders Meetup',
    venue: 'T-Hub Auditorium, Hyderabad',
    category: 'CONFERENCE',
    offsetHours: 24 * 32,
    priceMinor: 0,
    totalSeats: 150,
    seatsAvailable: 64,
    imageUrl: null,
  },
  {
    code: 'DEMO-SPRT-01',
    name: 'Premier T20 Night Clash',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'SPORTS',
    offsetHours: 24 * 9,
    priceMinor: 180000,
    totalSeats: 200,
    seatsAvailable: 0,
    imageUrl: '/posters/sports-01.svg',
  },
  {
    code: 'DEMO-SPRT-02',
    name: 'All-India Badminton Open Finals',
    venue: 'Indira Gandhi Arena, New Delhi',
    category: 'SPORTS',
    offsetHours: 24 * 45,
    priceMinor: 120000,
    totalSeats: 250,
    seatsAvailable: 95,
    imageUrl: '/posters/sports-02.svg',
  },
  {
    code: 'DEMO-THTR-01',
    name: 'Mughal-e-Azam: The Musical',
    venue: 'Jamshed Bhabha Theatre, Mumbai',
    category: 'THEATRE',
    offsetHours: 24 * 25,
    priceMinor: 150000,
    totalSeats: 120,
    seatsAvailable: 38,
    imageUrl: '/posters/theatre-01.svg',
  },
  {
    code: 'DEMO-THTR-02',
    name: 'Waiting for Godot — Stage Revival',
    venue: 'Ranga Shankara, Bengaluru',
    category: 'THEATRE',
    offsetHours: 24 * 58,
    priceMinor: 60000,
    totalSeats: 90,
    seatsAvailable: 44,
    imageUrl: null,
  },
  {
    code: 'DEMO-STARTED-01',
    name: 'Early Bird Soundcheck (Already Started)',
    venue: 'Phoenix Marketcity, Pune',
    category: 'CONCERT',
    offsetHours: -2,
    priceMinor: 50000,
    totalSeats: 60,
    seatsAvailable: 15,
    imageUrl: '/posters/concert-01.svg',
  },
];

async function main(): Promise<void> {
  const env = parseEnv(process.env);
  const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
  const prisma = new PrismaClient({ adapter });

  const now = new Date();
  let createdCount = 0;
  let skippedCount = 0;

  try {
    for (const item of DEMO_EVENTS) {
      const code = item.code.trim().toUpperCase();
      const existing = await prisma.event.findUnique({ where: { code } });
      if (existing) {
        skippedCount += 1;
        continue;
      }

      await prisma.event.create({
        data: {
          code,
          name: item.name,
          venue: item.venue,
          category: item.category,
          startsAt: addHours(now, item.offsetHours),
          priceMinor: item.priceMinor,
          totalSeats: item.totalSeats,
          seatsAvailable: item.seatsAvailable,
          imageUrl: item.imageUrl,
        },
      });
      createdCount += 1;
    }

    console.log(`Demo seed complete: created ${createdCount}, skipped ${skippedCount}.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error('Demo seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
