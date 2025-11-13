import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';
import { Order, Product, Supplier } from '../types';
import { Package, ShoppingCart, TrendingUp, DollarSign, Calendar, AlertCircle } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { DashboardSkeleton } from '../components/SkeletonLoader';
import { useState } from 'react';

export default function Dashboard() {
  const [dateRange, setDateRange] = useState<'7d' | '30d' | '90d' | 'all'>('30d');

  const { data: orders, isLoading: ordersLoading, error: ordersError } = useQuery<Order[]>({
    queryKey: ['admin-orders'],
    queryFn: async () => {
      const response = await api.get('/admin/orders');
      return response.data;
    },
  });

  const { data: products, isLoading: productsLoading, error: productsError } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.get('/products');
      return response.data;
    },
  });

  const { data: suppliers, isLoading: suppliersLoading, error: suppliersError } = useQuery<Supplier[]>({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const response = await api.get('/suppliers');
      return response.data;
    },
  });

  if (ordersLoading || productsLoading || suppliersLoading) {
    return <DashboardSkeleton />;
  }

  if (ordersError || productsError || suppliersError) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Erro ao carregar dados</h2>
          <p className="text-gray-600">Tente recarregar a página</p>
        </div>
      </div>
    );
  }

  // Filter orders by date range
  const filteredOrders = filterOrdersByDateRange(orders || [], dateRange);

  // Filter out cancelled orders for revenue calculations (both CANCELLED and CANCELED)
  const activeOrders = filteredOrders.filter(o => o.status !== 'CANCELLED' && o.status !== 'CANCELED');

  // Calculate metrics (excluding cancelled orders)
  const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.total), 0);
  const averageOrderValue = activeOrders.length > 0 ? totalRevenue / activeOrders.length : 0;
  const completedOrders = activeOrders.filter(o => o.status === 'DELIVERED').length;
  const conversionRate = activeOrders.length > 0 ? (completedOrders / activeOrders.length) * 100 : 0;

  // Calculate percentage changes compared to previous period
  const previousPeriodOrders = getPreviousPeriodOrders(orders || [], dateRange);
  const percentageChanges = calculatePercentageChanges(activeOrders, previousPeriodOrders);

  const monthlyRevenue = calculateMonthlyRevenue(orders || []);

  // Dados para gráfico de pedidos por status
  const ordersByStatus = [
    { name: 'Pendente', value: filteredOrders.filter(o => o.status === 'PENDING').length, color: '#eab308' },
    { name: 'Aprovado', value: filteredOrders.filter(o => o.status === 'APPROVED').length, color: '#3b82f6' },
    { name: 'Enviado', value: filteredOrders.filter(o => o.status === 'SHIPPED' || o.status === 'SENT').length, color: '#a855f7' },
    { name: 'Processando', value: filteredOrders.filter(o => o.status === 'PROCESSING').length, color: '#6366f1' },
    { name: 'Entregue', value: filteredOrders.filter(o => o.status === 'DELIVERED').length, color: '#22c55e' },
    { name: 'Cancelado', value: filteredOrders.filter(o => o.status === 'CANCELLED' || o.status === 'CANCELED').length, color: '#ef4444' },
  ].filter(item => item.value > 0);

  // Dados para top produtos (excluding cancelled orders)
  const topProducts = getTopProducts(activeOrders, products || []);

  // Dados para vendas por fornecedor (excluding cancelled orders)
  const salesBySupplier = getSalesBySupplier(activeOrders, suppliers || []);

  const stats = [
    {
      label: 'Total de Pedidos',
      value: activeOrders.length,
      icon: ShoppingCart,
      color: 'blue',
      change: percentageChanges.orders,
    },
    {
      label: 'Receita Total',
      value: `R$ ${totalRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: 'green',
      change: percentageChanges.revenue,
    },
    {
      label: 'Ticket Médio',
      value: `R$ ${averageOrderValue.toFixed(2)}`,
      icon: TrendingUp,
      color: 'purple',
      change: percentageChanges.averageOrder,
    },
    {
      label: 'Taxa de Conversão',
      value: `${conversionRate.toFixed(1)}%`,
      icon: Package,
      color: 'indigo',
      change: percentageChanges.conversion,
    },
  ];

  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
    indigo: 'bg-indigo-100 text-indigo-600',
  };

  return (
    <div>
      <div className="mb-8 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-gray-600 mt-1">Visão geral do seu negócio</p>
        </div>

        {/* Date Range Filter */}
        <div className="flex gap-2">
          <button
            onClick={() => setDateRange('7d')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === '7d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            7 dias
          </button>
          <button
            onClick={() => setDateRange('30d')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === '30d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            30 dias
          </button>
          <button
            onClick={() => setDateRange('90d')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === '90d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            90 dias
          </button>
          <button
            onClick={() => setDateRange('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              dateRange === 'all'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Tudo
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg ${colorClasses[stat.color as keyof typeof colorClasses]}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <span className={`text-xs font-medium ${
                  stat.change.startsWith('+') ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stat.change}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
              <p className="text-2xl font-bold text-gray-800">{stat.value}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Revenue Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-800">Receita Mensal</h2>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip
                formatter={(value: number) => `R$ ${value.toFixed(2)}`}
                labelStyle={{ color: '#374151' }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="revenue"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Receita"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Orders by Status */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Pedidos por Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={ordersByStatus}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }: { name: string; percent: number }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {ordersByStatus.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Produtos Mais Vendidos</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={topProducts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="quantity" fill="#22c55e" name="Quantidade" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Sales by Supplier */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Vendas por Fornecedor</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={salesBySupplier}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value: number) => `R$ ${value.toFixed(2)}`} />
              <Legend />
              <Bar dataKey="revenue" fill="#a855f7" name="Receita" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">Pedidos Recentes</h2>

        {filteredOrders && filteredOrders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Número
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Cliente
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Total
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Data
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">{order.orderNumber}</td>
                    <td className="py-3 px-4 text-sm">
                      {order.customerName}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        order.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                        order.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' :
                        (order.status === 'SHIPPED' || order.status === 'SENT') ? 'bg-purple-100 text-purple-800' :
                        order.status === 'PROCESSING' ? 'bg-indigo-100 text-indigo-800' :
                        order.status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
                        (order.status === 'CANCELLED' || order.status === 'CANCELED') ? 'bg-red-100 text-red-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {getStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm font-medium">
                      R$ {Number(order.total).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">
            Nenhum pedido encontrado
          </p>
        )}
      </div>
    </div>
  );
}

// Helper function to get status label in Portuguese
function getStatusLabel(status: string): string {
  const labels: { [key: string]: string } = {
    PENDING: 'Pendente',
    APPROVED: 'Aprovado',
    PROCESSING: 'Processando',
    SHIPPED: 'Enviado',
    SENT: 'Enviado',
    DELIVERED: 'Entregue',
    CANCELLED: 'Cancelado',
    CANCELED: 'Cancelado',
  };
  return labels[status] || status;
}

// Helper functions
function calculateMonthlyRevenue(orders: Order[]) {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const now = new Date();
  const monthlyData: { month: string; revenue: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthIndex = targetDate.getMonth();
    const yearIndex = targetDate.getFullYear();
    const monthName = months[monthIndex];

    const revenue = orders
      .filter(o => {
        const orderDate = new Date(o.createdAt);
        return orderDate.getMonth() === monthIndex &&
               orderDate.getFullYear() === yearIndex &&
               o.status !== 'CANCELLED' && o.status !== 'CANCELED'; // Exclude cancelled orders
      })
      .reduce((sum, o) => sum + Number(o.total), 0);

    monthlyData.push({ month: monthName, revenue });
  }

  return monthlyData;
}

function getTopProducts(orders: Order[], products: Product[]) {
  const productSales: { [key: string]: number } = {};

  orders.forEach(order => {
    order.items.forEach(item => {
      productSales[item.productId] = (productSales[item.productId] || 0) + item.quantity;
    });
  });

  const topProducts = Object.entries(productSales)
    .map(([productId, quantity]) => {
      const product = products.find(p => p.id === productId);
      return {
        name: product?.name.substring(0, 20) || 'Desconhecido',
        quantity
      };
    })
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 5);

  return topProducts.length > 0 ? topProducts : [{ name: 'Sem dados', quantity: 0 }];
}

