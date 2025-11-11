import puppeteer from 'puppeteer';
import { Order, Supplier, OrderItem, Product } from '@prisma/client';

type OrderWithDetails = Order & {
  items: (OrderItem & {
    product: Product;
  })[];
  supplier: Supplier;
};

export const generateOrderPDF = async (order: OrderWithDetails): Promise<Buffer> => {
  const html = generateOrderHTML(order);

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

  return pdfBuffer;
};

const generateOrderHTML = (order: OrderWithDetails): string => {
  const itemsHTML = order.items
    .map(
      (item) => `
    <tr>
      <td>${item.product.name}</td>
      <td>${item.product.sku}</td>
      <td style="text-align: center;">${item.quantity}</td>
      <td style="text-align: right;">R$ ${Number(item.price).toFixed(2)}</td>
      <td style="text-align: right;">R$ ${(Number(item.price) * item.quantity).toFixed(2)}</td>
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
      line-height: 1.6;
    }
    .header {
      text-align: center;
      margin-bottom: 30px;
      border-bottom: 2px solid #333;
      padding-bottom: 10px;
    }
    .header h1 {
      margin: 0;
      color: #2563eb;
    }
    .section {
      margin-bottom: 20px;
    }
    .section-title {
      background-color: #f3f4f6;
      padding: 8px;
      font-weight: bold;
      margin-bottom: 10px;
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
      background-color: #f3f4f6;
      padding: 8px;
      text-align: left;
    }
    td {
      padding: 8px;
    }
    .totals {
      margin-top: 20px;
      text-align: right;
    }
    .totals table {
      margin-left: auto;
      width: 300px;
    }
    .total-row {
      font-weight: bold;
      background-color: #f3f4f6;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>PEDIDO DE DROPSHIPPING</h1>
    <p>Pedido #${order.orderNumber}</p>
  </div>

  <div class="section">
    <div class="section-title">📦 INFORMAÇÕES DO FORNECEDOR</div>
    <p><strong>Nome:</strong> ${order.supplier.name}</p>
    <p><strong>Email:</strong> ${order.supplier.email || 'N/A'}</p>
    <p><strong>Telefone:</strong> ${order.supplier.phone || 'N/A'}</p>
  </div>

  <div class="section">
    <div class="section-title">👤 INFORMAÇÕES DO CLIENTE</div>
    <p><strong>Nome:</strong> ${order.customerName}</p>
    <p><strong>Email:</strong> ${order.customerEmail || 'N/A'}</p>
    <p><strong>Telefone:</strong> ${order.customerPhone || 'N/A'}</p>
  </div>

  <div class="section">
    <div class="section-title">📍 ENDEREÇO DE ENTREGA</div>
    <p>${order.shippingStreet}</p>
    <p>${order.shippingCity} - ${order.shippingState}</p>
    <p>CEP: ${order.shippingZip}</p>
    <p>${order.shippingCountry}</p>
  </div>

  <div class="section">
    <div class="section-title">🛍️ ITENS DO PEDIDO</div>
    <table>
      <thead>
        <tr>
          <th>Produto</th>
          <th>SKU</th>
          <th style="text-align: center;">Quantidade</th>
          <th style="text-align: right;">Preço Unit.</th>
          <th style="text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHTML}
      </tbody>
    </table>
  </div>

  <div class="totals">
    <table>
      <tr>
        <td>Subtotal:</td>
        <td style="text-align: right;">R$ ${Number(order.subtotal).toFixed(2)}</td>
      </tr>
      <tr>
        <td>Frete:</td>
        <td style="text-align: right;">R$ ${Number(order.shipping).toFixed(2)}</td>
      </tr>
      <tr class="total-row">
        <td>Total:</td>
        <td style="text-align: right;">R$ ${Number(order.total).toFixed(2)}</td>
      </tr>
    </table>
  </div>

  ${order.notes ? `
  <div class="section">
    <div class="section-title">📝 OBSERVAÇÕES</div>
    <p>${order.notes}</p>
  </div>
  ` : ''}

  <div style="margin-top: 30px; text-align: center; font-size: 10px; color: #666;">
    <p>Este pedido foi gerado automaticamente pelo sistema DSaaS</p>
    <p>Data de geração: ${new Date().toLocaleString('pt-BR')}</p>
  </div>
</body>
</html>
  `;
};
