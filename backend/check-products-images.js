const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkProducts() {
  const productNames = [
    'Blusa básica lisa- preto',
    'Blusa básica lisa - azul angelina',
    'Bermuda brim com torçal - areia claro',
    'Blusa listrada cotton - Verde off',
    'Blusa estampada - ilha',
    'Blusa básica lisa - salmão',
    'Blusa básica lisa - verde',
    'Blusa básica lisa - azul elétrico',
    'Blusa básica lisa - laranja',
    'Blusa básica lisa - branca',
    'Blusa básica lisa - amarela',
    'Blusa básica lisa - preta',
    'Blusa básica lisa - verde musgo',
    'Blusa divertida - Tartaruga ninja',
    'Blusa divertida - Ninja',
    'Blusa básica lisa feminina - rosa pink',
    'Blusa estampada feminina - sorvete rosa escuro',
    'Calça moletom - bege',
    'Calça moletom jogger masculino - azul claro',
    'Calça moletom jogger masculino - preto',
    'Blusa cropped - preto',
    'Calça moletom - terra cota',
    'Calça moletom - preto',
    'Casaco moletom - preto',
    'Casaco moletom - azul marinho',
    'Calça moletom - amarelo',
    'Calça moletom - verde',
    'Blusão estampado - flor marrom',
    'Calça moletom jogger feminina - lilás',
    'Calça moletom jogger feminina - preto',
    'Blusão moletom feminino - rosa',
    'Bermuda brim com torçal - verde arruda',
    'Camisa manga longa breeze - azul marinho',
    'Blusa gola polo texturizada - off white',
    'Blusa gola polo - vermelha',
    'Blusa gola padre casual - azul marinho listras',
    'Blusa listra fina cotton - preto',
    'Blusa listrada terrestre - verde outono',
    'Blusa listrada cotton - verde petróleo',
    'Blusa estampada - construção',
    'Blusa básica lisa - goiaba',
    'Blusa divertida zíper - Monstros',
    'Blusa divertida - sonic',
    'Blusa proteção UV - verde limão',
    'Blusa básica lisa feminina - rosa seco',
    'Blusa estampada feminina - xadrez',
    'Blusa manga longa - Flamengo',
    'Blusa cropped - rosa neon',
    'Calça moletom jogger masculino - azul marinho',
    'Casaco moletom - bege',
    'Blusa polo manga longa - azul marinho',
    'Blusa cotton brilho - rosa',
    'Blusão estampado - borboleta rosa',
    'Calça moletom jogger feminina - rosa',
    'Blusão moletom feminino - preto'
  ];

  const products = await prisma.product.findMany({
    where: {
      name: {
        in: productNames
      }
    },
    include: {
      images: {
        orderBy: { order: 'asc' }
      }
    },
    orderBy: {
      name: 'asc'
    }
  });

  console.log('\n╔══════════════════════════════════════════════════════════════════╗');
  console.log('║  VERIFICAÇÃO DE IMAGENS DOS PRODUTOS                            ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝\n');

  let withImageUrl = 0;
  let withoutImageUrl = 0;
  let productsToFix = [];

  for (const product of products) {
    const hasImageUrl = product.imageUrl && product.imageUrl.startsWith('/uploads/');
    const hasGalleryImages = product.images.length > 0;

    if (hasImageUrl) {
      withImageUrl++;
      console.log(`✅ ${product.name}`);
      console.log(`   imageUrl: ${product.imageUrl}`);
    } else {
      withoutImageUrl++;
      console.log(`❌ ${product.name}`);
      console.log(`   imageUrl: ${product.imageUrl || '(vazio)'}`);

      if (hasGalleryImages) {
        console.log(`   Galeria tem ${product.images.length} imagem(ns):`);
        product.images.forEach((img, i) => {
          console.log(`     [${i}] ${img.imageUrl}`);
        });
        productsToFix.push({
          id: product.id,
          name: product.name,
          firstGalleryImage: product.images[0].imageUrl
        });
      } else {
        console.log(`   ⚠️  Sem imagens na galeria`);
      }
    }
    console.log('');
  }

  console.log('═══════════════════════════════════════════════════════════════════');
  console.log(`📊 RESUMO:`);
  console.log(`   ✅ Com imageUrl principal: ${withImageUrl}`);
  console.log(`   ❌ Sem imageUrl principal: ${withoutImageUrl}`);
  console.log(`   🔧 Podem ser corrigidos (têm galeria): ${productsToFix.length}`);
  console.log('═══════════════════════════════════════════════════════════════════\n');

  if (productsToFix.length > 0) {
    console.log('🔧 PRODUTOS QUE PODEM SER CORRIGIDOS:');
    console.log('   (Têm imagens na galeria que podem ser copiadas para imageUrl)\n');
    productsToFix.forEach(p => {
      console.log(`   • ${p.name}`);
      console.log(`     → Copiar: ${p.firstGalleryImage}\n`);
    });
  }

  await prisma.$disconnect();
}

checkProducts().catch(console.error);
