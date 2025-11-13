# 📊 Sincronização com Google Sheets

**Data:** 12 de Novembro de 2025  
**Status:** ✅ Implementado e testado

---

## 🎯 Objetivo

Manter os preços dos produtos sempre atualizados com a planilha online do Google Sheets, que é a fonte de dados principal e sempre atualizada.

---

## 📋 Informações da Planilha

**URL da Planilha:**  
https://docs.google.com/spreadsheets/d/1WpsD_maBKsE19mvlb9sFVPNWpgDjXO_gN6gAoBkbnzU/edit

**GID (ID da aba):** `1801275273`

**Estrutura:**
- Coluna A (`ok`): Status do produto
- Coluna B (`Marca`): Marca do produto  
- Coluna C (`Cliente`): Tipo de cliente (Extra masculino/feminino)
- Coluna D (`Produto`): Nome do produto
- Coluna E (`Cor`): Cor/variação
- Colunas F-U: Tamanhos (P, M, G, GG, 1-18)
- Coluna V (`Valor Unit.`): **Preço de venda** ⭐
- Coluna X (`CUSTO`): Custo do produto

**⚠️ IMPORTANTE:** Apenas produtos com `status="estoque"` são importados/sincronizados!

---

## 🔧 Script de Sincronização

**Arquivo:** `backend/src/scripts/syncPricesFromGoogleSheets.ts`

### Funcionalidades

1. **Download automático** - Baixa CSV do Google Sheets via URL pública
2. **Filtragem** - Processa apenas linhas com status="estoque"
3. **Mapeamento inteligente** - Associa produtos por Marca+Nome+Cor
4. **Atualização de preços** - Atualiza `price` e `cost` no banco
5. **Relatório detalhado** - Gera JSON com todas as mudanças
6. **Estatísticas** - Mostra preço médio, mínimo e máximo

### Como Executar

```bash
cd backend
npx ts-node src/scripts/syncPricesFromGoogleSheets.ts
```

---

## 📊 Resultado da Última Execução

```
🔄 Sincronizando preços do Google Sheets...

📥 Baixando dados do Google Sheets...
✅ Dados baixados com sucesso!

📊 Total de linhas no Google Sheets: 2043
🎯 Linhas com status "estoque": 440
🗂️  Mapeamento de preços criado: 230 produtos
📦 Total de produtos no banco: 232

══════════════════════════════════════════════════════════════════════

📊 RESUMO DA SINCRONIZAÇÃO:

✅ Produtos atualizados: 159
⏭️  Produtos sem alteração: 70
❓ Produtos não encontrados no Google Sheets: 3

══════════════════════════════════════════════════════════════════════

📊 ESTATÍSTICAS DE PREÇOS:
Preço médio: R$ 41.43
Preço mínimo: R$ 0.00
Preço máximo: R$ 109.90

🎉 Sincronização concluída!
```

### Exemplos de Atualizações

**Preços que mudaram:**

```
✅ Pijama manga longa - fem - Patrulha canina feminino
   Preço: R$ 49.90 → R$ 59.90

✅ Pijama manga longa - masc - pequenos heróis
   Preço: R$ 49.90 → R$ 59.90

✅ Pijama moletom - calça rosa
   Preço: R$ 69.90 → R$ 49.90

✅ Pijama moletom - calça verde
   Preço: R$ 69.90 → R$ 49.90

✅ Conjunto moletom dino - casaco cinza
   Preço: R$ 72.90 → R$ 49.90

✅ Blusão moletom feminino - rosa
   Preço: R$ 69.90 → R$ 49.90
```

---

## 📝 Fluxo de Sincronização

