import axios from 'axios';
import { calcularPrecoPrazo, consultarCep } from 'correios-brasil';

// Interface para resposta do ViaCEP
interface ViaCEPResponse {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
  erro?: boolean;
}

// Interface para cálculo de frete dos Correios
interface FreteCalculation {
  service: string;
  serviceName: string;
  price: number;
  deliveryDays: number;
  error?: string;
}

// Códigos de serviço dos Correios
const CORREIOS_SERVICES = {
  PAC: '04510',       // PAC sem contrato
  SEDEX: '04014',     // SEDEX sem contrato
  PAC_CONTRATO: '04669',   // PAC com contrato (precisa credenciais)
  SEDEX_CONTRATO: '04162', // SEDEX com contrato (precisa credenciais)
};

// URL base da API oficial dos Correios
const CORREIOS_API_URL = 'https://api.correios.com.br';

/**
 * Busca informações de endereço por CEP
 * Usa ViaCEP (gratuito e sem autenticação necessária)
 */
export async function getAddressByCEP(cep: string): Promise<ViaCEPResponse | null> {
  try {
    // Remove caracteres não numéricos
    const cleanCEP = cep.replace(/\D/g, '');

    if (cleanCEP.length !== 8) {
      throw new Error('CEP inválido');
    }

    // Usar ViaCEP (gratuito e confiável)
    const response = await axios.get(`https://viacep.com.br/ws/${cleanCEP}/json/`);

    if (response.data.erro) {
      return null;
    }

    return response.data;
  } catch (error) {
    console.error('Erro ao buscar CEP:', error);
    return null;
  }
}

/**
 * Calcula frete usando API oficial dos Correios com token
 */
export async function calculateShipping(params: {
  cepOrigem: string;
  cepDestino: string;
  peso: number; // em kg
  formato: number; // 1=caixa/pacote, 2=rolo/prisma, 3=envelope
  comprimento: number; // em cm
  altura: number; // em cm
  largura: number; // em cm
  diametro?: number; // em cm (apenas para formato 2)
}): Promise<FreteCalculation[]> {
  try {
    const cepOrigem = params.cepOrigem.replace(/\D/g, '');
    const cepDestino = params.cepDestino.replace(/\D/g, '');

    // Validações
    if (cepOrigem.length !== 8 || cepDestino.length !== 8) {
      throw new Error('CEP inválido');
    }

    // Validar dimensões mínimas dos Correios
    const comprimento = Math.max(params.comprimento, 16);
    const altura = Math.max(params.altura, 2);
    const largura = Math.max(params.largura, 11);
    const peso = Math.max(params.peso, 0.3); // Peso mínimo 300g

    // Token da API dos Correios
    const token = process.env.CORREIOS_TOKEN;

    if (!token) {
      console.warn('Token dos Correios não configurado, usando cálculo simulado');
      return calculateShippingSimulated(params);
    }

    try {
      // Códigos dos serviços dos Correios na nova API
      // 03298 = PAC, 03220 = SEDEX
      const servicos = ['03298', '03220'];
      const services: FreteCalculation[] = [];

      for (const codigoServico of servicos) {
        try {
          // Chamar API oficial dos Correios v2
          const response = await axios.post(
            `${CORREIOS_API_URL}/preco/v1/nacional`,
            {
              cepOrigem,
              cepDestino,
              psObjeto: peso.toString(),
              tpObjeto: params.formato.toString(),
              comprimento: comprimento.toString(),
              largura: largura.toString(),
              altura: altura.toString(),
              diametro: params.diametro?.toString() || '0',
              servicosAdicionais: [],
              vlDeclarado: '0',
            },
            {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              params: {
                codigo: codigoServico,
              },
            }
          );

          if (response.data && !response.data.erro) {
            const data = response.data;

            services.push({
              service: codigoServico === '03298' ? 'PAC' : 'SEDEX',
              serviceName: codigoServico === '03298'
                ? 'PAC (Encomenda Normal)'
                : 'SEDEX (Encomenda Expressa)',
              price: parseFloat(data.pcFinal || data.valor || '0'),
              deliveryDays: parseInt(data.prazoEntrega || '0'),
            });
          }
        } catch (serviceError: any) {
          console.warn(`Erro ao calcular ${codigoServico}:`, serviceError.message);
          if (serviceError.response) {
            console.warn('Resposta da API:', serviceError.response.data);
          }
        }
      }

      // Se conseguiu calcular pelo menos um serviço, retornar
      if (services.length > 0) {
        return services.sort((a, b) => a.price - b.price);
      }

      // Se não conseguiu nenhum serviço, usar cálculo simulado
      console.warn('API dos Correios não retornou resultados, usando cálculo simulado');
      return calculateShippingSimulated(params);
    } catch (correiosError: any) {
      console.error('Erro na API dos Correios:', correiosError.message);
      // Fallback para cálculo simulado
      return calculateShippingSimulated(params);
    }
  } catch (error) {
    console.error('Erro ao calcular frete:', error);
    return [
      {
        service: 'ERROR',
        serviceName: 'Erro ao calcular frete',
        price: 0,
        deliveryDays: 0,
        error: 'Não foi possível calcular o frete. Entre em contato.',
      },
    ];
  }
}

