import { Request, Response } from 'express';
import prisma from '../config/database';
import { generateOrderPDF } from '../services/pdfService';

/**
 * GET /api/admin/reports/orders/csv
 * Exporta pedidos para CSV
 */
export const exportOrdersCSV = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, startDate, endDate } = req.query;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate as string);
      }
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            supplier: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Gerar CSV
    const headers = [
      'Número do Pedido',
      'Data',
      'Status',
      'Cliente',
      'Email',
      'Telefone',
      'Cidade',
      'Estado',
      'CEP',
      'Itens',
      'Quantidade Total',
      'Subtotal',
      'Frete',
      'Total',
    ].join(',');

    const rows = orders.map((order) => {
      const itemsDescription = order.items
        .map((item) => `${item.name} (${item.quantity}x)`)
        .join('; ');

      const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);

      return [
        order.orderNumber,
        new Date(order.createdAt).toLocaleDateString('pt-BR'),
        order.status,
        `${order.customerFirstName} ${order.customerLastName}`,
        order.customerEmail,
        order.customerPhone,
        order.shippingCity,
        order.shippingState,
        order.shippingZip,
        `"${itemsDescription}"`,
        totalQuantity,
        Number(order.subtotal).toFixed(2),
        Number(order.shipping).toFixed(2),
        Number(order.total).toFixed(2),
      ].join(',');
    });

    const csv = [headers, ...rows].join('\n');

    // Definir headers da resposta
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=pedidos-${new Date().toISOString().split('T')[0]}.csv`
    );

    // Adicionar BOM para UTF-8 (para Excel abrir corretamente)
    res.write('\ufeff');
    res.end(csv);
  } catch (error) {
    console.error('Erro ao exportar CSV:', error);
    res.status(500).json({ error: 'Erro ao exportar relatório CSV' });
  }
};

/**
 * GET /api/admin/reports/orders/pdf
 * Exporta pedidos para PDF
 */
export const exportOrdersPDF = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, startDate, endDate } = req.query;

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate as string);
      }
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100, // Limitar para não gerar PDFs muito grandes
    });

    // Gerar HTML para o PDF
    const html = generateOrdersReportHTML(orders, { status, startDate, endDate });

    // Gerar PDF usando puppeteer
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '10mm',
        bottom: '20mm',
        left: '10mm',
      },
    });

    await browser.close();

    // Enviar PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=relatorio-pedidos-${new Date().toISOString().split('T')[0]}.pdf`
    );
    res.end(pdfBuffer);
  } catch (error) {
    console.error('Erro ao exportar PDF:', error);
    res.status(500).json({ error: 'Erro ao exportar relatório PDF' });
  }
};

/**
 * GET /api/admin/reports/supplier-queue/pdf
 * Exporta fila de fornecedores para PDF
 */
