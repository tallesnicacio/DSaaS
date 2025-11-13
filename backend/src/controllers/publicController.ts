import { Request, Response } from 'express';
import prisma from '../config/database';
import { serializeOrderForPublic } from '../middleware/serialization';
import { logAction } from '../services/auditLogService';
import {
  calculateShipping,
  calculateTotalWeight,
  dimensoesPadrao
} from '../services/shippingService';
import { sendWhatsApp, isWhatsAppReady } from '../services/whatsappService';

/**
 * GET /api/public/catalog
 * Retorna catálogo público de produtos com variações
 */
export const getPublicCatalog = async (req: Request, res: Response): Promise<void> => {
  try {
    // Filtros opcionais via query parameters
    const { gender } = req.query;

    // Construir where clause
    const where: any = {
      active: true,
    };

    // Adicionar filtro de gênero se fornecido
    if (gender && ['MASCULINO', 'FEMININO', 'UNISSEX'].includes(gender as string)) {
      where.gender = gender as string;
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
        variations: {
          where: {
            active: true,
          },
          orderBy: [
            { color: 'asc' },
            { size: 'asc' },
          ],
        },
        images: {
          orderBy: {
            order: 'asc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.json(products);
  } catch (error) {
    console.error('Erro ao buscar catálogo público:', error);
    res.status(500).json({ error: 'Erro ao buscar catálogo' });
  }
};

/**
 * POST /api/public/checkout
 * Cria um novo pedido sem necessidade de login
 */
export const createPublicOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      customerFirstName,
      customerLastName,
      customerEmail,
      customerPhone,
      deliveryType,
      shippingStreet,
      shippingNumber,
      shippingDistrict,
      shippingCity,
      shippingState,
      shippingZip,
      shippingComplement,
      paymentMethod,
      items, // Array de { productId, variationId?, quantity }
      notes,
    } = req.body;

    // Validação básica
    if (!customerFirstName || !customerLastName || !customerPhone) {
      res.status(400).json({ error: 'Dados do cliente incompletos' });
      return;
    }

    // Validar endereço apenas se for DELIVERY
    const isPickup = deliveryType === 'PICKUP';
    if (!isPickup && (!shippingStreet || !shippingCity || !shippingState || !shippingZip)) {
      res.status(400).json({ error: 'Endereço de entrega incompleto' });
      return;
    }

    if (!items || items.length === 0) {
      res.status(400).json({ error: 'Pedido deve conter ao menos um item' });
      return;
    }

    // Buscar produtos e variações para calcular preços e validar estoque
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId },
        include: {
          variations: true,
        },
      });

      if (!product || !product.active) {
        res.status(400).json({ error: `Produto ${item.productId} não encontrado ou inativo` });
        return;
      }

      let variation = null;
      let sku = product.sku;
      let price = product.price;
      let colorOrPrint = null;
      let size = null;

      // Se tem variação, buscar dados da variação
      if (item.variationId) {
        variation = product.variations.find(v => v.id === item.variationId);
        if (!variation || !variation.active) {
          res.status(400).json({ error: `Variação ${item.variationId} não encontrada ou inativa` });
          return;
        }
        sku = variation.sku;
        colorOrPrint = variation.color;
        size = variation.size;
      }

      // Calcular subtotal do item
      const itemTotal = Number(price) * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        productId: product.id,
        variationId: variation?.id,
        supplierId: product.supplierId,
        name: product.name,
        sku,
        colorOrPrint,
        size,
        quantity: item.quantity,
        unitPrice: price,
      });
    }

    // Calcular frete apenas se for DELIVERY
    let shipping = 0;
    let shippingService = null;
    let shippingDays = null;

    if (isPickup) {
      // Retirada no local - sem frete
      shipping = 0;
      shippingService = 'Retirada no Local';
      shippingDays = 0;
    } else {
      // CEP de origem (configurar no .env)
      const cepOrigem = process.env.SHIPPING_ORIGIN_ZIP || '01310100'; // CEP padrão da Av. Paulista, SP

      try {
        // Calcular peso total do pedido
        const peso = calculateTotalWeight(items);

        // Calcular frete usando API dos Correios
        const freteOpcoes = await calculateShipping({
          cepOrigem,
          cepDestino: shippingZip,
          peso,
          formato: dimensoesPadrao.formato,
          comprimento: dimensoesPadrao.comprimento,
          altura: dimensoesPadrao.altura,
          largura: dimensoesPadrao.largura,
        });

        // Usar a opção mais barata (geralmente PAC)
        if (freteOpcoes.length > 0) {
          const freteEscolhido = freteOpcoes[0];
          shipping = freteEscolhido.price;
          shippingService = freteEscolhido.serviceName;
          shippingDays = freteEscolhido.deliveryDays;
        }
      } catch (error) {
        console.error('Erro ao calcular frete:', error);
        // Se falhar, usar valor padrão
        shipping = 15.0;
        shippingService = 'Frete padrão';
        shippingDays = 7;
      }
    }

    // Total
    const total = subtotal + shipping;

    // Gerar número do pedido (ex: ORD-20250111-ABCD)
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomStr = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderNumber = `ORD-${dateStr}-${randomStr}`;

    // Criar pedido
    const order = await prisma.order.create({
      data: {
        orderNumber,
        status: 'PENDING',
        customerFirstName,
        customerLastName,
        customerEmail,
        customerPhone,
        deliveryType: isPickup ? 'PICKUP' : 'DELIVERY',
        shippingStreet,
        shippingNumber,
        shippingDistrict,
        shippingCity,
        shippingState,
        shippingZip,
        shippingComplement,
        shippingService,
        shippingDays,
        paymentMethod,
        paymentStatus: 'PENDING',
        subtotal,
        shipping,
        total,
        notes,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: {
          include: {
            product: true,
            variation: true,
          },
        },
      },
    });

    // Log de criação de pedido
    await logAction({
      entity: 'Order',
      entityId: order.id,
      action: 'CREATE',
      metadata: {
        source: 'public_checkout',
        itemsCount: orderItems.length,
        total: Number(total),
      },
    });

    // Enviar notificação via WhatsApp
    try {
      const whatsappNumber = '+5527999639996';

      // Formatar lista de produtos com cores e tamanhos
      let produtosTexto = '';
      order.items.forEach((item, index) => {
        produtosTexto += `\n${index + 1}. ${item.name}`;
        if (item.colorOrPrint) {
          produtosTexto += ` - Cor: ${item.colorOrPrint}`;
        }
        if (item.size) {
          produtosTexto += ` - Tamanho: ${item.size}`;
        }
        produtosTexto += ` (${item.quantity}x)`;
      });

      // Montar mensagem
      const mensagem = `🛍️ *NOVO PEDIDO - ${order.orderNumber}*\n\n` +
        `👤 *Cliente:*\n` +
        `Nome: ${customerFirstName} ${customerLastName}\n` +
        `Email: ${customerEmail}\n` +
        `Telefone: ${customerPhone}\n\n` +
        `📍 *Endereço de Entrega:*\n` +
        `${shippingStreet}${shippingNumber ? ', ' + shippingNumber : ''}\n` +
        `${shippingDistrict ? shippingDistrict + ' - ' : ''}${shippingCity}/${shippingState}\n` +
        `CEP: ${shippingZip}\n` +
        `${shippingComplement ? 'Complemento: ' + shippingComplement + '\n' : ''}\n` +
        `📦 *Produtos:*${produtosTexto}\n\n` +
        `💰 *Valores:*\n` +
        `Subtotal: R$ ${Number(subtotal).toFixed(2)}\n` +
        `Frete: R$ ${Number(shipping).toFixed(2)}${shippingService ? ' (' + shippingService + ')' : ''}\n` +
        `*Total: R$ ${Number(total).toFixed(2)}*\n\n` +
        `${notes ? `📝 *Observações:* ${notes}\n\n` : ''}` +
        `🔗 Acompanhe em: https://seusite.com.br/track/${order.publicHash}`;

      if (isWhatsAppReady()) {
        await sendWhatsApp(whatsappNumber, mensagem);
        console.log(`✅ WhatsApp enviado para ${whatsappNumber} - Pedido ${order.orderNumber}`);
      } else {
        console.warn('⚠️ WhatsApp não está pronto. Mensagem não enviada.');
        console.log('Mensagem que seria enviada:', mensagem);
      }
    } catch (whatsappError) {
      console.error('Erro ao enviar WhatsApp:', whatsappError);
      // Não bloquear o pedido se o WhatsApp falhar
    }

    // Retornar pedido criado com publicHash para tracking
    res.status(201).json({
      orderId: order.id,
      orderNumber: order.orderNumber,
      publicHash: order.publicHash,
      total: order.total,
      message: 'Pedido criado com sucesso!',
    });
  } catch (error) {
    console.error('Erro ao criar pedido público:', error);
    res.status(500).json({ error: 'Erro ao criar pedido' });
  }
};

