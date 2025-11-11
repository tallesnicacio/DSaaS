import { Request, Response } from 'express';
import prisma from '../config/database';
import { notifySupplier } from '../services/notificationService';

export const getOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, supplierId } = req.query;
    const user = req.user!;

    const where: any = {};
    if (status) where.status = status as string;

    // If user is a supplier, only show their orders
    if (user.role === 'SUPPLIER' && user.supplierId) {
      where.supplierId = user.supplierId;
    } else if (supplierId) {
      // For admins, allow filtering by supplierId via query param
      where.supplierId = supplierId as string;
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                sku: true,
              },
            },
          },
        },
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pedidos' });
  }
};

export const getOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    // If user is a supplier, only allow access to their orders
    if (user.role === 'SUPPLIER' && user.supplierId && order.supplierId !== user.supplierId) {
      res.status(403).json({ error: 'Acesso negado a este pedido' });
      return;
    }

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
};

export const createOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      supplierId,
      customerName,
      customerEmail,
      customerPhone,
      shippingStreet,
      shippingCity,
      shippingState,
      shippingZip,
      shippingCountry,
      items,
      shipping,
      notes,
    } = req.body;

    // Calculate totals
    let subtotal = 0;
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
      });
      if (!product) {
        res.status(400).json({ error: `Produto ${item.productId} não encontrado` });
        return;
      }
      subtotal += Number(product.price) * item.quantity;
    }

    const total = subtotal + (shipping || 0);

    // Generate order number
    const orderCount = await prisma.order.count();
    const orderNumber = `ORD-${String(orderCount + 1).padStart(6, '0')}`;

    // Create order
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: req.user!.id,
        supplierId,
        customerName,
        customerEmail,
        customerPhone,
        shippingStreet,
        shippingCity,
        shippingState,
        shippingZip,
        shippingCountry: shippingCountry || 'Brasil',
        subtotal,
        shipping: shipping || 0,
        total,
        notes,
        items: {
          create: items.map((item: any) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
          })),
        },
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    res.status(201).json(order);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar pedido' });
  }
};

export const updateOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { status, trackingCode, notes } = req.body;

    const order = await prisma.order.update({
      where: { id },
      data: {
        status,
        trackingCode,
        notes,
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar pedido' });
  }
};

export const approveOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const order = await prisma.order.update({
      where: { id },
      data: {
        status: 'APPROVED',
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    res.json(order);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao aprovar pedido' });
  }
};

export const sendToSupplier = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { method } = req.body; // 'email', 'whatsapp', or 'pdf'

    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    if (order.status !== 'APPROVED') {
      res.status(400).json({ error: 'Pedido precisa estar aprovado para ser enviado' });
      return;
    }

    // Send notification to supplier
    await notifySupplier(order, method);

    // Update order status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status: 'SENT',
        notificationSent: true,
        notifiedAt: new Date(),
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
        supplier: true,
      },
    });

    res.json(updatedOrder);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao enviar pedido ao fornecedor' });
  }
};

export const deleteOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await prisma.order.delete({
      where: { id },
    });

    res.json({ message: 'Pedido excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir pedido' });
  }
};
