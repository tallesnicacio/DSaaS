import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { requireRole } from '../middleware/roleMiddleware';
import {
  exportOrdersCSV,
  exportOrdersPDF,
  exportSupplierQueuePDF,
} from '../controllers/reportController';

const router = Router();

/**
 * Rotas de relatórios (requerem autenticação e role ADMIN)
 */

// Aplicar autenticação e verificação de role ADMIN em todas as rotas
router.use(authenticateToken);
router.use(requireRole(['ADMIN']));

// GET /api/admin/reports/orders/csv - Exportar pedidos para CSV
router.get('/orders/csv', exportOrdersCSV);

// GET /api/admin/reports/orders/pdf - Exportar pedidos para PDF
router.get('/orders/pdf', exportOrdersPDF);

// GET /api/admin/reports/supplier-queue/pdf - Exportar fila de fornecedores para PDF
router.get('/supplier-queue/pdf', exportSupplierQueuePDF);

export default router;
