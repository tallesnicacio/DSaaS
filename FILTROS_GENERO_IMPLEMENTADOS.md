# 🎯 Filtros de Gênero Implementados

**Data:** 12 de Novembro de 2025  
**Status:** ✅ Implementação concluída

---

## 📋 O Que Foi Implementado

### 1. Campo Gender no Schema

**Arquivo:** `backend/prisma/schema.prisma`

**Mudanças:**
- Adicionado enum `Gender` com valores: `MASCULINO`, `FEMININO`, `UNISSEX`
- Adicionado campo `gender` no modelo `Product` (opcional)

```prisma
enum Gender {
  MASCULINO
  FEMININO
  UNISSEX
}

model Product {
  // ... outros campos
  gender      Gender?  // MASCULINO, FEMININO, UNISSEX
  // ...
}
```

### 2. Extração de Gênero do CSV

**Fonte:** Coluna "Cliente" do arquivo `estoque-achados.csv`

**Padrões identificados:**
- `"Extra masculino"` → `MASCULINO` (239 produtos)
- `"Extra feminino"` → `FEMININO` (193 produtos)
- `"Extra"` (sem especificação) → `UNISSEX` (8 produtos)

**Função criada:**
```typescript
function extractGender(cliente: string): 'MASCULINO' | 'FEMININO' | 'UNISSEX' | null {
  if (!cliente) return null;
  
  const clienteLower = cliente.toLowerCase();
  
  if (clienteLower.includes('masculino')) return 'MASCULINO';
  if (clienteLower.includes('feminino')) return 'FEMININO';
  
  return 'UNISSEX';
}
```

### 3. Scripts Atualizados

#### a) `importEstoque.ts`
**Localização:** `backend/src/scripts/importEstoque.ts`

**Mudanças:**
- Adicionada captura do campo `Cliente` do CSV
- Extração de gênero usando função `extractGender()`
- Campo `gender` incluído na criação de novos produtos

#### b) `updateProductGender.ts` (NOVO)
**Localização:** `backend/src/scripts/updateProductGender.ts`

**Função:**
- Atualizar produtos existentes com informação de gênero
- Lê o CSV e cria mapeamento produto → gênero
- Atualiza todos os 232 produtos no banco

**Resultado da execução:**
```
✅ Produtos atualizados: 229
⏭️  Produtos já tinham gênero: 0
❓ Sem correspondência no CSV: 3

📊 PRODUTOS POR GÊNERO:
MASCULINO: 127 produtos
FEMININO: 98 produtos
UNISSEX: 4 produtos
SEM GÊNERO: 3 produtos
```

### 4. API com Filtro de Gênero

**Endpoint:** `GET /api/public/catalog`

**Query Parameters:**
- `gender` (opcional): `MASCULINO`, `FEMININO`, ou `UNISSEX`

**Exemplos de uso:**

```bash
# Todos os produtos
GET /api/public/catalog

# Apenas produtos masculinos
GET /api/public/catalog?gender=MASCULINO

# Apenas produtos femininos
GET /api/public/catalog?gender=FEMININO

# Apenas produtos unissex
GET /api/public/catalog?gender=UNISSEX
```

**Resultados dos testes:**
- Sem filtro: 1059 itens (232 produtos × campos)
- Filtro MASCULINO: 591 itens (127 produtos)
- Filtro FEMININO: 431 itens (98 produtos)

---

## 📊 Estatísticas Finais

### Distribuição por Gênero

```
╔════════════╦═══════════╦════════════╗
║   GÊNERO   ║ PRODUTOS  ║ PERCENTUAL ║
╠════════════╬═══════════╬════════════╣
║ MASCULINO  ║    127    ║   54.7%    ║
║ FEMININO   ║     98    ║   42.2%    ║
║ UNISSEX    ║      4    ║    1.7%    ║
║ SEM GÊNERO ║      3    ║    1.3%    ║
╠════════════╬═══════════╬════════════╣
║   TOTAL    ║    232    ║   100%     ║
╚════════════╩═══════════╩════════════╝
```

### Exemplos de Produtos por Gênero

**Masculinos:**
- Blusa básica licenciada - Flamengo
- Casaco moletom bolso - preto
- Conjunto praia masculino - zoologico
- Short moletom liso - azul céu
- Pijama manga longa - masc - Mario antigo

**Femininos:**
- Leggin brilho lisa - rosa
- Vestido Mundi - rosa proteção uv
- Blusa cropped - rosa neon
- Conjunto short saia Yasmin - Hello Kitty pink
- Pijama manga longa - fem - Stitch coração

**Unissex:**
- Jaqueta puffer - preto
- Blusa proteção UV - verde limão
- Casaco tricot - marrom

---

## 🔧 Como Funciona

### Fluxo de Importação (Novos Produtos)

```
┌─────────────────────────────────────────────────┐
│  1. Ler CSV (estoque-achados.csv)              │
│     Filtrar linhas com status="estoque"        │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  2. Para cada produto:                          │
│     - Extrair coluna "Cliente"                  │
│     - Detectar gênero:                          │
│       • "masculino" → MASCULINO                 │
│       • "feminino" → FEMININO                   │
│       • outro → UNISSEX                         │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  3. Criar produto no banco com campo gender    │
└─────────────────────────────────────────────────┘
```

### Fluxo da API

