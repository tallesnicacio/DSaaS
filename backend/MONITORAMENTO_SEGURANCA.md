# 🔍 Guia de Monitoramento de Segurança

## Como Monitorar o Sistema em Produção

---

## 📊 Logs para Acompanhar

### 1. Rate Limiting

**O que procurar**:
```bash
⚠️  Rate limit exceeded: POST /api/auth/login from 192.168.1.100
⚠️  Rate limit exceeded: POST /api/public/checkout from 10.0.0.50
```

**Ação**:
- Se mesmo IP aparece muito: Possível ataque
- Se múltiplos IPs: Possível ataque distribuído (DDoS)
- Investigar e considerar bloquear IP

**Como visualizar**:
```bash
# Ver logs em tempo real
tail -f logs/combined.log | grep "Rate limit"

# Contar quantas vezes cada IP foi bloqueado
grep "Rate limit exceeded" logs/combined.log | awk '{print $(NF)}' | sort | uniq -c | sort -rn
```

---

### 2. CORS Bloqueados

**O que procurar**:
```bash
⚠️  CORS blocked: https://site-suspeito.com
```

**Ação**:
- Investigar origem
- Se legítimo: Adicionar ao FRONTEND_URL
- Se malicioso: Manter bloqueado

**Como visualizar**:
```bash
grep "CORS blocked" logs/combined.log
```

---

### 3. Falhas de Autenticação

**O que procurar**:
```bash
❌ Authentication failed: Invalid credentials
❌ Authentication failed: Token expired
❌ Authentication failed: Invalid token
```

**Ação**:
- Múltiplas falhas do mesmo IP: Possível brute force
- Token inválido constante: Cliente com versão antiga?

---

## 🚨 Alertas Críticos

### Configurar Alertas para:

#### 1. Rate Limit Excedido Frequentemente
```bash
# Se mais de 100 rate limits em 1 hora
awk '/Rate limit exceeded/ {count++} END {if(count>100) print "ALERTA: "count" rate limits excedidos!"}' logs/combined.log
```

#### 2. Múltiplas Tentativas de Login Falhadas
```bash
# Se mais de 50 falhas de login em 1 hora
awk '/Authentication failed/ {count++} END {if(count>50) print "ALERTA: Possível brute force!"}' logs/combined.log
```

#### 3. CORS de Múltiplas Origens Suspeitas
```bash
# Diferentes domínios tentando acessar
grep "CORS blocked" logs/combined.log | awk '{print $NF}' | sort -u | wc -l
```

---

## 📈 Métricas para Acompanhar

### Diariamente:
1. **Total de rate limits ativados**
2. **IPs bloqueados**
3. **Tentativas de login falhadas**
4. **CORS bloqueados**

### Semanalmente:
1. **Padrões de tráfego anormais**
2. **Novos vetores de ataque**
3. **Performance do rate limiting**

### Mensalmente:
1. **Análise de vulnerabilidades**
2. **Atualização de dependências**
3. **Review de logs de segurança**

---

## 🛠️ Ferramentas Recomendadas

### 1. Sentry (Error Tracking)
```bash
npm install @sentry/node
```

**Configuração**:
```typescript
// backend/src/index.ts
import * as Sentry from '@sentry/node';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});

app.use(Sentry.Handlers.errorHandler());
```

**Benefícios**:
- Alertas em tempo real
- Stack traces completas
- Performance monitoring
- Release tracking

---

### 2. Winston (Logs Estruturados)
```bash
npm install winston winston-daily-rotate-file
```

**Configuração**:
```typescript
// backend/src/config/logger.ts
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new DailyRotateFile({
      filename: 'logs/error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d'
    }),
    new DailyRotateFile({
      filename: 'logs/combined-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      maxFiles: '30d'
    })
  ]
});
```

---

### 3. Fail2Ban (Bloqueio Automático de IPs)
```bash
# Instalar no servidor
sudo apt install fail2ban

# Configurar /etc/fail2ban/jail.local
[dsaas-api]
enabled = true
port = 80,443
filter = dsaas
logpath = /var/www/dsaas/logs/combined.log
maxretry = 5
bantime = 3600
```

