import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import prisma from '../config/database';

interface CsvRow {
  ok: string;
  Marca: string;
  Cliente: string;
  Produto: string;
  Cor: string;
  'Valor Unit.': string;
  'Total Peças': string;
  P?: string;
  M?: string;
  G?: string;
  GG?: string;
  '1'?: string;
  '2'?: string;
  '3'?: string;
  '4'?: string;
  '6'?: string;
  '8'?: string;
  '10'?: string;
  '12'?: string;
  '14'?: string;
  '16'?: string;
  '18'?: string;
}

/**
 * Limpa e converte valor monetário brasileiro para número
 * Ex: "R$ 49,90" => 49.90
 */
function parsePrice(priceStr: string): number {
  if (!priceStr) return 0;
  return parseFloat(
    priceStr
      .replace('R$', '')
      .replace(/\s/g, '')
      .replace('.', '')
      .replace(',', '.')
  );
}

/**
 * Gera SKU único baseado em produto e cor
 */
function generateSKU(marca: string, produto: string, cor: string): string {
  const marcaCode = marca.substring(0, 3).toUpperCase();
  const produtoCode = produto
    .split(' ')
    .map(w => w.charAt(0))
    .join('')
    .toUpperCase()
    .substring(0, 3);
  const corCode = cor ? cor.substring(0, 3).toUpperCase() : 'STD';
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();

  return `${marcaCode}-${produtoCode}-${corCode}-${randomSuffix}`;
}

/**
 * Importa catálogo a partir de arquivo CSV
 */
export async function importCatalog(csvFilePath: string) {
  try {
    console.log('📦 Iniciando importação de catálogo...\n');

    // Ler arquivo CSV
    const fileContent = fs.readFileSync(csvFilePath, 'utf-8');
    const records: CsvRow[] = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      delimiter: ',',
    });

    console.log(`📄 ${records.length} linhas encontradas no CSV\n`);

    // Buscar ou criar fornecedor padrão
    const defaultSupplier = await prisma.supplier.upsert({
      where: { id: 'default-supplier' },
      update: {},
      create: {
        id: 'default-supplier',
        name: 'Fornecedor Padrão',
        email: 'fornecedor@achadosdavivi.com',
        phone: '(00) 00000-0000',
        active: true,
      },
    });

    console.log(`✅ Fornecedor: ${defaultSupplier.name}\n`);

    let productsCreated = 0;
    let variationsCreated = 0;

    // Agrupar produtos por Marca + Produto + Cor
    const productGroups = new Map<string, CsvRow[]>();

    for (const row of records) {
      if (row.ok !== 'fim') continue; // Pular linhas não finalizadas

      const key = `${row.Marca}|${row.Produto}|${row.Cor}`;
      if (!productGroups.has(key)) {
        productGroups.set(key, []);
      }
      productGroups.get(key)!.push(row);
    }

    console.log(`📊 ${productGroups.size} produtos únicos detectados\n`);

    // Processar cada grupo de produto
    for (const [key, rows] of productGroups) {
      const firstRow = rows[0];
      const [marca, produtoNome, cor] = key.split('|');

      // Preço do produto (usar o primeiro valor encontrado)
      const price = parsePrice(firstRow['Valor Unit.']);

      if (!price || price === 0) {
        console.log(`⚠️  Produto sem preço: ${produtoNome} - ${cor}`);
        continue;
      }

      // Nome completo do produto
      const productName = `${produtoNome} - ${cor}`;
      const baseSKU = generateSKU(marca, produtoNome, cor);

      // Criar produto
      const product = await prisma.product.create({
        data: {
          name: productName,
          description: `${marca} - ${produtoNome}`,
          sku: baseSKU,
          price: price,
          cost: 0, // Custo será ajustado manualmente
          stock: 0, // Estoque será somado das variações
          supplierId: defaultSupplier.id,
          hasVariations: true,
          active: true,
        },
      });

      productsCreated++;
      console.log(`  ✅ Produto criado: ${productName} (${baseSKU}) - R$ ${price}`);

      // Criar variações para tamanhos disponíveis
      const sizeColumns = ['P', 'M', 'G', 'GG', '1', '2', '3', '4', '6', '8', '10', '12', '14', '16', '18'];

      for (const sizeCol of sizeColumns) {
        // Verificar se há quantidade para esse tamanho
        const quantity = parseInt(firstRow[sizeCol as keyof CsvRow] || '0', 10);

        if (quantity > 0) {
          const variationSKU = `${baseSKU}-${sizeCol}`;

          try {
            await prisma.productVariation.create({
              data: {
                productId: product.id,
                color: cor || 'Padrão',
                size: sizeCol,
                sku: variationSKU,
                stock: quantity,
                active: true,
              },
            });

            variationsCreated++;
            console.log(`    → Variação: Tamanho ${sizeCol} - Qtd: ${quantity}`);
          } catch (error) {
            console.error(`    ❌ Erro ao criar variação ${sizeCol}:`, error);
          }
        }
      }

      console.log('');
    }

    console.log('\n✅ Importação concluída!');
    console.log(`📦 ${productsCreated} produtos criados`);
    console.log(`📏 ${variationsCreated} variações criadas\n`);

    return {
      productsCreated,
      variationsCreated,
    };
  } catch (error) {
    console.error('❌ Erro na importação:', error);
    throw error;
  }
}

// Executar se for chamado diretamente
if (require.main === module) {
  const csvPath = process.argv[2] || path.join(__dirname, '../../../estoque-achados.csv');

  console.log(`📂 Lendo arquivo: ${csvPath}\n`);

  importCatalog(csvPath)
    .then(() => {
      console.log('🎉 Processo finalizado com sucesso!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Erro fatal:', error);
      process.exit(1);
    });
}
