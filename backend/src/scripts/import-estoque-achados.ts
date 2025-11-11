import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

const prisma = new PrismaClient();

interface CSVRow {
  ok: string;
  Marca: string;
  Cliente: string;
  Produto: string;
  Cor: string;
  'Valor Unit.': string;
  'Total Peças': string;
  CUSTO: string;
}

// Function to parse Brazilian currency to number
function parseBRLCurrency(value: string): number {
  if (!value) return 0;
  // Remove "R$", spaces, and convert comma to dot
  return parseFloat(value.replace(/R\$\s*/g, '').replace(/\./g, '').replace(',', '.')) || 0;
}

// Function to generate SKU
function generateSKU(marca: string, produto: string, cor: string, index: number): string {
  const marcaSKU = marca.substring(0, 3).toUpperCase().replace(/\s/g, '');
  const produtoSKU = produto.substring(0, 5).toUpperCase().replace(/\s/g, '');
  return `${marcaSKU}-${produtoSKU}-${index.toString().padStart(4, '0')}`;
}

async function main() {
  console.log('🚀 Iniciando importação de estoque...\n');

  // Read CSV file
  const csvPath = path.join(__dirname, '../../../estoque-achados.csv');
  const fileContent = fs.readFileSync(csvPath, 'utf-8');

  // Parse CSV
  const records: CSVRow[] = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    delimiter: ',',
    bom: true,
  });

  console.log(`📋 Total de linhas no CSV: ${records.length}\n`);

  // Filter only "estoque" records
  const validRecords = records.filter(r => r.ok === 'estoque' && r.Produto);
  console.log(`✅ Registros válidos (status "estoque"): ${validRecords.length}\n`);

  // Create single supplier: Achados Da Vivi
  console.log('📦 Criando fornecedor Achados Da Vivi...');

  let achadosDaViviSupplier;
  const existingSupplier = await prisma.supplier.findFirst({
    where: { name: 'Achados Da Vivi' },
  });

  if (existingSupplier) {
    achadosDaViviSupplier = existingSupplier;
    console.log(`   ↻ Fornecedor já existe: Achados Da Vivi (ID: ${achadosDaViviSupplier.id})`);
  } else {
    achadosDaViviSupplier = await prisma.supplier.create({
      data: {
        name: 'Achados Da Vivi',
        email: 'contato@achadosdavivi.com.br',
        phone: '',
        address: '',
        active: true,
      },
    });
    console.log(`   ✓ Fornecedor criado: Achados Da Vivi (ID: ${achadosDaViviSupplier.id})`);
  }

  const supplierId = achadosDaViviSupplier.id;
  console.log(`\n✅ Fornecedor configurado\n`);

  // Create products
  console.log('🛍️  Criando produtos...');
  let successCount = 0;
  let errorCount = 0;
  const productSet = new Set<string>(); // To track unique products

  for (let i = 0; i < validRecords.length; i++) {
    const record = validRecords[i];

    // Create unique product identifier (using Marca as part of the product name)
    const productKey = `${record.Marca || ''}-${record.Produto}-${record.Cor || ''}`.toLowerCase();

    // Skip if we already created this product
    if (productSet.has(productKey)) {
      continue;
    }
    productSet.add(productKey);

    // Parse values
    const price = parseBRLCurrency(record['Valor Unit.']);
    const cost = parseBRLCurrency(record.CUSTO);
    const stock = parseInt(record['Total Peças']) || 1;

    // Validate required fields
    if (!record.Produto || price <= 0) {
      console.log(`   ⚠️  Dados inválidos na linha ${i + 2}`);
      errorCount++;
      continue;
    }

    // Generate product name and SKU
    const brandPrefix = record.Marca ? `[${record.Marca}] ` : '';
    const productName = record.Cor
      ? `${brandPrefix}${record.Produto} - ${record.Cor}`
      : `${brandPrefix}${record.Produto}`;
    const sku = generateSKU(record.Marca || 'ACH', record.Produto, record.Cor || '', i);

    try {
      // Check if product with this SKU already exists
      const existingProduct = await prisma.product.findUnique({
        where: { sku },
      });

      if (existingProduct) {
        // Update stock
        await prisma.product.update({
          where: { id: existingProduct.id },
          data: {
            stock: existingProduct.stock + stock,
          },
        });
        console.log(`   ↻ Atualizado: ${productName} (SKU: ${sku}) - Estoque: ${existingProduct.stock} → ${existingProduct.stock + stock}`);
      } else {
        // Create new product
        const description = record.Marca
          ? `Produto da marca ${record.Marca}${record.Cliente ? `. Cliente: ${record.Cliente}` : ''}`
          : record.Cliente
          ? `Cliente: ${record.Cliente}`
          : '';

        await prisma.product.create({
          data: {
            name: productName,
            description,
            sku,
            price,
            cost: cost > 0 ? cost : null,
            stock,
            supplierId,
            active: true,
            imageUrl: null,
          },
        });
        console.log(`   ✓ Criado: ${productName} (SKU: ${sku})`);
      }

      successCount++;
    } catch (error: any) {
      console.error(`   ✗ Erro ao criar produto ${productName}:`, error.message);
      errorCount++;
    }
  }

  console.log('\n📊 Resumo da importação:');
  console.log(`   ✅ Produtos processados com sucesso: ${successCount}`);
  console.log(`   ❌ Erros: ${errorCount}`);
  console.log(`   📦 Total de registros únicos: ${productSet.size}`);
  console.log('\n✨ Importação concluída!');
}

main()
  .catch((error) => {
    console.error('❌ Erro durante a importação:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
