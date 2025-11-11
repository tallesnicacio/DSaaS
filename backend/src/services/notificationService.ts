import { Order, Supplier, OrderItem, Product } from '@prisma/client';
import { sendEmail } from './emailService';
import { sendWhatsApp } from './whatsappService';
import { generateOrderPDF } from './pdfService';

type OrderWithDetails = Order & {
  items: (OrderItem & {
    product: Product;
  })[];
  supplier: Supplier;
};

export const notifySupplier = async (
  order: OrderWithDetails,
  method: 'email' | 'whatsapp' | 'pdf'
): Promise<void> => {
  const orderDetails = formatOrderDetails(order);

  switch (method) {
    case 'email':
      if (!order.supplier.email) {
        throw new Error('Fornecedor não possui email cadastrado');
      }
      await sendEmail(
        order.supplier.email,
        `Novo Pedido #${order.orderNumber}`,
        orderDetails
      );
      break;

    case 'whatsapp':
      if (!order.supplier.whatsapp) {
        throw new Error('Fornecedor não possui WhatsApp cadastrado');
      }
      await sendWhatsApp(order.supplier.whatsapp, orderDetails);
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
        `- ${item.product.name} (${item.product.sku}) - Qtd: ${item.quantity} - R$ ${item.price}`
    )
    .join('\n');

  return `
📦 NOVO PEDIDO - ${order.orderNumber}

👤 CLIENTE:
Nome: ${order.customerName}
Email: ${order.customerEmail || 'N/A'}
Telefone: ${order.customerPhone || 'N/A'}

📍 ENDEREÇO DE ENTREGA:
${order.shippingStreet}
${order.shippingCity} - ${order.shippingState}
CEP: ${order.shippingZip}
${order.shippingCountry}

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
