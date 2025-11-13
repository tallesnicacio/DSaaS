# 📸 Sistema Inteligente de Gerenciamento de Imagens

## 🎯 Objetivo

Criar uma correspondência clara entre as 156 imagens disponíveis e os 232 produtos cadastrados no banco de dados, permitindo renomeação e associação automática.

---

## 📊 Situação Atual

### Imagens Disponíveis
- **Total:** 156 imagens
- **Formatos:** JPG, JPEG, PNG
- **Padrões identificados:** 50 grupos diferentes
  - Códigos Brandili (ex: 55252_1623_0001.jpg, 41879_0217_0002.jpg)
  - Imagens genéricas (ex: 103.png, 104.png)
  - UUIDs (ex: 47ad76f0-8c72-4ae3-97f5-897d4f5b2ac1.jpg)

### Produtos no Banco
- **Total:** 232 produtos
- **Fornecedor:** Achados da Vivi
- **Marcas principais:**
  - Brandili (63 produtos)
  - Umdois (23 produtos)
  - LB Pijamas (19 produtos)
  - Glebri (18 produtos)
  - Fantasia (16 produtos)
  - E outras 10+ marcas

---

## 🔧 Sistema Criado

### 1. Script de Análise (`smartImageRename.ts`)

**Localização:** `backend/src/scripts/smartImageRename.ts`

**Função:**
- Analisa todas as imagens no diretório `backend/uploads/`
- Organiza imagens por padrão de nome
- Lista todos os produtos por marca
- Gera arquivos de referência para mapeamento manual

**Como executar:**
```bash
cd backend
npx ts-node src/scripts/smartImageRename.ts
```

**Arquivos gerados:**

#### a) `image-product-mapping.csv`
Arquivo CSV com estrutura:
```csv
IMAGEM,PRODUTO_ID,NOME_PRODUTO,MARCA,COR,ACAO
103.png,,,,,MANUAL
55252_1623_0001.jpg,,,,,MANUAL
```

**Colunas:**
- `IMAGEM`: Nome do arquivo de imagem
- `PRODUTO_ID`: **(PREENCHER)** UUID do produto
- `NOME_PRODUTO`: Nome do produto (referência)
- `MARCA`: Marca do produto (referência)
- `COR`: Cor/variação (referência)
- `ACAO`: MANUAL (requer preenchimento)

#### b) `products-reference.json`
Lista completa de todos os 232 produtos com:
```json
{
  "id": "uuid-do-produto",
  "sku": "BRA-BLUS-ROS-123",
  "name": "Blusa básica",
  "marca": "Brandili",
  "cor": "rosa",
  "fullDescription": "Brandili - rosa"
}
```

---

### 2. Script de Aplicação (`applyImageMapping.ts`)

**Localização:** `backend/src/scripts/applyImageMapping.ts`

**Função:**
- Lê o arquivo `image-product-mapping.csv` preenchido
- Renomeia os arquivos de imagem para formato padronizado
- Associa as imagens aos produtos no banco de dados
- Define a primeira imagem como imagem principal

**Formato de renomeação:**
```
ORIGINAL: 55252_1623_0001.jpg
NOVO:     2eb4c675_rosa_001.jpg
          └─┬───┘  └┬─┘ └┬┘
            │       │    └─ Sequência (001, 002, 003...)
            │       └────── Cor do produto (normalizada)
            └───────────── Primeiros 8 caracteres do ID do produto
```

**Como executar:**
```bash
cd backend
npx ts-node src/scripts/applyImageMapping.ts
```

---

## 📝 Passo a Passo para Usar

### Passo 1: Gerar Arquivos de Referência

```bash
cd backend
npx ts-node src/scripts/smartImageRename.ts
```

**Resultado:**
- ✅ `image-product-mapping.csv` criado
- ✅ `products-reference.json` criado

### Passo 2: Preencher o Mapeamento

**Opção A - Manualmente:**

1. Abrir `backend/image-product-mapping.csv` no Excel/LibreOffice
2. Para cada imagem, identificar o produto correspondente
3. Copiar o `id` do produto de `products-reference.json`
4. Colar na coluna `PRODUTO_ID`
5. Salvar o arquivo

**Exemplo:**
```csv
IMAGEM,PRODUTO_ID,NOME_PRODUTO,MARCA,COR,ACAO
55252_1623_0001.jpg,2eb4c675-cd31-4fb0-bcbb-d394e94be1b2,"Leggin estampada","Brandili","rosa com coração",MANUAL
```

**Opção B - Via Prisma Studio:**

1. Executar:
   ```bash
   cd backend
   npx prisma studio
   ```

2. Navegar no browser para ver todos os produtos

3. Identificar produtos e copiar IDs

4. Preencher o CSV

### Passo 3: Aplicar o Mapeamento

```bash
cd backend
npx ts-node src/scripts/applyImageMapping.ts
```