/**
 * Cálculo simulado de frete (fallback)
 * Usado quando a API dos Correios está indisponível
 */
function calculateShippingSimulated(params: {
  cepOrigem: string;
  cepDestino: string;
  peso: number;
}): FreteCalculation[] {
  const cepOrigem = params.cepOrigem.replace(/\D/g, '');
  const cepDestino = params.cepDestino.replace(/\D/g, '');

  // Cálculo PAC
  const precoBase = 15.0;
  const precoPorKg = 5.0;
  const pesoAdicional = Math.max(0, params.peso - 1);

  const distancia = Math.abs(parseInt(cepOrigem.substring(0, 5)) - parseInt(cepDestino.substring(0, 5)));
  const fatorDistancia = distancia > 10000 ? 10 : distancia > 5000 ? 5 : 0;

  const precoPAC = precoBase + (pesoAdicional * precoPorKg) + fatorDistancia;
  const precoSEDEX = Math.round(precoPAC * 1.5 * 100) / 100;

  // Prazos
  let prazoPAC = 5;
  let prazoSEDEX = 2;

  if (distancia < 1000) {
    prazoPAC = 5;
    prazoSEDEX = 2;
  } else if (distancia < 5000) {
    prazoPAC = 8;
    prazoSEDEX = 3;
  } else if (distancia < 10000) {
    prazoPAC = 12;
    prazoSEDEX = 5;
  } else {
    prazoPAC = 15;
    prazoSEDEX = 7;
  }

  return [
    {
      service: 'PAC',
      serviceName: 'PAC (Encomenda Normal) - Estimado',
      price: precoPAC,
      deliveryDays: prazoPAC,
    },
    {
      service: 'SEDEX',
      serviceName: 'SEDEX (Encomenda Expressa) - Estimado',
      price: precoSEDEX,
      deliveryDays: prazoSEDEX,
    },
  ];
}

/**
 * Calcula peso total do pedido
 * Você pode adicionar peso no produto ou usar valores padrão
 */
export function calculateTotalWeight(items: Array<{ quantity: number }>): number {
  // Peso médio estimado por item: 0.5kg
  const pesoMedioPorItem = 0.5;
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const peso = totalItems * pesoMedioPorItem;

  // Garantir peso mínimo dos Correios (300g)
  return Math.max(peso, 0.3);
}

/**
 * Dimensões padrão para cálculo de frete
 * Ajuste conforme seus produtos
 */
export const dimensoesPadrao = {
  formato: 1, // Caixa/pacote
  comprimento: 30, // cm - mínimo 16cm
  altura: 10, // cm - mínimo 2cm
  largura: 20, // cm - mínimo 11cm
};

/**
 * Valida se as dimensões atendem aos requisitos dos Correios
 */
export function validateDimensions(params: {
  comprimento: number;
  altura: number;
  largura: number;
  peso: number;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  // Validações dos Correios
  if (params.comprimento < 16 || params.comprimento > 105) {
    errors.push('Comprimento deve estar entre 16 e 105 cm');
  }

  if (params.altura < 2 || params.altura > 105) {
    errors.push('Altura deve estar entre 2 e 105 cm');
  }

  if (params.largura < 11 || params.largura > 105) {
    errors.push('Largura deve estar entre 11 e 105 cm');
  }

  // Soma das dimensões não pode exceder 200cm
  const soma = params.comprimento + params.altura + params.largura;
  if (soma > 200) {
    errors.push('Soma das dimensões não pode exceder 200 cm');
  }

  // Peso entre 0.3kg e 30kg
  if (params.peso < 0.3 || params.peso > 30) {
    errors.push('Peso deve estar entre 0.3 kg e 30 kg');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
