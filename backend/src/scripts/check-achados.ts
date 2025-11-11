import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Find Achados Da Vivi supplier
  const supplier = await prisma.supplier.findFirst({
    where: { name: 'Achados Da Vivi' },
  });

  if (!supplier) {
    console.log('❌ Fornecedor Achados Da Vivi não encontrado');
    return;
  }

  console.log(`✅ Fornecedor: ${supplier.name} (ID: ${supplier.id})\n`);

  // Count products
  const productCount = await prisma.product.count({
    where: { supplierId: supplier.id },
  });

  console.log(`📦 Total de produtos: ${productCount}`);

  // Get sample products
  const sampleProducts = await prisma.product.findMany({
    where: { supplierId: supplier.id },
    take: 10,
    select: {
      name: true,
      sku: true,
      price: true,
      stock: true,
    },
  });

  console.log('\n📋 Exemplos de produtos:');
  sampleProducts.forEach(p => {
    console.log(`   • ${p.name} (${p.sku}) - R$ ${p.price} - Estoque: ${p.stock}`);
  });
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
