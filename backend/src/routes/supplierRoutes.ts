import { Router } from 'express';
import {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} from '../controllers/supplierController';
import { authenticate } from '../middleware/auth';
import { body } from 'express-validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getSuppliers);
router.get('/:id', getSupplierById);

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Nome é obrigatório'),
  ],
  createSupplier
);

router.put(
  '/:id',
  [
    body('name').notEmpty().withMessage('Nome é obrigatório'),
  ],
  updateSupplier
);

router.delete('/:id', deleteSupplier);

export default router;
