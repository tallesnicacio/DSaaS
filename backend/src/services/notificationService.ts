import { Order, Supplier, OrderItem, Product } from '@prisma/client';
import { sendEmail } from './emailService';
import { sendWhatsApp } from './whatsappService';
import { generateOrderPDF } from './pdfService';

type OrderWithDetails = Order & {
  items: (OrderItem & {
    product?: Product;
    supplier?: Supplier;
  })[];
};

export const notifySupplier = async (
  order: OrderWithDetails,
  supplier: Supplier,
  method: 'email' | 'whatsapp' | 'pdf'
): Promise<void> => {
  const orderDetails = formatOrderDetails(order);

  switch (method) {
    case 'email':
      if (!supplier.email) {
        throw new Error('Fornecedor não possui email cadastrado');
      }
      await sendEmail(
        supplier.email,
        `Novo Pedido #${order.orderNumber}`,
        orderDetails
      );
      break;

    case 'whatsapp':
      if (!supplier.whatsapp) {
        throw new Error('Fornecedor não possui WhatsApp cadastrado');
      }
      await sendWhatsApp(supplier.whatsapp, orderDetails);
      break;

    case 'pdf':
      const pdfBuffer = await generateOrderPDF(order);
      // Here you could save the PDF or send it via email
      console.log('PDF generated for order:', order.orderNumber);
      break;

    default:
      throw new Error('Método de notificação inválido');
  }
};

const formatOrderDetails = (order: OrderWithDetails): string => {
  const items = order.items
    .map(
      (item) =>
        `- ${item.product?.name || 'Produto'} (${item.product?.sku || 'N/A'}) - Qtd: ${item.quantity} - R$ ${item.unitPrice}`
    )
    .join('\n');

  return `
📦 NOVO PEDIDO - ${order.orderNumber}

👤 CLIENTE:
Nome: ${order.customerFirstName} ${order.customerLastName}
Email: ${order.customerEmail || 'N/A'}
Telefone: ${order.customerPhone || 'N/A'}

📍 ENDEREÇO DE ENTREGA:
${order.shippingStreet}${order.shippingNumber ? ', ' + order.shippingNumber : ''}
${order.shippingDistrict || ''}
${order.shippingCity} - ${order.shippingState}
CEP: ${order.shippingZip}
${order.shippingComplement || ''}

🛍️ ITENS DO PEDIDO:
${items}

💰 VALORES:
Subtotal: R$ ${order.subtotal}
Frete: R$ ${order.shipping}
Total: R$ ${order.total}

📝 OBSERVAÇÕES:
${order.notes || 'Nenhuma observação'}

---
Este pedido foi gerado automaticamente pelo sistema DSaaS.
  `.trim();
};

/**
 * Notifica cliente quando pedido é despachado
 */
/**
 * Notifica cliente quando pedido é aprovado
 */
export const notifyCustomerApproved = async (order: Order): Promise<void> => {
  const message = `
✅ PEDIDO APROVADO - ${order.orderNumber}

Olá ${order.customerFirstName},

Ótimas notícias! Seu pedido foi aprovado e está sendo encaminhado ao fornecedor para produção. 🎉

📦 Em breve você receberá uma nova notificação quando seu pedido for despachado.

📍 Endereço de entrega confirmado:
${order.shippingStreet}${order.shippingNumber ? ', ' + order.shippingNumber : ''}
${order.shippingCity} - ${order.shippingState}
CEP: ${order.shippingZip}

💰 Total: R$ ${Number(order.total).toFixed(2)}

---
Achados da Vivi
Este é um e-mail automático.
  `.trim();

  // Tentar enviar por email
  if (order.customerEmail) {
    try {
      await sendEmail(
        order.customerEmail,
        `Seu pedido #${order.orderNumber} foi aprovado! ✅`,
        message
      );
      console.log(`✅ Email de aprovação enviado para ${order.customerEmail}`);
    } catch (error) {
      console.error('Erro ao enviar email de aprovação ao cliente:', error);
    }
  }

  // Tentar enviar por WhatsApp
  if (order.customerPhone) {
    try {
      const whatsappMessage = message.replace(/\n/g, '\n');
      await sendWhatsApp(order.customerPhone, whatsappMessage);
      console.log(`✅ WhatsApp de aprovação enviado para ${order.customerPhone}`);
    } catch (error) {
      console.error('Erro ao enviar WhatsApp de aprovação ao cliente:', error);
    }
  }
};

/**
 * Notifica cliente quando pedido é despachado
 */
export const notifyCustomerShipped = async (
  order: Order,
  shipment: { carrier?: string | null; trackingCode?: string | null; shippedAt?: Date | null }
): Promise<void> => {
  const message = `
🚚 PEDIDO DESPACHADO - ${order.orderNumber}

Olá ${order.customerFirstName},

Seu pedido foi despachado e está a caminho! 📦

${shipment.carrier ? `🚛 Transportadora: ${shipment.carrier}` : ''}
${shipment.trackingCode ? `📋 Código de Rastreio: ${shipment.trackingCode}` : ''}

📍 Endereço de entrega:
${order.shippingStreet}${order.shippingNumber ? ', ' + order.shippingNumber : ''}
${order.shippingCity} - ${order.shippingState}
CEP: ${order.shippingZip}

---
Achados da Vivi
Este é um e-mail automático.
  `.trim();

  // Tentar enviar por email primeiro
  if (order.customerEmail) {
    try {
      await sendEmail(
        order.customerEmail,
        `Seu pedido #${order.orderNumber} foi despachado! 🚚`,
        message
      );
      console.log(`✅ Email enviado para ${order.customerEmail}`);
    } catch (error) {
      console.error('Erro ao enviar email ao cliente:', error);
    }
  }

  // Se tiver WhatsApp, tentar enviar também
  if (order.customerPhone) {
    try {
      const whatsappMessage = message.replace(/\n/g, '\n');
      await sendWhatsApp(order.customerPhone, whatsappMessage);
      console.log(`✅ WhatsApp enviado para ${order.customerPhone}`);
    } catch (error) {
      console.error('Erro ao enviar WhatsApp ao cliente:', error);
    }
  }
};
