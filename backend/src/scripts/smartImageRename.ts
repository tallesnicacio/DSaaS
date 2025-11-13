import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface ProductInfo {
  id: string;
  name: string;
  description: string;
  sku: string;
  marca: string;
  cor: string;
}

/**
 * Script inteligente que:
 * 1. Organiza produtos por marca e nome
 * 2. Lista imagens disponíveis
 * 3. Gera arquivo de mapeamento para revisão manual
 * 4. Permite renomeação automática baseada no mapeamento
 */

async function main() {
  console.log('🔍 Analisando produtos e imagens...\n');

  const uploadsDir = path.join(__dirname, '../../uploads');

  // Listar todas as imagens
  const imageFiles = fs.readdirSync(uploadsDir)
    .filter(file => file.match(/\.(jpg|jpeg|png)$/i))
    .sort();

  console.log(`📸 Total de imagens: ${imageFiles.length}\n`);

  // Buscar todos os produtos organizados
  const products = await prisma.product.findMany({
    where: {
      supplier: {
        name: { contains: 'Achados', mode: 'insensitive' }
      }
    },
    select: {
      id: true,
      name: true,
      description: true,
      sku: true,
    },
    orderBy: [
      { name: 'asc' },
      { description: 'asc' },
    ],
  });

  console.log(`📦 Total de produtos: ${products.length}\n`);

  // Organizar produtos por marca
  const productsByBrand = new Map<string, ProductInfo[]>();

  products.forEach(p => {
    const [marca, cor] = (p.description || ' - ').split(' - ');

    const info: ProductInfo = {
      id: p.id,
      name: p.name,
      description: p.description || '',
      sku: p.sku,
      marca: marca.trim(),
      cor: cor?.trim() || 'sem cor',
    };

    if (!productsByBrand.has(marca)) {
      productsByBrand.set(marca, []);
    }
    productsByBrand.get(marca)!.push(info);
  });

  // Gerar arquivo de mapeamento CSV para revisão manual
  const mappingPath = path.join(__dirname, '../../image-product-mapping.csv');

  let csvContent = 'IMAGEM,PRODUTO_ID,NOME_PRODUTO,MARCA,COR,ACAO\n';

  console.log('📋 Gerando arquivo de mapeamento...\n');

  // Agrupar imagens por padrão de nome
  const imageGroups = new Map<string, string[]>();

  imageFiles.forEach(file => {
    // Extrair padrão (primeiros dígitos antes de _ ou espaço)
    const pattern = file.match(/^(\d+)/)?.[1] || 'outros';

    if (!imageGroups.has(pattern)) {
      imageGroups.set(pattern, []);
    }
    imageGroups.get(pattern)!.push(file);
  });

  console.log(`🗂️  Imagens agrupadas em ${imageGroups.size} padrões\n`);

  // Para cada grupo de imagens, sugerir produtos similares
  for (const [pattern, files] of Array.from(imageGroups.entries()).sort()) {
    console.log(`\n📂 Grupo "${pattern}" (${files.length} imagens):`);

    files.forEach((file, index) => {
      // Para imagens com códigos numéricos, deixar em branco para preenchimento manual
      // Para imagens genéricas (103.png, etc), sugerir primeiro produto

      if (pattern === 'outros' && products.length > 0) {
        // Distribuir imagens genéricas entre vários produtos
        const productIndex = index % Math.min(products.length, 50);
        const suggestedProduct = products[productIndex];

        // Extrair marca e cor da descrição
        const [marca, cor] = (suggestedProduct.description || ' - ').split(' - ');

        csvContent += `${file},${suggestedProduct.id},"${suggestedProduct.name}","${marca.trim()}","${cor?.trim() || 'sem cor'}",AUTO\n`;
      } else {
        // Deixar em branco para preenchimento manual
        csvContent += `${file},,,,,MANUAL\n`;
      }

      if (index < 3) {
        console.log(`  - ${file}`);
      }
    });

    if (files.length > 3) {
      console.log(`  ... e mais ${files.length - 3} imagens`);
    }
  }

  // Salvar arquivo de mapeamento
  fs.writeFileSync(mappingPath, csvContent);
  console.log(`\n✅ Arquivo de mapeamento gerado: ${mappingPath}\n`);

  // Gerar também um resumo por marca
  console.log('\n📊 PRODUTOS POR MARCA:\n');

  const sortedBrands = Array.from(productsByBrand.entries())
    .sort((a, b) => b[1].length - a[1].length);

  sortedBrands.slice(0, 15).forEach(([marca, prods]) => {
    console.log(`${marca}: ${prods.length} produtos`);

    // Mostrar 2 exemplos
    const infoProds = prods as ProductInfo[];
    infoProds.slice(0, 2).forEach(p => {
      console.log(`  - ${p.name} (${p.cor})`);
    });
  });

  console.log('\n' + '═'.repeat(70));
  console.log('\n📝 PRÓXIMOS PASSOS:\n');
  console.log('1. Abrir o arquivo: image-product-mapping.csv');
  console.log('2. Preencher a coluna PRODUTO_ID para cada imagem');
  console.log('   - Copiar o ID do produto desejado da lista acima');
  console.log('   - Ou consultar produtos no banco com:');
  console.log('     npx prisma studio\n');
  console.log('3. Salvar o arquivo CSV');
  console.log('4. Executar o script de renomeação:');
  console.log('     npx ts-node src/scripts/applyImageMapping.ts\n');
  console.log('═'.repeat(70) + '\n');

  // Também gerar lista completa de produtos em JSON para referência
  const productsListPath = path.join(__dirname, '../../products-reference.json');

  const productsList = products.map(p => {
    const [marca, cor] = (p.description || ' - ').split(' - ');
    return {
      id: p.id,
      sku: p.sku,
      name: p.name,
      marca: marca.trim(),
      cor: cor?.trim() || 'sem cor',
      fullDescription: p.description,
    };
  });

  fs.writeFileSync(productsListPath, JSON.stringify(productsList, null, 2));
  console.log(`📄 Lista completa de produtos: ${productsListPath}\n`);
}

main()
  .catch((e) => {
    console.error('❌ Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
