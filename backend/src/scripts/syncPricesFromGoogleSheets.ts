import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import { execSync } from 'child_process';

const prisma = new PrismaClient();

// URL do Google Sheets exportado como CSV
const GOOGLE_SHEETS_URL = 'https://docs.google.com/spreadsheets/d/1WpsD_maBKsE19mvlb9sFVPNWpgDjXO_gN6gAoBkbnzU/export?format=csv&gid=1801275273';

function parsePrice(price: string): number {
  if (!price) return 0;
  // Remove R$, espaços e converte vírgula para ponto
  return parseFloat(price.replace('R$', '').replace(/\s/g, '').replace(',', '.'));
}

async function syncPrices() {
  console.log('🔄 Sincronizando preços do Google Sheets...\n');

  // 1. Baixar CSV do Google Sheets
  const tmpFile = '/tmp/google-sheets-sync.csv';
  console.log('📥 Baixando dados do Google Sheets...');

  try {
    execSync(`curl -L "${GOOGLE_SHEETS_URL}" -o ${tmpFile}`, { stdio: 'pipe' });
    console.log('✅ Dados baixados com sucesso!\n');
  } catch (error) {
    console.error('❌ Erro ao baixar dados:', error);
    process.exit(1);
  }

  // 2. Ler CSV
  const fileContent = fs.readFileSync(tmpFile, 'utf-8');
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    delimiter: ',',
    relax_column_count: true,
  });

  console.log(`📊 Total de linhas no Google Sheets: ${records.length}\n`);

  // 3. Filtrar apenas com status "estoque"
  const estoqueRows = records.filter((row: any) =>
    row.ok && row.ok.toLowerCase() === 'estoque'
  );

  console.log(`🎯 Linhas com status "estoque": ${estoqueRows.length}\n`);

  // 4. Criar mapeamento: Produto+Cor -> Preço
  const priceMap = new Map<string, { price: number; cost: number }>();

  for (const row of estoqueRows) {
    const r = row as any;
    const key = `${r.Marca}_${r.Produto}_${r.Cor}`.toLowerCase();

    const price = parsePrice(r['Valor Unit.']);
    const cost = parsePrice(r.CUSTO);

    if (!priceMap.has(key)) {
      priceMap.set(key, { price, cost });
    }
  }

  console.log(`🗂️  Mapeamento de preços criado: ${priceMap.size} produtos\n`);

  // 5. Buscar todos os produtos no banco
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
      price: true,
      cost: true,
    },
  });

  console.log(`📦 Total de produtos no banco: ${products.length}\n`);

  // 6. Atualizar preços
  let updated = 0;
  let unchanged = 0;
  let notFound = 0;
  let priceChanges: any[] = [];

  for (const product of products) {
    if (!product.description) {
      notFound++;
      continue;
    }

    // Extrair marca e cor da descrição
    const [marca, cor] = product.description.split(' - ');
    if (!marca || !cor) {
      notFound++;
      continue;
    }

    const key = `${marca}_${product.name}_${cor}`.toLowerCase();
    const priceData = priceMap.get(key);

    if (!priceData) {
      notFound++;
      continue;
    }

    // Verificar se houve mudança de preço
    const currentPrice = Number(product.price);
    const currentCost = Number(product.cost || 0);
    const newPrice = priceData.price;
    const newCost = priceData.cost;

    if (currentPrice !== newPrice || currentCost !== newCost) {
      // Atualizar
      await prisma.product.update({
        where: { id: product.id },
        data: {
          price: newPrice,
          cost: newCost,
        },
      });

      updated++;
      priceChanges.push({
        name: product.name,
        description: product.description,
        oldPrice: currentPrice.toFixed(2),
        newPrice: newPrice.toFixed(2),
        oldCost: currentCost.toFixed(2),
        newCost: newCost.toFixed(2),
      });

      console.log(`✅ ${product.name} - ${cor}`);
      console.log(`   Preço: R$ ${currentPrice.toFixed(2)} → R$ ${newPrice.toFixed(2)}`);
      console.log(`   Custo: R$ ${currentCost.toFixed(2)} → R$ ${newCost.toFixed(2)}`);
    } else {
      unchanged++;
    }
  }

  // 7. Resumo
  console.log('\n' + '═'.repeat(70));
  console.log('\n📊 RESUMO DA SINCRONIZAÇÃO:\n');
  console.log(`✅ Produtos atualizados: ${updated}`);
  console.log(`⏭️  Produtos sem alteração: ${unchanged}`);
  console.log(`❓ Produtos não encontrados no Google Sheets: ${notFound}`);
  console.log('\n' + '═'.repeat(70));

  // 8. Salvar relatório de mudanças
  if (priceChanges.length > 0) {
    const reportPath = path.join(__dirname, '../../price-changes-report.json');
    fs.writeFileSync(reportPath, JSON.stringify({
      date: new Date().toISOString(),
      totalChanges: priceChanges.length,
      changes: priceChanges,
    }, null, 2));

    console.log(`\n📄 Relatório de mudanças salvo em: ${reportPath}`);
  }

  // 9. Estatísticas de preços
  const priceStats = await prisma.product.aggregate({
    where: {
      supplier: {
        name: { contains: 'Achados', mode: 'insensitive' }
      }
    },
    _avg: { price: true },
    _min: { price: true },
    _max: { price: true },
  });

  console.log('\n📊 ESTATÍSTICAS DE PREÇOS:');
  console.log(`Preço médio: R$ ${Number(priceStats._avg.price || 0).toFixed(2)}`);
  console.log(`Preço mínimo: R$ ${Number(priceStats._min.price || 0).toFixed(2)}`);
  console.log(`Preço máximo: R$ ${Number(priceStats._max.price || 0).toFixed(2)}`);

  console.log('\n🎉 Sincronização concluída!');

  // Limpar arquivo temporário
  fs.unlinkSync(tmpFile);
}

syncPrices()
  .catch((e) => {
    console.error('❌ Erro na sincronização:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
