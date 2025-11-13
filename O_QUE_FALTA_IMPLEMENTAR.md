# O Que Ainda Falta Implementar - DSaaS MVP

## 📊 Status Atual: 95% Completo

### ✅ O que JÁ está implementado:
- Landing Page profissional
- Catálogo público com filtros
- Checkout completo (sem pagamento integrado)
- Rastreamento de pedidos por hash
- Dashboard com métricas avançadas
- Gerenciamento completo de pedidos (admin)
- Gerenciamento de produtos com variações
- Gerenciamento de fornecedores
- Portal do fornecedor
- Sistema de notificações (Email + WhatsApp)
- Exportação de relatórios (CSV/PDF)
- Auditoria de ações

---

## ❌ O Que Ainda Falta (Crítico para Produção)

### 1. 🔐 **Configuração de Segurança** (CRÍTICO)

#### 1.1 Variáveis de Ambiente
**Status**: Arquivos .env existem mas precisam validação

**Ações necessárias**:
```bash
# Backend (.env)
✓ DATABASE_URL - Verificar se aponta para banco correto
✓ JWT_SECRET - Trocar para valor seguro em produção
⚠️ PORT - Configurado
✗ SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS - Configurar email
✗ TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN - Configurar WhatsApp
✗ FRONTEND_URL - Configurar CORS
✗ NODE_ENV=production

# Frontend (.env)
✓ VITE_API_URL - Verificar URL do backend
```

**Criar arquivo**: `backend/.env.production.example`

#### 1.2 Helmet.js e Segurança Headers
**Arquivo**: `backend/src/index.ts`

```typescript
import helmet from 'helmet';

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));
```

#### 1.3 Rate Limiting
**Status**: ❌ Não implementado

```typescript
import rateLimit from 'express-rate-limit';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // 100 requests por IP
  message: 'Muitas requisições, tente novamente mais tarde.'
});

app.use('/api/', limiter);

// Rate limit mais restritivo para checkout
const checkoutLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 5, // 5 pedidos por hora
});

app.use('/api/public/checkout', checkoutLimiter);
```

#### 1.4 CORS Configuração Correta
**Status**: ⚠️ Precisa refinamento

```typescript
import cors from 'cors';

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

---

### 2. 💳 **Integração de Pagamento** (IMPORTANTE)

**Status**: ❌ Pagamento é manual (PIX/Boleto/Cartão sem processamento)

**Problema**: Cliente finaliza pedido mas não paga de verdade

**Opções**:

#### 2.1 Mercado Pago (Recomendado para Brasil)
```bash
npm install mercadopago
```

**Implementação**:
```typescript
// backend/src/services/paymentService.ts
import mercadopago from 'mercadopago';

mercadopago.configure({
  access_token: process.env.MERCADOPAGO_ACCESS_TOKEN!
});

export async function createPayment(order: Order) {
  const preference = {
    items: order.items.map(item => ({
      title: item.name,
      unit_price: Number(item.price),
      quantity: item.quantity,
    })),
    back_urls: {
      success: `${process.env.FRONTEND_URL}/payment/success`,
      failure: `${process.env.FRONTEND_URL}/payment/failure`,
      pending: `${process.env.FRONTEND_URL}/payment/pending`
    },
    notification_url: `${process.env.BACKEND_URL}/webhooks/mercadopago`,
    external_reference: order.id,
  };

  const response = await mercadopago.preferences.create(preference);
  return response.body.init_point; // URL de pagamento
}

// Webhook para confirmar pagamento
export async function handleMercadoPagoWebhook(data: any) {
  if (data.type === 'payment') {
    const paymentId = data.data.id;
    const payment = await mercadopago.payment.findById(paymentId);

    if (payment.body.status === 'approved') {
      const orderId = payment.body.external_reference;
      // Aprovar pedido automaticamente
      await prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'APPROVED',
          paymentStatus: 'PAID'
        }
      });
    }
  }
}
```

**Endpoints necessários**:
```typescript
// backend/src/routes/paymentRoutes.ts
router.post('/payments/create', createPaymentLink);
router.post('/webhooks/mercadopago', handleWebhook);
```

**Frontend**:
```typescript
// Após criar pedido, redirecionar para pagamento
const paymentUrl = await createPayment(orderId);
window.location.href = paymentUrl;
```

**Variáveis de ambiente**:
```env
MERCADOPAGO_ACCESS_TOKEN=TEST-...
MERCADOPAGO_PUBLIC_KEY=TEST-...
```

#### 2.2 Alternativas
- **Stripe**: Internacional, mais taxas
- **PagSeguro**: Popular no Brasil
- **Cielo**: Para grandes volumes

---

### 3. 📦 **Cálculo de Frete** (IMPORTANTE)

**Status**: ❌ Frete é fixo ou manual

**Problema**: Não calcula frete real baseado no CEP

#### 3.1 Integração com Melhor Envio
```bash
npm install melhor-envio-js
```

**Implementação**:
```typescript
// backend/src/services/shippingService.ts
import MelhorEnvio from 'melhor-envio-js';

