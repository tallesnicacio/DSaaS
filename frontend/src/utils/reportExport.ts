import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { Order, Product, Supplier } from '../types';

// PDF Export Functions
export function exportOrdersToPDF(orders: Order[], suppliers: Supplier[]) {
  const doc = new jsPDF();

  // Add title
  doc.setFontSize(18);
  doc.text('Relatório de Pedidos', 14, 20);

  // Add date
  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 28);

  // Prepare table data
  const tableData = orders.map(order => {
    const supplier = suppliers.find(s => s.id === order.supplierId);
    return [
      order.orderNumber,
      order.customerName,
      supplier?.name || 'N/A',
      order.status,
      `R$ ${Number(order.total).toFixed(2)}`,
      new Date(order.createdAt).toLocaleDateString('pt-BR'),
    ];
  });

  // Add table
  autoTable(doc, {
    head: [['Número', 'Cliente', 'Fornecedor', 'Status', 'Total', 'Data']],
    body: tableData,
    startY: 35,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  // Add summary
  const finalY = (doc as any).lastAutoTable.finalY || 35;
  doc.setFontSize(12);
  doc.text(`Total de Pedidos: ${orders.length}`, 14, finalY + 10);
  const totalRevenue = orders.reduce((sum, o) => sum + Number(o.total), 0);
  doc.text(`Receita Total: R$ ${totalRevenue.toFixed(2)}`, 14, finalY + 17);

  // Save PDF
  doc.save(`relatorio-pedidos-${new Date().toISOString().split('T')[0]}.pdf`);
}

export function exportProductsToPDF(products: Product[], suppliers: Supplier[]) {
  const doc = new jsPDF();

  // Add title
  doc.setFontSize(18);
  doc.text('Relatório de Produtos', 14, 20);

  // Add date
  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 28);

  // Prepare table data
  const tableData = products.map(product => {
    const supplier = suppliers.find(s => s.id === product.supplierId);
    return [
      product.name.substring(0, 30),
      product.sku,
      supplier?.name || 'N/A',
      `R$ ${Number(product.price).toFixed(2)}`,
      product.stock.toString(),
      product.active ? 'Sim' : 'Não',
    ];
  });

  // Add table
  autoTable(doc, {
    head: [['Nome', 'SKU', 'Fornecedor', 'Preço', 'Estoque', 'Ativo']],
    body: tableData,
    startY: 35,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  // Add summary
  const finalY = (doc as any).lastAutoTable.finalY || 35;
  doc.setFontSize(12);
  doc.text(`Total de Produtos: ${products.length}`, 14, finalY + 10);
  doc.text(`Produtos Ativos: ${products.filter(p => p.active).length}`, 14, finalY + 17);
  const totalValue = products.reduce((sum, p) => sum + (Number(p.price) * p.stock), 0);
  doc.text(`Valor Total em Estoque: R$ ${totalValue.toFixed(2)}`, 14, finalY + 24);

  // Save PDF
  doc.save(`relatorio-produtos-${new Date().toISOString().split('T')[0]}.pdf`);
}

export function exportSuppliersToPDF(suppliers: Supplier[]) {
  const doc = new jsPDF();

  // Add title
  doc.setFontSize(18);
  doc.text('Relatório de Fornecedores', 14, 20);

  // Add date
  doc.setFontSize(10);
  doc.text(`Gerado em: ${new Date().toLocaleDateString('pt-BR')}`, 14, 28);

  // Prepare table data
  const tableData = suppliers.map(supplier => [
    supplier.name,
    supplier.email || 'N/A',
    supplier.phone || 'N/A',
    supplier.active ? 'Sim' : 'Não',
  ]);

  // Add table
  autoTable(doc, {
    head: [['Nome', 'Email', 'Telefone', 'Ativo']],
    body: tableData,
    startY: 35,
    styles: { fontSize: 10 },
    headStyles: { fillColor: [59, 130, 246] },
  });

  // Add summary
  const finalY = (doc as any).lastAutoTable.finalY || 35;
  doc.setFontSize(12);
  doc.text(`Total de Fornecedores: ${suppliers.length}`, 14, finalY + 10);
  doc.text(`Fornecedores Ativos: ${suppliers.filter(s => s.active).length}`, 14, finalY + 17);

  // Save PDF
  doc.save(`relatorio-fornecedores-${new Date().toISOString().split('T')[0]}.pdf`);
}

// Excel Export Functions
export function exportOrdersToExcel(orders: Order[], suppliers: Supplier[]) {
  // Prepare data
  const data = orders.map(order => {
    const supplier = suppliers.find(s => s.id === order.supplierId);
    return {
      'Número do Pedido': order.orderNumber,
      'Cliente': order.customerName,
      'Email': order.customerEmail || 'N/A',
      'Telefone': order.customerPhone || 'N/A',
      'Fornecedor': supplier?.name || 'N/A',
      'Status': order.status,
      'Total': Number(order.total),
      'Frete': Number(order.shipping),
      'Endereço': order.shippingStreet,
      'Cidade': order.shippingCity,
      'Estado': order.shippingState,
      'CEP': order.shippingZip,
      'Data': new Date(order.createdAt).toLocaleDateString('pt-BR'),
      'Observações': order.notes || '',
    };
  });

  // Create workbook
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Pedidos');

  // Set column widths
  const colWidths = [
    { wch: 15 }, // Número do Pedido
    { wch: 25 }, // Cliente
    { wch: 25 }, // Email
    { wch: 15 }, // Telefone
    { wch: 20 }, // Fornecedor
    { wch: 12 }, // Status
    { wch: 12 }, // Total
    { wch: 10 }, // Frete
    { wch: 30 }, // Endereço
    { wch: 15 }, // Cidade
    { wch: 8 },  // Estado
    { wch: 12 }, // CEP
    { wch: 12 }, // Data
    { wch: 30 }, // Observações
  ];
  ws['!cols'] = colWidths;

  // Save file
  XLSX.writeFile(wb, `relatorio-pedidos-${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportProductsToExcel(products: Product[], suppliers: Supplier[]) {
  // Prepare data
  const data = products.map(product => {
    const supplier = suppliers.find(s => s.id === product.supplierId);
    return {
      'Nome': product.name,
      'Descrição': product.description || '',
      'SKU': product.sku,
      'Fornecedor': supplier?.name || 'N/A',
      'Preço': Number(product.price),
      'Custo': product.cost ? Number(product.cost) : 0,
      'Estoque': product.stock,
      'Ativo': product.active ? 'Sim' : 'Não',
      'Margem': product.cost ? ((Number(product.price) - Number(product.cost)) / Number(product.price) * 100).toFixed(2) + '%' : 'N/A',
    };
  });

  // Create workbook
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Produtos');

  // Set column widths
  const colWidths = [
    { wch: 30 }, // Nome
    { wch: 40 }, // Descrição
    { wch: 15 }, // SKU
    { wch: 20 }, // Fornecedor
    { wch: 12 }, // Preço
    { wch: 12 }, // Custo
    { wch: 10 }, // Estoque
    { wch: 8 },  // Ativo
    { wch: 10 }, // Margem
  ];
  ws['!cols'] = colWidths;

  // Save file
  XLSX.writeFile(wb, `relatorio-produtos-${new Date().toISOString().split('T')[0]}.xlsx`);
}

export function exportSuppliersToExcel(suppliers: Supplier[]) {
  // Prepare data
  const data = suppliers.map(supplier => ({
    'Nome': supplier.name,
    'Email': supplier.email || '',
    'Telefone': supplier.phone || '',
    'Endereço': supplier.address || '',
    'Ativo': supplier.active ? 'Sim' : 'Não',
  }));

  // Create workbook
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Fornecedores');

  // Set column widths
  const colWidths = [
    { wch: 30 }, // Nome
    { wch: 30 }, // Email
    { wch: 15 }, // Telefone
    { wch: 40 }, // Endereço
    { wch: 8 },  // Ativo
  ];
  ws['!cols'] = colWidths;

  // Save file
  XLSX.writeFile(wb, `relatorio-fornecedores-${new Date().toISOString().split('T')[0]}.xlsx`);
}
