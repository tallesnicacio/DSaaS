import { Router } from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  approveOrder,
  sendToSupplier,
  deleteOrder,
} from '../controllers/orderController';
import { authenticate } from '../middleware/auth';
import { body } from 'express-validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getOrders);
router.get('/:id', getOrderById);

router.post(
  '/',
  [
    body('supplierId').notEmpty().withMessage('Fornecedor é obrigatório'),
    body('customerName').notEmpty().withMessage('Nome do cliente é obrigatório'),
    body('shippingStreet').notEmpty().withMessage('Endereço é obrigatório'),
    body('shippingCity').notEmpty().withMessage('Cidade é obrigatória'),
    body('shippingState').notEmpty().withMessage('Estado é obrigatório'),
    body('shippingZip').notEmpty().withMessage('CEP é obrigatório'),
    body('items').isArray({ min: 1 }).withMessage('Pedido deve ter pelo menos 1 item'),
  ],
  createOrder
);

router.put('/:id', updateOrder);
router.patch('/:id/status', [
  body('status').notEmpty().withMessage('Status é obrigatório'),
], updateOrder);
router.post('/:id/approve', approveOrder);
router.post(
  '/:id/send',
  [
    body('method').isIn(['email', 'whatsapp', 'pdf']).withMessage('Método inválido'),
  ],
  sendToSupplier
);
router.delete('/:id', deleteOrder);

export default router;