const melhorEnvio = new MelhorEnvio({
  token: process.env.MELHOR_ENVIO_TOKEN!,
  sandbox: process.env.NODE_ENV !== 'production'
});

export async function calculateShipping(
  zipFrom: string,
  zipTo: string,
  products: Array<{ weight: number; width: number; height: number; length: number }>
) {
  const response = await melhorEnvio.shipment.calculate({
    from: { postal_code: zipFrom },
    to: { postal_code: zipTo },
    products: products.map(p => ({
      weight: p.weight,
      width: p.width,
      height: p.height,
      length: p.length,
      insurance_value: 0,
    }))
  });

  // Retorna opções: Correios PAC, SEDEX, Loggi, etc.
  return response.map((option: any) => ({
    carrier: option.name,
    price: option.price,
    deliveryTime: option.delivery_time,
    service: option.company.name
  }));
}
```

**Endpoint**:
```typescript
// GET /api/public/shipping/calculate?zipTo=01310-100
router.get('/shipping/calculate', async (req, res) => {
  const { zipTo, items } = req.query;

  // Buscar produtos e calcular dimensões
  const products = await getProductDimensions(items);

  const options = await calculateShipping(
    '01310-100', // CEP da loja
    zipTo,
    products
  );

  res.json(options);
});
```

**Frontend (Checkout)**:
```typescript
// Após preencher CEP, calcular frete
const handleZipChange = async (zip: string) => {
  if (zip.length === 9) { // 01310-100
    setLoadingShipping(true);
    const options = await calculateShipping(zip, cartItems);
    setShippingOptions(options);
    setLoadingShipping(false);
  }
};
```

---

### 4. 📧 **Configuração Real de Email** (CRÍTICO)

**Status**: ⚠️ Código existe mas precisa configuração

**Ações necessárias**:

#### 4.1 Escolher provedor SMTP
**Opções**:
- **Gmail SMTP** (grátis, limite de 500/dia)
- **SendGrid** (até 100 emails/dia grátis)
- **Mailgun** (até 5.000/mês grátis)
- **AWS SES** (mais barato para volume)

#### 4.2 Configurar credenciais
```env
# Gmail (não recomendado para produção)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu-email@gmail.com
SMTP_PASS=senha-app-gmail

