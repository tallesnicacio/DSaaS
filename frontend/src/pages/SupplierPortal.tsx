import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Order, OrderStatus } from '../types';
import { TableRowSkeleton } from '../components/SkeletonLoader';
import {
  Package,
  Eye,
  Filter,
  Search,
  Truck,
  AlertCircle,
  Clock,
  Download
} from 'lucide-react';

export default function SupplierPortal() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Fetch orders - API will automatically filter by supplier if user is a supplier
  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: ['supplier-orders'],
    queryFn: async () => {
      const response = await api.get('/supplier-portal/orders');
      return response.data;
    },
  });

  // Update order status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: OrderStatus }) => {
      return api.patch(`/orders/${orderId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Status do pedido atualizado!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao atualizar status');
    },
  });

  // Filter orders by status and search
  const filteredOrders = orders?.filter(order => {
    const matchesStatus = statusFilter === 'ALL' || order.status === statusFilter;
    const matchesSearch = !searchTerm ||
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesStatus && matchesSearch;
  }) || [];

  // Calculate summary stats for current supplier's orders
  const orderStats = {
    pending: orders?.filter(o => ['PENDING', 'APPROVED', 'SENT'].includes(o.status)).length || 0,
    processing: orders?.filter(o => o.status === 'PROCESSING').length || 0,
    shipped: orders?.filter(o => ['SHIPPED', 'DELIVERED'].includes(o.status)).length || 0,
    total: orders?.length || 0,
  };

  const handleMarkAsProcessing = (orderId: string) => {
    updateStatusMutation.mutate({ orderId, status: 'PROCESSING' });
  };

  const handleMarkAsShipped = (orderId: string) => {
    updateStatusMutation.mutate({ orderId, status: 'SHIPPED' });
  };

  const getStatusBadge = (status: OrderStatus) => {
    const badges: Record<OrderStatus, { bg: string; text: string; label: string }> = {
      PENDING: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Aguardando' },
      APPROVED: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Aprovado' },
      SENT: { bg: 'bg-purple-100', text: 'text-purple-800', label: 'Enviado' },
      PROCESSING: { bg: 'bg-indigo-100', text: 'text-indigo-800', label: 'Processando' },
      SHIPPED: { bg: 'bg-green-100', text: 'text-green-800', label: 'Despachado' },
      DELIVERED: { bg: 'bg-gray-100', text: 'text-gray-800', label: 'Entregue' },
      CANCELLED: { bg: 'bg-red-100', text: 'text-red-800', label: 'Cancelado' },
      CANCELED: { bg: 'bg-red-100', text: 'text-red-800', label: 'Cancelado' },
    };

    const badge = badges[status];
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
          <Package className="w-8 h-8" />
          Portal do Fornecedor
        </h1>
        <p className="text-gray-600 mt-1">
          Gerencie os pedidos que precisam ser separados e processados
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-5 h-5 text-yellow-600" />
            <span className="text-2xl font-bold text-yellow-600">{orderStats.pending}</span>
          </div>
          <p className="text-sm text-gray-600">Aguardando Separação</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <Package className="w-5 h-5 text-indigo-600" />
            <span className="text-2xl font-bold text-indigo-600">{orderStats.processing}</span>
          </div>
          <p className="text-sm text-gray-600">Em Processamento</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <Truck className="w-5 h-5 text-green-600" />
            <span className="text-2xl font-bold text-green-600">{orderStats.shipped}</span>
          </div>
          <p className="text-sm text-gray-600">Despachados</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle className="w-5 h-5 text-gray-600" />
            <span className="text-2xl font-bold text-gray-600">{orderStats.total}</span>
          </div>
          <p className="text-sm text-gray-600">Total de Pedidos</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Filter className="w-4 h-4 inline mr-2" />
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'ALL')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Todos os status</option>
              <option value="PENDING">Aguardando</option>
              <option value="APPROVED">Aprovado</option>
              <option value="SENT">Enviado ao Fornecedor</option>
              <option value="PROCESSING">Processando</option>
              <option value="SHIPPED">Despachado</option>
            </select>
          </div>

          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Search className="w-4 h-4 inline mr-2" />
              Buscar
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Número do pedido ou cliente..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Pedidos para Processar
            <span className="ml-2 text-sm text-gray-500">({filteredOrders.length})</span>
          </h2>

          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <tbody>
                  {[...Array(5)].map((_, i) => <TableRowSkeleton key={i} />)}
                </tbody>
              </table>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">Nenhum pedido encontrado</p>
              <p className="text-gray-400 text-sm mt-2">
                Ajuste os filtros para ver mais pedidos
              </p>
            </div>
          ) : (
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
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm font-medium text-blue-600">
                        #{order.orderNumber}
                      </td>
                      <td className="py-3 px-4 text-sm">{order.customerName}</td>
                      <td className="py-3 px-4">{getStatusBadge(order.status)}</td>
                      <td className="py-3 px-4 text-sm font-medium">
                        R$ {Number(order.total).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setSelectedOrder(order);
                              setShowDetailModal(true);
                            }}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                            title="Ver detalhes"
                          >
                            <Eye className="w-5 h-5" />
                          </button>

                          {['SENT', 'APPROVED'].includes(order.status) && (
                            <button
                              onClick={() => handleMarkAsProcessing(order.id)}
                              className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg"
                              title="Marcar como processando"
                              disabled={updateStatusMutation.isPending}
                            >
                              <Package className="w-5 h-5" />
                            </button>
                          )}

                          {order.status === 'PROCESSING' && (
                            <button
                              onClick={() => handleMarkAsShipped(order.id)}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                              title="Marcar como despachado"
                              disabled={updateStatusMutation.isPending}
                            >
                              <Truck className="w-5 h-5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Order Detail Modal */}
      {showDetailModal && selectedOrder && (
        <OrderDetailModal
          order={selectedOrder}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedOrder(null);
          }}
        />
      )}
    </div>
  );
}

// Order Detail Modal Component
function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Pedido #{order.orderNumber}
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Criado em {new Date(order.createdAt).toLocaleDateString('pt-BR')} às {new Date(order.createdAt).toLocaleTimeString('pt-BR')}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Customer Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-3">Informações do Cliente</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Nome:</span>
                <span className="ml-2 font-medium">{order.customerName}</span>
              </div>
              {order.customerEmail && (
                <div>
                  <span className="text-gray-600">Email:</span>
                  <span className="ml-2 font-medium">{order.customerEmail}</span>
                </div>
              )}
              {order.customerPhone && (
                <div>
                  <span className="text-gray-600">Telefone:</span>
                  <span className="ml-2 font-medium">{order.customerPhone}</span>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Address */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Truck className="w-5 h-5" />
              Endereço de Entrega
            </h3>
            <div className="text-sm">
              <p className="font-medium">{order.shippingStreet}</p>
              <p className="text-gray-600">
                {order.shippingCity}, {order.shippingState} - {order.shippingZip}
              </p>
              <p className="text-gray-600">{order.shippingCountry}</p>
            </div>
          </div>

          {/* Items to Pick */}
          <div>
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
              <Package className="w-5 h-5" />
              Itens para Separar
            </h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                      Produto
                    </th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-gray-600">
                      Quantidade
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">
                      Preço Unit.
                    </th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="py-3 px-4 text-sm">
                        {item.product.name}
                        <p className="text-xs text-gray-500">SKU: {item.product.sku}</p>
                      </td>
                      <td className="py-3 px-4 text-sm text-center font-medium">
                        {item.quantity}
                      </td>
                      <td className="py-3 px-4 text-sm text-right">
                        R$ {Number(item.unitPrice).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-sm text-right font-medium">
                        R$ {(Number(item.unitPrice) * item.quantity).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 border-t-2">
                  <tr>
                    <td colSpan={3} className="py-3 px-4 text-sm text-right font-medium">
                      Subtotal:
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-medium">
                      R$ {Number(order.subtotal).toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="py-3 px-4 text-sm text-right font-medium">
                      Frete:
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-medium">
                      R$ {Number(order.shipping).toFixed(2)}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="py-3 px-4 text-sm text-right font-bold text-lg">
                      Total:
                    </td>
                    <td className="py-3 px-4 text-sm text-right font-bold text-lg text-green-600">
                      R$ {Number(order.total).toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Notes */}
          {order.notes && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-yellow-600" />
                Observações
              </h3>
              <p className="text-sm text-gray-700">{order.notes}</p>
            </div>
          )}

          {/* Tracking Code */}
          {order.trackingCode && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-gray-800 mb-2">Código de Rastreio</h3>
              <p className="text-sm font-mono text-blue-600">{order.trackingCode}</p>
            </div>
          )}
        </div>

        <div className="p-6 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Fechar
          </button>
          <button
            onClick={() => window.print()}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Download className="w-5 h-5" />
            Imprimir Lista de Separação
          </button>
        </div>
      </div>
    </div>
  );
}
