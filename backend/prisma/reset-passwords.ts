import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function resetPasswords() {
  const hash = await bcrypt.hash('Password123!', 12);
  const emails = [
    'admin@toppingtown.com',
    'manager@toppingtown.com',
    'cashier@toppingtown.com',
    'waiter@toppingtown.com',
    'chef@toppingtown.com',
    'rider@toppingtown.com',
  ];

  for (const email of emails) {
    await prisma.user.update({ where: { email }, data: { passwordHash: hash } });
    console.log(`✅ Reset password for: ${email}`);
  }

  console.log('\n🎉 All passwords reset to: Password123!');
  await prisma.$disconnect();
}

resetPasswords().catch(console.error);
