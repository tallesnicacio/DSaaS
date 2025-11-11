import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🗑️  Deletando todos os produtos...\n');

  try {
    // Count products before deletion
    const countBefore = await prisma.product.count();
    console.log(`📊 Total de produtos encontrados: ${countBefore}`);

    if (countBefore === 0) {
      console.log('✅ Nenhum produto para deletar.');
      return;
    }

    // Delete all products (variations will be cascade deleted)
    const result = await prisma.product.deleteMany({});

    console.log(`\n✅ ${result.count} produtos deletados com sucesso!`);
    console.log('✅ Variações de produtos foram automaticamente deletadas (cascade).');
  } catch (error: any) {
    console.error('❌ Erro ao deletar produtos:', error.message);
    throw error;
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
