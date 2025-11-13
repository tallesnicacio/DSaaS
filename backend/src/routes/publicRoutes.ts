import { Router } from 'express';
import {
  getPublicCatalog,
  createPublicOrder,
  trackPublicOrder,
  searchCEP,
  calculateShippingCost,
} from '../controllers/publicController';
import { checkoutLimiter } from '../config/security';

const router = Router();

/**
 * Rotas públicas (sem autenticação)
 */

// GET /api/public/catalog - Catálogo de produtos
router.get('/catalog', getPublicCatalog);

// POST /api/public/checkout - Criar pedido (com rate limiting rigoroso)
router.post('/checkout', checkoutLimiter, createPublicOrder);

// GET /api/public/orders/:publicHash - Rastrear pedido
router.get('/orders/:publicHash', trackPublicOrder);

// GET /api/public/cep/:cep - Buscar endereço por CEP
router.get('/cep/:cep', searchCEP);

// POST /api/public/shipping - Calcular frete
router.post('/shipping', calculateShippingCost);

export default router;