export const exportSupplierQueuePDF = async (req: Request, res: Response): Promise<void> => {
  try {
    const orders = await prisma.order.findMany({
      where: {
        status: {
          in: ['APPROVED', 'PROCESSING'],
        },
      },
      include: {
        items: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
              },
            },
            product: {
              select: {
                name: true,
                imageUrl: true,
              },
            },
            variation: {
              select: {
                color: true,
                size: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Agrupar por fornecedor
    const supplierMap = new Map<string, any>();

    for (const order of orders) {
      for (const item of order.items) {
        const supplierId = item.supplierId;
        const supplierName = item.supplier.name;

        if (!supplierMap.has(supplierId)) {
          supplierMap.set(supplierId, {
            supplierId,
            supplierName,
            orders: [],
          });
        }

        let existingOrder = supplierMap.get(supplierId)!.orders.find(
          (o: any) => o.orderId === order.id
        );

        if (!existingOrder) {
          existingOrder = {
            orderId: order.id,
            orderNumber: order.orderNumber,
            status: order.status,
            customerFirstName: order.customerFirstName,
            customerLastName: order.customerLastName,
            shippingStreet: order.shippingStreet,
            shippingNumber: order.shippingNumber,
            shippingCity: order.shippingCity,
            shippingState: order.shippingState,
            shippingZip: order.shippingZip,
            items: [],
          };
          supplierMap.get(supplierId)!.orders.push(existingOrder);
        }

        existingOrder.items.push({
          name: item.name,
          sku: item.sku,
          colorOrPrint: item.colorOrPrint,
          size: item.size,
          quantity: item.quantity,
        });
      }
    }

    const html = generateSupplierQueueHTML(Array.from(supplierMap.values()));

    // Gerar PDF
    const puppeteer = await import('puppeteer');
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'networkidle0' });

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '10mm',
        bottom: '20mm',
        left: '10mm',
      },
    });

    await browser.close();

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=fila-fornecedores-${new Date().toISOString().split('T')[0]}.pdf`
    );
    res.end(pdfBuffer);
  } catch (error) {
    console.error('Erro ao exportar fila de fornecedores:', error);
    res.status(500).json({ error: 'Erro ao exportar fila de fornecedores' });
  }
};

// Helper: Gerar HTML do relatório de pedidos
function generateOrdersReportHTML(orders: any[], filters: any): string {
  // Exclude cancelled orders from summary calculations (both CANCELLED and CANCELED)
  const activeOrders = orders.filter(order => order.status !== 'CANCELLED' && order.status !== 'CANCELED');
  const totalOrders = activeOrders.length;
  const totalValue = activeOrders.reduce((sum, order) => sum + Number(order.total), 0);

  const ordersHTML = orders
    .map(
      (order) => `
    <tr>
      <td>${order.orderNumber}</td>
      <td>${new Date(order.createdAt).toLocaleDateString('pt-BR')}</td>
      <td><span class="status status-${order.status.toLowerCase()}">${order.status}</span></td>
      <td>${order.customerFirstName} ${order.customerLastName}</td>
      <td>${order.shippingCity} - ${order.shippingState}</td>
      <td>${order.items.length}</td>
      <td>R$ ${Number(order.total).toFixed(2)}</td>
    </tr>
  `
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, sans-serif;
      font-size: 12px;
      color: #333;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
      border-bottom: 3px solid #2563eb;
      padding-bottom: 15px;
    }
    .header h1 {
      margin: 0;
      color: #2563eb;
      font-size: 24px;
    }
    .filters {
      background-color: #f3f4f6;
      padding: 10px;
      margin-bottom: 20px;
      border-radius: 5px;
    }
    .summary {
      display: flex;
      justify-content: space-around;
      margin-bottom: 20px;
      padding: 15px;
      background-color: #eff6ff;
      border-radius: 5px;
    }
    .summary-item {
      text-align: center;
    }
    .summary-item .value {
      font-size: 24px;
      font-weight: bold;
      color: #2563eb;
    }
    .summary-item .label {
      font-size: 12px;
      color: #6b7280;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
    }
    table, th, td {
      border: 1px solid #ddd;
    }
    th {
      background-color: #2563eb;
      color: white;
      padding: 10px;
      text-align: left;
      font-weight: bold;
    }
    td {
      padding: 8px;
    }
    tr:nth-child(even) {
      background-color: #f9fafb;
    }
    .status {
      padding: 4px 8px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 10px;
    }
    .status-pending { background-color: #fef3c7; color: #92400e; }
    .status-approved { background-color: #dbeafe; color: #1e40af; }
    .status-processing { background-color: #e0e7ff; color: #4338ca; }
    .status-shipped { background-color: #d1fae5; color: #065f46; }
    .status-delivered { background-color: #d1fae5; color: #065f46; }
    .status-canceled { background-color: #fee2e2; color: #991b1b; }
    .footer {
      margin-top: 30px;
      text-align: center;
      font-size: 10px;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📊 RELATÓRIO DE PEDIDOS</h1>
    <p>Achados da Vivi - Dropshipping as a Service</p>
    <p>Gerado em: ${new Date().toLocaleString('pt-BR')}</p>
  </div>

  ${
    filters.status || filters.startDate || filters.endDate
      ? `
  <div class="filters">
    <strong>Filtros aplicados:</strong>
    ${filters.status ? `Status: ${filters.status}` : ''}
    ${filters.startDate ? `De: ${new Date(filters.startDate).toLocaleDateString('pt-BR')}` : ''}
    ${filters.endDate ? `Até: ${new Date(filters.endDate).toLocaleDateString('pt-BR')}` : ''}
  </div>
  `
      : ''
  }

  <div class="summary">
    <div class="summary-item">
      <div class="value">${totalOrders}</div>
      <div class="label">Total de Pedidos</div>
    </div>
    <div class="summary-item">
      <div class="value">R$ ${totalValue.toFixed(2)}</div>
      <div class="label">Valor Total</div>
    </div>
    <div class="summary-item">
      <div class="value">R$ ${totalOrders > 0 ? (totalValue / totalOrders).toFixed(2) : '0.00'}</div>
      <div class="label">Ticket Médio</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Nº Pedido</th>
        <th>Data</th>
        <th>Status</th>
        <th>Cliente</th>
        <th>Localização</th>
        <th>Itens</th>
        <th>Total</th>
      </tr>
    </thead>
    <tbody>
      ${ordersHTML || '<tr><td colspan="7" style="text-align: center;">Nenhum pedido encontrado</td></tr>'}
    </tbody>
  </table>

  <div class="footer">
    <p>Este relatório foi gerado automaticamente pelo sistema DSaaS</p>
    <p>&copy; 2025 Achados da Vivi. Todos os direitos reservados.</p>
  </div>
</body>
</html>
  `;
}

