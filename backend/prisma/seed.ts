import { prisma } from '../src/config/prisma';
import { hashPassword } from '../src/utils/password';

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

  console.log('Seeded default ADMIN (admin@stagepass.dev) and USER (user@stagepass.dev)');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
