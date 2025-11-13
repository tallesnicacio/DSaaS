import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

const prisma = new PrismaClient();

interface CsvRow {
  status: string;
  marca: string;
  cliente: string;
  produto: string;
  cor: string;
  p?: string;
  m?: string;
  g?: string;
  gg?: string;
  t1?: string;
  t2?: string;
  t3?: string;
  t4?: string;
  t6?: string;
  t8?: string;
  t10?: string;
  t12?: string;
  t14?: string;
  t16?: string;
  t18?: string;
  valorUnit: string;
  totalPecas: string;
  valorTotal: string;
}

function parsePrice(price: string): number {
  if (!price) return 0;
  // Remove R$, espaços e converte vírgula para ponto
  return parseFloat(price.replace('R$', '').replace(/\s/g, '').replace(',', '.'));
}

function parseQuantity(qty: string): number {
  if (!qty || qty.trim() === '') return 0;
  return parseInt(qty, 10);
}

function generateSKU(marca: string, produto: string, cor: string): string {
  const cleanMarca = marca.substring(0, 3).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanProduto = produto.substring(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cleanCor = cor.substring(0, 3).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${cleanMarca}-${cleanProduto}-${cleanCor}-${random}`;
}

function extractGender(cliente: string): 'MASCULINO' | 'FEMININO' | 'UNISSEX' | null {
  if (!cliente) return null;

  const clienteLower = cliente.toLowerCase();

  if (clienteLower.includes('masculino')) {
    return 'MASCULINO';
  }

  if (clienteLower.includes('feminino')) {
    return 'FEMININO';
  }

  // Se não tem especificação, considerar UNISSEX
  return 'UNISSEX';
}

async function main() {
  console.log('🚀 Iniciando importação de estoque...\n');

  // 1. Verificar/Criar fornecedor "Achados da Vivi"
  let supplier = await prisma.supplier.findFirst({
    where: { name: 'Achados da Vivi' },
  });

  if (!supplier) {
    console.log('📦 Criando fornecedor "Achados da Vivi"...');
    supplier = await prisma.supplier.create({
      data: {
        name: 'Achados da Vivi',
        email: 'contato@achadosdavivi.com.br',
        phone: '(27) 99999-9999',
        active: true,
      },
    });
    console.log('✅ Fornecedor criado!\n');
  } else {
    console.log('✅ Fornecedor "Achados da Vivi" já existe!\n');
  }

  // 2. Ler arquivo CSV
  const csvPath = path.join(__dirname, '../../../estoque-achados.csv');
  console.log(`📄 Lendo arquivo: ${csvPath}`);

  const fileContent = fs.readFileSync(csvPath, 'utf-8');
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    delimiter: ',',
    relax_column_count: true,
  });

  console.log(`📊 Total de linhas no CSV: ${records.length}\n`);

  // 3. Filtrar apenas linhas com status "estoque"
  const estoqueRows = records.filter((row: any) =>
    row.ok && row.ok.toLowerCase() === 'estoque'
  );

  console.log(`🎯 Linhas com status "estoque": ${estoqueRows.length}\n`);

  // 4. Agrupar por produto + cor para criar produtos únicos
  const productMap = new Map<string, any>();

  for (const row of estoqueRows) {
    const key = `${row.Marca}_${row.Produto}_${row.Cor}`.toLowerCase();

    if (!productMap.has(key)) {
      productMap.set(key, {
        marca: row.Marca,
        produto: row.Produto,
        cor: row.Cor,
        cliente: row.Cliente,
        valorUnit: parsePrice(row['Valor Unit.']),
        variations: [],
      });
    }

    const product = productMap.get(key);

    // Adicionar variações (tamanhos com estoque)
    const sizes = {
      'P': row.P, 'M': row.M, 'G': row.G, 'GG': row.GG,
      '1': row['1'], '2': row['2'], '3': row['3'], '4': row['4'],
      '6': row['6'], '8': row['8'], '10': row['10'], '12': row['12'],
      '14': row['14'], '16': row['16'], '18': row['18'],
    };

    for (const [size, qty] of Object.entries(sizes)) {
      const quantity = parseQuantity(qty as string);
      if (quantity > 0) {
        product.variations.push({
          size,
          quantity,
        });
      }
    }
  }

  console.log(`📦 Produtos únicos encontrados: ${productMap.size}\n`);

  // 5. Inserir produtos no banco de dados
  let created = 0;
  let skipped = 0;
  let errors = 0;

  for (const [key, data] of productMap.entries()) {
    try {
      const sku = generateSKU(data.marca, data.produto, data.cor);

      // Verificar se o produto com esta COR específica já existe
      const existing = await prisma.product.findFirst({
        where: {
          name: data.produto,
          description: `${data.marca} - ${data.cor}`,
          supplierId: supplier!.id,
        },
        include: {
          variations: true,
        },
      });

      if (existing && existing.variations.length >= data.variations.length) {
        // Se já existe e tem todas as variações, pular
        skipped++;
        continue;
      }

      // Calcular estoque total
      const totalStock = data.variations.reduce((sum: number, v: any) => sum + v.quantity, 0);

      let product;

      if (existing) {
        // Se existe mas faltam variações, usar o existente
        product = existing;
        console.log(`🔄 Adicionando variações faltantes: ${data.produto} - ${data.cor}`);
      } else {
        // Criar produto novo
        const gender = extractGender(data.cliente);

        product = await prisma.product.create({
          data: {
            name: data.produto,
            description: `${data.marca} - ${data.cor}`,
            sku,
            price: data.valorUnit,
            cost: data.valorUnit * 0.6, // Custo estimado em 60% do preço
            stock: totalStock,
            active: true,
            supplierId: supplier!.id,
            hasVariations: data.variations.length > 1,
            gender: gender,
          },
        });
      }

      // Criar variações que não existem
      if (data.variations.length > 0) {
        for (const variation of data.variations) {
          // Verificar se a variação já existe
          const existingVar = existing?.variations.find(
            v => v.size === variation.size && v.color === data.cor
          );

          if (!existingVar) {
            await prisma.productVariation.create({
              data: {
                productId: product.id,
                size: variation.size,
                color: data.cor,
                sku: `${sku}-${variation.size}`,
                stock: variation.quantity,
                active: true,
              },
            });
          }
        }
      }

      created++;
      if (created % 10 === 0) {
        console.log(`✅ ${created} produtos processados...`);
      }
    } catch (error) {
      console.error(`❌ Erro ao criar produto ${key}:`, error);
      errors++;
    }
  }

  console.log('\n📊 Resumo da Importação:');
  console.log(`✅ Produtos criados: ${created}`);
  console.log(`⏭️  Produtos já existentes: ${skipped}`);
  console.log(`❌ Erros: ${errors}`);
  console.log('\n🎉 Importação concluída!');
}

main()
  .catch((e) => {
    console.error('❌ Erro na importação:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