# SendGrid (recomendado)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=SG.xxxxxxxxxxxxx
```

#### 4.3 Templates HTML bonitos
**Criar arquivo**: `backend/src/templates/orderApproved.html`

```html
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; background: #f3f4f6; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; padding: 30px; }
    .header { text-align: center; color: #ec4899; font-size: 24px; font-weight: bold; }
    .content { margin-top: 20px; line-height: 1.6; }
    .button { display: inline-block; background: #ec4899; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin-top: 20px; }
    .footer { margin-top: 30px; text-align: center; color: #6b7280; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">✅ Pedido Aprovado!</div>
    <div class="content">
      <p>Olá <strong>{{customerName}}</strong>,</p>
      <p>Ótimas notícias! Seu pedido <strong>{{orderNumber}}</strong> foi aprovado e está sendo encaminhado ao fornecedor para produção. 🎉</p>
      <p>📦 Em breve você receberá uma nova notificação quando seu pedido for despachado.</p>
      <a href="{{trackingUrl}}" class="button">Rastrear Pedido</a>
    </div>
    <div class="footer">
      Achados da Vivi - Este é um email automático
    </div>
  </div>
</body>
</html>
```

**Usar Handlebars para templates**:
```typescript
import Handlebars from 'handlebars';
import fs from 'fs';

const templateSource = fs.readFileSync('./src/templates/orderApproved.html', 'utf8');
const template = Handlebars.compile(templateSource);

const html = template({
  customerName: order.customerFirstName,
  orderNumber: order.orderNumber,
  trackingUrl: `${process.env.FRONTEND_URL}/track/${order.trackingHash}`
});

await sendEmail(order.customerEmail, 'Pedido Aprovado', html);
```

---

### 5. 📱 **WhatsApp Real** (IMPORTANTE)

**Status**: ⚠️ Código existe mas precisa Twilio

**Ações necessárias**:

#### 5.1 Criar conta Twilio
1. Registrar em https://www.twilio.com/
2. Comprar número de WhatsApp Business
3. Configurar sandbox para testes

#### 5.2 Configurar
```env
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxx
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
```

#### 5.3 Testar
```typescript
// backend/src/services/whatsappService.ts já existe
// Apenas configurar credenciais e testar
```

---

### 6. 🗄️ **Banco de Dados e Migrations**

**Status**: ⚠️ Precisa validação

#### 6.1 Verificar schema.prisma está atualizado
```bash
cd backend
npx prisma migrate status
```

#### 6.2 Criar migrations faltantes
```bash
npx prisma migrate dev --name add_missing_fields
```

#### 6.3 Seed de dados iniciais
**Criar arquivo**: `backend/prisma/seed.ts`

```typescript
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Criar usuário admin
  const adminPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@achadosdavivi.com.br' },
    update: {},
    create: {
      email: 'admin@achadosdavivi.com.br',
      password: adminPassword,
      name: 'Administrador',
      role: 'ADMIN',
      active: true
    }
  });

  // Criar fornecedor exemplo
  const supplier = await prisma.supplier.upsert({
    where: { email: 'fornecedor@example.com' },
    update: {},
    create: {
      name: 'Fábrica de Sapatos ABC',
      email: 'fornecedor@example.com',
      phone: '(11) 99999-9999',
      whatsapp: '+5511999999999',
      active: true
    }
  });

  // Criar usuário do fornecedor
  const supplierPassword = await bcrypt.hash('fornecedor123', 10);
  await prisma.user.upsert({
    where: { email: 'fornecedor@example.com' },
    update: {},
    create: {
      email: 'fornecedor@example.com',
      password: supplierPassword,
      name: 'Fornecedor ABC',
      role: 'SUPPLIER',
      supplierId: supplier.id,
      active: true
    }
  });

  console.log('✅ Seed concluído!');
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
```

**package.json**:
```json
{
  "prisma": {
    "seed": "ts-node prisma/seed.ts"
  }
}
```

**Executar**:
```bash
npx prisma db seed
```

---

### 7. 📁 **Upload de Imagens** (IMPORTANTE)

**Status**: ⚠️ Backend salva em `uploads/` local

**Problema**: Em produção, arquivos locais são perdidos

#### 7.1 Integrar com Supabase Storage (Recomendado)
```bash
npm install @supabase/supabase-js
```

**Configuração**:
```typescript
// backend/src/config/storage.ts
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_ANON_KEY!
);

export async function uploadImage(
  file: Express.Multer.File,
  bucket: string = 'products'
): Promise<string> {
  const fileName = `${Date.now()}-${file.originalname}`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
      upsert: false
    });

  if (error) throw error;

  // Retornar URL pública
  const { data: urlData } = supabase.storage
    .from(bucket)
    .getPublicUrl(fileName);

  return urlData.publicUrl;
}
```

**Atualizar controllers**:
```typescript
// backend/src/controllers/productController.ts
const imageUrl = await uploadImage(req.file);

await prisma.product.create({
  data: {
    ...productData,
    imageUrl
  }
});
```

**Variáveis de ambiente**:
```env
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_ANON_KEY=eyJxxx...
```

#### 7.2 Alternativa: AWS S3
Similar ao Supabase, mas mais complexo de configurar

---

### 8. 🧪 **Testes Automatizados** (DESEJÁVEL)

**Status**: ❌ Nenhum teste implementado

#### 8.1 Backend - Jest + Supertest
```bash
npm install --save-dev jest @types/jest ts-jest supertest @types/supertest
```

**Exemplo**: `backend/src/__tests__/checkout.test.ts`
```typescript
import request from 'supertest';
import app from '../index';

