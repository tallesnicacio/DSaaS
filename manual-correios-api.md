# Manual de Integração - API dos Correios

**Versão:** 2.4
**Última Revisão:** 04/2025
**Diretoria:** DINEG/SUCAN/DEDIG

---

## Índice

1. [Glossário](#glossário)
2. [Introdução](#introdução)
3. [Ambientes](#ambientes)
4. [Pré-requisitos](#pré-requisitos)
5. [APIs Disponíveis](#apis-disponíveis)
6. [Autenticação e Token](#autenticação-e-token)
7. [API CEP](#api-cep)
8. [API Agência](#api-agência)
9. [API Prazo](#api-prazo)
10. [API Preço](#api-preço)
11. [API Rastro](#api-rastro)
12. [API Pré-Postagem](#api-pré-postagem)
13. [API Pedido Informação (Fale Conosco)](#api-pedido-informação)

---

## Glossário

| Termo | Descrição |
|-------|-----------|
| **API** | Application Programming Interfaces |
| **Autenticação** | Processo de verificação de identidade digital do usuário |
| **Autorização** | Processo para verificar privilégios concedidos para utilizar uma aplicação |
| **Aviso de Recebimento (AR)** | Serviço adicional que comprova a entrega do objeto |
| **Cartão de Postagem** | Identifica um usuário como cliente de contrato dos Correios |
| **Código do Serviço** | Código dos serviços contratados (consta no contrato comercial) |
| **Declaração de Conteúdo** | Declaração que acompanha objetos não sujeitos a tributação |
| **Expiração** | Cancelamento de pré-postagem não efetuada no prazo (7 dias corridos) |
| **Meu Correios** | Mecanismo de autenticação e autorização para acesso aos serviços |
| **Pré-postagem** | Processo de separação, embalagem e rotulagem antes da entrega aos Correios |
| **Token** | String codificada para garantir segurança e evitar fraudes |
| **DNE** | Diretório Nacional de Endereços - Base de endereçamento dos Correios |

---

## Introdução

A **API dos Correios** é uma plataforma que oferece um catálogo de APIs desenvolvidas em **REST** utilizando protocolo **HTTPS**.

### Funcionalidades Disponíveis

- Dados de agências
- Endereçamento (CEP)
- Disponibilidade de serviço
- Prazo de entrega
- Preço do serviço
- Rastreamento de objetos
- Criação de pré-postagem

### Características

- **Ausência de aplicativos proprietários**: Não há necessidade de instalação específica
- **Simplicidade**: Protocolo puramente HTTPS
- **Credenciais**: Trafegam em ambiente seguro
- **Tecnologia REST**: Compatível com qualquer linguagem (Java, PHP, Python, .NET, Ruby, etc.)

---

## Ambientes

### Homologação
```
https://cwshom.correios.com.br/
```

### Produção
```
https://cws.correios.com.br/
```

---

## Pré-requisitos

1. Ter cadastro válido no **Meu Correios**
2. Criar senha de componente no Correios API
3. Ter contrato ativo de prestação de serviços de encomendas ou mensagens
4. Empresas que fornecem soluções em TI no segmento de logística

---

## APIs Disponíveis

### APIs Públicas
- Acessíveis a todos os usuários

### APIs Restritas
- Requerem cadastro do serviço no cartão de postagem
- Exemplos: CEP, Agência, Prazo, Preço, Rastro, Pré-Postagem

**Importante:** Para visualizar APIs restritas, é necessário incluir os dados do cartão de postagem nas credenciais.

---

## Autenticação e Token

### Geração de Token

**Endpoint:** `POST /token/v1/autentica/cartaopostagem`

**URL Base (Homologação):**
```
https://apihom.correios.com.br/token/v1/autentica/cartaopostagem
```

**Autenticação:** Basic Auth (usuário e senha do Meu Correios)

**Request Body:**
```json
{
  "numero": "0067362639"
}
```

**Response (Exemplo):**
```json
{
  "ambiente": "HOMOLOGACAO",
  "id": "xxxxxxxxxx",
  "perfil": "PJ",
  "cnpj": "00000000000101",
  "cartaoPostagem": {
    "numero": "00xxxxxxx7",
    "contrato": "99xxxxxxxx",
    "dr": 10,
    "api": [93, 36, 83]
  },
  "api": [93, 36, 54, 87],
  "emissao": "20XX-03-18T10:26:51",
  "expiraEm": "20XX-03-19T10:26:51",
  "token": "eyJhbGciOiJSUzUxMiJ9..."
}
```

### Validade do Token

⚠️ **IMPORTANTE**: O token possui validade de **24 horas**. Após expirar, é necessário gerar um novo token.

**Recomendações:**
- Solicite um novo token próximo à data de expiração
- Será devolvido um **NOVO** token quando:
  - O token estiver expirado
  - Houver mudanças nas permissões de acesso
  - Dentro da tolerância de até 30 minutos antes da expiração
- Nos demais casos, será devolvido um token já solicitado

---

## API CEP

**URL Base:** `https://apihom.correios.com.br/cep`

### Endpoints

#### 1. Consulta de Endereço por CEP
**Método:** `GET /v1/enderecos/{cep}`

**Exemplo:**
```bash
curl --location --request GET \
  'https://apihom.correios.com.br/cep/v1/enderecos/01001001' \
  --header 'Accept: application/json' \
  --header 'Authorization: Bearer {seu_token}'
```

**Response:**
```json
{
  "cep": "01001001",
  "uf": "SP",
  "localidade": "São Paulo",
  "logradouro": "Praça da Sé",
  "tipoLogradouro": "Praça",
  "nomeLogradouro": "da Sé",
  "complemento": "- lado par",
  "abreviatura": "Pç da Sé",
  "bairro": "Sé",
  "numeroLocalidade": 96681,
  "tipoCEP": 2,
  "cepUnidadeOperacional": "01032970",
  "lado": "P",
  "numeroInicial": 0,
  "numeroFinal": 998
}
```

#### 2. Lista de Endereços
**Método:** `GET /v1/enderecos`

#### 3. Consulta por Intervalo
**Método:** `GET /v1/enderecos/intervalo`

### Tratamento de Erros

**CEP Inexistente (HTTP 404):**
```json
{
  "erro": "91050411",
  "txErro": "CEP-001: O CEP 61001011 não foi encontrado"
}
```

**Formato Inválido (HTTP 400):**
```json
{
  "msgs": [
    {
      "CEP-004": "CEP no formato incorreto. 8 dígitos. Exemplo: 70992988"
    }
  ]
}
```

**Observação:** O CEP deve ter sempre 8 dígitos numéricos (ex: 01001001), incluindo zeros à esquerda.

---

## API Agência

**URL Base:** `https://apihom.correios.com.br/agencia`

### Endpoints

#### 1. Lista de Unidades
**Método:** `GET /v1/unidades`

**Parâmetros:**
- `status` - Status da unidade
- `codigoTipoUnidade` - Tipo de unidade
- `municipio` - Município
- `bairro` - Bairro
- `uf` - UF
- `page` - Número da página (paginação)
- `size` - Tamanho da página (padrão: 50)

**Exemplo:**
```bash
curl --location --request GET \
  'https://apihom.correios.com.br/agencia/v1/unidades?status=2&municipio=Sao%20Paulo&uf=SP&page=0&size=50' \
  --header 'Accept: application/json' \
  --header 'Authorization: Bearer {seu_token}'
```

**Response (Exemplo):**
```json
{
  "itens": [
    {
      "id": "00024419",
      "nome": "AC CENTRAL DE SAO PAULO",
      "ativa": true,
      "status": "2",
      "descStatus": "INSTALADO",
      "tipo": "A",
      "tipoUnidade": {
        "codigo": "09",
        "descricao": "AGENCIA CORREIO",
        "sigla": "AC -TCO"
      },
      "emails": ["spmacacp@correios.com.br"],
      "endereco": {
        "cep": "01031970",
        "uf": "SP",
        "localidade": "SAO PAULO",
        "logradouro": "PRACA DO CORREIO",
        "bairro": "CENTRO",
        "numero": "SN"
      },
      "horarios": {
        "funcionamento": "SEGUNDA À SEXTA",
        "iniExpediente": "09:00",
        "fimExpediente": "18:00",
        "limitePostagemSemana": "17:35"
      }
    }
  ],
  "page": {
    "size": 50,
    "totalElements": 7209,
    "totalPages": 145,
    "number": 0
  }
}
```

#### 2. Tipos de Unidades
**Método:** `GET /v1/tipos`

#### 3. Localidades
**Método:** `GET /v1/localidades`

#### 4. Status
**Método:** `GET /v1/status`

---

## API Prazo

**URL Base:** `https://apihom.correios.com.br/prazo`

### Endpoints

#### 1. Consulta de Prazo Nacional (Individual)
**Método:** `GET /v1/nacional/{coproduto}`

**Parâmetros:**
- `cepOrigem` - CEP de origem
- `cepDestino` - CEP de destino

**Exemplo:**
```bash
curl --location --request GET \
  'https://apihom.correios.com.br/prazo/v1/nacional/03220?cepOrigem=70002900&cepDestino=05311900' \
  --header 'Accept: application/json' \
  --header 'Authorization: Bearer {seu_token}'
```

**Response:**
```json
{
  "coProduto": "03220",
  "prazoEntrega": 1,
  "dataMaxima": "2022-03-22T23:58:00",
  "entregaDomiciliar": "S",
  "entregaSabado": "N"
}
```

#### 2. Consulta de Prazo Nacional (Lote)
**Método:** `POST /v1/nacional`

**Request Body:**
```json
{
  "idLote": "1",
  "parametrosPrazo": [
    {
      "cepDestino": "70002900",
      "cepOrigem": "05311900",
      "coProduto": "04162",
      "nuRequisicao": "1",
      "dtEvento": "18/03/2022"
    },
    {
      "cepDestino": "70002900",
      "cepOrigem": "05311900",
      "coProduto": "04669",
      "nuRequisicao": "2",
      "dtEvento": "18/03/2022"
    }
  ]
}
```

**Response:**
```json
[
  {
    "coProduto": "04162",
    "nuRequisicao": "1",
    "prazoEntrega": 1,
    "dataMaxima": "2022-03-21T23:58:00",
    "entregaDomiciliar": "S",
    "entregaSabado": "N"
  },
  {
    "coProduto": "04669",
    "nuRequisicao": "2",
    "prazoEntrega": 5,
    "dataMaxima": "2022-03-25T23:58:00",
    "entregaDomiciliar": "S",
    "entregaSabado": "N"
  }
]
```

#### 3. Consulta Internacional
**Método:** `GET /v1/internacional/{coproduto}`
**Método:** `POST /v1/internacional`

---

## API Preço

**URL Base:** `https://apihom.correios.com.br/preco`

### Endpoints

#### 1. Consulta de Preço Nacional (Individual)
**Método:** `GET /v1/nacional/{codigoServico}`

**Parâmetros:**
- `cepDestino` - CEP de destino
- `cepOrigem` - CEP de origem
- `psObjeto` - Peso do objeto (em gramas)
- `tpObjeto` - Tipo do objeto (1=envelope, 2=pacote, 3=rolo)
- `comprimento` - Comprimento (cm)
- `largura` - Largura (cm)
- `altura` - Altura (cm)
- `servicosAdicionais` - Códigos de serviços adicionais
- `vlDeclarado` - Valor declarado

**Exemplo:**
```bash
curl --location --request GET \
  'https://apihom.correios.com.br/preco/v1/nacional/03220?cepDestino=71930000&cepOrigem=70902000&psObjeto=300&tpObjeto=2&comprimento=20&largura=20&altura=20&servicosAdicionais=019&servicosAdicionais=001&vlDeclarado=200' \
  --header 'Accept: application/json' \
  --header 'Authorization: Bearer {seu_token}'
```

**Response:**
```json
{
  "coProduto": "03220",
  "pcBase": "10,68",
  "pcBaseGeral": "11,13",
  "peVariacao": "0,0000",
  "pcReferencia": "11,13",
  "vlBaseCalculoImposto": "19,92",
  "inPesoCubico": "N",
  "psCobrado": "300",
  "servicoAdicional": [
    {
      "coServAdicional": "019",
      "tpServAdicional": "V",
      "pcServicoAdicional": "1,79"
    },
    {
      "coServAdicional": "001",
      "tpServAdicional": "A",
      "pcServicoAdicional": "7,00"
    }
  ],
  "peAdValorem": "0,0100",
  "vlSeguroAutomatico": "21,00",
  "qtAdicional": "0",
  "pcFaixa": "11,13",
  "pcFaixaVariacao": "11,13",
  "pcProduto": "11,13",
  "pcTotalServicosAdicionais": "8,79",
  "pcFinal": "19,92"
}
```

#### 2. Consulta de Preço Nacional (Lote - até 5 simulações)
**Método:** `POST /v1/nacional`

**Request Body:**
```json
{
  "idLote": "1",
  "parametrosProduto": [
    {
      "coProduto": "04162",
      "nuRequisicao": "1",
      "cepOrigem": "70902000",
      "psObjeto": "300",
      "tpObjeto": "2",
      "comprimento": "20",
      "largura": "20",
      "altura": "20",
      "servicosAdicionais": [
        {"coServAdicional": "019"},
        {"coServAdicional": "001"}
      ],
      "vlDeclarado": "100",
      "dtEvento": "18/03/2022",
      "cepDestino": "71930000"
    }
  ]
}
```

---

## API Rastro

**URL Base:** `https://apihom.correios.com.br/srorastro`

### Endpoints

#### 1. Rastreamento de Objeto
**Método:** `GET /v1/objetos/{codigoObjeto}`

**Parâmetros:**
- `resultado` - Tipo de resultado (T=Todos os eventos, U=Último evento)

**Exemplo:**
```bash
curl --location --request GET \
  'https://apihom.correios.com.br/srorastro/v1/objetos/DG049186226BR?resultado=T' \
  --header 'Accept: application/json' \
  --header 'Authorization: Bearer {seu_token}'
```

**Response:**
```json
{
  "versao": "1.8.7",
  "quantidade": 1,
  "resultado": "Todos os Eventos",
  "objetos": [
    {
      "codObjeto": "DG049186226BR",
      "tipoPostal": {
        "sigla": "DG",
        "descricao": "ENCOMENDA SEDEX (ETIQ LOGICA)",
        "categoria": "SEDEX"
      },
      "dtPrevista": "2022-03-11T20:58:00",
      "modalidade": "F",
      "peso": 0.5,
      "formato": "Pacote",
      "eventos": [
        {
          "codigo": "BDE",
          "tipo": "01",
          "dtHrCriado": "2022-03-11T17:03:00",
          "descricao": "Objeto entregue ao destinatário",
          "unidade": {
            "tipo": "Unidade de Atendimento",
            "endereco": {
              "uf": "AC",
              "cidade": "XAPURI"
            }
          }
        }
      ]
    }
  ]
}
```

#### 2. Rastreamento de Múltiplos Objetos
**Método:** `GET /v1/objetos`

#### 3. Rastreamento com Documento
**Método:** `GET /v1/objetos/rastrosdocumento`

**Objetos de Teste:** DG049186230BR, DG049186226BR, DG049186212BR

---

## API Pré-Postagem

**URL Base:** `https://apihom.correios.com.br/prepostagem`

A API de Pré-Postagem permite criar, consultar, cancelar e gerar documentos para objetos postais.

### Características

- **Validação prévia**: Valida dados antes da postagem física
- **Geração de rótulos**: Dispensa construção manual de rótulos
- **Prazo de expiração**: 7 dias corridos (se não postado, é cancelado automaticamente)
- **Requisições síncronas e assíncronas**

### Endpoints Principais

#### 1. Criar Pré-Postagem
**Método:** `POST /v1/prepostagens`

**Request Body (Exemplo simplificado):**
```json
{
  "codigoServico": "04669",
  "codigoFormatoObjetoInformado": "1",
  "alturaInformada": "",
  "larguraInformada": "",
  "comprimentoInformado": "",
  "diametroInformado": "",
  "pesoObjeto": "140",
  "pesoInformado": "50",
  "tipoDocumento": "NF",
  "cepcoPostagem": 0,
  "remetente": {
    "id": 614155,
    "nome": "Exemplo Nome do Remetente",
    "dddTelefone": "61",
    "telefone": "35976537",
    "dddCelular": "61",
    "celular": "985311572",
    "email": "example@correios.com.br",
    "cpfCnpj": "045.478.901-20",
    "endereco": {
      "cep": "72803508",
      "logradouro": "Rua Q Chac 92 A",
      "numero": "19",
      "complemento": "Complemento Endereço",
      "bairro": "SEN",
      "cidade": "Brasília",
      "uf": "DF"
    }
  },
  "destinatario": {
    "nome": "Nome do Destinatário",
    "dddTelefone": "61",
    "telefone": "35976537",
    "dddCelular": "61",
    "celular": "985311572",
    "email": "destinatario@email.com",
    "endereco": {
      "cep": "70002900",
      "logradouro": "Praça dos Três Poderes",
      "numero": "SN",
      "bairro": "Zona Cívico-Administrativa",
      "cidade": "Brasília",
      "uf": "DF"
    }
  }
}
```

**Response:**
```json
{
  "id": "PRgddyJTC0QMyNqlCX7w0H9A",
  "remetente": {
    "id": 614155,
    "nome": "Exemplo Nome do Remetente"
  }
}
```

#### 2. Emitir Rótulo de Endereçamento (Assíncrono)
**Método:** `POST /v1/prepostagens/rotulo/assincrono/pdf`

**Request Body:**
```json
{
  "idsPrePostagem": [
    "PRgddyJTC0QMyNqlCX7w0H9A"
  ],
  "tipoRotulo": "P",
  "formatoRotulo": "ET"
}
```

**Parâmetros:**
- `tipoRotulo`: **P** = Padrão, **R** = Reduzido
- `formatoRotulo`: **ET** = Etiqueta

#### 3. Solicitação de Faixas de Etiquetas
**Método:** `POST /v1/prepostagens/rotulo/range`

**Observação:** O sistema libera faixas baseado na média dos últimos 3 meses de postagem.

#### 4. Consultar Saldo de Etiquetas
**Método:** `GET /v1/prepostagens/rotulo/{numeroContrato}/saldo`

#### 5. Consultar Solicitações de Range
**Método:** `GET /v1/prepostagens/rotulo/{numeroContrato}/solicitadas`

#### 6. Emitir Declaração de Conteúdo
**Método:** `GET /v1/prepostagens/declaracaoconteudo/{ids}`

**Retorno:** Arquivo HTML

#### 7. Emitir Aviso de Recebimento (AR)
**Método:** `GET /v1/prepostagens/avisorecebimento/{ids}`

**Retorno:** Arquivo HTML

#### 8. Consultar Objetos Pré-Postados
**Método:** `GET /v2/prepostagens`

**Parâmetros:** Combinação de Id/Código/Eticket

#### 9. Cancelar Pré-Postagem
**Método:** `DELETE /v1/prepostagens/{id}`
**Método:** `DELETE /v1/prepostagens/objeto/{codigoObjeto}`

#### 10. Postagem em Lote (Cartas Simples)
**Método:** `POST /v1/prepostagens/lote`

**Método:** `GET /v1/prepostagens/lote/{id}` - Consultar lote

#### 11. Gerar Rótulo de Lote
**Método:** `POST /v1/prepostagens/rotulo`

**Request Body:**
```json
{
  "idsPrePostagem": [
    "PR1JncySxyRO0Eq0OaQp6dSQ",
    "PR2qlXxTEeTkGX4VLJE05Daw",
    "PRdwWpHjB0RXm39yK3tz1y0w"
  ],
  "tipoRotulo": "R"
}
```

**Limite:** Até 6 IDs por requisição para cartas simples

---

## API Pedido Informação

**URL Base:** `https://api.correios.com.br/pedido-informacao`

API para integração com o canal **Fale Conosco** dos Correios.

### Endpoints Nacionais

#### 1. Cadastrar Manifestação Nacional
**Método:** `POST /v1/externo/pedidos/cadastra`

**Request Body:**
```json
{
  "contrato": "1234567890",
  "cartao": "1234567890",
  "telefone": "string",
  "pedidos": [
    {
      "codigoObjeto": "AA123456789BR",
      "emailResposta": "mariasilva@hotmail.com",
      "nomeDestinatario": "Maria da Silva",
      "codigoMotivoReclamacao": 132,
      "tipoEmbalagem": "E",
      "tipoManifestacao": "R"
    }
  ]
}
```

**Parâmetros:**
- `tipoEmbalagem`: **E** = Envelope, **C** = Caixa
- `tipoManifestacao`: **R** = Reclamação, **I** = Solicitação de Ressarcimento
- **Limite:** Até 50 pedidos por requisição

**Motivos de Reclamação:**

| Código | Motivo |
|--------|--------|
| 132 | Remessa/Objeto Postal entregue em local divergente |
| 133 | Remessa/Objeto Postal violada |
| 134 | Remessa/Objeto Postal avariada/danificada |
| 135 | Remessa/Objeto Postal entregue com atraso |
| 136 | Remessa/Objeto Postal devolvida indevidamente |
| 141 | Não recebimento do pedido de confirmação |
| 142 | Remetente não recebeu o pedido de cópia |
| 148 | Remetente não recebeu o AR |
| 211 | Remessa/Objeto Postal não entregue |
| 240 | AR Digital - Imagem não disponível |
| 318 | AR Eletrônico indisponível ou ilegível |
| 1414 | Remessa/Objeto Postal sem tentativa de entrega domiciliar |
| 1432 | Mão Própria entregue a terceiros |

**Response:**
```json
{
  "codigoRetorno": 0,
  "descricaoRetorno": "Olá, sua manifestação foi registrada com sucesso.",
  "numeroLote": "0000000",
  "dataHoraCadastro": "20/04/2023 16:13:15",
  "pi": [
    {
      "codigo do objeto": "AA123456789BR",
      "numero do pi": "123456789",
      "codigo retorno": "0",
      "descrição retorno": "Olá, sua manifestação foi registrada com sucesso."
    }
  ],
  "mensagensPi": 0
}
```

#### 2. Reativar Manifestação Nacional
**Método:** `POST /v1/externo/pedidos/reativa`

**Request Body:**
```json
{
  "contrato": "1234567890",
  "cartao": "1234567890",
  "reativacoes": [
    {
      "protocolo": "98043414",
      "tipoManifestacao": "I",
      "motivoReativacao": "135",
      "observacao": "string"
    }
  ]
}
```

#### 3. Acompanhar Manifestação Nacional
**Método:** `GET /v1/externo/pedidos/acompanha`

**Parâmetros:**
- `contrato` - Número do contrato
- `canal` - Canal (sempre "W")
- `codigodoObjetoOuProtocolo` - Código do objeto ou número do protocolo

**Response:**
```json
{
  "codigoObjeto": "AB000000000BR",
  "numeroPi": "123456789",
  "motivoReclamacaoInicial": "134",
  "descMotivoReclamacaoInicial": "Conteúdo Avariado",
  "motivoReclamacaoFinal": "135",
  "descMotivoReclamacaoFinal": "Conteúdo Avariado",
  "dataAberturaPI": "02/06/2024 18:30:59",
  "dataPostagemObjeto": "10/01/2023 15:10:22",
  "codigoServico": "04790",
  "descricaoServico": "SEDEX 10 à vista",
  "postagemDH": "false",
  "dataUltimoEvento": "30/01/2023 16:28:53",
  "codigoUltimoEvento": "00",
  "tipoUltimoEvento": "BDE",
  "descricaoUltimoEvento": "Entregue",
  "situaçãoManifestacao": "Fechado",
  "houveRecorrencia": "Sim",
  "indicativoProcedencia": "Não Procedente",
  "dataUltimaRecorrencia": "07/06/2024 - 16:00:59",
  "mensagemUltimaResposta": "Olá, informamos que o objeto postal em questão foi entregue",
  "dataUltimaResposta": "07/06/2024 - 16:15:43",
  "tipoManifestacao": "Solicitação de Ressarcimento",
  "registradaNivelServico": "S"
}
```

### Endpoints Internacionais (Correios Packet)

#### 1. Cadastrar Manifestação Internacional
**Método:** `POST /v1/international/requests/register`

**Request Body:**
```json
{
  "contractNumber": "1234567890",
  "postageCard": "1234567890",
  "email": "internationalCompany@hotmail.com",
  "internationalRequests": [
    {
      "trackingNumber": "AA123456789BR",
      "requestReasonCode": 132
    }
  ]
}
```

**Motivos Internacionais:**

| Código | Descrição |
|--------|-----------|
| 132 | Remessa/Objeto Postal entregue em local divergente |
| 133 | Remessa/Objeto postal violada |
| 134 | Remessa/Objeto postal avariada/danificada |
| 136 | Remessa/Objeto postal devolvida indevidamente |
| 211 | Remessa/Objeto postal não entregue |
| 242 | Objeto em revisão de tributos |
| 311 | Objeto em Processo de Desembaraço |
| 312 | Dificuldade com o pagamento de tributos |

#### 2. Reativar Manifestação Internacional
**Método:** `POST /v1/international/requests/reactivate`

**Request Body:**
```json
{
  "contractNumber": "1234567890",
  "postageCard": "1234567890",
  "internationalRequests": [
    {
      "requestCode": "123456789",
      "requestReasonReactivationCode": 132,
      "descriptionReasonReactivation": "string"
    }
  ]
}
```

#### 3. Acompanhar Manifestação Internacional
**Método:** `GET /v1/international/requests/follow-up`

**Parâmetros:**
- `contractNumber` - Número do contrato
- `channel` - Canal (sempre "W")
- `trackingNumberOrProtocol` - Código do objeto ou protocolo

**Observação:** Para métodos internacionais, é possível usar o header `Accept-Language` para escolher entre Português ou Inglês nas respostas.

---

## Códigos de Retorno Comuns

| Código | Descrição |
|--------|-----------|
| 0 | Olá, sua manifestação foi registrada com sucesso |
| 4 | Dados não encontrados na base dos Correios |
| 30 | CPF/CNPJ não informado |
| 31 | CPF/CNPJ inválido |
| 55 | Objeto não pertence ao contrato/cartão informado |
| 121 | Número do contrato não existe |
| 125 | Contrato informado não corresponde ao da postagem |
| 240 | É necessário informar e-mail para resposta |
| 241 | E-mail no formato incorreto |
| 250 | Código do objeto não informado |
| 260 | Código do motivo não informado |
| 510 | Prazo máximo para registro expirado (90 dias) |
| 530 | Entrega ocorreu dentro do prazo previsto |
| 900 | Já existe manifestação registrada para o objeto |
| 999 | Erro durante processamento - Tente novamente |

---

## Sincronismo vs Assincronismo

### Requisição Síncrona
- Aguarda finalização do processamento
- Só permite nova solicitação após resposta
- Pode dar sensação de "congelamento"

### Requisição Assíncrona
- Cliente envia requisição e recebe dados para consultar status
- Permite realizar novas requisições sem aguardar
- Ao final, requisita coleta dos dados processados
- **Recomendado para volumes grandes**

---

## Dicas de Uso no Postman

### 1. Importar Documentação da API

Copie o link da documentação (api-docs) do Correios Web Services e importe no Postman:

1. Vá em **APIs** → **Import**
2. Cole o link da documentação (ex: `https://apihom.correios.com.br/cep/v3/api-docs`)
3. Clique em **Import**

### 2. Criar Ambientes (Environments)

Crie ambientes separados para Homologação e Produção:

**Variável:** `baseUrl`

**Homologação:**
```
https://apihom.correios.com.br/cep
```

**Produção:**
```
https://api.correios.com.br/cep
```

### 3. Utilizar Token em Toda Collection

Na pasta principal da collection:
1. Vá em **Authorization**
2. Selecione **Bearer Token**
3. Cole o token gerado
4. Todos os recursos da pasta herdarão automaticamente (Inherit auth from parent)

---

## Considerações Finais

### Informações Importantes

- **Validade do Token:** 24 horas
- **Prazo de Expiração de Pré-Postagem:** 7 dias corridos
- **Prazo para Manifestações:** 90 dias (contados da entrega ou data prevista)
- **Formato do CEP:** 8 dígitos numéricos (ex: 01001001)
- **Formato do Objeto:** XX999999999XX (ex: AA123456789BR)

### Suporte e Atendimento

Para dúvidas sobre a API, entre em contato com:
- Assistente Comercial de sua região ou contrato
- Central de Atendimento dos Correios (CAC)

**Site:** https://www.correios.com.br/falecomoscorreios/central-de-atendimento

### Documentação Sempre Atualizada

Recomenda-se consultar frequentemente o Correios Web Services, pois as atualizações são dinâmicas e podem incluir novos recursos ou alterações.

---

## Referências

- **Homologação:** https://cwshom.correios.com.br/
- **Produção:** https://cws.correios.com.br/
- **Meu Correios:** Portal de autenticação e gestão de acesso

---

**Documento gerado a partir do Manual de Integração dos Correios**
**Revisão 04/2025 - V2.4**
