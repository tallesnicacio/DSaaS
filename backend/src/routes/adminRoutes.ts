import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireRole } from '../middleware/roleMiddleware';
import {
  getOrders,
  getOrderById,
  approveOrder,
  rejectOrder,
  getSupplierQueue,
  updateShipment,
  editOrder,
} from '../controllers/adminController';

const router = Router();

/**
 * Rotas de administração (requerem autenticação e role ADMIN)
 */

// Aplicar autenticação e verificação de role ADMIN em todas as rotas
router.use(authenticateToken);
router.use(requireRole(['ADMIN']));

// GET /api/admin/orders - Lista pedidos (com filtro por status)
router.get('/orders', getOrders);

// GET /api/admin/orders/:id - Busca pedido por ID
router.get('/orders/:id', getOrderById);

// POST /api/admin/orders/:id/approve - Aprova pedido
router.post('/orders/:id/approve', approveOrder);

// POST /api/admin/orders/:id/reject - Rejeita/cancela pedido
router.post('/orders/:id/reject', rejectOrder);

// PUT /api/admin/orders/:id/edit - Edita pedido PENDING
router.put('/orders/:id/edit', editOrder);

// GET /api/admin/supplier-queue - Fila agrupada por fornecedor
router.get('/supplier-queue', getSupplierQueue);

// POST /api/admin/shipments/:orderId - Atualiza informações de envio
router.post('/shipments/:orderId', updateShipment);

export default router;
