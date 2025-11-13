import prisma from '../config/database';

/**
 * Script para zerar o frete de todos os pedidos
 * Como sempre será retirada no local, todos devem ter shipping = 0
 */
async function fixShipping() {
  try {
    console.log('🔧 Corrigindo valores de frete nos pedidos...');

    // Buscar todos os pedidos com frete > 0
    const ordersWithShipping = await prisma.order.findMany({
      where: {
        shipping: {
          gt: 0,
        },
      },
    });

    console.log(`📦 Encontrados ${ordersWithShipping.length} pedidos com frete > 0`);

    // Atualizar cada pedido
    for (const order of ordersWithShipping) {
      const oldTotal = Number(order.total);
      const shippingAmount = Number(order.shipping);
      const newTotal = oldTotal - shippingAmount;

      await prisma.order.update({
        where: { id: order.id },
        data: {
          shipping: 0,
          total: newTotal,
          deliveryType: 'PICKUP',
          shippingService: 'Retirada no Local',
        },
      });

      console.log(
        `✅ Pedido ${order.orderNumber}: Frete R$ ${shippingAmount.toFixed(2)} removido. Total: R$ ${oldTotal.toFixed(2)} → R$ ${newTotal.toFixed(2)}`
      );
    }

    console.log('\n✨ Concluído! Todos os pedidos agora têm frete = 0');
  } catch (error) {
    console.error('❌ Erro ao corrigir frete:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Executar script
fixShipping();
