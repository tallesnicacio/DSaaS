import { Request, Response } from 'express';
import prisma from '../config/database';
import { serializeOrderForAdmin } from '../middleware/serialization';
import {
  logOrderApproval,
  logOrderRejection,
  logOrderStatusUpdate,
  logShipmentProofUpload,
} from '../services/auditLogService';

/**
 * GET /api/admin/orders
 * Lista pedidos com filtro por status
 */
export const getOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const userId = (req as any).user?.id; // Do middleware de autenticação

    const where: any = {};
    if (status) where.status = status;

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                imageUrl: true,
              },
            },
            variation: {
              select: {
                id: true,
                color: true,
                size: true,
                imageUrl: true,
              },
            },
          },
        },
        shipment: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Serializar pedidos para admin (adiciona campos computados)
    const serializedOrders = orders.map(order => serializeOrderForAdmin(order));

    res.json(serializedOrders);
  } catch (error) {
    console.error('Erro ao buscar pedidos:', error);
    res.status(500).json({ error: 'Erro ao buscar pedidos' });
  }
};

/**
 * GET /api/admin/orders/:id
 * Busca pedido por ID
 */
export const getOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            variation: true,
            supplier: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        shipment: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    res.json(order);
  } catch (error) {
    console.error('Erro ao buscar pedido:', error);
    res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
};

/**
 * POST /api/admin/orders/:id/approve
 * Aprova um pedido (PENDING -> APPROVED)
 */
export const approveOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const userId = (req as any).user?.id;

    // Buscar pedido com itens
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    if (order.status !== 'PENDING') {
      res.status(400).json({ error: 'Apenas pedidos PENDING podem ser aprovados' });
      return;
    }

    // Verificar se há estoque suficiente para todos os itens
    for (const item of order.items) {
      if (item.variationId) {
        // Produto com variação
        const variation = await prisma.productVariation.findUnique({
          where: { id: item.variationId },
        });

        if (!variation || variation.stock < item.quantity) {
          res.status(400).json({
            error: `Estoque insuficiente para ${item.name} (${item.colorOrPrint || ''} ${item.size || ''})`,
          });
          return;
        }
      } else {
        // Produto sem variação
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
        });

        if (!product || product.stock < item.quantity) {
          res.status(400).json({
            error: `Estoque insuficiente para ${item.name}`,
          });
          return;
        }
      }
    }

    // Usar transação para garantir atomicidade
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Deduzir estoque de cada item
      for (const item of order.items) {
        if (item.variationId) {
          // Deduzir estoque da variação
          await tx.productVariation.update({
            where: { id: item.variationId },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });
        } else {
          // Deduzir estoque do produto
          await tx.product.update({
            where: { id: item.productId },
            data: {
              stock: {
                decrement: item.quantity,
              },
            },
          });
        }
      }

      // Atualizar status do pedido
      return await tx.order.update({
        where: { id },
        data: {
          status: 'APPROVED',
        },
        include: {
          items: {
            include: {
              supplier: true,
            },
          },
        },
      });
    });

    // Log de aprovação
    await logOrderApproval(id, userId, notes);

    // Enviar notificações
    try {
      const notificationService = require('../services/notificationService');

      // 1. Notificar cliente
      const fullOrderForCustomer = await prisma.order.findUnique({
        where: { id },
      });

      if (fullOrderForCustomer) {
        try {
          await notificationService.notifyCustomerApproved(fullOrderForCustomer);
        } catch (error) {
          console.error('Erro ao notificar cliente:', error);
        }
      }

      // 2. Notificar fornecedores
      // Agrupar itens por fornecedor
      const supplierMap = new Map<string, any>();

      for (const item of updatedOrder.items) {
        if (!supplierMap.has(item.supplierId)) {
          supplierMap.set(item.supplierId, {
            supplier: item.supplier,
            items: [],
          });
        }
        supplierMap.get(item.supplierId)!.items.push(item);
      }

      // Enviar notificação para cada fornecedor
      for (const [supplierId, data] of supplierMap) {
        const orderForSupplier = {
          ...updatedOrder,
          items: data.items,
        };

        // Tentar WhatsApp primeiro, fallback para email
        try {
          if (data.supplier.whatsapp) {
            await notificationService.notifySupplier(
              orderForSupplier,
              data.supplier,
              'whatsapp'
            );
          } else if (data.supplier.email) {
            await notificationService.notifySupplier(
              orderForSupplier,
              data.supplier,
              'email'
            );
          }
        } catch (notifError) {
          console.error(`Erro ao notificar fornecedor ${supplierId}:`, notifError);
          // Não bloqueia a aprovação se notificação falhar
        }
      }
    } catch (error) {
      console.error('Erro ao enviar notificações:', error);
      // Não bloqueia a aprovação
    }

    res.json({
      message: 'Pedido aprovado com sucesso',
      order: updatedOrder,
    });
  } catch (error) {
    console.error('Erro ao aprovar pedido:', error);
    res.status(500).json({ error: 'Erro ao aprovar pedido' });
  }
};

