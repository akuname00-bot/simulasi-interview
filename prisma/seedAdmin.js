// File: prisma/seedAdmin.js
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Mengecek dan membuat akun Admin Utama...');

  const hashedPassword = await bcrypt.hash('admin123', 10); 

  const adminUser = await prisma.user.upsert({
    where: { email: 'sistemsimulasi@gmail.com' },
    update: {
      role: 'ADMIN', 
    },
    create: {
      // Baris 'name:' telah DIHAPUS karena tidak ada di schema.prisma Anda
      username: 'admin1', 
      email: 'sistemsimulasi@gmail.com',
      password: hashedPassword,
      role: 'ADMIN',
      gender: 'Laki-laki',        // Ditambahkan agar lengkap sesuai skema
      phoneNumber: '08123456789'  // Ditambahkan agar lengkap sesuai skema
    },
  });

  console.log('✅ Akun Admin berhasil diamankan:');
  console.log(`- Email    : ${adminUser.email}`);
  console.log(`- Password : admin123`);
  console.log(`- Role     : ${adminUser.role}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

  //node prisma/seedAdmin.js
  //node prisma/seedAdmin.js