```
┌─────────────────────────────────────────────────┐
│  1. Download CSV do Google Sheets              │
│     URL: /export?format=csv&gid=1801275273     │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  2. Filtrar apenas status="estoque"            │
│     440 linhas encontradas                      │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  3. Criar mapeamento:                           │
│     Marca_Produto_Cor → {price, cost}          │
│     230 produtos únicos mapeados                │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  4. Para cada produto no banco:                │
│     - Extrair marca e cor da descrição         │
│     - Buscar no mapeamento                     │
│     - Comparar preços atuais vs. novos         │
│     - Atualizar se diferente                   │
└─────────────────┬───────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────┐
│  5. Gerar relatório de mudanças                │
│     price-changes-report.json                   │
└─────────────────────────────────────────────────┘
```

---

## 📄 Relatório de Mudanças

**Arquivo gerado:** `backend/price-changes-report.json`

**Formato:**
```json
{
  "date": "2025-11-12T18:30:00.000Z",
  "totalChanges": 6,
  "changes": [
    {
      "name": "Pijama manga longa - fem",
      "description": "LB Pijamas - Patrulha canina feminino",
      "oldPrice": "49.90",
      "newPrice": "59.90",
      "oldCost": "35.94",
      "newCost": "0.00"
    },
    ...
  ]
}
```

**Uso:** Permite rastrear histórico de mudanças de preços para análises e auditorias.

---

## 🔄 Quando Executar a Sincronização

### Cenários Recomendados

1. **Atualização de preços na planilha**
   - Sempre que alterar preços no Google Sheets
   - Executar script para refletir mudanças no sistema

2. **Novos produtos adicionados**
   - Primeiro: executar `importEstoque.ts` (cria produtos)
   - Depois: executar `syncPricesFromGoogleSheets.ts` (atualiza preços)

3. **Rotina diária/semanal**
   - Agendar execução automática via cron
   - Garante dados sempre sincronizados

4. **Antes de abrir a loja**
   - Verificar se preços estão atualizados
   - Evitar vender com preços desatualizados

---

## ⚙️ Automação (Opcional)

### Cron Job (Linux/Mac)

Editar crontab:
```bash
crontab -e
```

Adicionar linha (executa todo dia às 6h da manhã):
```bash
0 6 * * * npx ts-node src/scripts/syncPricesFromGoogleSheets.ts >> /var/log/dsaas-sync.log 2>&1
```

### Script de Sincronização Rápida

Criar arquivo `sync-prices.sh`:
```bash
#!/bin/bash
cd /home/tallesnicacio/DSaaS/backend
npx ts-node src/scripts/syncPricesFromGoogleSheets.ts
```

Dar permissão de execução:
```bash
chmod +x sync-prices.sh
```

Executar:
```bash
./sync-prices.sh
```

---

## 📊 Comparação: CSV Local vs Google Sheets

| Aspecto | CSV Local | Google Sheets |
|---------|-----------|---------------|
| **Atualização** | Manual (download) | Automática (URL) |
| **Dados atualizados** | Pode estar desatualizado | Sempre atualizado |
| **Colaboração** | Difícil | Fácil (múltiplos usuários) |
| **Histórico** | Não tem | Google mantém histórico |
| **Sincronização** | Manual | Automática via script |
| **Recomendação** | ❌ Não usar | ✅ **Usar sempre** |

**⚠️ ATENÇÃO:** O CSV local (`estoque-achados.csv`) pode ficar desatualizado. Sempre use o script de sincronização com o Google Sheets para garantir preços corretos!

---

## 🔍 Verificar Dados Sincronizados

### Via Prisma Studio

```bash
cd backend
npx prisma studio
```

Navegar para a tabela `Product` e verificar os preços.

### Via SQL

```sql
SELECT 
  name, 
  description,
  price, 
  cost,
  "updatedAt"
FROM products 
WHERE "supplierId" IN (
  SELECT id FROM suppliers WHERE name LIKE '%Achados%'
)
ORDER BY "updatedAt" DESC
LIMIT 20;
```

### Via Script

