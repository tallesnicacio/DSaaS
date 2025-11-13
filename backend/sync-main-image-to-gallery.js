const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function syncMainImageToGallery() {
  console.log('\n╔════════════════════════════════════════════════════════════════╗');
  console.log('║  SINCRONIZAR imageUrl PRINCIPAL COM GALERIA                   ║');
  console.log('╚════════════════════════════════════════════════════════════════╝\n');

  const products = await prisma.product.findMany({
    where: {
      active: true,
      imageUrl: {
        not: null,
        startsWith: '/uploads/',
      },
    },
    include: {
      images: {
        orderBy: {
          order: 'asc',
        },
      },
    },
  });

  console.log(`Encontrados ${products.length} produtos com imageUrl local\n`);

  let fixed = 0;

  for (const product of products) {
    // Verificar se a imageUrl principal já está na galeria
    const mainImageInGallery = product.images.find(
      img => img.imageUrl === product.imageUrl
    );

    if (!mainImageInGallery) {
      // Adicionar imageUrl principal à galeria como primeira imagem
      console.log(`📦 ${product.name}`);
      console.log(`   Adicionando ${product.imageUrl} à galeria como primeira imagem`);

      await prisma.productImage.create({
        data: {
          productId: product.id,
          imageUrl: product.imageUrl,
          order: -1, // Será a primeira
        },
      });

      // Reorganizar ordem de todas as imagens
      const allImages = await prisma.productImage.findMany({
        where: { productId: product.id },
        orderBy: { order: 'asc' },
      });

      for (let i = 0; i < allImages.length; i++) {
        await prisma.productImage.update({
          where: { id: allImages[i].id },
          data: { order: i },
        });
      }

      console.log(`   ✅ Imagem principal adicionada à galeria\n`);
      fixed++;
    } else if (mainImageInGallery.order !== 0) {
      // A imagem principal está na galeria, mas não é a primeira
      console.log(`📦 ${product.name}`);
      console.log(`   Movendo ${product.imageUrl} para primeira posição`);

      // Atualizar ordem: colocar a imagem principal como 0
      await prisma.productImage.update({
        where: { id: mainImageInGallery.id },
        data: { order: -1 },
      });

      // Reorganizar
      const allImages = await prisma.productImage.findMany({
        where: { productId: product.id },
        orderBy: { order: 'asc' },
      });

      for (let i = 0; i < allImages.length; i++) {
        await prisma.productImage.update({
          where: { id: allImages[i].id },
          data: { order: i },
        });
      }

      console.log(`   ✅ Imagem principal movida para primeira posição\n`);
      fixed++;
    }
  }

  console.log(`\n📊 RESUMO:`);
  console.log(`   ✅ Produtos sincronizados: ${fixed}`);
  console.log(`   ℹ️  Produtos já corretos: ${products.length - fixed}\n`);

  await prisma.$disconnect();
}

syncMainImageToGallery().catch(console.error);
