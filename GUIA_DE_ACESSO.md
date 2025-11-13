# 🔐 Guia de Acesso - DSaaS Platform

## 📍 URLs da Plataforma

### 🌐 Frontend (Cliente)
```
URL Base: http://localhost:5173
```

---

## 🎯 Áreas Públicas (Sem Login)

### 1. 🏠 Landing Page
```
URL: http://localhost:5173/
Descrição: Página inicial com hero, features, depoimentos
```

### 2. 🛍️ Catálogo de Produtos
```
URL: http://localhost:5173/catalog
Descrição: Todos os produtos disponíveis
Funcionalidades:
  - Filtrar por cor e tamanho
  - Buscar produtos
  - Adicionar ao carrinho
  - Ver variações
```

### 3. 🛒 Checkout
```
URL: http://localhost:5173/checkout
Descrição: Finalizar compra sem criar conta
Etapas:
  1. Revisar carrinho
  2. Preencher dados do cliente
  3. Confirmar pedido
```

### 4. 📦 Rastrear Pedido
```
URL: http://localhost:5173/track/:hash
Exemplo: http://localhost:5173/track/abc123def456

Descrição: Acompanhar status do pedido
Como acessar:
  - Após finalizar pedido, copie o código de rastreamento
  - Ou use o link enviado por email
```

---

## 🔐 Área Administrativa (Requer Login)

### Como Acessar:

**1. Ir para página de login:**
```
URL: http://localhost:5173/login
```

**2. Fazer login com credenciais de ADMIN:**
```
Email: admin@achadosdavivi.com.br
Senha: admin123

OU (se já criou um usuário admin)
Email: [seu email]
Senha: [sua senha]
```

---

## 📊 Páginas da Área Administrativa

### 1. 📈 Dashboard
```
URL: http://localhost:5173/dashboard

Funcionalidades:
  ✓ Métricas gerais (pedidos, receita, ticket médio, conversão)
  ✓ Filtros de período (7d, 30d, 90d, tudo)
  ✓ Gráficos:
    - Receita mensal (últimos 6 meses)
    - Pedidos por status (pizza)
    - Produtos mais vendidos (barras)
    - Vendas por fornecedor (barras)
  ✓ Tabela de pedidos recentes
```

### 2. 📦 Gerenciar Pedidos
```
URL: http://localhost:5173/orders

Funcionalidades:
  ✓ Listar todos os pedidos
  ✓ Filtrar por status
  ✓ Buscar por número
  ✓ Aprovar/Rejeitar pedidos
  ✓ Ver detalhes completos
  ✓ Adicionar informações de envio
  ✓ Exportar relatórios:
    - PDF de pedidos
    - CSV de pedidos
    - Picking List para fornecedores
```

### 3. 🏷️ Gerenciar Produtos
```
URL: http://localhost:5173/products

Funcionalidades:
  ✓ Criar novos produtos
  ✓ Editar produtos existentes
  ✓ Adicionar variações (cor/tamanho)
  ✓ Upload de imagens
  ✓ Controle de estoque
  ✓ Ativar/desativar produtos
  ✓ Vincular a fornecedor
```

### 4. 🏭 Gerenciar Fornecedores
```
URL: http://localhost:5173/suppliers

Funcionalidades:
  ✓ Cadastrar novos fornecedores
  ✓ Editar dados de fornecedores
  ✓ Contatos (email, telefone, WhatsApp)
  ✓ Endereço e observações
  ✓ Ativar/desativar fornecedores
```

---

## 🏭 Portal do Fornecedor (Requer Login)

### Como Acessar:

**1. Ir para página de login:**
```
URL: http://localhost:5173/login
```

**2. Fazer login com credenciais de FORNECEDOR:**
```
Email: fornecedor@example.com
Senha: fornecedor123

OU (se já criou um usuário fornecedor)
Email: [email do fornecedor]
Senha: [senha do fornecedor]
```

### Página do Portal:
```
URL: http://localhost:5173/supplier-portal

Funcionalidades:
  ✓ Ver pedidos aprovados
  ✓ Marcar como "Em Processamento"
  ✓ Marcar como "Despachado"
  ✓ Adicionar código de rastreio
  ✓ Upload de comprovante de envio
  ✓ Ver apenas itens do próprio fornecedor
```

---

## 🔑 Credenciais Padrão (Desenvolvimento)

### Usuário Admin:
```
Email: admin@achadosdavivi.com.br
Senha: admin123
Role: ADMIN
Acesso: Dashboard, Pedidos, Produtos, Fornecedores
```

### Usuário Fornecedor:
```
Email: fornecedor@example.com
Senha: fornecedor123
Role: SUPPLIER
Acesso: Portal do Fornecedor (apenas seus pedidos)
```

---

## 🚀 Como Iniciar a Plataforma

### Primeiro Acesso (Configuração Inicial):
```bash
cd backend

# 1. Criar banco de dados e executar migrations
npx prisma migrate dev

# 2. Criar usuário admin padrão
npm run prisma:seed

# Você verá: ✅ Admin user created: admin@achadosdavivi.com.br
```

