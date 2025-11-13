import { Request, Response } from 'express';
import prisma from '../config/database';
import { serializeOrderForSupplier } from '../middleware/serialization';
import {
  logOrderView,
  logOrderStatusUpdate,
  logShipmentProofUpload,
} from '../services/auditLogService';
import path from 'path';

/**
 * GET /api/supplier-portal/orders
 * Lista pedidos do fornecedor logado com serialização (apenas dados essenciais)
 */
export const getSupplierOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const user = (req as any).user; // Do middleware de autenticação
    const supplierId = user.supplierId; // Fornecedor vinculado ao usuário

    if (!supplierId) {
      res.status(403).json({ error: 'Usuário não vinculado a um fornecedor' });
      return;
    }

    // Filtrar pedidos que tenham itens deste fornecedor
    const where: any = {
      items: {
        some: {
          supplierId,
        },
      },
    };

    // Filtro por status (APPROVED, PROCESSING, SHIPPED)
    if (status) {
      where.status = status;
    } else {
      // Por padrão, mostrar apenas pedidos relevantes para o fornecedor
      where.status = {
        in: ['APPROVED', 'PROCESSING', 'SHIPPED'],
      };
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          where: {
            supplierId, // Mostrar apenas itens deste fornecedor
          },
        },
        shipment: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Serializar pedidos para remover dados sensíveis
    const serializedOrders = orders.map(order => {
      const serialized = serializeOrderForSupplier(order);

      // Adicionar informações de envio se existirem
      return {
        ...serialized,
        shipment: order.shipment
          ? {
              carrier: order.shipment.carrier,
              trackingCode: order.shipment.trackingCode,
              proofUrl: order.shipment.proofUrl,
              shippedAt: order.shipment.shippedAt,
            }
          : null,
      };
    });

    // Log de visualização (opcional, apenas se quiser registrar visualização em lista)
    // await logOrderView(...) - Não é crítico registrar visualização em lista

    res.json(serializedOrders);
  } catch (error) {
    console.error('Erro ao buscar pedidos do fornecedor:', error);
    res.status(500).json({ error: 'Erro ao buscar pedidos' });
  }
};

/**
 * GET /api/supplier-portal/orders/:id
 * Visualiza um pedido específico (serializado)
 */
export const getSupplierOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = (req as any).user;
    const supplierId = user.supplierId;

    if (!supplierId) {
      res.status(403).json({ error: 'Usuário não vinculado a um fornecedor' });
      return;
    }

    const order = await prisma.order.findFirst({
      where: {
        id,
        items: {
          some: {
            supplierId,
          },
        },
      },
      include: {
        items: {
          where: {
            supplierId,
          },
        },
        shipment: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    // Log de visualização
    await logOrderView(id, user.id, 'SUPPLIER');

    // Serializar para remover dados sensíveis
    const serialized = serializeOrderForSupplier(order);

    res.json({
      ...serialized,
      shipment: order.shipment
        ? {
            carrier: order.shipment.carrier,
            trackingCode: order.shipment.trackingCode,
            proofUrl: order.shipment.proofUrl,
            shippedAt: order.shipment.shippedAt,
          }
        : null,
    });
  } catch (error) {
    console.error('Erro ao buscar pedido:', error);
    res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
};

/**
 * POST /api/supplier-portal/orders/:id/start-processing
 * Marca pedido como "Em Processamento" (APPROVED -> PROCESSING)
 */
export const startProcessing = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = (req as any).user;
    const supplierId = user.supplierId;

    if (!supplierId) {
      res.status(403).json({ error: 'Usuário não vinculado a um fornecedor' });
      return;
    }

    // Verificar se pedido pertence ao fornecedor
    const order = await prisma.order.findFirst({
      where: {
        id,
        items: {
          some: {
            supplierId,
          },
        },
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    if (order.status !== 'APPROVED') {
      res.status(400).json({ error: 'Apenas pedidos APPROVED podem ser marcados como PROCESSING' });
      return;
    }

    // Atualizar status
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status: 'PROCESSING',
      },
    });

    // Log de alteração de status
    await logOrderStatusUpdate(id, user.id, 'APPROVED', 'PROCESSING');

    res.json({
      message: 'Pedido marcado como Em Processamento',
      order: serializeOrderForSupplier(updatedOrder),
    });
  } catch (error) {
    console.error('Erro ao atualizar pedido:', error);
    res.status(500).json({ error: 'Erro ao atualizar pedido' });
  }
};

