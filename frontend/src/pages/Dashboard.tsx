import { useQuery } from '@tanstack/react-query';
import api from '../api/axios';
import { Order, Product, Supplier } from '../types';
import { Package, ShoppingCart, Users, TrendingUp, DollarSign, Calendar } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { DashboardSkeleton } from '../components/SkeletonLoader';

export default function Dashboard() {
  const { data: orders, isLoading: ordersLoading } = useQuery<Order[]>({
    queryKey: ['orders'],
    queryFn: async () => {
      const response = await api.get('/orders');
      return response.data;
    },
  });

  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.get('/products');
      return response.data;
    },
  });

  const { data: suppliers, isLoading: suppliersLoading } = useQuery<Supplier[]>({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const response = await api.get('/suppliers');
      return response.data;
    },
  });

  if (ordersLoading || productsLoading || suppliersLoading) {
    return <DashboardSkeleton />;
  }

  const pendingOrders = orders?.filter(o => o.status === 'PENDING').length || 0;
  const totalRevenue = orders?.reduce((sum, o) => sum + Number(o.total), 0) || 0;
  const monthlyRevenue = calculateMonthlyRevenue(orders || []);

  // Dados para gráfico de pedidos por status
  const ordersByStatus = [
    { name: 'Pendente', value: orders?.filter(o => o.status === 'PENDING').length || 0, color: '#eab308' },
    { name: 'Aprovado', value: orders?.filter(o => o.status === 'APPROVED').length || 0, color: '#3b82f6' },
    { name: 'Enviado', value: orders?.filter(o => o.status === 'SENT').length || 0, color: '#a855f7' },
    { name: 'Processando', value: orders?.filter(o => o.status === 'PROCESSING').length || 0, color: '#6366f1' },
    { name: 'Entregue', value: orders?.filter(o => o.status === 'DELIVERED').length || 0, color: '#22c55e' },
    { name: 'Cancelado', value: orders?.filter(o => o.status === 'CANCELLED').length || 0, color: '#ef4444' },
  ].filter(item => item.value > 0);

  // Dados para top produtos
  const topProducts = getTopProducts(orders || [], products || []);

  // Dados para vendas por fornecedor
  const salesBySupplier = getSalesBySupplier(orders || [], suppliers || []);

  const stats = [
    {
      label: 'Total de Pedidos',
      value: orders?.length || 0,
      icon: ShoppingCart,
      color: 'blue',
      change: '+12%',
    },
    {
      label: 'Receita Total',
      value: `R$ ${totalRevenue.toFixed(2)}`,
      icon: DollarSign,
      color: 'green',
      change: '+23%',
    },
    {
      label: 'Pedidos Pendentes',
      value: pendingOrders,
      icon: TrendingUp,
      color: 'yellow',
      change: '-5%',
    },
    {
      label: 'Produtos Ativos',
      value: products?.filter(p => p.active).length || 0,
      icon: Package,
      color: 'purple',
      change: '+8%',
    },
  ];

  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    yellow: 'bg-yellow-100 text-yellow-600',
    green: 'bg-green-100 text-green-600',
    purple: 'bg-purple-100 text-purple-600',
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-600 mt-1">Visão geral do seu negócio</p>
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
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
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

        {orders && orders.length > 0 ? (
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
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm">{order.orderNumber}</td>
                    <td className="py-3 px-4 text-sm">{order.customerName}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        order.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                        order.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' :
                        order.status === 'SENT' ? 'bg-purple-100 text-purple-800' :
                        order.status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {order.status}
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

// Helper functions
function calculateMonthlyRevenue(orders: Order[]) {
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const currentMonth = new Date().getMonth();
  const monthlyData: { month: string; revenue: number }[] = [];

  for (let i = 5; i >= 0; i--) {
    const monthIndex = (currentMonth - i + 12) % 12;
    const monthName = months[monthIndex];

    const revenue = orders
      .filter(o => {
        const orderMonth = new Date(o.createdAt).getMonth();
        return orderMonth === monthIndex;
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

  orders.forEach(order => {
    supplierRevenue[order.supplierId] = (supplierRevenue[order.supplierId] || 0) + Number(order.total);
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
