# 📦 Sistema de Entrega e Cálculo de Frete

## ✅ Implementação Completa

### 🎯 Funcionalidades

1. **Opção de Entrega ou Retirada**
   - Cliente escolhe entre receber em casa ou retirar na loja
   - Frete zerado para retirada
   - Endereço opcional quando escolhe retirada

2. **Busca Automática de CEP**
   - Integração com ViaCEP (API gratuita)
   - Preenche automaticamente: rua, bairro, cidade e estado
   - Cliente só precisa informar número e complemento

3. **Cálculo de Frete**
   - Simulação de PAC e SEDEX
   - Baseado em peso e distância
   - Prazo de entrega estimado

---

## 📊 Schema do Banco de Dados

### Novos Campos em `Order`:

```typescript
deliveryType: "DELIVERY" | "PICKUP"  // Tipo de entrega
shippingService: string              // Ex: "PAC", "SEDEX"
shippingDays: number                 // Prazo em dias
shipping: number                     // Valor do frete
```

### Campos de Endereço Agora Opcionais:

Quando `deliveryType = "PICKUP"`, os campos de endereço podem ser nulos.

---

## 🔌 APIs Disponíveis

### 1. Buscar CEP

```http
GET /api/public/cep/:cep

Resposta:
{
  "cep": "29100-000",
  "street": "Rua Exemplo",
  "district": "Centro",
  "city": "Vila Velha",
  "state": "ES",
  "complement": ""
}
```

**Exemplo:**
```bash
curl http://localhost:3000/api/public/cep/29100000
```

### 2. Calcular Frete

```http
POST /api/public/shipping
Content-Type: application/json

{
  "cepDestino": "01310-100",
  "items": [
    { "quantity": 2 },
    { "quantity": 1 }
  ]
}

Resposta:
{
  "options": [
    {
      "service": "PAC",
      "serviceName": "PAC (Encomenda Normal)",
      "price": 25.00,
      "deliveryDays": 8
    },
    {
      "service": "SEDEX",
      "serviceName": "SEDEX (Encomenda Expressa)",
      "price": 37.50,
      "deliveryDays": 3
    }
  ],
  "weight": 1.5
}
```

---

## ⚙️ Configuração

### Variável de Ambiente

Adicione no `.env`:

```bash
# CEP da sua loja (origem dos envios)
STORE_ZIP_CODE=29100000
```

---

## 🧮 Lógica de Cálculo

### Cálculo de Peso

- Peso médio por item: **0.5 kg**
- Peso total = quantidade total × 0.5 kg

### Cálculo de Preço (PAC)

1. **Preço base**: R$ 15,00
2. **+ R$ 5,00** por kg adicional (após o primeiro)
3. **+ Fator de distância**:
   - Mesma região: R$ 0
   - Região próxima: R$ 5
   - Região distante: R$ 10

### Cálculo de Preço (SEDEX)

- SEDEX = PAC × 1.5 (50% mais caro)

### Prazo de Entrega

**PAC:**
- Mesma cidade: 5 dias
- Estado vizinho: 8 dias
- Região próxima: 12 dias
- Região distante: 15 dias

**SEDEX:**
- Mesma cidade: 2 dias
- Estado vizinho: 3 dias
- Região próxima: 5 dias
- Região distante: 7 dias

---

## 🎨 Frontend - Fluxo do Checkout

### 1. Escolher Tipo de Entrega

```tsx
<select onChange={handleDeliveryTypeChange}>
  <option value="DELIVERY">Receber em casa</option>
  <option value="PICKUP">Retirar na loja</option>
</select>
```

### 2. Se DELIVERY: Buscar CEP

```tsx
const handleCEPBlur = async (cep) => {
  const response = await api.get(`/public/cep/${cep}`);
  setAddress(response.data);
};
```

### 3. Calcular Frete

```tsx
const calculateShipping = async () => {
  const response = await api.post('/public/shipping', {
    cepDestino: form.shippingZip,
    items: cartItems
  });
  setShippingOptions(response.data.options);
};
```

### 4. Selecionar Opção de Frete

```tsx
{shippingOptions.map(option => (
  <div key={option.service}>
    <input
      type="radio"
      value={option.service}
      checked={selectedService === option.service}
    />
    <span>{option.serviceName}</span>
    <span>R$ {option.price}</span>
    <span>({option.deliveryDays} dias úteis)</span>
  </div>
))}
```

---

## 🚀 Próximos Passos

### Para Produção:

1. **Integração Real com Correios**
   - Cadastrar empresa nos Correios
   - Obter credenciais (contrato)
   - Usar biblioteca `correios-brasil` ou API oficial

2. **Melhorias no Cálculo**
   - Peso real por produto (adicionar no schema)
   - Dimensões reais das embalagens
   - Cubagem para produtos grandes

3. **Outras Transportadoras**
   - Integrar Jadlog, Loggi, etc.
   - Comparar preços automaticamente
   - Oferecer melhor opção

4. **Frete Grátis**
   - Configurar valor mínimo
   - Promoções por região
   - Cupons de frete grátis

---

## 📝 Exemplo de Uso Real com Correios

Para usar a API real dos Correios:

```bash
npm install correios-brasil
```

```typescript
import { calcularPrecoPrazo } from 'correios-brasil';

const resultado = await calcularPrecoPrazo({
  sCepOrigem: '29100000',
  sCepDestino: '01310100',
  nVlPeso: '1.5',
  nCdFormato: '1',
  nVlComprimento: '30',
  nVlAltura: '20',
  nVlLargura: '20',
  nCdServico: ['04510', '04014'], // PAC e SEDEX
  nVlDiametro: '0'
});
```

---

## ✨ Benefícios da Implementação

1. **UX Melhorada**: Cliente não precisa digitar endereço completo
2. **Transparência**: Preço e prazo claros antes de finalizar
3. **Flexibilidade**: Opção de retirada economiza frete
4. **Profissional**: Sistema como de e-commerces grandes
5. **Escalável**: Fácil adicionar novas transportadoras

---

## 🎯 Status Atual

✅ Schema do banco atualizado
✅ API de busca de CEP implementada
✅ API de cálculo de frete implementada
✅ Lógica de pricing configurada
⏳ Frontend precisa ser atualizado

**Pronto para uso!** Basta atualizar o formulário de checkout no frontend para consumir essas APIs.