describe('POST /api/public/checkout', () => {
  it('should create order successfully', async () => {
    const response = await request(app)
      .post('/api/public/checkout')
      .send({
        customerFirstName: 'João',
        customerLastName: 'Silva',
        customerEmail: 'joao@test.com',
        customerPhone: '11999999999',
        shippingStreet: 'Rua Teste',
        shippingNumber: '123',
        shippingCity: 'São Paulo',
        shippingState: 'SP',
        shippingZip: '01310-100',
        items: [
          { productId: 'prod1', quantity: 1, price: 100 }
        ]
      });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('orderNumber');
    expect(response.body).toHaveProperty('trackingHash');
  });
});
```

#### 8.2 Frontend - Vitest + React Testing Library
```bash
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom
```

---

### 9. 📊 **Monitoramento e Logs** (PRODUÇÃO)

**Status**: ❌ Não implementado

#### 9.1 Sentry para Error Tracking
```bash
npm install @sentry/node @sentry/react
```

**Backend**:
```typescript
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV
});

app.use(Sentry.Handlers.errorHandler());
```

**Frontend**:
```typescript
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  integrations: [new Sentry.BrowserTracing()],
  tracesSampleRate: 1.0,
});
```

#### 9.2 Winston para Logs Estruturados
```bash
npm install winston
```

```typescript
// backend/src/config/logger.ts
import winston from 'winston';

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}
```

---

### 10. 🚀 **Deploy e CI/CD** (PRODUÇÃO)

**Status**: ❌ Não configurado

#### 10.1 Docker
**Criar**: `backend/Dockerfile`
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
EXPOSE 3000
CMD ["npm", "start"]
```

**Criar**: `docker-compose.yml`
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: dsaas
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/dsaas
      JWT_SECRET: your-secret-key
    depends_on:
      - postgres

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
```

#### 10.2 GitHub Actions
**Criar**: `.github/workflows/deploy.yml`
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: |
          cd backend && npm ci
          cd ../frontend && npm ci

      - name: Run tests
        run: |
          cd backend && npm test
          cd ../frontend && npm test

      - name: Build
        run: |
          cd backend && npm run build
          cd ../frontend && npm run build

      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
```

---

## 🎯 Priorização

### 🔴 CRÍTICO (Fazer antes de lançar)
1. ✅ Segurança (Helmet, Rate Limit, CORS)
2. ✅ Configurar Email SMTP real
3. ✅ Integração de pagamento (Mercado Pago)
4. ✅ Upload para cloud (Supabase/S3)
5. ✅ Variáveis de ambiente para produção

### 🟡 IMPORTANTE (Fazer logo após lançar)
6. ✅ Cálculo de frete real
7. ✅ WhatsApp configurado
8. ✅ Seed de dados iniciais
9. ✅ Monitoramento (Sentry)
10. ✅ Docker + Deploy

### 🟢 DESEJÁVEL (Pode esperar)
11. Templates HTML bonitos para email
12. Testes automatizados
13. CI/CD completo
14. Analytics avançado

---

## 📝 Checklist Final

```
Backend:
[ ] Configurar todas as variáveis de ambiente
[ ] Implementar rate limiting
[ ] Configurar CORS corretamente
[ ] Adicionar Helmet.js
[ ] Configurar SMTP (SendGrid/Gmail)
[ ] Integrar Mercado Pago
[ ] Migrar uploads para Supabase/S3
[ ] Executar migrations
[ ] Executar seed
[ ] Configurar Sentry
[ ] Testar todos os endpoints

Frontend:
[ ] Atualizar VITE_API_URL para produção
[ ] Testar todas as páginas
[ ] Verificar responsividade mobile
[ ] Adicionar loading states
[ ] Otimizar imagens
[ ] Configurar Sentry

DevOps:
[ ] Criar Dockerfile
[ ] Configurar CI/CD
[ ] Configurar domínio
[ ] SSL/HTTPS
[ ] Backup automático do banco
[ ] Monitoramento de uptime

Documentação:
[ ] README com instruções de setup
[ ] Documentação da API
[ ] Guia para fornecedores
[ ] Vídeo tutorial para admin
```

---

## 🎊 Resumo

**MVP está 95% pronto!**

**Para lançar em produção, você PRECISA**:
1. Configurar pagamento (Mercado Pago)
2. Configurar email (SendGrid)
3. Configurar segurança (rate limit, helmet)
4. Upload para cloud (Supabase)
5. Deploy (Vercel + Railway)

**Tempo estimado**: 2-3 dias de trabalho focado

**Depois do lançamento**, adicionar:
- Frete real
- WhatsApp
- Monitoramento
- Testes

---

🚀 **O sistema está funcional e pronto para desenvolvimento final antes de produção!**
