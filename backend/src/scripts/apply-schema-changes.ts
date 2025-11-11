import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔧 Aplicando alterações no schema...\n');

  try {
    // 1. Add columns to users table
    console.log('📝 Adicionando colunas na tabela users...');
    await prisma.$executeRawUnsafe(`
      ALTER TABLE users
      ADD COLUMN IF NOT EXISTS "supplierId" TEXT,
      ADD COLUMN IF NOT EXISTS "storeName" TEXT,
      ADD COLUMN IF NOT EXISTS "phone" TEXT,
      ADD COLUMN IF NOT EXISTS "whatsapp" TEXT,
      ADD COLUMN IF NOT EXISTS "document" TEXT,
      ADD COLUMN IF NOT EXISTS "address" TEXT,
      ADD COLUMN IF NOT EXISTS "city" TEXT,
      ADD COLUMN IF NOT EXISTS "state" TEXT,
      ADD COLUMN IF NOT EXISTS "zipCode" TEXT;
    `);

    // 2. Update Role enum
    console.log('📝 Atualizando enum Role...');
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'SUPPLIER';
        ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'STORE';
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // 3. Add hasVariations column to products
    console.log('📝 Adicionando coluna hasVariations em products...');
    await prisma.$executeRawUnsafe(`
      ALTER TABLE products
      ADD COLUMN IF NOT EXISTS "hasVariations" BOOLEAN DEFAULT false;
    `);

    // 4. Add variation columns to order_items
    console.log('📝 Adicionando colunas de variação em order_items...');
    await prisma.$executeRawUnsafe(`
      ALTER TABLE order_items
      ADD COLUMN IF NOT EXISTS "variationId" TEXT,
      ADD COLUMN IF NOT EXISTS "color" TEXT,
      ADD COLUMN IF NOT EXISTS "size" TEXT;
    `);

    // 5. Create product_variations table
    console.log('📝 Criando tabela product_variations...');
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS product_variations (
        id TEXT PRIMARY KEY,
        "productId" TEXT NOT NULL,
        color TEXT,
        size TEXT,
        sku TEXT UNIQUE NOT NULL,
        stock INTEGER DEFAULT 0,
        "imageUrl" TEXT,
        active BOOLEAN DEFAULT true,
        "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT product_variations_productId_fkey FOREIGN KEY ("productId") REFERENCES products(id) ON DELETE CASCADE,
        CONSTRAINT product_variations_productId_color_size_key UNIQUE ("productId", color, size)
      );
    `);

    // 6. Add foreign keys
    console.log('📝 Adicionando foreign keys...');
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        ALTER TABLE users
        ADD CONSTRAINT users_supplierId_fkey FOREIGN KEY ("supplierId") REFERENCES suppliers(id);
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        ALTER TABLE order_items
        ADD CONSTRAINT order_items_variationId_fkey FOREIGN KEY ("variationId") REFERENCES product_variations(id);
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // 7. Add unique constraint on users.supplierId
    console.log('📝 Adicionando constraint unique em users.supplierId...');
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        ALTER TABLE users
        ADD CONSTRAINT users_supplierId_key UNIQUE ("supplierId");
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    console.log('\n✅ Todas as alterações foram aplicadas com sucesso!');
  } catch (error: any) {
    console.error('❌ Erro ao aplicar alterações:', error.message);
    throw error;
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
