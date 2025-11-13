# DSaaS (Dropshipping as a Service) - MVP Achados da Vivi

## 🎯 Objetivo do MVP

Criar uma plataforma inicial de **dropshipping para o Achados da Vivi**, com foco em um **único fornecedor de sapatos femininos**, permitindo:
- Que clientes escolham produtos, variações (cor/estampa e tamanho) e finalizem pedidos no site;
- Que a operação da Achados da Vivi organize e aprove os pedidos internamente;
- Que o fornecedor receba apenas as informações necessárias para produção e envio (nome, sobrenome, endereço e itens do pedido).

---

## 👤 Perfis e Escopo Inicial

### 1. Cliente Final
- Navega no catálogo público;
- Adiciona produtos ao carrinho e finaliza o pedido com endereço e contato;
- Visualiza status do pedido.

### 2. Operação (Achados da Vivi)
- Revisa e aprova pedidos;
- Organiza pedidos por fornecedor e por cliente;
- Envia pedidos aprovados ao fornecedor;
- Gerencia catálogo, produtos e variações.

### 3. Fornecedor
- Acessa apenas pedidos aprovados referentes a ele;
- Visualiza apenas os campos: nome, sobrenome, endereço de entrega e itens com modelo, cor/estampa, tamanho e quantidade;
- Atualiza status (Processando / Despachado);
- Faz upload de comprovante e insere código de rastreio.

---

## 🔁 Fluxos Principais

### 1. Checkout do Cliente
- Catálogo público → Carrinho → Endereço → Confirmação do pedido;
- Status inicial: **PENDING**;
- Pagamento pode ser manual (ex: PIX) nesta primeira versão.

### 2. Backoffice (Aprovação e Organização)
- Visualiza pedidos pendentes;
- Aprova ou rejeita pedidos;
- Ao aprovar, sistema separa pedidos por fornecedor e cliente;
- Gera lista de picking e pacotes por cliente.

### 3. Portal do Fornecedor
- Lista pedidos por status (APPROVED / PROCESSING / SHIPPED);
- Exibe apenas informações essenciais;
- Permite atualizar status e inserir comprovante/rastreio.

### 4. Notificações
- Ao aprovar: fornecedor é notificado por email/WhatsApp com link e itens do pedido;
- Ao despachar: cliente é notificado com código de rastreio;
- Log de notificações em `AuditLog`.

---

## 🔒 Privacidade e Dados

- Fornecedor visualiza apenas **nome, sobrenome e endereço** do cliente;
- Telefone, e-mail e observações são restritos ao backoffice;
- Auditoria de visualizações no `AuditLog`;
- Conformidade com LGPD (execução de contrato e minimização de dados).

---

## 🧱 Ajustes no Modelo de Dados

### Tabelas Principais

#### `Order`
- Campos principais:
  - `customerFirstName`, `customerLastName`
  - `customerEmail`, `customerPhone`
  - Endereço completo (`street`, `number`, `district`, `city`, `state`, `zip`, `complement`)
  - `paymentMethod`, `paymentStatus`
  - `status` (PENDING → APPROVED → PROCESSING → SHIPPED → DELIVERED)
- Relações: `OrderItem[]`, `Shipment`

#### `OrderItem`
- Campos:
  - `productId`, `variationId`, `supplierId`
  - `name`, `sku`, `colorOrPrint`, `size`, `quantity`, `unitPrice`

#### `Shipment`
- Campos:
  - `carrier`, `trackingCode`, `proofUrl`
  - `shippedAt`, `deliveredAt`

#### `AuditLog`
- Campos:
  - `entity`, `entityId`, `action`, `actorId`, `metadata`

---

## ⚙️ Políticas de Acesso

- Middleware por **role** (ADMIN, SUPPLIER, STORE);
- Fornecedor pode visualizar apenas seus próprios pedidos (`supplierId`);
- Serialização de resposta remove telefone e e-mail do cliente;
- Nenhum dado sensível ou financeiro é exibido ao fornecedor.

---

