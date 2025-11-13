import { Request, Response } from 'express';
import prisma from '../config/database';

export const getSuppliers = async (req: Request, res: Response): Promise<void> => {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: {
        _count: {
          select: {
            products: true,
            orderItems: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar fornecedores' });
  }
};

export const getSupplierById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        products: true,
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
    });

    if (!supplier) {
      res.status(404).json({ error: 'Fornecedor não encontrado' });
      return;
    }

    res.json(supplier);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar fornecedor' });
  }
};

export const createSupplier = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, phone, whatsapp, address, notes } = req.body;

    const supplier = await prisma.supplier.create({
      data: {
        name,
        email,
        phone,
        whatsapp,
        address,
        notes,
      },
    });

    res.status(201).json(supplier);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar fornecedor' });
  }
};

export const updateSupplier = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, email, phone, whatsapp, address, notes, active } = req.body;

    const supplier = await prisma.supplier.update({
      where: { id },
      data: {
        name,
        email,
        phone,
        whatsapp,
        address,
        notes,
        active,
      },
    });

    res.json(supplier);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar fornecedor' });
  }
};

export const deleteSupplier = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await prisma.supplier.delete({
      where: { id },
    });

    res.json({ message: 'Fornecedor excluído com sucesso' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao excluir fornecedor' });
  }
};