/**
 * POST /api/supplier-portal/orders/:id/mark-shipped
 * Marca pedido como "Despachado" e adiciona informações de rastreio
 */
export const markShipped = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { carrier, trackingCode, proofUrl } = req.body;
    const user = (req as any).user;
    const supplierId = user.supplierId;

    if (!supplierId) {
      res.status(403).json({ error: 'Usuário não vinculado a um fornecedor' });
      return;
    }

    // Verificar se pedido pertence ao fornecedor
    const order = await prisma.order.findFirst({
      where: {
        id,
        items: {
          some: {
            supplierId,
          },
        },
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    if (!['APPROVED', 'PROCESSING'].includes(order.status)) {
      res.status(400).json({
        error: 'Apenas pedidos APPROVED ou PROCESSING podem ser marcados como SHIPPED',
      });
      return;
    }

    if (!trackingCode) {
      res.status(400).json({ error: 'Código de rastreio é obrigatório' });
      return;
    }

    // Atualizar status do pedido
    const updatedOrder = await prisma.order.update({
      where: { id },
      data: {
        status: 'SHIPPED',
      },
    });

    // Criar/atualizar shipment
    const shipment = await prisma.shipment.upsert({
      where: {
        orderId: id,
      },
      create: {
        orderId: id,
        carrier,
        trackingCode,
        proofUrl,
        shippedAt: new Date(),
      },
      update: {
        carrier,
        trackingCode,
        proofUrl,
        shippedAt: new Date(),
      },
    });

    // Log de alteração de status
    await logOrderStatusUpdate(id, user.id, order.status, 'SHIPPED');

    // Log de upload de comprovante
    if (proofUrl) {
      await logShipmentProofUpload(id, user.id, proofUrl);
    }

    // Enviar notificação ao cliente com código de rastreio
    try {
      // Buscar order completo para notificação
      const fullOrder = await prisma.order.findUnique({
        where: { id },
      });

      if (fullOrder) {
        const notificationService = require('../services/notificationService');
        await notificationService.notifyCustomerShipped(fullOrder, shipment);
      }
    } catch (notifError) {
      console.error('Erro ao notificar cliente:', notifError);
      // Não bloqueia o despacho se notificação falhar
    }

    res.json({
      message: 'Pedido marcado como Despachado',
      order: serializeOrderForSupplier(updatedOrder),
      shipment: {
        carrier: shipment.carrier,
        trackingCode: shipment.trackingCode,
        proofUrl: shipment.proofUrl,
        shippedAt: shipment.shippedAt,
      },
    });
  } catch (error) {
    console.error('Erro ao despachar pedido:', error);
    res.status(500).json({ error: 'Erro ao despachar pedido' });
  }
};

/**
 * POST /api/supplier-portal/orders/:id/upload-proof
 * Upload de comprovante de envio
 */
export const uploadShipmentProof = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const user = (req as any).user;
    const supplierId = user.supplierId;

    if (!supplierId) {
      res.status(403).json({ error: 'Usuário não vinculado a um fornecedor' });
      return;
    }

    // Verificar se arquivo foi enviado
    if (!req.file) {
      res.status(400).json({ error: 'Nenhum arquivo foi enviado' });
      return;
    }

    // Verificar se pedido pertence ao fornecedor
    const order = await prisma.order.findFirst({
      where: {
        id,
        items: {
          some: {
            supplierId,
          },
        },
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    // Gerar URL pública do arquivo
    const proofUrl = `/uploads/proofs/${req.file.filename}`;

    // Criar ou atualizar shipment com o comprovante
    const shipment = await prisma.shipment.upsert({
      where: {
        orderId: id,
      },
      create: {
        orderId: id,
        proofUrl,
      },
      update: {
        proofUrl,
      },
    });

    // Log de upload
    await logShipmentProofUpload(id, user.id, proofUrl);

    res.json({
      message: 'Comprovante enviado com sucesso',
      proofUrl,
      shipment: {
        id: shipment.id,
        proofUrl: shipment.proofUrl,
        carrier: shipment.carrier,
        trackingCode: shipment.trackingCode,
      },
    });
  } catch (error) {
    console.error('Erro ao fazer upload de comprovante:', error);
    res.status(500).json({ error: 'Erro ao fazer upload de comprovante' });
  }
};
