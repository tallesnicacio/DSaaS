import { Request, Response } from 'express';
import prisma from '../config/database';

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { supplierId, active } = req.query;

    const where: any = {};
    if (supplierId) where.supplierId = supplierId as string;
    if (active !== undefined) where.active = active === 'true';

    const products = await prisma.product.findMany({
      where,
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
        variations: {
          where: { active: true },
          orderBy: [
            { color: 'asc' },
            { size: 'asc' },
          ],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        supplier: true,
      },
    });

    if (!product) {
      res.status(404).json({ error: 'Produto não encontrado' });
      return;
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar produto' });
  }
};

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, description, sku, price, cost, stock, imageUrl, supplierId } = req.body;

    // Check if SKU already exists
    const existingProduct = await prisma.product.findUnique({ where: { sku } });
    if (existingProduct) {
      res.status(400).json({ error: 'SKU já cadastrado' });
      return;
    }

    const product = await prisma.product.create({
      data: {
        name,
        description,
        sku,
        price,
        cost,
        stock,
        imageUrl,
        supplierId,
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar produto' });
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, sku, price, cost, stock, imageUrl, active, supplierId } = req.body;

    // If SKU is being updated, check if it's unique
    if (sku) {
      const existingProduct = await prisma.product.findFirst({
        where: { sku, NOT: { id } },
      });
      if (existingProduct) {
        res.status(400).json({ error: 'SKU já cadastrado' });
        return;
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        name,
        description,
        sku,
        price,
        cost,
        stock,
        imageUrl,
        active,
        supplierId,
      },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    res.json(product);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar produto' });
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await prisma.product.delete({
      where: { id },
    });

    res.json({ message: 'Produto excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir produto' });
  }
};
