import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';

const prisma = new PrismaClient();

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

async function updateGender() {
  console.log('🔄 Atualizando gênero dos produtos existentes...\n');

  // Ler CSV
  const csvPath = path.join(__dirname, '../../../estoque-achados.csv');
  const fileContent = fs.readFileSync(csvPath, 'utf-8');
  const records = parse(fileContent, {
    columns: true,
    skip_empty_lines: true,
    delimiter: ',',
    relax_column_count: true,
  });

  // Filtrar apenas com status "estoque"
  const estoqueRows = records.filter((row: any) =>
    row.ok && row.ok.toLowerCase() === 'estoque'
  );

  console.log(`📊 Total de produtos no CSV: ${estoqueRows.length}\n`);

  // Criar mapeamento: Produto+Cor -> Cliente (gênero)
  const genderMap = new Map<string, string>();

  for (const row of estoqueRows) {
    const r = row as any;
    const key = `${r.Marca}_${r.Produto}_${r.Cor}`.toLowerCase();
    if (!genderMap.has(key)) {
      genderMap.set(key, r.Cliente);
    }
  }

  console.log(`🗂️  Mapeamento criado: ${genderMap.size} combinações únicas\n`);

  // Buscar todos os produtos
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
      gender: true,
    },
  });

  console.log(`📦 Total de produtos no banco: ${products.length}\n`);

  let updated = 0;
  let skipped = 0;
  let notFound = 0;

  for (const product of products) {
    // Extrair marca e cor da descrição
    if (!product.description) {
      notFound++;
      continue;
    }

    const [marca, cor] = product.description.split(' - ');
    if (!marca || !cor) {
      notFound++;
      continue;
    }

    const key = `${marca}_${product.name}_${cor}`.toLowerCase();
    const cliente = genderMap.get(key);

    if (!cliente) {
      notFound++;
      continue;
    }

    const gender = extractGender(cliente);

    // Atualizar apenas se não tiver gênero ou se for diferente
    if (product.gender !== gender) {
      await prisma.product.update({
        where: { id: product.id },
        data: { gender },
      });

      updated++;
      console.log(`✅ ${product.name} - ${cor}: ${gender}`);
    } else {
      skipped++;
    }
  }

  console.log('\n📊 RESUMO DA ATUALIZAÇÃO:\n');
  console.log(`✅ Produtos atualizados: ${updated}`);
  console.log(`⏭️  Produtos já tinham gênero correto: ${skipped}`);
  console.log(`❓ Produtos sem correspondência no CSV: ${notFound}`);

  // Estatísticas por gênero
  const stats = await prisma.product.groupBy({
    by: ['gender'],
    where: {
      supplier: {
        name: { contains: 'Achados', mode: 'insensitive' }
      }
    },
    _count: true,
  });

  console.log('\n📊 PRODUTOS POR GÊNERO:\n');
  stats.forEach(stat => {
    console.log(`${stat.gender || 'SEM GÊNERO'}: ${stat._count} produtos`);
  });

  console.log('\n🎉 Atualização concluída!');
}

updateGender()
  .catch((e) => {
    console.error('❌ Erro:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
