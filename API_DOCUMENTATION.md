# DSaaS API Documentation

Base URL: `http://localhost:3000/api`

## Autenticação

Todas as rotas protegidas requerem um token JWT no header:

```
Authorization: Bearer <token>
```

### POST /auth/register

Registrar novo usuário.

**Body:**
```json
{
  "name": "João Silva",
  "email": "joao@example.com",
  "password": "senha123"
}
```

**Response (201):**
```json
{
  "user": {
    "id": "uuid",
    "name": "João Silva",
    "email": "joao@example.com",
    "role": "USER",
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "token": "eyJhbGciOiJIUzI1..."
}
```

### POST /auth/login

Fazer login.

**Body:**
```json
{
  "email": "joao@example.com",
  "password": "senha123"
}
```

**Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "name": "João Silva",
    "email": "joao@example.com",
    "role": "USER"
  },
  "token": "eyJhbGciOiJIUzI1..."
}
```

### GET /auth/me

Obter informações do usuário autenticado.

**Headers:** Authorization required

**Response (200):**
```json
{
  "id": "uuid",
  "name": "João Silva",
  "email": "joao@example.com",
  "role": "USER",
  "active": true,
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

---

## Fornecedores (Suppliers)

### GET /suppliers

Listar todos os fornecedores.

**Headers:** Authorization required

**Response (200):**
```json
[
  {
    "id": "uuid",
    "name": "Fornecedor ABC",
    "email": "contato@fornecedor.com",
    "phone": "(11) 98765-4321",
    "whatsapp": "5511987654321",
    "address": "Rua Exemplo, 123",
    "notes": "Observações",
    "active": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "_count": {
      "products": 5,
      "orders": 10
    }
  }
]
```

### GET /suppliers/:id

Obter um fornecedor específico.

**Headers:** Authorization required

**Response (200):**
```json
{
  "id": "uuid",
  "name": "Fornecedor ABC",
  "email": "contato@fornecedor.com",
  "phone": "(11) 98765-4321",
  "whatsapp": "5511987654321",
  "address": "Rua Exemplo, 123",
  "notes": "Observações",
  "active": true,
  "products": [...],
  "_count": {
    "orders": 10
  }
}
```

### POST /suppliers

Criar novo fornecedor.

**Headers:** Authorization required

**Body:**
```json
{
  "name": "Fornecedor ABC",
  "email": "contato@fornecedor.com",
  "phone": "(11) 98765-4321",
  "whatsapp": "5511987654321",
  "address": "Rua Exemplo, 123",
  "notes": "Observações"
}
```

**Response (201):** Objeto do fornecedor criado

### PUT /suppliers/:id

Atualizar fornecedor.

**Headers:** Authorization required

**Body:** Campos a serem atualizados

**Response (200):** Objeto do fornecedor atualizado

### DELETE /suppliers/:id

Excluir fornecedor.

**Headers:** Authorization required

**Response (200):**
```json
{
  "message": "Fornecedor excluído com sucesso"
}
```

---

## Produtos (Products)

### GET /products

Listar produtos.

**Headers:** Authorization required

**Query Parameters:**
- `supplierId` (optional): Filtrar por fornecedor
- `active` (optional): Filtrar por status (true/false)

**Response (200):**
```json
[
  {
    "id": "uuid",
    "name": "Produto Exemplo",
    "description": "Descrição do produto",
    "sku": "PROD-001",
    "price": "99.90",
    "cost": "50.00",
    "stock": 100,
    "imageUrl": "https://...",
    "active": true,
    "supplierId": "uuid",
    "supplier": {
      "id": "uuid",
      "name": "Fornecedor ABC"
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET /products/:id

Obter produto específico.

**Headers:** Authorization required

**Response (200):** Objeto do produto com supplier

### POST /products

Criar novo produto.

**Headers:** Authorization required

**Body:**
```json
{
  "name": "Produto Exemplo",
  "description": "Descrição do produto",
  "sku": "PROD-001",
  "price": 99.90,
  "cost": 50.00,
  "stock": 100,
  "imageUrl": "https://...",
  "supplierId": "uuid"
}
```

**Response (201):** Objeto do produto criado

### PUT /products/:id

Atualizar produto.

**Headers:** Authorization required

**Body:** Campos a serem atualizados

**Response (200):** Objeto do produto atualizado

### DELETE /products/:id

Excluir produto.

**Headers:** Authorization required

**Response (200):**
```json
{
  "message": "Produto excluído com sucesso"
}
```

---

## Pedidos (Orders)

### GET /orders

Listar pedidos.

**Headers:** Authorization required

**Query Parameters:**
- `status` (optional): Filtrar por status
- `supplierId` (optional): Filtrar por fornecedor

**Response (200):**
```json
[
  {
    "id": "uuid",
    "orderNumber": "ORD-000001",
    "status": "PENDING",
    "customerName": "Cliente Exemplo",
    "customerEmail": "cliente@example.com",
    "customerPhone": "(11) 91234-5678",
    "shippingStreet": "Rua Teste, 456",
    "shippingCity": "São Paulo",
    "shippingState": "SP",
    "shippingZip": "01234-567",
    "shippingCountry": "Brasil",
    "subtotal": "199.80",
    "shipping": "15.00",
    "total": "214.80",
    "notes": "Entregar no período da manhã",
    "trackingCode": null,
    "notificationSent": false,
    "notifiedAt": null,
    "items": [
      {
        "id": "uuid",
        "productId": "uuid",
        "product": {
          "id": "uuid",
          "name": "Produto Exemplo",
          "sku": "PROD-001"
        },
        "quantity": 2,
        "price": "99.90"
      }
    ],
    "supplier": {
      "id": "uuid",
      "name": "Fornecedor ABC"
    },
    "user": {
      "id": "uuid",
      "name": "João Silva",
      "email": "joao@example.com"
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

### GET /orders/:id

Obter pedido específico.

**Headers:** Authorization required

**Response (200):** Objeto do pedido completo

### POST /orders

Criar novo pedido.

**Headers:** Authorization required

**Body:**
```json
{
  "supplierId": "uuid",
  "customerName": "Cliente Exemplo",
  "customerEmail": "cliente@example.com",
  "customerPhone": "(11) 91234-5678",
  "shippingStreet": "Rua Teste, 456",
  "shippingCity": "São Paulo",
  "shippingState": "SP",
  "shippingZip": "01234-567",
  "shippingCountry": "Brasil",
  "items": [
    {
      "productId": "uuid",
      "quantity": 2,
      "price": 99.90
    }
  ],
  "shipping": 15.00,
  "notes": "Entregar no período da manhã"
}
```

**Response (201):** Objeto do pedido criado

### PUT /orders/:id

Atualizar pedido.

**Headers:** Authorization required

**Body:**
```json
{
  "status": "PROCESSING",
  "trackingCode": "BR123456789",
  "notes": "Observações atualizadas"
}
```

**Response (200):** Objeto do pedido atualizado

### POST /orders/:id/approve

Aprovar pedido (muda status para APPROVED).

**Headers:** Authorization required

**Response (200):** Objeto do pedido atualizado

### POST /orders/:id/send

Enviar pedido ao fornecedor.

**Headers:** Authorization required

**Body:**
```json
{
  "method": "email" // ou "whatsapp" ou "pdf"
}
```

**Response (200):** Objeto do pedido atualizado (status SENT)

### DELETE /orders/:id

Excluir pedido.

**Headers:** Authorization required

**Response (200):**
```json
{
  "message": "Pedido excluído com sucesso"
}
```

---

## Status de Pedidos

- `PENDING`: Aguardando aprovação
- `APPROVED`: Aprovado, aguardando envio ao fornecedor
- `SENT`: Enviado ao fornecedor
- `PROCESSING`: Fornecedor processando
- `SHIPPED`: Enviado ao cliente
- `DELIVERED`: Entregue
- `CANCELLED`: Cancelado

---

## Códigos de Erro

- `400`: Bad Request - Dados inválidos
- `401`: Unauthorized - Token inválido ou ausente
- `403`: Forbidden - Sem permissão
- `404`: Not Found - Recurso não encontrado
- `500`: Internal Server Error - Erro do servidor

**Formato de erro:**
```json
{
  "error": "Mensagem de erro descritiva"
}
```