/**
 * POST /api/admin/orders/:id/reject
 * Rejeita/cancela um pedido (qualquer status -> CANCELED)
 */
export const rejectOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = (req as any).user?.id;

    // Buscar pedido com itens
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    if (order.status === 'DELIVERED') {
      res.status(400).json({ error: 'Não é possível cancelar pedidos já entregues' });
      return;
    }

    // Usar transação para garantir atomicidade
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Se o pedido já foi aprovado, devolver estoque
      if (order.status === 'APPROVED' || order.status === 'PROCESSING' || order.status === 'SHIPPED') {
        for (const item of order.items) {
          if (item.variationId) {
            // Devolver estoque da variação
            await tx.productVariation.update({
              where: { id: item.variationId },
              data: {
                stock: {
                  increment: item.quantity,
                },
              },
            });
          } else {
            // Devolver estoque do produto
            await tx.product.update({
              where: { id: item.productId },
              data: {
                stock: {
                  increment: item.quantity,
                },
              },
            });
          }
        }
      }

      // Atualizar status
      return await tx.order.update({
        where: { id },
        data: {
          status: 'CANCELED',
          notes: reason ? `CANCELADO: ${reason}` : order.notes,
        },
      });
    });

    // Log de rejeição
    await logOrderRejection(id, userId, reason);

    // TODO: Enviar notificação ao cliente

    res.json({
      message: 'Pedido cancelado com sucesso',
      order: updatedOrder,
    });
  } catch (error) {
    console.error('Erro ao cancelar pedido:', error);
    res.status(500).json({ error: 'Erro ao cancelar pedido' });
  }
};

/**
 * GET /api/admin/supplier-queue
 * Retorna pedidos agrupados por fornecedor e cliente para facilitar picking
 */
export const getSupplierQueue = async (req: Request, res: Response): Promise<void> => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        status: {
          in: ['APPROVED', 'PROCESSING'],
        },
      },
      include: {
        items: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
              },
            },
            product: {
              select: {
                name: true,
                imageUrl: true,
              },
            },
            variation: {
              select: {
                color: true,
                size: true,
                imageUrl: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Agrupar por fornecedor
    const groupedBySupplier: Record<string, any> = {};

    for (const order of orders) {
      for (const item of order.items) {
        const supplierId = item.supplierId;
        const supplierName = item.supplier.name;

        if (!groupedBySupplier[supplierId]) {
          groupedBySupplier[supplierId] = {
            supplierId,
            supplierName,
            orders: [],
          };
        }

        // Verificar se já existe esse pedido na lista do fornecedor
        let existingOrder = groupedBySupplier[supplierId].orders.find(
          (o: any) => o.orderId === order.id
        );

        if (!existingOrder) {
          existingOrder = {
            orderId: order.id,
            orderNumber: order.orderNumber,
            status: order.status,
            customerFirstName: order.customerFirstName,
            customerLastName: order.customerLastName,
            shippingStreet: order.shippingStreet,
            shippingNumber: order.shippingNumber,
            shippingDistrict: order.shippingDistrict,
            shippingCity: order.shippingCity,
            shippingState: order.shippingState,
            shippingZip: order.shippingZip,
            shippingComplement: order.shippingComplement,
            createdAt: order.createdAt,
            items: [],
          };
          groupedBySupplier[supplierId].orders.push(existingOrder);
        }

        // Adicionar item ao pedido
        existingOrder.items.push({
          name: item.name,
          sku: item.sku,
          colorOrPrint: item.colorOrPrint,
          size: item.size,
          quantity: item.quantity,
          imageUrl: item.variation?.imageUrl || item.product.imageUrl,
        });
      }
    }

    res.json(Object.values(groupedBySupplier));
  } catch (error) {
    console.error('Erro ao buscar fila de fornecedores:', error);
    res.status(500).json({ error: 'Erro ao buscar fila de fornecedores' });
  }
};

/**
 * POST /api/admin/shipments/:orderId
 * Cria ou atualiza informações de envio (tracking, comprovante)
 */
