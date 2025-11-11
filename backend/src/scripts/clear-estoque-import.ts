import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const suppliersToDelete = [
  'Brandili', 'Faceirinha', 'Yooop', 'Umdois', 'OnKids', 'LB Pijamas',
  'Glebri', 'MinhaMenina', 'Peixote Kids', 'GarmuKids', 'Minideia',
  'Fump', 'Individuo', 'Gorila', 'FR Kids', 'Boy Forever', 'Tigrom',
  'Pônei', 'Fantasia'
];

async function main() {
  console.log('🗑️  Removendo dados da importação incorreta...\n');

  // Delete products from these suppliers
  console.log('📦 Removendo produtos...');
  for (const supplierName of suppliersToDelete) {
    const supplier = await prisma.supplier.findFirst({
      where: { name: supplierName },
    });

    if (supplier) {
      const deleteResult = await prisma.product.deleteMany({
        where: { supplierId: supplier.id },
      });
      console.log(`   ✓ Removidos ${deleteResult.count} produtos do fornecedor ${supplierName}`);
    }
  }

  // Delete suppliers
  console.log('\n🏢 Removendo fornecedores...');
  const deleteSuppliers = await prisma.supplier.deleteMany({
    where: {
      name: {
        in: suppliersToDelete,
      },
    },
  });
  console.log(`   ✓ Removidos ${deleteSuppliers.count} fornecedores\n`);

  console.log('✨ Limpeza concluída!');
}

main()
  .catch((error) => {
    console.error('❌ Erro durante a limpeza:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
