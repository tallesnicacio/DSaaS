import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

interface ImageMatch {
  originalFile: string;
  matchedProduct: {
    id: string;
    name: string;
    description: string;
    sku: string;
  } | null;
  confidence: 'high' | 'medium' | 'low' | 'none';
  matchReason: string;
  suggestedNewName: string;
}

/**
 * Extrai códigos numéricos do nome do arquivo
 * Ex: "55252_1623_0001.jpg" => ["55252", "1623", "0001"]
 */
function extractCodes(filename: string): string[] {
  const codes: string[] = [];

  // Padrão Brandili: XXXXX_XXXX_XXXX
  const brandiliMatch = filename.match(/(\d{5})_(\d{4})_(\d{4})/);
  if (brandiliMatch) {
    codes.push(brandiliMatch[1], brandiliMatch[2], brandiliMatch[3]);
  }

  // Números isolados
  const numbers = filename.match(/\d+/g);
  if (numbers) {
    codes.push(...numbers);
  }

  return codes;
}

/**
 * Extrai palavras-chave do nome do arquivo
 * Ex: "blusa-rosa-p.jpg" => ["blusa", "rosa"]
 */
function extractKeywords(filename: string): string[] {
  const name = filename.replace(/\.(jpg|jpeg|png)$/i, '');
  const keywords: string[] = [];

  // Remover códigos e separar por caracteres especiais
  const cleaned = name.replace(/\d+/g, '').replace(/[_-]/g, ' ');
  const words = cleaned.split(/\s+/).filter(w => w.length > 2);

  keywords.push(...words.map(w => w.toLowerCase()));

  return keywords;
}

/**
 * Calcula score de correspondência entre imagem e produto
 */
function calculateMatchScore(
  filename: string,
  product: any
): { score: number; reason: string } {
  let score = 0;
  const reasons: string[] = [];

  const imageCodes = extractCodes(filename);
  const imageKeywords = extractKeywords(filename);

  const productText = `${product.name} ${product.description || ''} ${product.sku}`.toLowerCase();

  // Verificar se algum código da imagem aparece no produto
  for (const code of imageCodes) {
    if (productText.includes(code)) {
      score += 50;
      reasons.push(`Código ${code} encontrado`);
    }
  }

  // Verificar correspondências de palavras-chave
  for (const keyword of imageKeywords) {
    if (productText.includes(keyword)) {
      score += 10;
      reasons.push(`Palavra-chave "${keyword}"`);
    }
  }

  // Verificar se SKU aparece no nome do arquivo
  const sku = product.sku.replace(/-/g, '').toLowerCase();
  const filenameLower = filename.toLowerCase().replace(/[_-]/g, '');
  if (filenameLower.includes(sku)) {
    score += 30;
    reasons.push(`SKU ${product.sku} corresponde`);
  }

  return {
    score,
    reason: reasons.join(', ') || 'Nenhuma correspondência clara'
  };
}

/**
 * Gera novo nome para o arquivo baseado no produto
 */
function generateNewFilename(
  originalFile: string,
  product: any,
  sequence: number
): string {
  const extension = path.extname(originalFile);

  // Extrair cor da descrição (formato: "Marca - Cor")
  let color = 'sem-cor';
  if (product.description) {
    const parts = product.description.split(' - ');
    if (parts.length > 1) {
      color = parts[1]
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove acentos
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '');
    }
  }

  // Formato: PRODUTO-ID_COR_SEQUENCIA.jpg
  return `${product.id.substring(0, 8)}_${color}_${sequence.toString().padStart(3, '0')}${extension}`;
}