/**
 * PUT /api/admin/orders/:id/edit
 * Edita um pedido PENDING (antes de ser aprovado)
 * Atualiza informações do cliente e itens
 */
export const editOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { customerFirstName, customerLastName, customerPhone, items } = req.body;
    const userId = (req as any).user?.id;

    // Buscar pedido
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    // Apenas pedidos PENDING podem ser editados
    if (order.status !== 'PENDING') {
      res.status(400).json({ error: 'Apenas pedidos PENDING podem ser editados' });
      return;
    }

    // Usar transação para garantir atomicidade
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // Atualizar informações do cliente
      const updated = await tx.order.update({
        where: { id },
        data: {
          customerFirstName: customerFirstName || order.customerFirstName,
          customerLastName: customerLastName || order.customerLastName,
          customerPhone: customerPhone || order.customerPhone,
        },
      });

      // Atualizar itens se fornecido
      if (items && items.length > 0) {
        const itemsMap = new Map(items.map((item: any) => [item.id, item.quantity]));

        // Itens atuais do pedido
        const currentItemIds = new Set(order.items.map(i => i.id));
        const newItemIds = new Set(items.map((i: any) => i.id));

        // Remover itens que não estão mais no pedido
        const itemsToRemove = order.items.filter(i => !newItemIds.has(i.id));
        for (const item of itemsToRemove) {
          await tx.orderItem.delete({
            where: { id: item.id },
          });
        }

        // Atualizar quantidades dos itens existentes
        for (const item of order.items) {
          if (itemsMap.has(item.id)) {
            const newQuantity = itemsMap.get(item.id)!;
            if (newQuantity !== item.quantity) {
              await tx.orderItem.update({
                where: { id: item.id },
                data: { quantity: newQuantity },
              });
            }
          }
        }

        // Recalcular total
        const updatedItems = await tx.orderItem.findMany({
          where: { orderId: id },
        });

        const newSubtotal = updatedItems.reduce((sum, item) => {
          return sum + (Number(item.unitPrice) * item.quantity);
        }, 0);

        const newTotal = newSubtotal + Number(order.shipping);

        await tx.order.update({
          where: { id },
          data: {
            subtotal: newSubtotal,
            total: newTotal,
          },
        });
      }

      return updated;
    });

    // Buscar pedido completo atualizado
    const fullOrder = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
            variation: true,
          },
        },
      },
    });

    res.json({
      message: 'Pedido atualizado com sucesso',
      order: fullOrder,
    });
  } catch (error) {
    console.error('Erro ao editar pedido:', error);
    res.status(500).json({ error: 'Erro ao editar pedido' });
  }
};

export const updateShipment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;
    const { carrier, trackingCode, proofUrl, shippedAt, deliveredAt } = req.body;
    const userId = (req as any).user?.id;

    // Buscar pedido
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        shipment: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    // Criar ou atualizar shipment
    const shipment = await prisma.shipment.upsert({
      where: {
        orderId,
      },
      create: {
        orderId,
        carrier,
        trackingCode,
        proofUrl,
        shippedAt: shippedAt ? new Date(shippedAt) : null,
        deliveredAt: deliveredAt ? new Date(deliveredAt) : null,
      },
      update: {
        carrier,
        trackingCode,
        proofUrl,
        shippedAt: shippedAt ? new Date(shippedAt) : null,
        deliveredAt: deliveredAt ? new Date(deliveredAt) : null,
      },
    });

    // Se foi adicionado tracking e pedido está APPROVED/PROCESSING, mudar para SHIPPED
    if (trackingCode && ['APPROVED', 'PROCESSING'].includes(order.status)) {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'SHIPPED' },
      });

      await logOrderStatusUpdate(orderId, userId, order.status, 'SHIPPED');
    }

    // Se foi adicionado data de entrega, mudar para DELIVERED
    if (deliveredAt && order.status !== 'DELIVERED') {
      await prisma.order.update({
        where: { id: orderId },
        data: { status: 'DELIVERED' },
      });

      await logOrderStatusUpdate(orderId, userId, order.status, 'DELIVERED');
    }

    // Log de upload de comprovante
    if (proofUrl) {
      await logShipmentProofUpload(orderId, userId, proofUrl);
    }

    res.json({
      message: 'Informações de envio atualizadas com sucesso',
      shipment,
    });
  } catch (error) {
    console.error('Erro ao atualizar envio:', error);
    res.status(500).json({ error: 'Erro ao atualizar envio' });
  }
};
