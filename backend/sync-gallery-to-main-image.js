const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function syncGalleryToMainImage() {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║  SINCRONIZAR PRIMEIRA IMAGEM DA GALERIA COM imageUrl         ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  // Buscar produtos que têm galeria mas não têm imageUrl principal
  const products = await prisma.product.findMany({
    where: {
      active: true,
      OR: [
        { imageUrl: null },
        { imageUrl: '' },
        {
          imageUrl: {
            not: {
              startsWith: '/uploads/'
            }
          }
        }
      ]
    },
    include: {
      images: {
        where: {
          imageUrl: {
            startsWith: '/uploads/'
          }
        },
        orderBy: {
          order: 'asc',
        },
        take: 1, // Pegar apenas a primeira
      },
    },
  });

  console.log(`Encontrados ${products.length} produtos sem imageUrl principal válida\n`);

  let fixed = 0;

  for (const product of products) {
    if (product.images.length > 0) {
      const firstImage = product.images[0].imageUrl;

      console.log(`📦 ${product.name}`);
      console.log(`   Atual imageUrl: ${product.imageUrl || '(vazio)'}`);
      console.log(`   Setando para: ${firstImage}`);

      await prisma.product.update({
        where: { id: product.id },
        data: { imageUrl: firstImage },
      });

      console.log(`   ✅ imageUrl principal atualizada\n`);
      fixed++;
    } else {
      console.log(`⚠️  ${product.name} - Sem imagens na galeria\n`);
    }
  }

  console.log(`\n📊 RESUMO:`);
  console.log(`   ✅ Produtos atualizados: ${fixed}`);
  console.log(`   ⚠️  Produtos sem imagens: ${products.length - fixed}\n`);

  await prisma.$disconnect();
}

syncGalleryToMainImage().catch(console.error);
