import { Order, OrderItem, User } from '@prisma/client';

/**
 * Serializa pedido para visualização do fornecedor
 * Remove dados sensíveis: email, telefone, pagamento, observações
 * Mantém apenas: nome, sobrenome, endereço e itens do pedido
 */
export function serializeOrderForSupplier(
  order: Order & { items?: OrderItem[] }
) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,

    // Cliente: apenas nome e sobrenome
    customerFirstName: order.customerFirstName,
    customerLastName: order.customerLastName,
    // Removidos: customerEmail, customerPhone

    // Endereço completo de entrega
    shippingStreet: order.shippingStreet,
    shippingNumber: order.shippingNumber,
    shippingDistrict: order.shippingDistrict,
    shippingCity: order.shippingCity,
    shippingState: order.shippingState,
    shippingZip: order.shippingZip,
    shippingComplement: order.shippingComplement,

    // Itens do pedido (filtrados pelo supplierId no controller)
    items: order.items?.map(item => ({
      id: item.id,
      name: item.name,
      sku: item.sku,
      colorOrPrint: item.colorOrPrint,
      size: item.size,
      quantity: item.quantity,
      // Removido: unitPrice (fornecedor não vê preços)
    })),

    // Timestamps
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,

    // Removidos:
    // - paymentMethod, paymentStatus
    // - subtotal, shipping, total
    // - notes
    // - publicHash
  };
}

/**
 * Serializa pedido para visualização do backoffice (admin)
 * Retorna todos os campos + campos computados para compatibilidade
 */
export function serializeOrderForAdmin(
  order: Order & { items?: OrderItem[] }
) {
  // Admin vê tudo + campos computados
  return {
    ...order,
    // Adicionar customerName combinado para compatibilidade com frontend
    customerName: `${order.customerFirstName} ${order.customerLastName}`,
    // Adicionar customerPhone se não existir (para compatibilidade)
    customerPhone: order.customerPhone,
  };
}

/**
 * Serializa pedido para visualização pública (tracking)
 * Remove dados sensíveis mas mantém status e informações básicas
 */
export function serializeOrderForPublic(
  order: Order & { items?: OrderItem[] }
) {
  return {
    orderNumber: order.orderNumber,
    status: order.status,

    // Apenas iniciais do cliente
    customerFirstName: order.customerFirstName.charAt(0) + '***',
    customerLastName: order.customerLastName.charAt(0) + '***',

    // Apenas cidade/estado do endereço
    shippingCity: order.shippingCity,
    shippingState: order.shippingState,

    // Itens sem preços
    items: order.items?.map(item => ({
      name: item.name,
      colorOrPrint: item.colorOrPrint,
      size: item.size,
      quantity: item.quantity,
    })),

    // Timestamps
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,

    // Removidos todos os dados sensíveis e financeiros
  };
}

/**
 * Serializa usuário removendo senha
 */
export function serializeUser(user: User) {
  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
}