```bash
cd backend
npx ts-node -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const products = await prisma.product.findMany({
    where: {
      supplier: { name: { contains: 'Achados' } }
    },
    select: { name: true, price: true, updatedAt: true },
    orderBy: { updatedAt: 'desc' },
    take: 10
  });
  
  console.log('Últimos 10 produtos atualizados:\n');
  products.forEach(p => {
    console.log(\`\${p.name}: R$ \${Number(p.price).toFixed(2)} (atualizado: \${p.updatedAt})\`);
  });
  
  await prisma.\$disconnect();
}

check();
"
```

---

## 📝 Notas Importantes

### Coluna CUSTO

⚠️ **Observação:** A maioria dos produtos no Google Sheets não tem a coluna `CUSTO` preenchida. Por isso, o script pode definir custo como R$ 0,00.

**Soluções:**

1. **Preencher coluna CUSTO na planilha** (recomendado)
   - Facilita cálculo de margem de lucro
   - Permite análises financeiras

2. **Calcular custo automaticamente** (alternativa)
   - Pode usar percentual do preço (ex: 60%)
   - Atualizar script para isso se necessário

### Produtos Sem Correspondência

3 produtos ficaram sem sincronização porque não foram encontrados na planilha:
- Possível causa: adicionados manualmente no banco
- Possível causa: diferença no nome/cor entre banco e planilha

**Como identificar:**
```bash
cd backend
npx ts-node -e "
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function checkOrphans() {
  // Produtos que existem no banco mas não serão atualizados
  const products = await prisma.product.findMany({
    where: {
      supplier: { name: { contains: 'Achados' } },
      description: null  // Sem descrição = sem marca/cor
    }
  });
  
  console.log(\`Produtos sem descrição: \${products.length}\`);
  products.forEach(p => console.log(\`  - \${p.name}\`));
  
  await prisma.\$disconnect();
}

checkOrphans();
"
```

### Formato da URL de Exportação

O Google Sheets permite exportar como CSV através da URL:
```
https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}/export?format=csv&gid={GID}
```

Onde:
- `SPREADSHEET_ID`: `1WpsD_maBKsE19mvlb9sFVPNWpgDjXO_gN6gAoBkbnzU`
- `GID`: `1801275273` (ID da aba específica)

**⚠️ IMPORTANTE:** Se a URL da planilha mudar ou se criar nova aba, atualizar constante `GOOGLE_SHEETS_URL` no script.

---

## ✅ Checklist de Sincronização

Antes de sincronizar:
- [ ] Verificar que planilha está atualizada
- [ ] Confirmar que coluna A tem "estoque" nos produtos corretos
- [ ] Verificar se preços na coluna "Valor Unit." estão corretos
- [ ] Fazer backup do banco (opcional, mas recomendado)

Durante sincronização:
- [ ] Executar script `syncPricesFromGoogleSheets.ts`
- [ ] Verificar mensagens de log
- [ ] Conferir quantidade de produtos atualizados

Após sincronização:
- [ ] Revisar relatório `price-changes-report.json`
- [ ] Verificar alguns produtos no Prisma Studio
- [ ] Testar catálogo público (API ou frontend)
- [ ] Confirmar que preços estão corretos

---

## 🎯 Resumo

✅ **Script criado:** `syncPricesFromGoogleSheets.ts`  
✅ **Sincronização funcional:** 159 produtos atualizados  
✅ **Filtragem automática:** Apenas status="estoque"  
✅ **Relatório gerado:** `price-changes-report.json`  
✅ **Estatísticas calculadas:** Preço médio R$ 41,43  

**Benefícios:**
- Preços sempre atualizados com fonte principal
- Reduz erros manuais de digitação
- Facilita colaboração (múltiplos usuários na planilha)
- Histórico de mudanças rastreável
- Automação possível via cron

---

**📌 Comando Principal:**

```bash
cd backend
npx ts-node src/scripts/syncPricesFromGoogleSheets.ts
```

---

**🎉 Sistema de sincronização implementado com sucesso!**
