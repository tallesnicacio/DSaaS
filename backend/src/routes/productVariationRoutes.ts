import { Router } from 'express';
import {
  getProductVariations,
  getVariationById,
  createVariation,
  updateVariation,
  deleteVariation,
  bulkCreateVariations,
} from '../controllers/productVariationController';
import { authenticate } from '../middleware/auth';
import { body } from 'express-validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get all variations for a product
router.get('/product/:productId', getProductVariations);

// Get a single variation
router.get('/:id', getVariationById);

// Create a new variation
router.post(
  '/product/:productId',
  [
    body('sku').notEmpty().withMessage('SKU é obrigatório'),
  ],
  createVariation
);

// Bulk create variations
router.post(
  '/product/:productId/bulk',
  [
    body('variations').isArray({ min: 1 }).withMessage('Variações devem ser um array não vazio'),
  ],
  bulkCreateVariations
);

// Update a variation
router.put('/:id', updateVariation);

// Delete a variation
router.delete('/:id', deleteVariation);

export default router;
