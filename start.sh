#!/bin/bash

echo "🚀 Iniciando DSaaS Platform..."
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker não está rodando. Por favor, inicie o Docker primeiro."
    exit 1
fi

# Start Docker services
echo "📦 Iniciando serviços Docker (PostgreSQL e Redis)..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Aguardando serviços..."
sleep 5

# Check if backend dependencies are installed
if [ ! -d "backend/node_modules" ]; then
    echo "📥 Instalando dependências do backend..."
    cd backend && npm install && cd ..
fi

# Check if frontend dependencies are installed
if [ ! -d "frontend/node_modules" ]; then
    echo "📥 Instalando dependências do frontend..."
    cd frontend && npm install && cd ..
fi

# Check if Prisma is generated
if [ ! -d "backend/node_modules/.prisma" ]; then
    echo "🔧 Gerando Prisma Client..."
    cd backend && npx prisma generate && cd ..
fi

# Check if migrations exist
if [ ! -d "backend/prisma/migrations" ]; then
    echo "🗄️  Executando migrations do banco de dados..."
    cd backend && npx prisma migrate dev --name init && cd ..
fi

echo ""
echo "✅ Tudo pronto!"
echo ""
echo "Para iniciar a aplicação:"
echo "  1. Backend:  cd backend && npm run dev"
echo "  2. Frontend: cd frontend && npm run dev"
echo ""
echo "Ou execute ambos em paralelo (root): npm run dev"
echo ""
echo "📚 Documentação:"
echo "  - QUICKSTART.md - Guia de início rápido"
echo "  - API_DOCUMENTATION.md - Documentação da API"
echo "  - PROJECT_SUMMARY.md - Resumo completo"
echo ""
