# DSaaS - Dropshipping as a Service

Plataforma SaaS para gerenciamento completo de operações de dropshipping sem dependência de grandes players de e-commerce.

## Recursos Principais

- **Gestão de Pedidos**: Sistema completo com aprovação e acompanhamento de status
- **Integração com Fornecedores**: Notificações automáticas via WhatsApp, Email e PDF
- **Catálogo de Produtos**: Gerenciamento de produtos, preços e variações
- **Multi-Fornecedores**: Suporte para múltiplos fornecedores
- **API Pública**: Webhooks e API REST para integração com canais externos

## Stack Tecnológica

### Backend
- Node.js + Express + TypeScript
- PostgreSQL + Prisma ORM
- Redis (cache e filas)
- JWT Authentication

### Frontend
- React + Vite + TypeScript
- TailwindCSS + shadcn/ui
- React Query

### Integrações
- WhatsApp Business API
- Nodemailer (Email)
- Puppeteer (PDF)

## Estrutura do Projeto

```
DSaaS/
├── backend/          # API Node.js
├── frontend/         # React SPA
├── docker/           # Configurações Docker
└── docs/            # Documentação
```

## Começando

### Pré-requisitos
- Node.js 18+
- Docker e Docker Compose
- npm ou yarn

### Instalação

1. Clone o repositório
```bash
git clone <repo-url>
cd DSaaS
```

2. Inicie os serviços com Docker
```bash
docker-compose up -d
```

3. Instale as dependências do backend
```bash
cd backend
npm install
```

4. Configure as variáveis de ambiente
```bash
cp .env.example .env
# Edite o .env com suas configurações
```

5. Execute as migrations do banco
```bash
npx prisma migrate dev
```

6. Inicie o backend
```bash
npm run dev
```

7. Instale as dependências do frontend
```bash
cd ../frontend
npm install
```

8. Inicie o frontend
```bash
npm run dev
```

## Licença

MIT
