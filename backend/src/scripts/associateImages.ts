import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function associateImages() {
  console.log('🖼️  Iniciando associação de imagens...\n');

  const uploadsDir = path.join(__dirname, '../../uploads');
  const imageFiles = fs.readdirSync(uploadsDir)
    .filter(file => file.match(/\.(jpg|jpeg|png)$/i))
    .filter(file => !file.startsWith('product-')); // Ignorar imagens já processadas

  console.log(`📁 Total de imagens encontradas: ${imageFiles.length}\n`);

  // Buscar todos os produtos
  const products = await prisma.product.findMany({
    include: {
      images: true,
      variations: true,
    },
  });

  console.log(`📦 Total de produtos no banco: ${products.length}\n`);

  let associated = 0;
  let skipped = 0;
  let errors = 0;

  for (const imageFile of imageFiles) {
    try {
      // Extrair código do produto do nome do arquivo
      // Exemplos: "55252_1623_0001.jpg", "103.png", "47ad76f0-8c72-4ae3-97f5-897d4f5b2ac1.jpg"
      const fileName = imageFile.replace(/\.(jpg|jpeg|png)$/i, '');

      // Para imagens com código Brandili (padrão: XXXXX_XXXX_XXXX)
      const brandiliMatch = fileName.match(/^(\d{5})_/);

      // Buscar produto que possa corresponder a esta imagem
      let matchedProduct = null;

      if (brandiliMatch) {
        const productCode = brandiliMatch[1];

        // Tentar encontrar produto por SKU ou descrição
        matchedProduct = products.find(p =>
          p.sku.includes(productCode) ||
          p.description?.includes(productCode)
        );
      }

      // Se não encontrou por código Brandili, tentar por nome de arquivo genérico
      if (!matchedProduct) {
        // Para agora, vamos associar a primeira imagem de cada produto sem imagem
        const productWithoutImage = products.find(p =>
          p.images.length === 0 &&
          !p.imageUrl
        );

        if (productWithoutImage) {
          matchedProduct = productWithoutImage;
        }
      }

      if (matchedProduct) {
        // Verificar se já tem essa imagem
        const existingImage = matchedProduct.images.find(img =>
          img.imageUrl.includes(imageFile)
        );

        if (!existingImage) {
          // Criar registro de imagem
          await prisma.productImage.create({
            data: {
              productId: matchedProduct.id,
              imageUrl: `/uploads/${imageFile}`,
              order: matchedProduct.images.length,
            },
          });

          // Atualizar imageUrl principal se não tiver
          if (!matchedProduct.imageUrl) {
            await prisma.product.update({
              where: { id: matchedProduct.id },
              data: { imageUrl: `/uploads/${imageFile}` },
            });
          }

          associated++;
          console.log(`✅ ${imageFile} → ${matchedProduct.name}`);
        } else {
          skipped++;
        }
      } else {
        console.log(`⚠️  ${imageFile} - Produto não encontrado`);
        skipped++;
      }

    } catch (error) {
      console.error(`❌ Erro ao processar ${imageFile}:`, error);
      errors++;
    }
  }

  console.log('\n📊 Resumo da Associação:');
  console.log(`✅ Imagens associadas: ${associated}`);
  console.log(`⏭️  Imagens ignoradas: ${skipped}`);
  console.log(`❌ Erros: ${errors}`);
  console.log('\n🎉 Associação concluída!');
}

associateImages()
  .catch((e) => {
    console.error('❌ Erro na associação:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