**Filter** (`/etc/fail2ban/filter.d/dsaas.conf`):
```
[Definition]
failregex = ^.*Rate limit exceeded.*from <HOST>$
            ^.*Authentication failed.*from <HOST>$
ignoreregex =
```

---

### 4. Uptime Monitoring
Ferramentas gratuitas:
- **UptimeRobot**: Pinga a cada 5 min
- **StatusCake**: Monitoring global
- **Pingdom**: Alerts via SMS/email

**Endpoint para monitorar**:
```bash
GET https://api.achadosdavivi.com.br/health
```

**Resposta esperada**:
```json
{
  "status": "healthy",
  "timestamp": "2025-01-12T10:30:00.000Z"
}
```

---

## 🔔 Sistema de Alertas

### Configurar Alertas Para:

#### Email (via SendGrid/Mailgun):
```typescript
async function sendSecurityAlert(subject: string, message: string) {
  await sendEmail({
    to: 'admin@achadosdavivi.com.br',
    subject: `[SEGURANÇA] ${subject}`,
    text: message
  });
}
```

#### Slack/Discord:
```typescript
async function sendSlackAlert(message: string) {
  await fetch(process.env.SLACK_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: `🚨 Alerta de Segurança: ${message}`
    })
  });
}
```

#### Telegram:
```typescript
async function sendTelegramAlert(message: string) {
  const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: process.env.TELEGRAM_CHAT_ID,
      text: `🚨 ${message}`
    })
  });
}
```

---

## 📊 Dashboard de Segurança (Opcional)

### Criar Dashboard Simples:

**Endpoint**: `GET /api/admin/security/stats`

```typescript
router.get('/security/stats', async (req, res) => {
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const stats = {
    rateLimitsTriggered: await countRateLimits(last24h),
    corsBlocked: await countCORSBlocked(last24h),
    authFailures: await countAuthFailures(last24h),
    blockedIPs: await getBlockedIPs(last24h),
    topEndpoints: await getTopEndpoints(last24h)
  };

  res.json(stats);
});
```

**Frontend**: Adicionar página `/admin/security` com gráficos

---

## 🎯 Checklist de Monitoramento

### Configuração Inicial:
- [ ] Winston instalado e configurado
- [ ] Sentry instalado e configurado
- [ ] Logs rotacionando diariamente
- [ ] Uptime monitoring ativo
- [ ] Alertas por email configurados

### Diariamente:
- [ ] Checar dashboard de segurança
- [ ] Revisar rate limits ativados
- [ ] Verificar CORS bloqueados
- [ ] Checar alertas do Sentry

### Semanalmente:
- [ ] Analisar padrões de tráfego
- [ ] Revisar IPs bloqueados
- [ ] Atualizar regras de rate limiting se necessário
- [ ] Backup de logs

### Mensalmente:
- [ ] Audit de segurança completo
- [ ] Atualizar dependências (npm audit)
- [ ] Review de access logs
- [ ] Penetration testing básico

---

## 🚨 Plano de Resposta a Incidentes

### Se Detectar Ataque:

#### 1. Identificar
- Tipo de ataque (DDoS, brute force, SQL injection, etc.)
- IP(s) de origem
- Endpoints alvos
- Tempo de duração

#### 2. Conter
- Bloquear IPs maliciosos no firewall
- Aumentar rate limits temporariamente
- Ativar Cloudflare "Under Attack Mode"
- Desabilitar endpoints não críticos

#### 3. Erradicar
- Corrigir vulnerabilidade explorada
- Atualizar dependências
- Revisar código

#### 4. Recuperar
- Restaurar serviço normal
- Monitorar de perto
- Comunicar usuários se necessário

#### 5. Aprender
- Documentar incidente
- Melhorar defesas
- Atualizar runbook

---

## 📞 Contatos de Emergência

```
Admin Principal: admin@achadosdavivi.com.br
DevOps: devops@achadosdavivi.com.br
Sentry Alerts: sentry@achadosdavivi.com.br

Cloudflare Support: support.cloudflare.com
Hosting Support: [seu provedor]
```

---

## 📚 Recursos Adicionais

- [OWASP Security Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express.js Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)

---

**🔒 Mantenha o monitoramento ativo 24/7 para um sistema seguro!**
