import { Request, Response } from 'express';
import prisma from '../config/database';

// Get all variations for a product
export const getProductVariations = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;

    const variations = await prisma.productVariation.findMany({
      where: { productId },
      orderBy: [
        { color: 'asc' },
        { size: 'asc' }
      ],
    });

    res.json(variations);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar variações do produto' });
  }
};

// Get a single variation
export const getVariationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const variation = await prisma.productVariation.findUnique({
      where: { id },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true,
          },
        },
      },
    });

    if (!variation) {
      res.status(404).json({ error: 'Variação não encontrada' });
      return;
    }

    res.json(variation);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar variação' });
  }
};

// Create a new variation
export const createVariation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    const { color, size, sku, stock, imageUrl } = req.body;

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      res.status(404).json({ error: 'Produto não encontrado' });
      return;
    }

    // Check if SKU already exists
    const existingSku = await prisma.productVariation.findUnique({
      where: { sku },
    });

    if (existingSku) {
      res.status(400).json({ error: 'SKU já existe' });
      return;
    }

    // Check if variation already exists for this product
    if (color || size) {
      const existingVariation = await prisma.productVariation.findFirst({
        where: {
          productId,
          color: color || null,
          size: size || null,
        },
      });

      if (existingVariation) {
        res.status(400).json({ error: 'Variação já existe para este produto' });
        return;
      }
    }

    // Create variation
    const variation = await prisma.productVariation.create({
      data: {
        productId,
        color: color || null,
        size: size || null,
        sku,
        stock: stock || 0,
        imageUrl: imageUrl || null,
      },
    });

    // Update product to indicate it has variations
    await prisma.product.update({
      where: { id: productId },
      data: { hasVariations: true },
    });

    res.status(201).json(variation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar variação' });
  }
};

// Update a variation
export const updateVariation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { color, size, sku, stock, imageUrl, active } = req.body;

    // Check if variation exists
    const existingVariation = await prisma.productVariation.findUnique({
      where: { id },
    });

    if (!existingVariation) {
      res.status(404).json({ error: 'Variação não encontrada' });
      return;
    }

    // Check if new SKU already exists (if changing)
    if (sku && sku !== existingVariation.sku) {
      const existingSku = await prisma.productVariation.findUnique({
        where: { sku },
      });

      if (existingSku) {
        res.status(400).json({ error: 'SKU já existe' });
        return;
      }
    }

    // Update variation
    const variation = await prisma.productVariation.update({
      where: { id },
      data: {
        color: color !== undefined ? color : existingVariation.color,
        size: size !== undefined ? size : existingVariation.size,
        sku: sku || existingVariation.sku,
        stock: stock !== undefined ? stock : existingVariation.stock,
        imageUrl: imageUrl !== undefined ? imageUrl : existingVariation.imageUrl,
        active: active !== undefined ? active : existingVariation.active,
      },
    });

    res.json(variation);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao atualizar variação' });
  }
};

// Delete a variation
export const deleteVariation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const variation = await prisma.productVariation.findUnique({
      where: { id },
    });

    if (!variation) {
      res.status(404).json({ error: 'Variação não encontrada' });
      return;
    }

    await prisma.productVariation.delete({
      where: { id },
    });

    // Check if product still has variations
    const remainingVariations = await prisma.productVariation.count({
      where: { productId: variation.productId },
    });

    // If no more variations, update product
    if (remainingVariations === 0) {
      await prisma.product.update({
        where: { id: variation.productId },
        data: { hasVariations: false },
      });
    }

    res.json({ message: 'Variação excluída com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir variação' });
  }
};

// Bulk create variations
export const bulkCreateVariations = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;
    const { variations } = req.body; // Array of variation objects

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      res.status(404).json({ error: 'Produto não encontrado' });
      return;
    }

    if (!Array.isArray(variations) || variations.length === 0) {
      res.status(400).json({ error: 'Variações devem ser um array não vazio' });
      return;
    }

    // Validate all SKUs are unique
    const skus = variations.map(v => v.sku);
    const uniqueSkus = new Set(skus);
    if (skus.length !== uniqueSkus.size) {
      res.status(400).json({ error: 'SKUs duplicados nas variações' });
      return;
    }

    // Check if any SKU already exists in database
    const existingSkus = await prisma.productVariation.findMany({
      where: { sku: { in: skus } },
      select: { sku: true },
    });

    if (existingSkus.length > 0) {
      res.status(400).json({
        error: 'Alguns SKUs já existem',
        existingSkus: existingSkus.map(s => s.sku),
      });
      return;
    }

    // Create all variations
    const createdVariations = await prisma.productVariation.createMany({
      data: variations.map((v: any) => ({
        productId,
        color: v.color || null,
        size: v.size || null,
        sku: v.sku,
        stock: v.stock || 0,
        imageUrl: v.imageUrl || null,
      })),
    });

    // Update product to indicate it has variations
    await prisma.product.update({
      where: { id: productId },
      data: { hasVariations: true },
    });

    res.status(201).json({
      message: `${createdVariations.count} variações criadas com sucesso`,
      count: createdVariations.count,
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: 'Erro ao criar variações em lote' });
  }
};
