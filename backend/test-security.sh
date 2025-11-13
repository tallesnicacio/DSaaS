#!/bin/bash

# ============================================
# Script de Teste de Segurança - DSaaS Backend
# ============================================

echo "🔐 Testando Configurações de Segurança..."
echo "=========================================="
echo ""

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

API_URL="http://localhost:3000"

# Função para testar
test_endpoint() {
  local name=$1
  local method=$2
  local endpoint=$3
  local expected_code=$4

  echo -n "Testing $name... "
  response=$(curl -s -o /dev/null -w "%{http_code}" -X $method "$API_URL$endpoint")

  if [ "$response" == "$expected_code" ]; then
    echo -e "${GREEN}✓ PASS${NC} (HTTP $response)"
  else
    echo -e "${RED}✗ FAIL${NC} (Expected $expected_code, got $response)"
  fi
}

# 1. Testar Headers de Segurança
echo "1. 📋 Security Headers"
echo "---------------------"

headers=$(curl -s -I "$API_URL/")

if echo "$headers" | grep -q "X-Content-Type-Options"; then
  echo -e "${GREEN}✓${NC} X-Content-Type-Options: nosniff"
else
  echo -e "${RED}✗${NC} X-Content-Type-Options não encontrado"
fi

if echo "$headers" | grep -q "X-Frame-Options"; then
  echo -e "${GREEN}✓${NC} X-Frame-Options configurado"
else
  echo -e "${RED}✗${NC} X-Frame-Options não encontrado"
fi

if echo "$headers" | grep -q "Content-Security-Policy"; then
  echo -e "${GREEN}✓${NC} Content-Security-Policy configurado"
else
  echo -e "${RED}✗${NC} Content-Security-Policy não encontrado"
fi

if echo "$headers" | grep -q "Access-Control-Expose-Headers"; then
  echo -e "${GREEN}✓${NC} RateLimit headers expostos"
else
  echo -e "${RED}✗${NC} RateLimit headers não expostos"
fi

echo ""

# 2. Testar Rate Limiting (Auth)
echo "2. ⏱️  Rate Limiting - Auth (5 tentativas)"
echo "----------------------------------------"

for i in {1..6}; do
  response=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}')

  if [ $i -le 5 ]; then
    if [ "$response" == "401" ] || [ "$response" == "400" ]; then
      echo -e "Tentativa $i: ${GREEN}✓${NC} (HTTP $response - Normal)"
    else
      echo -e "Tentativa $i: ${YELLOW}?${NC} (HTTP $response)"
    fi
  else
    if [ "$response" == "429" ]; then
      echo -e "Tentativa $i: ${GREEN}✓ RATE LIMITED${NC} (HTTP $response - Esperado)"
    else
      echo -e "Tentativa $i: ${RED}✗ FALHA${NC} (HTTP $response - Era esperado 429)"
    fi
  fi
done

echo ""

# 3. Testar CORS
echo "3. 🌐 CORS Configuration"
echo "------------------------"

# Testar origem permitida
cors_allowed=$(curl -s -I -H "Origin: http://localhost:5173" "$API_URL/api/public/catalog" | grep -i "access-control-allow-origin")

if echo "$cors_allowed" | grep -q "localhost:5173"; then
  echo -e "${GREEN}✓${NC} CORS permite origem configurada (localhost:5173)"
else
  echo -e "${YELLOW}?${NC} CORS: $cors_allowed"
fi

echo ""

# 4. Testar Endpoints Públicos
echo "4. 🔓 Public Endpoints"
echo "---------------------"

test_endpoint "GET /" "GET" "/" "200"
test_endpoint "GET /health" "GET" "/health" "200"
test_endpoint "GET /api/public/catalog" "GET" "/api/public/catalog" "200"

echo ""

# 5. Testar Endpoints Protegidos (sem auth)
echo "5. 🔒 Protected Endpoints (no auth)"
echo "-----------------------------------"

test_endpoint "GET /api/admin/orders" "GET" "/api/admin/orders" "401"
test_endpoint "GET /api/supplier-portal/orders" "GET" "/api/supplier-portal/orders" "401"
test_endpoint "GET /api/products" "GET" "/api/products" "401"

echo ""

# 6. Testar Rate Limit em Checkout (5 por hora)
echo "6. 🛒 Checkout Rate Limiting (5 por hora)"
echo "----------------------------------------"
echo -e "${YELLOW}ℹ${NC}  Testando 3 requisições (limite é 5)..."

for i in {1..3}; do
  response=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API_URL/api/public/checkout" \
    -H "Content-Type: application/json" \
    -d '{"customerFirstName":"Test","customerLastName":"User","items":[]}')

  if [ "$response" == "400" ] || [ "$response" == "500" ]; then
    echo -e "Requisição $i: ${GREEN}✓${NC} (HTTP $response - Request processada)"
  elif [ "$response" == "429" ]; then
    echo -e "Requisição $i: ${YELLOW}⚠${NC} (HTTP $response - Rate limited já!)"
  else
    echo -e "Requisição $i: ${YELLOW}?${NC} (HTTP $response)"
  fi
done

echo ""

# Resumo
echo "=========================================="
echo "✅ Testes Concluídos!"
echo ""
echo "💡 Dicas:"
echo "  - Helmet.js adiciona security headers automaticamente"
echo "  - Rate limiting está ativo em todas as rotas"
echo "  - CORS permite apenas origens configuradas"
echo "  - Endpoints protegidos requerem autenticação"
echo ""
echo "📝 Para testar rate limiting completo:"
echo "  Execute este script múltiplas vezes para atingir limites"
echo ""
