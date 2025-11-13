import prisma from '../config/database';
import { Prisma } from '@prisma/client';

export interface AuditLogData {
  entity: string;      // Tipo da entidade (Order, Product, User, etc)
  entityId: string;    // ID da entidade
  action: string;      // Ação realizada (VIEW, CREATE, UPDATE, DELETE, APPROVE, REJECT, etc)
  actorId?: string;    // ID do usuário que realizou a ação (opcional para ações públicas)
  metadata?: Prisma.JsonValue;  // Dados adicionais da ação
}

/**
 * Registra uma ação no AuditLog
 */
export async function logAction(data: AuditLogData) {
  try {
    return await prisma.auditLog.create({
      data: {
        entity: data.entity,
        entityId: data.entityId,
        action: data.action,
        actorId: data.actorId,
        metadata: data.metadata || Prisma.JsonNull,
      },
    });
  } catch (error) {
    console.error('Erro ao criar AuditLog:', error);
    // Não lançamos erro para não interromper a operação principal
    return null;
  }
}

/**
 * Registra visualização de um pedido
 */
export async function logOrderView(orderId: string, actorId?: string, role?: string) {
  return logAction({
    entity: 'Order',
    entityId: orderId,
    action: 'VIEW',
    actorId,
    metadata: { role },
  });
}

/**
 * Registra aprovação de um pedido
 */
export async function logOrderApproval(orderId: string, actorId: string, notes?: string) {
  return logAction({
    entity: 'Order',
    entityId: orderId,
    action: 'APPROVE',
    actorId,
    metadata: { notes },
  });
}

/**
 * Registra rejeição de um pedido
 */
export async function logOrderRejection(orderId: string, actorId: string, reason?: string) {
  return logAction({
    entity: 'Order',
    entityId: orderId,
    action: 'REJECT',
    actorId,
    metadata: { reason },
  });
}

/**
 * Registra atualização de status de um pedido
 */
export async function logOrderStatusUpdate(
  orderId: string,
  actorId: string,
  oldStatus: string,
  newStatus: string
) {
  return logAction({
    entity: 'Order',
    entityId: orderId,
    action: 'UPDATE_STATUS',
    actorId,
    metadata: { oldStatus, newStatus },
  });
}

/**
 * Registra upload de comprovante de envio
 */
export async function logShipmentProofUpload(
  orderId: string,
  actorId: string,
  proofUrl: string
) {
  return logAction({
    entity: 'Order',
    entityId: orderId,
    action: 'UPLOAD_PROOF',
    actorId,
    metadata: { proofUrl },
  });
}

/**
 * Registra criação de um produto
 */
export async function logProductCreation(productId: string, actorId: string) {
  return logAction({
    entity: 'Product',
    entityId: productId,
    action: 'CREATE',
    actorId,
  });
}

/**
 * Registra atualização de um produto
 */
export async function logProductUpdate(
  productId: string,
  actorId: string,
  changes?: Record<string, any>
) {
  return logAction({
    entity: 'Product',
    entityId: productId,
    action: 'UPDATE',
    actorId,
    metadata: changes,
  });
}

/**
 * Registra deleção de um produto
 */
export async function logProductDeletion(productId: string, actorId: string) {
  return logAction({
    entity: 'Product',
    entityId: productId,
    action: 'DELETE',
    actorId,
  });
}

/**
 * Busca logs de auditoria por entidade
 */
export async function getAuditLogsByEntity(entity: string, entityId: string) {
  return prisma.auditLog.findMany({
    where: {
      entity,
      entityId,
    },
    include: {
      actor: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}

/**
 * Busca logs de auditoria por ator
 */
export async function getAuditLogsByActor(actorId: string) {
  return prisma.auditLog.findMany({
    where: {
      actorId,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });
}
