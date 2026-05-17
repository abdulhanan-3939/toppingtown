import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function verify() {
  const user = await prisma.user.findUnique({ where: { email: 'admin@toppingtown.com' } });
  if (!user) { console.log('❌ User not found!'); return; }
  
  console.log('✅ User found:', user.email);
  console.log('   Hash prefix:', user.passwordHash.substring(0, 10) + '...');
  console.log('   isActive:', user.isActive);
  
  const passwords = ['Password123!', 'password123!', 'PASSWORD123!'];
  for (const p of passwords) {
    const match = await bcrypt.compare(p, user.passwordHash);
    console.log(`   "${p}" matches: ${match}`);
  }
  
  await prisma.$disconnect();
}

verify().catch(console.error);