### Backend:
```bash
cd backend
npm run dev

# Rodando em: http://localhost:3000
```

### Frontend:
```bash
cd frontend
npm run dev

# Rodando em: http://localhost:5173
```

### Acessar:
```
Abra o navegador em: http://localhost:5173
```

---

## 🗺️ Mapa de Navegação

### Fluxo do Cliente (Sem Login):
```
1. Landing Page (/)
   ↓
2. Ver Catálogo (/catalog)
   ↓
3. Adicionar ao Carrinho
   ↓
4. Checkout (/checkout)
   ↓
5. Rastrear Pedido (/track/:hash)
```

### Fluxo do Admin (Com Login):
```
1. Login (/login)
   ↓
2. Dashboard (/dashboard)
   ↓
3. Opções:
   - Ver Pedidos (/orders)
   - Gerenciar Produtos (/products)
   - Gerenciar Fornecedores (/suppliers)
```

### Fluxo do Fornecedor (Com Login):
```
1. Login (/login)
   ↓
2. Portal do Fornecedor (/supplier-portal)
   ↓
3. Processar Pedidos
```

---

## 🎨 Preview das Páginas

### Landing Page (/)
```
┌─────────────────────────────────┐
│ Header: [Logo] [Links] [Login] │
├─────────────────────────────────┤
│ Hero: Texto + Imagem + CTAs     │
├─────────────────────────────────┤
│ Features: 4 cards               │
├─────────────────────────────────┤
│ Depoimentos: 3 avaliações       │
├─────────────────────────────────┤
│ CTA Final: Ver Catálogo         │
├─────────────────────────────────┤
│ Footer: Links + Contato         │
└─────────────────────────────────┘
```

### Dashboard Admin (/dashboard)
```
┌─────────────────────────────────┐
│ Sidebar + Header                │
├─────────────────────────────────┤
│ Filtros: [7d][30d][90d][Tudo]  │
├─────────────────────────────────┤
│ 4 Cards: Pedidos, Receita, etc │
├─────────────────────────────────┤
│ 4 Gráficos: Linha, Pizza, etc  │
├─────────────────────────────────┤
│ Tabela: Pedidos Recentes        │
└─────────────────────────────────┘
```

### Gerenciar Pedidos (/orders)
```
┌─────────────────────────────────┐
│ Filtros + Busca + [Exportar]   │
├─────────────────────────────────┤
│ Tabela de Pedidos:              │
│ - Número do Pedido              │
│ - Data                          │
│ - Cliente                       │
│ - Status                        │
│ - Total                         │
│ - Ações: [Ver][Aprovar][Rejeitar]│
└─────────────────────────────────┘
```

---

## 🔧 Troubleshooting

### Não Consigo Acessar:

**Problema**: Página não carrega
```
Verificar:
1. Backend está rodando? (http://localhost:3000)
2. Frontend está rodando? (http://localhost:5173)
3. Executar: npm run dev em ambas as pastas
```

**Problema**: Login não funciona
```
Verificar:
1. Banco de dados está rodando?
2. Executar migrations: npx prisma migrate dev
3. Executar seed: npm run prisma:seed
4. Verificar credenciais: admin@achadosdavivi.com.br / admin123
5. Se receber "403 Forbidden", significa que o usuário admin não existe - executar seed
```

**Problema**: Produtos não aparecem
```
Verificar:
1. Existem produtos cadastrados?
2. Produtos estão ativos (active: true)?
3. Fornecedor está ativo?
```

---

## 📱 Acesso Mobile

### Mesmo dispositivo:
```
http://localhost:5173
```

### Outro dispositivo na mesma rede:
```
1. Descobrir IP do computador:
   - Windows: ipconfig
   - Mac/Linux: ifconfig ou ip addr

2. Exemplo de IP: 192.168.1.100

3. Acessar no celular:
   http://192.168.1.100:5173

4. Atualizar FRONTEND_URL no backend/.env:
   FRONTEND_URL=http://localhost:5173,http://192.168.1.100:5173
```

---

## 🎯 Próximos Passos

### Para Usar em Produção:
1. Deploy do backend (Railway, Heroku, etc.)
2. Deploy do frontend (Vercel, Netlify, etc.)
3. Configurar domínio custom
4. Habilitar HTTPS
5. Atualizar URLs nos .env

### URLs Exemplo em Produção:
```
Frontend: https://achadosdavivi.com.br
Backend API: https://api.achadosdavivi.com.br

Admin: https://achadosdavivi.com.br/login
Portal Fornecedor: https://achadosdavivi.com.br/login
```

---

## 📞 Suporte

**Problemas?**
- Verificar documentação completa
- Checar logs do backend e frontend
- Revisar arquivo .env

**Documentos Relacionados:**
- `README.md` - Guia principal
- `DESENVOLVIMENTO_COMPLETO.md` - Guia técnico
- `MVP_COMPLETO_FINAL.md` - Visão geral

---

🚀 **Plataforma pronta para uso!**

**Acesse agora**: http://localhost:5173