/**
 * GET /api/public/orders/:publicHash
 * Rastreia status do pedido usando o hash público
 */
export const trackPublicOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { publicHash } = req.params;

    const order = await prisma.order.findUnique({
      where: {
        publicHash,
      },
      include: {
        items: true,
        shipment: true,
      },
    });

    if (!order) {
      res.status(404).json({ error: 'Pedido não encontrado' });
      return;
    }

    // Log de visualização pública
    await logAction({
      entity: 'Order',
      entityId: order.id,
      action: 'VIEW',
      metadata: {
        source: 'public_tracking',
      },
    });

    // Serializar para visualização pública (sem dados sensíveis)
    const serializedOrder = serializeOrderForPublic(order);

    res.json({
      ...serializedOrder,
      shipment: order.shipment
        ? {
            carrier: order.shipment.carrier,
            trackingCode: order.shipment.trackingCode,
            shippedAt: order.shipment.shippedAt,
            deliveredAt: order.shipment.deliveredAt,
          }
        : null,
    });
  } catch (error) {
    console.error('Erro ao rastrear pedido público:', error);
    res.status(500).json({ error: 'Erro ao rastrear pedido' });
  }
};

/**
 * GET /api/public/cep/:cep
 * Busca endereço por CEP usando ViaCEP
 */