function getSalesBySupplier(orders: Order[], suppliers: Supplier[]) {
  const supplierRevenue: { [key: string]: number } = {};

  // Aggregate revenue by supplier from order supplierId (orders are already grouped by supplier)
  orders.forEach(order => {
    const supplierId = order.supplierId;
    if (supplierId) {
      const orderTotal = Number(order.total);
      supplierRevenue[supplierId] = (supplierRevenue[supplierId] || 0) + orderTotal;
    }
  });

  const salesData = Object.entries(supplierRevenue)
    .map(([supplierId, revenue]) => {
      const supplier = suppliers.find(s => s.id === supplierId);
      return {
        name: supplier?.name.substring(0, 15) || 'Desconhecido',
        revenue
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return salesData.length > 0 ? salesData : [{ name: 'Sem dados', revenue: 0 }];
}

// Filter orders by date range
function filterOrdersByDateRange(orders: Order[], range: '7d' | '30d' | '90d' | 'all'): Order[] {
  if (range === 'all') return orders;

  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  return orders.filter(order => new Date(order.createdAt) >= cutoffDate);
}

// Get orders from previous period for comparison
function getPreviousPeriodOrders(orders: Order[], range: '7d' | '30d' | '90d' | 'all'): Order[] {
  if (range === 'all') return [];

  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const currentCutoff = new Date();
  currentCutoff.setDate(currentCutoff.getDate() - days);

  const previousCutoff = new Date();
  previousCutoff.setDate(previousCutoff.getDate() - (days * 2));

  return orders.filter(order => {
    const orderDate = new Date(order.createdAt);
    return orderDate >= previousCutoff && orderDate < currentCutoff;
  });
}

// Calculate percentage changes between current and previous period
function calculatePercentageChanges(currentOrders: Order[], previousOrders: Order[]) {
  // Filter out cancelled orders from previous period too
  const previousActiveOrders = previousOrders.filter(o => o.status !== 'CANCELLED' && o.status !== 'CANCELED');

  const currentRevenue = currentOrders.reduce((sum, o) => sum + Number(o.total), 0);
  const previousRevenue = previousActiveOrders.reduce((sum, o) => sum + Number(o.total), 0);

  const currentCount = currentOrders.length;
  const previousCount = previousActiveOrders.length;

  const currentAvg = currentCount > 0 ? currentRevenue / currentCount : 0;
  const previousAvg = previousCount > 0 ? previousRevenue / previousCount : 0;

  const currentCompleted = currentOrders.filter(o => o.status === 'DELIVERED').length;
  const previousCompleted = previousActiveOrders.filter(o => o.status === 'DELIVERED').length;

  const currentConversion = currentCount > 0 ? (currentCompleted / currentCount) * 100 : 0;
  const previousConversion = previousCount > 0 ? (previousCompleted / previousCount) * 100 : 0;

  const formatChange = (current: number, previous: number): string => {
    if (previous === 0) return current > 0 ? '+100%' : '0%';
    const change = ((current - previous) / previous) * 100;
    return change >= 0 ? `+${change.toFixed(1)}%` : `${change.toFixed(1)}%`;
  };

  return {
    orders: formatChange(currentCount, previousCount),
    revenue: formatChange(currentRevenue, previousRevenue),
    averageOrder: formatChange(currentAvg, previousAvg),
    conversion: formatChange(currentConversion, previousConversion),
  };
}
