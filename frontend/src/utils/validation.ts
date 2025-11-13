import { z } from 'zod';

// Product validation schema
export const productSchema = z.object({
  name: z.string()
    .min(3, 'Nome deve ter no mínimo 3 caracteres')
    .max(100, 'Nome deve ter no máximo 100 caracteres'),
  description: z.string().optional(),
  sku: z.string()
    .min(2, 'SKU deve ter no mínimo 2 caracteres')
    .max(50, 'SKU deve ter no máximo 50 caracteres')
    .regex(/^[A-Z0-9-]+$/, 'SKU deve conter apenas letras maiúsculas, números e hífens'),
  price: z.number()
    .min(0.01, 'Preço deve ser maior que zero')
    .max(999999.99, 'Preço máximo é R$ 999.999,99'),
  cost: z.number()
    .min(0, 'Custo não pode ser negativo')
    .max(999999.99, 'Custo máximo é R$ 999.999,99')
    .optional()
    .nullable(),
  stock: z.number()
    .int('Estoque deve ser um número inteiro')
    .min(0, 'Estoque não pode ser negativo')
    .max(999999, 'Estoque máximo é 999.999'),
  supplierId: z.string().min(1, 'Selecione um fornecedor'),
  imageUrl: z.string().optional().nullable(),
  active: z.boolean().optional(),
}).refine((data) => {
  // Validate that price is greater than cost if cost is provided
  if (data.cost && data.price <= data.cost) {
    return false;
  }
  return true;
}, {
  message: 'Preço deve ser maior que o custo',
  path: ['price'],
});

// Supplier validation schema
export const supplierSchema = z.object({
  name: z.string()
    .min(3, 'Nome deve ter no mínimo 3 caracteres')
    .max(100, 'Nome deve ter no máximo 100 caracteres'),
  email: z.string()
    .email('Email inválido')
    .optional()
    .or(z.literal('')),
  phone: z.string()
    .min(10, 'Telefone deve ter no mínimo 10 dígitos')
    .max(15, 'Telefone deve ter no máximo 15 dígitos')
    .regex(/^[\d\s\-\(\)\+]+$/, 'Telefone deve conter apenas números e símbolos válidos')
    .optional()
    .or(z.literal('')),
  address: z.string().optional(),
  active: z.boolean().optional(),
});

// Order validation schema
export const orderItemSchema = z.object({
  productId: z.string().min(1, 'Selecione um produto'),
  quantity: z.number()
    .int('Quantidade deve ser um número inteiro')
    .min(1, 'Quantidade mínima é 1')
    .max(999999, 'Quantidade máxima é 999.999'),
  price: z.number()
    .min(0.01, 'Preço deve ser maior que zero')
    .max(999999.99, 'Preço máximo é R$ 999.999,99'),
});

export const orderSchema = z.object({
  supplierId: z.string().min(1, 'Selecione um fornecedor'),
  customerName: z.string()
    .min(3, 'Nome do cliente deve ter no mínimo 3 caracteres')
    .max(100, 'Nome do cliente deve ter no máximo 100 caracteres'),
  customerEmail: z.string()
    .email('Email inválido')
    .optional()
    .or(z.literal('')),
  customerPhone: z.string()
    .min(10, 'Telefone deve ter no mínimo 10 dígitos')
    .max(15, 'Telefone deve ter no máximo 15 dígitos')
    .regex(/^[\d\s\-\(\)\+]+$/, 'Telefone deve conter apenas números e símbolos válidos')
    .optional()
    .or(z.literal('')),
  shippingStreet: z.string()
    .min(5, 'Endereço deve ter no mínimo 5 caracteres')
    .max(200, 'Endereço deve ter no máximo 200 caracteres'),
  shippingCity: z.string()
    .min(2, 'Cidade deve ter no mínimo 2 caracteres')
    .max(100, 'Cidade deve ter no máximo 100 caracteres'),
  shippingState: z.string()
    .length(2, 'Estado deve ter 2 caracteres')
    .regex(/^[A-Z]{2}$/, 'Estado deve conter apenas 2 letras maiúsculas'),
  shippingZip: z.string()
    .min(8, 'CEP deve ter no mínimo 8 dígitos')
    .max(10, 'CEP deve ter no máximo 10 caracteres')
    .regex(/^[\d\-]+$/, 'CEP deve conter apenas números e hífen'),
  shippingCountry: z.string().optional(),
  items: z.array(orderItemSchema)
    .min(1, 'Adicione pelo menos um item ao pedido'),
  shipping: z.number()
    .min(0, 'Frete não pode ser negativo')
    .max(9999.99, 'Frete máximo é R$ 9.999,99'),
  notes: z.string().max(500, 'Observações devem ter no máximo 500 caracteres').optional(),
});

// Validation helper function
export function validateData<T>(schema: z.ZodSchema<T>, data: any): {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
} {
  try {
    const validatedData = schema.parse(data);
    return { success: true, data: validatedData };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.issues.forEach((err: z.ZodIssue) => {
        const path = err.path.join('.');
        errors[path] = err.message;
      });
      return { success: false, errors };
    }
    return { success: false, errors: { general: 'Erro de validação desconhecido' } };
  }
}

// Format validation errors for display
export function getFieldError(errors: Record<string, string> | undefined, field: string): string | undefined {
  return errors?.[field];
}
