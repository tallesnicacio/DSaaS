# DSaaS - Dropshipping as a Service

> Plataforma SaaS completa para gerenciamento de dropshipping sem dependência de grandes players de e-commerce.

![Status](https://img.shields.io/badge/status-MVP-green)
![License](https://img.shields.io/badge/license-MIT-blue)

## 🎯 O que é o DSaaS?

DSaaS permite que você gerencie todo o processo de dropshipping de forma independente:
- Receba pedidos de qualquer canal (site próprio, WhatsApp, redes sociais)
- Gerencie fornecedores e produtos
- Aprove pedidos manualmente (fluxo semi-automático)
- Notifique fornecedores automaticamente via Email, WhatsApp ou PDF
- Acompanhe status de entrega

## ✨ Recursos Principais

- 📦 **Gestão de Pedidos**: Workflow completo (PENDING → APPROVED → SENT → DELIVERED)
- 🏪 **Multi-Fornecedores**: Cadastre e gerencie múltiplos fornecedores
- 📱 **Integrações**: Email, WhatsApp e geração de PDF automática
- 📊 **Dashboard**: Visualize estatísticas e pedidos recentes
- 🔐 **Autenticação**: Sistema de login seguro com JWT
- 🎨 **Interface Moderna**: React + TailwindCSS

## 🚀 Início Rápido

### Opção 1: Script Automático

```bash
./start.sh
```

Depois execute em terminais separados:
```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

### Opção 2: Passo a Passo Manual

Consulte o [QUICKSTART.md](QUICKSTART.md) para instruções detalhadas.

## 📚 Documentação

- **[QUICKSTART.md](QUICKSTART.md)** - Guia de instalação passo a passo
- **[API_DOCUMENTATION.md](API_DOCUMENTATION.md)** - Documentação completa da API
- **[PROJECT_SUMMARY.md](PROJECT_SUMMARY.md)** - Resumo do projeto e tecnologias
- **[ROADMAP.md](ROADMAP.md)** - Funcionalidades futuras

## 🛠️ Stack Tecnológica

### Backend
- Node.js + Express + TypeScript
- PostgreSQL + Prisma ORM
- Redis (cache)
- JWT Authentication
- Nodemailer (Email)
- WhatsApp Web.js
- Puppeteer (PDF)

### Frontend
- React 18 + Vite
- TypeScript
- TailwindCSS
- React Query
- React Router
- Axios

### DevOps
- Docker & Docker Compose
- Git

## 📦 Estrutura do Projeto

```
DSaaS/
├── backend/              # API REST
│   ├── src/
│   │   ├── controllers/  # Lógica de negócio
│   │   ├── routes/       # Rotas da API
│   │   ├── services/     # Integrações
│   │   └── prisma/       # Schema do banco
│   └── package.json
├── frontend/             # Interface React
│   ├── src/
│   │   ├── pages/        # Páginas
│   │   ├── components/   # Componentes
│   │   └── contexts/     # Estado global
│   └── package.json
├── docker-compose.yml    # PostgreSQL + Redis
└── start.sh              # Script de inicialização
```

## 🎬 Como Usar

1. **Cadastre Fornecedores** com contatos (Email, WhatsApp)
2. **Adicione Produtos** vinculados aos fornecedores
3. **Crie Pedidos** com informações do cliente
4. **Aprove Pedidos** para iniciar o processo
5. **Envie ao Fornecedor** via Email, WhatsApp ou PDF

## 🔌 Endpoints da API

```
POST   /api/auth/register        # Criar conta
POST   /api/auth/login           # Login
GET    /api/suppliers            # Listar fornecedores
POST   /api/suppliers            # Criar fornecedor
GET    /api/products             # Listar produtos
POST   /api/products             # Criar produto
GET    /api/orders               # Listar pedidos
POST   /api/orders               # Criar pedido
POST   /api/orders/:id/approve   # Aprovar pedido
POST   /api/orders/:id/send      # Enviar ao fornecedor
```

Ver documentação completa em [API_DOCUMENTATION.md](API_DOCUMENTATION.md)

## 🌐 Acessos

- **Frontend**: http://localhost:5173
- **Backend**: http://localhost:3000
- **API Docs**: http://localhost:3000/api

## 🔧 Variáveis de Ambiente

### Backend (.env)
```env
DATABASE_URL=postgresql://dsaas:dsaas_password@localhost:5432/dsaas_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=seu-secret-aqui
SMTP_HOST=smtp.gmail.com
SMTP_USER=seu-email@gmail.com
SMTP_PASS=sua-senha-de-app
```

### Frontend (.env)
```env
VITE_API_URL=http://localhost:3000/api
```

## 🧪 Desenvolvimento

```bash
# Backend (com hot reload)
cd backend
npm run dev

# Frontend (com hot reload)
cd frontend
npm run dev

# Prisma Studio (visualizar banco)
cd backend
npx prisma studio
```

## 📈 Roadmap

- [x] MVP com autenticação e CRUDs
- [x] Integrações (Email, WhatsApp, PDF)
- [x] Dashboard básico
- [ ] CRUDs completos no frontend
- [ ] Upload de imagens
- [ ] Relatórios e analytics
- [ ] API pública com webhooks
- [ ] Sistema de rastreamento

Ver roadmap completo em [ROADMAP.md](ROADMAP.md)

## 🤝 Contribuindo

Contribuições são bem-vindas! Por favor:

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 🙋‍♂️ Suporte

- Consulte a [documentação](QUICKSTART.md)
- Abra uma [issue](https://github.com/seu-usuario/dsaas/issues)
- Entre em contato via email

---

**Desenvolvido com ❤️ usando Node.js, React e TypeScript**