// Helper: Gerar HTML da fila de fornecedores
function generateSupplierQueueHTML(suppliers: any[]): string {
  const suppliersHTML = suppliers
    .map(
      (supplier) => `
    <div class="supplier-section">
      <h2>🏭 ${supplier.supplierName}</h2>

      ${supplier.orders
        .map(
          (order: any) => `
        <div class="order-card">
          <div class="order-header">
            <strong>Pedido: ${order.orderNumber}</strong>
            <span class="status status-${order.status.toLowerCase()}">${order.status}</span>
          </div>

          <div class="customer-info">
            <p><strong>Cliente:</strong> ${order.customerFirstName} ${order.customerLastName}</p>
            <p><strong>Endereço:</strong> ${order.shippingStreet}${order.shippingNumber ? ', ' + order.shippingNumber : ''}</p>
            <p>${order.shippingCity} - ${order.shippingState} - CEP: ${order.shippingZip}</p>
          </div>

          <table class="items-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th>Cor/Estampa</th>
                <th>Tamanho</th>
                <th style="text-align: center;">Qtd</th>
              </tr>
            </thead>
            <tbody>
              ${order.items
                .map(
                  (item: any) => `
                <tr>
                  <td>${item.name}</td>
                  <td><code>${item.sku}</code></td>
                  <td>${item.colorOrPrint || '-'}</td>
                  <td>${item.size || '-'}</td>
                  <td style="text-align: center;"><strong>${item.quantity}</strong></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `
        )
        .join('')}
    </div>
    <div class="page-break"></div>
  `
    )
    .join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: Arial, sans-serif;
      font-size: 11px;
      color: #333;
      line-height: 1.4;
    }
    .header {
      text-align: center;
      margin-bottom: 20px;
      border-bottom: 3px solid #2563eb;
      padding-bottom: 10px;
    }
    .header h1 {
      margin: 0;
      color: #2563eb;
      font-size: 20px;
    }
    .supplier-section {
      margin-bottom: 30px;
    }
    .supplier-section h2 {
      background-color: #2563eb;
      color: white;
      padding: 10px;
      margin: 0 0 15px 0;
    }
    .order-card {
      border: 2px solid #e5e7eb;
      border-radius: 5px;
      padding: 10px;
      margin-bottom: 15px;
      background-color: #f9fafb;
    }
    .order-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      padding-bottom: 10px;
      border-bottom: 1px solid #d1d5db;
    }
    .customer-info {
      margin-bottom: 10px;
      padding: 8px;
      background-color: white;
      border-radius: 4px;
    }
    .customer-info p {
      margin: 4px 0;
    }
    .items-table {
      width: 100%;
      border-collapse: collapse;
      background-color: white;
    }
    .items-table th {
      background-color: #eff6ff;
      color: #1e40af;
      padding: 8px;
      text-align: left;
      font-weight: bold;
      border: 1px solid #ddd;
    }
    .items-table td {
      padding: 6px 8px;
      border: 1px solid #ddd;
    }
    .items-table code {
      background-color: #f3f4f6;
      padding: 2px 6px;
      border-radius: 3px;
      font-family: monospace;
      font-size: 10px;
    }
    .status {
      padding: 4px 8px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 10px;
    }
    .status-approved { background-color: #dbeafe; color: #1e40af; }
    .status-processing { background-color: #e0e7ff; color: #4338ca; }
    .page-break {
      page-break-after: always;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>📦 FILA DE PICKING - FORNECEDORES</h1>
    <p>Achados da Vivi</p>
    <p>Gerado em: ${new Date().toLocaleString('pt-BR')}</p>
  </div>

  ${suppliersHTML || '<p style="text-align: center;">Nenhum pedido na fila</p>'}
</body>
</html>
  `;
}
