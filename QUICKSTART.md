# Guia de Início Rápido - DSaaS

Este guia irá ajudá-lo a configurar e executar a plataforma DSaaS localmente.

## Pré-requisitos

- Node.js 18 ou superior
- Docker e Docker Compose
- npm ou yarn

## Passo a Passo

### 1. Iniciar Serviços (PostgreSQL e Redis)

```bash
docker-compose up -d
```

Isso iniciará o PostgreSQL na porta 5432 e o Redis na porta 6379.

### 2. Configurar Backend

```bash
cd backend
npm install
```

Criar arquivo `.env`:

```bash
cp .env.example .env
```

Edite o arquivo `.env` com suas configurações. Para desenvolvimento local, as configurações padrão funcionarão.

### 3. Executar Migrations do Banco

```bash
cd backend
npx prisma generate
npx prisma migrate dev --name init
```

Isso criará as tabelas no banco de dados.

### 4. (Opcional) Seed do Banco de Dados

Você pode criar um usuário administrador inicial:

```bash
npx prisma studio
```

Ou criar via API depois que o servidor estiver rodando.

### 5. Iniciar Backend

```bash
cd backend
npm run dev
```

O backend estará rodando em `http://localhost:3000`

### 6. Configurar Frontend

Em um novo terminal:

```bash
cd frontend
npm install
```

Criar arquivo `.env`:

```bash
cp .env.example .env
```

### 7. Iniciar Frontend

```bash
cd frontend
npm run dev
```

O frontend estará rodando em `http://localhost:5173`

## Acessando a Aplicação

1. Abra seu navegador em `http://localhost:5173`
2. Clique em "Registre-se" para criar uma nova conta
3. Faça login com suas credenciais

## Estrutura de Pastas

```
DSaaS/
├── backend/          # API Node.js + Express
│   ├── prisma/       # Schema e migrations
│   └── src/          # Código fonte
│       ├── config/   # Configurações (DB, Redis)
│       ├── controllers/  # Controllers
│       ├── middleware/   # Middleware (auth, etc)
│       ├── routes/   # Rotas da API
│       ├── services/ # Serviços (email, whatsapp, pdf)
│       └── utils/    # Utilitários
├── frontend/         # React + Vite
│   └── src/
│       ├── api/      # Cliente API
│       ├── components/  # Componentes React
│       ├── contexts/ # Context API
│       ├── pages/    # Páginas
│       └── types/    # TypeScript types
└── docker-compose.yml  # Serviços Docker
```

## Endpoints da API

### Autenticação
- `POST /api/auth/register` - Criar conta
- `POST /api/auth/login` - Fazer login
- `GET /api/auth/me` - Obter usuário atual

### Fornecedores
- `GET /api/suppliers` - Listar fornecedores
- `POST /api/suppliers` - Criar fornecedor
- `GET /api/suppliers/:id` - Obter fornecedor
- `PUT /api/suppliers/:id` - Atualizar fornecedor
- `DELETE /api/suppliers/:id` - Excluir fornecedor

### Produtos
- `GET /api/products` - Listar produtos
- `POST /api/products` - Criar produto
- `GET /api/products/:id` - Obter produto
- `PUT /api/products/:id` - Atualizar produto
- `DELETE /api/products/:id` - Excluir produto

### Pedidos
- `GET /api/orders` - Listar pedidos
- `POST /api/orders` - Criar pedido
- `GET /api/orders/:id` - Obter pedido
- `PUT /api/orders/:id` - Atualizar pedido
- `POST /api/orders/:id/approve` - Aprovar pedido
- `POST /api/orders/:id/send` - Enviar ao fornecedor
- `DELETE /api/orders/:id` - Excluir pedido

## Fluxo de Trabalho

1. **Cadastrar Fornecedores**: Adicione fornecedores com contatos (email, WhatsApp)
2. **Cadastrar Produtos**: Adicione produtos e vincule aos fornecedores
3. **Criar Pedidos**: Crie pedidos com informações do cliente e endereço
4. **Aprovar Pedidos**: Revise e aprove pedidos pendentes
5. **Enviar ao Fornecedor**: Notifique o fornecedor via email, WhatsApp ou PDF

## Configuração de Integrações

### Email (SMTP)

Edite o `.env` do backend:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu-email@gmail.com
SMTP_PASS=sua-senha-de-app
```

Para Gmail, você precisará criar uma "Senha de App" nas configurações de segurança.

### WhatsApp

Para ativar o WhatsApp, defina no `.env`:

```env
ENABLE_WHATSAPP=true
WHATSAPP_SESSION_NAME=dsaas-session
```

Na primeira execução, um QR Code será exibido no console. Escaneie com seu WhatsApp.

## Solução de Problemas

### Erro de conexão com banco de dados
- Certifique-se de que o Docker está rodando
- Verifique se a porta 5432 está disponível
- Execute `docker-compose up -d` novamente

### Erro "Module not found"
- Execute `npm install` no diretório correto
- Limpe o cache: `rm -rf node_modules package-lock.json && npm install`

### Erro de autenticação
- Limpe o localStorage do navegador
- Certifique-se de que o JWT_SECRET está definido no `.env`

## Desenvolvimento

### Backend
- `npm run dev` - Modo desenvolvimento com hot reload
- `npm run build` - Build para produção
- `npx prisma studio` - Interface visual do banco de dados
- `npx prisma migrate dev` - Criar nova migration

### Frontend
- `npm run dev` - Modo desenvolvimento
- `npm run build` - Build para produção
- `npm run preview` - Preview da build de produção

## Próximos Passos

1. Personalize o tema e branding
2. Adicione mais funcionalidades (relatórios, analytics)
3. Configure deploy em produção
4. Adicione testes automatizados
5. Configure CI/CD

## Suporte

Para dúvidas ou problemas, consulte a documentação ou abra uma issue no repositório.