## 🔗 Endpoints do MVP

### Cliente
- `GET /public/catalog`
- `POST /checkout`
- `GET /orders/:orderId/public-status?hash=...`

### Backoffice
- `GET /admin/orders?status=PENDING`
- `POST /admin/orders/:id/approve`
- `POST /admin/orders/:id/reject`
- `GET /admin/supplier-queue`
- `POST /admin/shipments/:orderId`

### Fornecedor
- `GET /supplier/orders?status=APPROVED|PROCESSING|SHIPPED`
- `POST /supplier/orders/:id/start-processing`
- `POST /supplier/orders/:id/mark-shipped`

---

## 🖥️ Camada de Apresentação

### Site do Cliente
- Catálogo público com filtros (tamanho, cor);
- Página de produto com seleção de variação;
- Checkout simples (endereço e pagamento manual);
- Página pública de acompanhamento de pedido.

### Backoffice
- Fila de pedidos pendentes;
- Cards com fotos e variações;
- Botões de Aprovar/Rejeitar;
- Tela de consolidação por fornecedor e cliente;
- Exportação em CSV/PDF.

### Portal do Fornecedor
- Lista de pedidos por status;
- Visualização mínima de dados;
- Upload de comprovante e campo de rastreio;
- Impressão de lista de picking.

---

## ✉️ Notificações e Templates

- **Ao aprovar pedido:** Envio de email/WhatsApp ao fornecedor com link e itens.
- **Ao despachar pedido:** Envio de email/WhatsApp ao cliente com rastreio.
- Logs de falha e fallback automático via email.

---

## 🧩 Aceites do MVP

- Cliente final consegue realizar pedidos com variações (cor/tamanho);
- Backoffice aprova e encaminha pedidos ao fornecedor;
- Fornecedor vê apenas dados essenciais e atualiza status;
- Cliente é notificado sobre envio;
- Dados sensíveis permanecem restritos ao backoffice.

---

## 🧠 Prisma (modelo resumido)

```ts
model Order {
  id                 String   @id @default(cuid())
  status             OrderStatus @default(PENDING)
  customerFirstName  String
  customerLastName   String
  customerEmail      String
  customerPhone      String
  shippingStreet     String
  shippingNumber     String?
  shippingDistrict   String?
  shippingCity       String
  shippingState      String
  shippingZip        String
  shippingComplement String?
  paymentMethod      String?
  paymentStatus      String?
  items              OrderItem[]
  shipment           Shipment?
  createdAt          DateTime @default(now())
  updatedAt          DateTime @updatedAt
}

model OrderItem {
  id           String   @id @default(cuid())
  orderId      String
  order        Order    @relation(fields: [orderId], references: [id])
  productId    String
  variationId  String?
  supplierId   String
  name         String
  sku          String
  colorOrPrint String?
  size         String?
  quantity     Int
  unitPrice    Decimal
}

model Shipment {
  id           String   @id @default(cuid())
  orderId      String   @unique
  order        Order    @relation(fields: [orderId], references: [id])
  carrier      String?
  trackingCode String?
  proofUrl     String?
  shippedAt    DateTime?
  deliveredAt  DateTime?
}

enum OrderStatus {
  PENDING
  APPROVED
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELED
}
```

---

## 🔐 Segurança e Performance

- Serialização customizada para cada role;
- Rate limit nas rotas públicas;
- Cache de catálogo com Redis;
- Uploads armazenados em S3/Supabase Storage;
- Auditoria de ações (visualizações, status, downloads).

---

## 🗓️ Próximos Passos Práticos

1. Configurar catálogo inicial de sapatos e importar CSV com variações e imagens.
2. Implementar checkout com endereço e pagamento manual.
3. Entregar portal do fornecedor com serializer mínimo e upload de comprovante.
4. Ativar notificações automáticas de aprovação e envio.
5. Criar página pública de acompanhamento de pedido.

---

**MVP pronto = fluxo completo entre cliente → backoffice → fornecedor, com segurança e simplicidade.**

