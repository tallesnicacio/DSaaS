import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireRole } from '../middleware/roleMiddleware';
import { uploadProof } from '../middleware/upload';
import {
  getSupplierOrders,
  getSupplierOrderById,
  startProcessing,
  markShipped,
  uploadShipmentProof,
} from '../controllers/supplierPortalController';

const router = Router();

/**
 * Rotas do portal do fornecedor (requerem autenticação e role SUPPLIER)
 */

// Aplicar autenticação e verificação de role SUPPLIER em todas as rotas
router.use(authenticateToken);
router.use(requireRole(['SUPPLIER']));

// GET /api/supplier-portal/orders - Lista pedidos do fornecedor (serializado)
router.get('/orders', getSupplierOrders);

// GET /api/supplier-portal/orders/:id - Visualiza pedido específico (serializado)
router.get('/orders/:id', getSupplierOrderById);

// POST /api/supplier-portal/orders/:id/start-processing - Marca como Em Processamento
router.post('/orders/:id/start-processing', startProcessing);

// POST /api/supplier-portal/orders/:id/mark-shipped - Marca como Despachado
router.post('/orders/:id/mark-shipped', markShipped);

// POST /api/supplier-portal/orders/:id/upload-proof - Upload de comprovante
router.post('/orders/:id/upload-proof', uploadProof.single('proof'), uploadShipmentProof);

export default router;
