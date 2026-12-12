import { prisma } from '../src/config/prisma';
import { hashPassword } from '../src/utils/password';

function daysFromNow(days: number, hour = 19): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main() {
  const adminPasswordHash = await hashPassword('Admin123!');
  const userPasswordHash = await hashPassword('User123!');

  await prisma.user.upsert({
    where: { email: 'admin@stagepass.dev' },
    update: { name: 'StagePass Admin', role: 'ADMIN', passwordHash: adminPasswordHash },
    create: {
      name: 'StagePass Admin',
      email: 'admin@stagepass.dev',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'user@stagepass.dev' },
    update: { name: 'Demo User', role: 'USER', passwordHash: userPasswordHash },
    create: {
      name: 'Demo User',
      email: 'user@stagepass.dev',
      passwordHash: userPasswordHash,
      role: 'USER',
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CON-2027-01',
      name: 'Midnight Neon Synth Concert',
      venue: 'Starlight Amphitheatre',
      category: 'concert',
      dateTime: daysFromNow(5, 20),
      ticketPrice: 75,
      seatsAvailable: 120,
    },
    {
      eventCode: 'CNF-2027-02',
      name: 'Craft & TDD Engineering Summit',
      venue: 'Metro Convention Hall',
      category: 'conference',
      dateTime: daysFromNow(12, 9),
      ticketPrice: 149,
      seatsAvailable: 85,
    },
    {
      eventCode: 'SPT-2027-03',
      name: 'Championship Premier Derby',
      venue: 'Grand National Stadium',
      category: 'sports',
      dateTime: daysFromNow(18, 17),
      ticketPrice: 95,
      seatsAvailable: 250,
    },
    {
      eventCode: 'THT-2027-04',
      name: 'The Glass Clockmaker',
      venue: 'Royal Playhouse Theatre',
      category: 'theatre',
      dateTime: daysFromNow(9, 19),
      ticketPrice: 60,
      seatsAvailable: 40,
    },
    {
      eventCode: 'CON-2027-05',
      name: 'Acoustic Horizon Unplugged',
      venue: 'Blue Note Lounge',
      category: 'concert',
      dateTime: daysFromNow(25, 21),
      ticketPrice: 45,
      seatsAvailable: 6,
    },
    {
      eventCode: 'CNF-2027-06',
      name: 'Distributed Systems Live',
      venue: 'Harbor Tech Center',
      category: 'conference',
      dateTime: daysFromNow(30, 10),
      ticketPrice: 199,
      seatsAvailable: 0,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  console.log(
    `Seeded default ADMIN, USER, and ${sampleEvents.length} sample upcoming events`
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
