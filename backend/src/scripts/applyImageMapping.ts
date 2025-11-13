import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

const prisma = new PrismaClient();

interface MappingRow {
  IMAGEM: string;
  PRODUTO_ID: string;
  NOME_PRODUTO?: string;
  MARCA?: string;
  COR?: string;
  ACAO?: string;
}

/**
 * Aplica o mapeamento de imagens → produtos
 * Renomeia os arquivos e associa no banco de dados
 */
async function applyMapping() {
  console.log('🔄 Aplicando mapeamento de imagens...\n');

  const mappingPath = path.join(__dirname, '../../image-product-mapping.csv');
  const uploadsDir = path.join(__dirname, '../../uploads');

  if (!fs.existsSync(mappingPath)) {
    console.error(`❌ Arquivo de mapeamento não encontrado: ${mappingPath}`);
    console.log('\n💡 Execute primeiro: npx ts-node src/scripts/smartImageRename.ts\n');
    process.exit(1);
  }

  // Ler arquivo de mapeamento
  const fileContent = fs.readFileSync(mappingPath, 'utf-8');
  const records: MappingRow[] = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
  });

  console.log(`📄 Total de linhas no mapeamento: ${records.length}\n`);

  // Filtrar apenas registros com PRODUTO_ID preenchido
  const validMappings = records.filter(r =>
    r.PRODUTO_ID && r.PRODUTO_ID.trim() !== '' && r.PRODUTO_ID !== 'PRODUTO_ID'
  );

  console.log(`✅ Mapeamentos válidos: ${validMappings.length}\n`);

  if (validMappings.length === 0) {
    console.log('⚠️  Nenhum mapeamento válido encontrado.');
    console.log('Por favor, preencha a coluna PRODUTO_ID no arquivo CSV.\n');
    process.exit(0);
  }

  // Contador de sequência por produto
  const sequenceByProduct = new Map<string, number>();

  let renamed = 0;
  let associated = 0;
  let errors = 0;

  for (const mapping of validMappings) {
    try {
      const originalPath = path.join(uploadsDir, mapping.IMAGEM);

      if (!fs.existsSync(originalPath)) {
        console.warn(`⚠️  Imagem não encontrada: ${mapping.IMAGEM}`);
        errors++;
        continue;
      }

      // Buscar produto
      const product = await prisma.product.findUnique({
        where: { id: mapping.PRODUTO_ID },
        include: {
          images: true,
        },
      });

      if (!product) {
        console.warn(`⚠️  Produto não encontrado: ${mapping.PRODUTO_ID}`);
        errors++;
        continue;
      }

      // Determinar sequência
      const currentSeq = sequenceByProduct.get(product.id) || 1;
      sequenceByProduct.set(product.id, currentSeq + 1);

      // Extrair cor da descrição
      let color = 'sem-cor';
      if (product.description) {
        const parts = product.description.split(' - ');
        if (parts.length > 1) {
          color = parts[1]
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, '-')
            .replace(/[^a-z0-9-]/g, '');
        }
      }

      // Gerar novo nome
      const extension = path.extname(mapping.IMAGEM);
      const newFilename = `${product.id.substring(0, 8)}_${color}_${currentSeq.toString().padStart(3, '0')}${extension}`;
      const newPath = path.join(uploadsDir, newFilename);

      // Renomear arquivo
      fs.renameSync(originalPath, newPath);
      renamed++;

      console.log(`✅ ${mapping.IMAGEM} → ${newFilename}`);

      // Criar registro no banco
      const imageUrl = `/uploads/${newFilename}`;

      // Verificar se já existe
      const existingImage = await prisma.productImage.findFirst({
        where: {
          productId: product.id,
          imageUrl: imageUrl,
        },
      });

      if (!existingImage) {
        await prisma.productImage.create({
          data: {
            productId: product.id,
            imageUrl: imageUrl,
            order: product.images.length,
          },
        });

        // Se é a primeira imagem, definir como principal
        if (!product.imageUrl) {
          await prisma.product.update({
            where: { id: product.id },
            data: { imageUrl: imageUrl },
          });
        }

        associated++;
      }

    } catch (error) {
      console.error(`❌ Erro ao processar ${mapping.IMAGEM}:`, error);
      errors++;
    }
  }

  console.log('\n' + '═'.repeat(70));
  console.log('\n📊 RESUMO:\n');
  console.log(`✅ Arquivos renomeados: ${renamed}`);
  console.log(`🖼️  Imagens associadas: ${associated}`);
  console.log(`❌ Erros: ${errors}`);

  // Estatísticas finais
  const stats = await prisma.product.findMany({
    where: {
      supplier: {
        name: { contains: 'Achados', mode: 'insensitive' }
      }
    },
    select: {
      id: true,
      imageUrl: true,
      _count: {
        select: { images: true }
      }
    }
  });

  const productsWithMainImage = stats.filter(p => p.imageUrl).length;
  const productsWithGallery = stats.filter(p => p._count.images > 0).length;
  const totalImages = stats.reduce((sum, p) => sum + p._count.images, 0);

  console.log('\n📊 ESTATÍSTICAS FINAIS:\n');
  console.log(`📦 Produtos com imagem principal: ${productsWithMainImage} / ${stats.length}`);
  console.log(`🎨 Produtos com galeria: ${productsWithGallery} / ${stats.length}`);
  console.log(`🖼️  Total de imagens na galeria: ${totalImages}`);
  console.log('\n' + '═'.repeat(70) + '\n');
}

applyMapping()
  .catch((e) => {
    console.error('❌ Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
