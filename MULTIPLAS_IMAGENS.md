# 📸 Sistema de Múltiplas Imagens para Produtos

## Visão Geral

O sistema agora suporta múltiplas imagens por produto, permitindo criar uma galeria de fotos para cada item do catálogo.

## Estrutura do Banco de Dados

### Tabela `product_images`

```sql
CREATE TABLE product_images (
  id         UUID PRIMARY KEY,
  productId  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  imageUrl   STRING NOT NULL,
  order      INTEGER DEFAULT 0,  -- Ordem de exibição
  createdAt  TIMESTAMP DEFAULT NOW()
);
```

### Campo `imageUrl` em Products

- Mantido para compatibilidade
- Usado como imagem principal/fallback
- Se não houver imagens na galeria, usa este campo

## Como Usar

### 1. Adicionar Imagens via API

```typescript
// Adicionar imagem a um produto
POST /api/admin/products/:productId/images
Content-Type: application/json

{
  "imageUrl": "https://example.com/image.jpg",
  "order": 0  // Opcional, default 0
}
```

### 2. Listar Imagens de um Produto

```typescript
// Buscar produto com imagens
GET /api/public/catalog/:productId

// Resposta inclui:
{
  "id": "...",
  "name": "Produto",
  "imageUrl": "imagem-principal.jpg",  // Imagem principal (fallback)
  "images": [                           // Galeria de imagens
    {
      "id": "...",
      "imageUrl": "imagem1.jpg",
      "order": 0
    },
    {
      "id": "...",
      "imageUrl": "imagem2.jpg",
      "order": 1
    }
  ]
}
```

### 3. Atualizar Ordem das Imagens

```typescript
// Atualizar ordem
PATCH /api/admin/products/:productId/images/:imageId
Content-Type: application/json

{
  "order": 2
}
```

### 4. Remover Imagem

```typescript
// Remover imagem
DELETE /api/admin/products/:productId/images/:imageId
```

## Comportamento no Frontend

### Catálogo Público

- Exibe a primeira imagem da galeria (ou `imageUrl` se não houver galeria)
- Ao clicar no produto, mostra carrossel com todas as imagens
- Navegação entre imagens com setas ou miniaturas

### Área Administrativa

- Upload de múltiplas imagens
- Reordenar imagens por drag-and-drop
- Definir imagem principal
- Preview antes de salvar

## Prioridade de Exibição

1. **Primeira imagem da galeria** (`images[0]`)
2. **Campo imageUrl** (se galeria vazia)
3. **Placeholder** (se ambos vazios)

## Upload de Imagens

### Opções de Upload

1. **URL direta**: Fornecer URL de imagem hospedada
2. **Upload local**: Enviar arquivo (implementar endpoint multipart/form-data)
3. **Serviço externo**: Usar Cloudinary, AWS S3, etc.

### Exemplo de Upload Local

```typescript
// Backend endpoint
POST /api/admin/products/:productId/images/upload
Content-Type: multipart/form-data

// Usando multer ou similar
app.post('/api/admin/products/:id/images/upload', upload.single('image'), async (req, res) => {
  const imageUrl = `/uploads/${req.file.filename}`;

  const image = await prisma.productImage.create({
    data: {
      productId: req.params.id,
      imageUrl,
      order: await getNextOrder(req.params.id)
    }
  });

  res.json(image);
});
```

## Migração de Dados Existentes

Para produtos com `imageUrl` já preenchido:

```typescript
// Script de migração
async function migrateImagesToGallery() {
  const products = await prisma.product.findMany({
    where: {
      imageUrl: { not: null },
      images: { none: {} }  // Sem imagens na galeria
    }
  });

  for (const product of products) {
    await prisma.productImage.create({
      data: {
        productId: product.id,
        imageUrl: product.imageUrl!,
        order: 0
      }
    });
  }
}
```

## Validações Recomendadas

1. **Formato**: Apenas JPG, PNG, WebP
2. **Tamanho**: Máximo 5MB por imagem
3. **Limite**: Máximo 5-10 imagens por produto
4. **Dimensões**: Mínimo 800x800px recomendado

## Otimizações

1. **Lazy loading**: Carregar imagens sob demanda
2. **Thumbnails**: Gerar versões reduzidas
3. **CDN**: Usar CDN para servir imagens
4. **WebP**: Converter para formato moderno
5. **Responsive**: Servir tamanhos diferentes por dispositivo

## Exemplos de Uso

### Produto com Múltiplas Fotos

```typescript
const product = {
  name: "Camiseta Estampada",
  imageUrl: "frente.jpg",  // Imagem principal
  images: [
    { imageUrl: "frente.jpg", order: 0 },
    { imageUrl: "costas.jpg", order: 1 },
    { imageUrl: "detalhe1.jpg", order: 2 },
    { imageUrl: "detalhe2.jpg", order: 3 }
  ]
};
```

### Componente React com Galeria

```tsx
function ProductGallery({ images }) {
  const [current, setCurrent] = useState(0);

  return (
    <div>
      <img src={images[current].imageUrl} />

      <div className="thumbnails">
        {images.map((img, i) => (
          <img
            key={img.id}
            src={img.imageUrl}
            onClick={() => setCurrent(i)}
            className={i === current ? 'active' : ''}
          />
        ))}
      </div>
    </div>
  );
}
```

## Próximos Passos

1. ✅ Schema criado
2. ⏳ Atualizar controllers para incluir `images`
3. ⏳ Criar endpoints de gerenciamento
4. ⏳ Implementar upload de arquivos
5. ⏳ Criar componente de galeria no frontend
6. ⏳ Adicionar drag-and-drop para reordenar

---

**Status**: Schema criado e pronto para uso. Controllers e frontend precisam ser atualizados.