async function analyzeImages() {
  console.log('🔍 Analisando imagens e produtos...\n');

  const uploadsDir = path.join(__dirname, '../../uploads');
  const imageFiles = fs.readdirSync(uploadsDir)
    .filter(file => file.match(/\.(jpg|jpeg|png)$/i))
    .filter(file => !file.match(/^[0-9a-f]{8}_/)); // Ignorar já renomeados

  console.log(`📁 Total de imagens para analisar: ${imageFiles.length}\n`);

  // Buscar todos os produtos
  const products = await prisma.product.findMany({
    where: {
      supplier: {
        name: 'Achados da Vivi'
      }
    },
    select: {
      id: true,
      name: true,
      description: true,
      sku: true,
    },
  });

  console.log(`📦 Total de produtos no banco: ${products.length}\n`);

  const matches: ImageMatch[] = [];
  const sequenceCounter = new Map<string, number>(); // Contador de sequência por produto

  // Analisar cada imagem
  for (const imageFile of imageFiles) {
    let bestMatch: any = null;
    let bestScore = 0;
    let bestReason = '';

    // Tentar encontrar melhor correspondência
    for (const product of products) {
      const { score, reason } = calculateMatchScore(imageFile, product);

      if (score > bestScore) {
        bestScore = score;
        bestMatch = product;
        bestReason = reason;
      }
    }

    // Determinar confiança
    let confidence: 'high' | 'medium' | 'low' | 'none' = 'none';
    if (bestScore >= 50) confidence = 'high';
    else if (bestScore >= 20) confidence = 'medium';
    else if (bestScore > 0) confidence = 'low';

    // Gerar nome sugerido
    let suggestedNewName = imageFile; // Manter original se não houver correspondência

    if (bestMatch) {
      const currentSequence = sequenceCounter.get(bestMatch.id) || 1;
      sequenceCounter.set(bestMatch.id, currentSequence + 1);
      suggestedNewName = generateNewFilename(imageFile, bestMatch, currentSequence);
    }

    matches.push({
      originalFile: imageFile,
      matchedProduct: bestMatch,
      confidence,
      matchReason: bestReason || 'Nenhuma correspondência encontrada',
      suggestedNewName,
    });
  }

  // Exibir resultados
  console.log('═══════════════════════════════════════════════════════════════\n');
  console.log('📊 RESULTADOS DA ANÁLISE\n');
  console.log('═══════════════════════════════════════════════════════════════\n');

  const byConfidence = {
    high: matches.filter(m => m.confidence === 'high'),
    medium: matches.filter(m => m.confidence === 'medium'),
    low: matches.filter(m => m.confidence === 'low'),
    none: matches.filter(m => m.confidence === 'none'),
  };

  console.log(`✅ Alta confiança: ${byConfidence.high.length} imagens`);
  console.log(`⚠️  Média confiança: ${byConfidence.medium.length} imagens`);
  console.log(`❓ Baixa confiança: ${byConfidence.low.length} imagens`);
  console.log(`❌ Sem correspondência: ${byConfidence.none.length} imagens\n`);

  // Mostrar matches de alta confiança
  if (byConfidence.high.length > 0) {
    console.log('\n✅ CORRESPONDÊNCIAS DE ALTA CONFIANÇA:\n');
    byConfidence.high.slice(0, 10).forEach((match, i) => {
      console.log(`${i + 1}. ${match.originalFile}`);
      console.log(`   → Produto: ${match.matchedProduct?.name} - ${match.matchedProduct?.description}`);
      console.log(`   → Novo nome: ${match.suggestedNewName}`);
      console.log(`   → Motivo: ${match.matchReason}\n`);
    });

    if (byConfidence.high.length > 10) {
      console.log(`   ... e mais ${byConfidence.high.length - 10} matches\n`);
    }
  }

  // Mostrar imagens sem correspondência
  if (byConfidence.none.length > 0) {
    console.log('\n❌ IMAGENS SEM CORRESPONDÊNCIA:\n');
    byConfidence.none.slice(0, 10).forEach((match, i) => {
      console.log(`${i + 1}. ${match.originalFile}`);
    });

    if (byConfidence.none.length > 10) {
      console.log(`   ... e mais ${byConfidence.none.length - 10} imagens\n`);
    }
  }

  // Salvar relatório JSON
  const reportPath = path.join(__dirname, '../../image-analysis-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(matches, null, 2));
  console.log(`\n💾 Relatório completo salvo em: ${reportPath}\n`);

  // Estatísticas por produto
  const productStats = new Map<string, number>();
  matches.filter(m => m.matchedProduct).forEach(m => {
    const key = `${m.matchedProduct!.name} - ${m.matchedProduct!.description}`;
    productStats.set(key, (productStats.get(key) || 0) + 1);
  });

  if (productStats.size > 0) {
    console.log('\n📊 IMAGENS POR PRODUTO (Top 10):\n');
    const sorted = Array.from(productStats.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);

    sorted.forEach(([product, count], i) => {
      console.log(`${i + 1}. ${product}: ${count} imagens`);
    });
  }

  console.log('\n═══════════════════════════════════════════════════════════════\n');
  console.log('✨ Análise concluída!\n');
  console.log('📋 Próximos passos:');
  console.log('1. Revisar o relatório JSON gerado');
  console.log('2. Executar script de renomeação: npx ts-node src/scripts/renameImages.ts');
  console.log('3. Executar associação: npx ts-node src/scripts/associateRenamedImages.ts\n');
}

analyzeImages()
  .catch((e) => {
    console.error('❌ Erro na análise:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
