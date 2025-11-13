# Status da Integração com API dos Correios

## Situação Atual

A integração com a API oficial dos Correios foi implementada, mas encontramos uma restrição de acesso:

### Erro Retornado
```
GTW-012: Acesso não autorizado. API restrita. Usuário: 26754875000172. API: 34.
```

## O Que Isso Significa

- ✅ **Token válido**: O token JWT está correto e funcionando
- ✅ **CNPJ reconhecido**: O CNPJ 26.754.875/0001-72 está autenticado
- ❌ **API não liberada**: A API 34 (cálculo de preços) não está disponível para este CNPJ

## Solução Atual

O sistema está configurado com **fallback automático**:

1. **Tentativa primária**: API oficial dos Correios
2. **Fallback**: Cálculo simulado (quando API não responde)

### Cálculo Simulado

O cálculo simulado atual usa a seguinte lógica:

- **Peso base**: R$ 15,00 + R$ 5,00 por kg adicional
- **Distância**: Calculada pela diferença entre CEPs
  - Mesma região: +R$ 0
  - Região próxima: +R$ 5
  - Região distante: +R$ 10
- **SEDEX**: PAC × 1.5

**Prazos estimados:**
- PAC: 5-15 dias úteis (conforme distância)
- SEDEX: 2-7 dias úteis (conforme distância)

## Como Resolver

Para usar a API real dos Correios, é necessário:

### Opção 1: Liberar Acesso à API
1. Entrar em contato com os Correios
2. Solicitar acesso à API 34 (Cálculo de Preços)
3. Pode ser necessário:
   - Contrato de Frete
   - Autorização específica para API
   - Possível custo adicional

### Opção 2: Usar API de Rastreamento
Se o contrato atual permite apenas rastreamento:
- Implementar só o rastreamento de pedidos
- Manter cálculo simulado de frete

### Opção 3: Integração com Melhor Envio
Alternativa: usar plataformas intermediárias como:
- **Melhor Envio**: Integra com Correios, Jadlog, Azul Cargo
- **Frenet**: Cotação de múltiplas transportadoras
- **Kangu**: Solução completa de logística

## Configuração Atual

As credenciais estão configuradas em `.env`:

```bash
# CEP da loja
STORE_ZIP_CODE=29090310

# Token dos Correios (válido por 24h)
CORREIOS_TOKEN=eyJhbGci...
CORREIOS_CNPJ=26754875000172
CORREIOS_AMBIENTE=PRODUCAO
```

**IMPORTANTE**: O token expira em 24 horas e precisa ser renovado periodicamente.

## Endpoints Funcionais

Mesmo sem a API dos Correios, o sistema está 100% funcional:

### 1. Busca de CEP (ViaCEP - Gratuito)
```bash
GET /api/public/cep/:cep
```
✅ Funcionando perfeitamente

### 2. Cálculo de Frete (Simulado)
```bash
POST /api/public/shipping
{
  "cepDestino": "01310100",
  "items": [{ "quantity": 2 }]
}
```
✅ Retorna PAC e SEDEX simulados

## Próximos Passos

### Curto Prazo
- ✅ Manter fallback simulado ativo
- ✅ Documentar para usuário
- ⏳ Ajustar valores do cálculo simulado conforme experiência real

### Médio Prazo
- ⏳ Entrar em contato com Correios para liberar API
- ⏳ Ou avaliar integração com Melhor Envio/Frenet

### Longo Prazo
- ⏳ Implementar integração com múltiplas transportadoras
- ⏳ Sistema de escolha automática da melhor opção
- ⏳ Rastreamento integrado de pedidos

## Conclusão

O sistema de frete está **funcional e pronto para uso** com o cálculo simulado. Para ter preços 100% precisos dos Correios, será necessário liberar o acesso à API junto ao contrato dos Correios.

**Status**: 🟡 Funcional com Limitações
- ✅ Busca de endereço por CEP
- ✅ Cálculo de frete (simulado)
- ✅ Opção de entrega ou retirada
- ❌ Preços reais dos Correios (pendente liberação)