export const searchCEP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cep } = req.params;

    const { getAddressByCEP } = await import('../services/shippingService');
    const address = await getAddressByCEP(cep);

    if (!address) {
      res.status(404).json({ error: 'CEP não encontrado' });
      return;
    }

    res.json({
      cep: address.cep,
      street: address.logradouro,
      district: address.bairro,
      city: address.localidade,
      state: address.uf,
      complement: address.complemento,
    });
  } catch (error) {
    console.error('Erro ao buscar CEP:', error);
    res.status(500).json({ error: 'Erro ao buscar CEP' });
  }
};

/**
 * POST /api/public/shipping
 * Calcula frete baseado no CEP de destino e itens do carrinho
 */
export const calculateShippingCost = async (req: Request, res: Response): Promise<void> => {
  try {
    const { cepDestino, items } = req.body;

    if (!cepDestino) {
      res.status(400).json({ error: 'CEP de destino é obrigatório' });
      return;
    }

    if (!items || items.length === 0) {
      res.status(400).json({ error: 'Itens do carrinho são obrigatórios' });
      return;
    }

    // Importar serviços
    const {
      calculateShipping,
      calculateTotalWeight,
      dimensoesPadrao,
    } = await import('../services/shippingService');

    // CEP de origem (sua loja) - pode vir do .env
    const cepOrigem = process.env.STORE_ZIP_CODE || '29100000'; // CEP padrão de Vila Velha/ES

    // Calcular peso total
    const pesoTotal = calculateTotalWeight(items);

    // Calcular frete
    const freteOptions = await calculateShipping({
      cepOrigem,
      cepDestino,
      peso: pesoTotal,
      ...dimensoesPadrao,
    });

    res.json({
      options: freteOptions,
      weight: pesoTotal,
    });
  } catch (error) {
    console.error('Erro ao calcular frete:', error);
    res.status(500).json({ error: 'Erro ao calcular frete' });
  }
};
