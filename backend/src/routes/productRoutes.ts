import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController';
import { authenticate } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { body } from 'express-validator';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getProducts);
router.get('/:id', getProductById);

// Image upload route
router.post('/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Nenhuma imagem foi enviada' });
      return;
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ imageUrl });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao fazer upload da imagem' });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Nome é obrigatório'),
    body('sku').notEmpty().withMessage('SKU é obrigatório'),
    body('price').isFloat({ min: 0 }).withMessage('Preço deve ser um valor positivo'),
    body('supplierId').notEmpty().withMessage('Fornecedor é obrigatório'),
  ],
  createProduct
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('Nome não pode ser vazio'),
    body('sku').optional().notEmpty().withMessage('SKU não pode ser vazio'),
    body('price').optional().isFloat({ min: 0 }).withMessage('Preço deve ser um valor positivo'),
  ],
  updateProduct
);

router.delete('/:id', deleteProduct);

export default router;