**O script irá:**
1. ✅ Renomear arquivos de imagem
2. ✅ Criar registros na tabela `ProductImage`
3. ✅ Definir imagem principal em `Product.imageUrl`
4. ✅ Manter ordem de galeria

**Exemplo de saída:**
```
✅ 55252_1623_0001.jpg → 2eb4c675_rosa-com-coracao_001.jpg
✅ 55252_1623_0002.jpg → 2eb4c675_rosa-com-coracao_002.jpg

📊 RESUMO:
✅ Arquivos renomeados: 45
🖼️  Imagens associadas: 45
❌ Erros: 0

📊 ESTATÍSTICAS FINAIS:
📦 Produtos com imagem principal: 45 / 232
🎨 Produtos com galeria: 45 / 232
🖼️  Total de imagens na galeria: 45
```

---

## 🎨 Resultado Final

### Benefícios do Sistema

1. **Nomes Padronizados:**
   - Fácil identificar a qual produto cada imagem pertence
   - Formato: `{produto-id}_{cor}_{seq}.jpg`

2. **Associação Automática:**
   - Imagens vinculadas corretamente aos produtos
   - Galeria ordenada (001, 002, 003...)
   - Imagem principal definida

3. **Rastreabilidade:**
   - Histórico de renomeação no CSV
   - Possível reverter ou ajustar

4. **Escalabilidade:**
   - Adicionar novas imagens: basta atualizar o CSV
   - Re-executar o script quantas vezes necessário

### Estrutura Final

```
backend/uploads/
├── 2eb4c675_rosa-com-coracao_001.jpg  ← Produto A - Imagem 1
├── 2eb4c675_rosa-com-coracao_002.jpg  ← Produto A - Imagem 2
├── 1b75ae1b_azul-marinho_001.jpg      ← Produto B - Imagem 1
├── 3c86df92_verde-limao_001.jpg       ← Produto C - Imagem 1
└── ...
```

**Banco de Dados:**
```
Product
  └─ images: [
       { imageUrl: "/uploads/2eb4c675_rosa-com-coracao_001.jpg", order: 0 },
       { imageUrl: "/uploads/2eb4c675_rosa-com-coracao_002.jpg", order: 1 }
     ]
```

---

## 💡 Dicas

### Identificar Produtos por Código Brandili

Muitas imagens têm códigos como `55252`, `41879`, etc. Para encontrar produtos correspondentes:

1. Abrir `backend/products-reference.json`
2. Procurar por produtos da marca "Brandili"
3. Verificar se o SKU ou descrição menciona o código
4. Caso não encontre, escolher produto similar da mesma marca

### Lidar com Imagens sem Correspondência

Se uma imagem não corresponde a nenhum produto:

1. **Ignorar:** Deixar linha em branco no CSV (não será processada)
2. **Associar genérico:** Escolher um produto próximo (mesma categoria)
3. **Criar produto:** Adicionar produto via Prisma Studio primeiro

### Verificar Resultado

Após aplicar o mapeamento:

```bash
cd backend
npx ts-node -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const stats = await prisma.product.aggregate({
    where: { imageUrl: { not: null } },
    _count: true
  });
  console.log('Produtos com imagem:', stats._count);
  await prisma.\$disconnect();
}
check();
"
```

---

## 🔄 Fluxo Completo

```
┌─────────────────────────────────────────────────────────────┐
│  1. Executar smartImageRename.ts                            │
│     → Gera image-product-mapping.csv                        │
│     → Gera products-reference.json                          │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│  2. Preencher PRODUTO_ID no CSV                             │
│     → Usar products-reference.json como referência          │
│     → Ou consultar via Prisma Studio                        │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│  3. Executar applyImageMapping.ts                           │
│     → Renomeia arquivos                                     │
│     → Cria registros ProductImage                           │
│     → Define imageUrl principal                             │
└─────────────────┬───────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────┐
│  ✅ Imagens organizadas e associadas aos produtos           │
└─────────────────────────────────────────────────────────────┘
```

---

## 📞 Próximos Passos

1. ✅ Sistema de análise criado
2. ✅ Scripts de renomeação criados
3. ⏳ **AGUARDANDO:** Preenchimento do mapeamento
4. ⏳ Aplicação do mapeamento
5. ⏳ Verificação dos resultados

**Para continuar:** Preencha o arquivo `backend/image-product-mapping.csv` com os IDs dos produtos correspondentes.

---

**📌 Arquivos Importantes:**

- `backend/src/scripts/smartImageRename.ts` - Gerador de mapeamento
- `backend/src/scripts/applyImageMapping.ts` - Aplicador de mapeamento
- `backend/image-product-mapping.csv` - **PREENCHER ESTE ARQUIVO**
- `backend/products-reference.json` - Referência de produtos
- `backend/uploads/` - Diretório de imagens

---

**🎉 Sistema pronto para uso!**