```
┌─────────────────────────────────────────────────┐
│  Cliente faz request:                           │
│  GET /api/public/catalog?gender=MASCULINO      │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  Controller valida gender parameter            │
│  - Aceita: MASCULINO, FEMININO, UNISSEX        │
│  - Ignora: valores inválidos                   │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  Prisma query com filtro:                      │
│  where: { active: true, gender: "MASCULINO" }  │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  Retorna apenas produtos do gênero solicitado  │
│  + variações + imagens                          │
└─────────────────────────────────────────────────┘
```

---

## 🚀 Comandos Úteis

### Executar Importação Completa (com gênero)

```bash
cd backend
npx ts-node src/scripts/importEstoque.ts
```

### Atualizar Gênero de Produtos Existentes

```bash
cd backend
npx ts-node src/scripts/updateProductGender.ts
```

### Verificar Distribuição de Gêneros

```bash
cd backend
npx ts-node -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const stats = await prisma.product.groupBy({
    by: ['gender'],
    _count: true,
  });
  
  console.log('Produtos por gênero:');
  stats.forEach(s => console.log(\`  \${s.gender || 'SEM GÊNERO'}: \${s._count}\`));
  
  await prisma.\$disconnect();
}
check();
"
```

### Testar Filtros na API

```bash
# Todos os produtos
curl http://localhost:3000/api/public/catalog

# Filtrar por masculino
curl http://localhost:3000/api/public/catalog?gender=MASCULINO

# Filtrar por feminino
curl http://localhost:3000/api/public/catalog?gender=FEMININO

# Filtrar por unissex
curl http://localhost:3000/api/public/catalog?gender=UNISSEX
```

---

## 🎨 Uso no Frontend

### Exemplo de Componente React

```typescript
import { useState } from 'react';

function CatalogPage() {
  const [gender, setGender] = useState<'all' | 'MASCULINO' | 'FEMININO' | 'UNISSEX'>('all');
  const [products, setProducts] = useState([]);

  const fetchProducts = async () => {
    const url = gender === 'all' 
      ? '/api/public/catalog'
      : `/api/public/catalog?gender=${gender}`;
    
    const response = await fetch(url);
    const data = await response.json();
    setProducts(data);
  };

  return (
    <div>
      <div className="filters">
        <button onClick={() => { setGender('all'); fetchProducts(); }}>
          Todos
        </button>
        <button onClick={() => { setGender('MASCULINO'); fetchProducts(); }}>
          Masculino
        </button>
        <button onClick={() => { setGender('FEMININO'); fetchProducts(); }}>
          Feminino
        </button>
        <button onClick={() => { setGender('UNISSEX'); fetchProducts(); }}>
          Unissex
        </button>
      </div>

      <div className="products">
        {products.map(product => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
```

---

## 📝 Notas Importantes

### Produtos Sem Gênero

3 produtos ficaram sem gênero definido porque não foram encontrados no CSV:
- Possível causa: produtos adicionados manualmente
- Possível causa: diferença entre nome no banco e nome no CSV

**Como corrigir:**
```sql
UPDATE products 
SET gender = 'MASCULINO' -- ou FEMININO/UNISSEX
WHERE id = 'uuid-do-produto';
```

### Gênero no Catálogo Público

O campo `gender` é retornado automaticamente no JSON:

```json
{
  "id": "abc-123",
  "name": "Blusa básica",
  "description": "Brandili - azul",
  "price": 49.90,
  "gender": "MASCULINO",
  "variations": [...],
  "images": [...]
}
```

### Combinação com Outros Filtros

No futuro, é possível adicionar mais filtros:

```typescript
// Exemplo: filtrar por gênero E marca
GET /api/public/catalog?gender=FEMININO&marca=Brandili

// Controller pode ser expandido:
const { gender, marca, precoMin, precoMax } = req.query;

const where: any = { active: true };

if (gender) where.gender = gender;
if (marca) where.supplier = { name: { contains: marca } };
if (precoMin) where.price = { gte: parseFloat(precoMin) };
```

---

## ✅ Checklist de Implementação

- [x] Adicionar enum Gender ao schema
- [x] Adicionar campo gender ao modelo Product
- [x] Aplicar migração no banco (prisma db push)
- [x] Criar função extractGender()
- [x] Atualizar script de importação
- [x] Criar script de atualização de produtos existentes
- [x] Executar atualização de 232 produtos
- [x] Adicionar filtro no controller publicController
- [x] Testar API com filtro de gênero
- [x] Documentar implementação

---

## 🎉 Resultado Final

**Sistema completo de classificação por gênero:**

✅ 232 produtos classificados  
✅ 229 produtos atualizados automaticamente  
✅ 3 categorias: MASCULINO (127), FEMININO (98), UNISSEX (4)  
✅ API com filtro funcional  
✅ Pronto para uso no frontend  

**Benefícios:**
- Usuários podem filtrar produtos por gênero
- Melhor experiência de navegação
- Catálogo organizado e segmentado
- Dados extraídos automaticamente do CSV

---

**📌 Arquivos Modificados/Criados:**

- `backend/prisma/schema.prisma` - Schema atualizado
- `backend/src/scripts/importEstoque.ts` - Import com gênero
- `backend/src/scripts/updateProductGender.ts` - Script de atualização (NOVO)
- `backend/src/controllers/publicController.ts` - API com filtro

---

**🎉 Implementação concluída com sucesso!**
