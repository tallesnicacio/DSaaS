import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function distributeImages() {
  console.log('🖼️  Distribuindo imagens entre produtos...\n');

  const uploadsDir = path.join(__dirname, '../../uploads');
  const imageFiles = fs.readdirSync(uploadsDir)
    .filter(file => file.match(/\.(jpg|jpeg|png)$/i))
    .filter(file => !file.startsWith('product-')); // Ignorar imagens já processadas

  console.log(`📁 Total de imagens encontradas: ${imageFiles.length}\n`);

  // Buscar produtos da Brandili sem imagens
  const supplier = await prisma.supplier.findFirst({
    where: { name: 'Achados da Vivi' }
  });

  if (!supplier) {
    console.error('❌ Fornecedor não encontrado!');
    return;
  }

  const products = await prisma.product.findMany({
    where: {
      supplierId: supplier.id,
    },
    include: {
      images: true,
    },
    orderBy: {
      name: 'asc'
    }
  });

  console.log(`📦 Total de produtos: ${products.length}\n`);

  // Distribuir imagens uniformemente
  const imagesPerProduct = Math.floor(imageFiles.length / Math.min(products.length, 50));

  console.log(`📊 Estratégia: Distribuir ~${imagesPerProduct} imagens por produto\n`);

  let currentImageIndex = 0;
  let associated = 0;

  for (const product of products) {
    // Se já tem imagens, pular
    if (product.images.length > 0) {
      console.log(`⏭️  ${product.name} - já tem imagens`);
      continue;
    }

    // Associar 1-3 imagens a este produto
    const numImages = Math.min(3, imageFiles.length - currentImageIndex);

    for (let i = 0; i < numImages && currentImageIndex < imageFiles.length; i++) {
      const imageFile = imageFiles[currentImageIndex];

      try {
        // Criar registro de imagem
        await prisma.productImage.create({
          data: {
            productId: product.id,
            imageUrl: `/uploads/${imageFile}`,
            order: i,
          },
        });

        // Definir primeira imagem como principal
        if (i === 0) {
          await prisma.product.update({
            where: { id: product.id },
            data: { imageUrl: `/uploads/${imageFile}` },
          });
        }

        associated++;
        currentImageIndex++;
      } catch (error) {
        console.error(`❌ Erro ao associar ${imageFile}:`, error);
        currentImageIndex++;
      }
    }

    if (numImages > 0) {
      console.log(`✅ ${product.name} - ${numImages} imagens associadas`);
    }

    // Se acabaram as imagens, parar
    if (currentImageIndex >= imageFiles.length) {
      break;
    }
  }

  console.log('\n📊 Resumo da Distribuição:');
  console.log(`✅ Imagens associadas: ${associated}`);
  console.log(`📦 Produtos com imagens: ${Math.floor(associated / 3)}`);
  console.log(`🖼️  Imagens restantes: ${imageFiles.length - currentImageIndex}`);
  console.log('\n🎉 Distribuição concluída!');
}

distributeImages()
  .catch((e) => {
    console.error('❌ Erro na distribuição:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
