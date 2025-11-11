import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Order, OrderStatus } from '../types';
import NewOrderForm from '../components/NewOrderForm';
import ConfirmModal from '../components/ConfirmModal';
import { TableRowSkeleton } from '../components/SkeletonLoader';
import { exportOrdersToPDF, exportOrdersToExcel } from '../utils/reportExport';
import {
  Plus,
  Eye,
  CheckCircle,
  Send,
  XCircle,
  Filter,
  Search,
  FileText,
  Download
} from 'lucide-react';

export default function Orders() {
  const queryClient = useQueryClient();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [orderToSend, setOrderToSend] = useState<Order | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch orders
  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: ['orders', statusFilter],
    queryFn: async () => {
      const params = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const response = await api.get(`/orders${params}`);
      return response.data;
    },
  });

  // Fetch suppliers for filter
  const { data: suppliers } = useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const response = await api.get('/suppliers');
      return response.data;
    },
  });

  // Approve order mutation
  const approveMutation = useMutation({
    mutationFn: (orderId: string) => api.post(`/orders/${orderId}/approve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Pedido aprovado com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao aprovar pedido');
    },
  });

  // Send to supplier mutation
  const sendMutation = useMutation({
    mutationFn: ({ orderId, method }: { orderId: string; method: string }) =>
      api.post(`/orders/${orderId}/send`, { method }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Pedido enviado ao fornecedor!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao enviar pedido');
    },
  });

  // Update order mutation
  const updateMutation = useMutation({
    mutationFn: ({ orderId, data }: { orderId: string; data: any }) =>
      api.put(`/orders/${orderId}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Pedido atualizado!');
    },
    onError: () => {
      toast.error('Erro ao atualizar pedido');
    },
  });

  const getStatusColor = (status: OrderStatus) => {
    const colors = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      APPROVED: 'bg-blue-100 text-blue-800',
      SENT: 'bg-purple-100 text-purple-800',
      PROCESSING: 'bg-indigo-100 text-indigo-800',
      SHIPPED: 'bg-cyan-100 text-cyan-800',
      DELIVERED: 'bg-green-100 text-green-800',
      CANCELLED: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: OrderStatus) => {
    const labels = {
      PENDING: 'Pendente',
      APPROVED: 'Aprovado',
      SENT: 'Enviado',
      PROCESSING: 'Processando',
      SHIPPED: 'Enviado',
      DELIVERED: 'Entregue',
      CANCELLED: 'Cancelado',
    };
    return labels[status] || status;
  };

  const filteredOrders = orders?.filter(order => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSupplier =
      supplierFilter === 'ALL' || order.supplierId === supplierFilter;

    const matchesDate = !dateFilter ||
      new Date(order.createdAt).toISOString().split('T')[0] === dateFilter;

    return matchesSearch && matchesSupplier && matchesDate;
  });

  const handleSendToSupplier = (orderId: string, method: 'email' | 'whatsapp' | 'pdf') => {
    if (confirm(`Confirma envio do pedido via ${method.toUpperCase()}?`)) {
      sendMutation.mutate({ orderId, method });
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Pedidos</h1>
            <p className="text-gray-600 mt-1">Gerencie todos os pedidos do sistema</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Número</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Cliente</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Fornecedor</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Status</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Total</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Data</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">Ações</th>
              </tr>
            </thead>
            <tbody>
              {[...Array(5)].map((_, i) => <TableRowSkeleton key={i} />)}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const handleExportPDF = () => {
    if (!filteredOrders || !suppliers) {
      toast.error('Não há dados para exportar');
      return;
    }
    try {
      exportOrdersToPDF(filteredOrders, suppliers);
      toast.success('Relatório PDF gerado com sucesso!');
    } catch (error) {
      toast.error('Erro ao gerar relatório PDF');
    }
  };

  const handleExportExcel = () => {
    if (!filteredOrders || !suppliers) {
      toast.error('Não há dados para exportar');
      return;
    }
    try {
      exportOrdersToExcel(filteredOrders, suppliers);
      toast.success('Relatório Excel gerado com sucesso!');
    } catch (error) {
      toast.error('Erro ao gerar relatório Excel');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Pedidos</h1>
          <p className="text-gray-600 mt-1">
            Gerencie todos os pedidos do sistema
          </p>
        </div>
        <div className="flex gap-3">
          {/* Export Dropdown */}
          <div className="relative group">
            <button className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
              <Download className="w-5 h-5" />
              Exportar
            </button>
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 hidden group-hover:block z-10">
              <button
                onClick={handleExportPDF}
                className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700 rounded-t-lg"
              >
                <FileText className="w-4 h-4" />
                Exportar PDF
              </button>
              <button
                onClick={handleExportExcel}
                className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center gap-2 text-gray-700 rounded-b-lg"
              >
                <FileText className="w-4 h-4" />
                Exportar Excel
              </button>
            </div>
          </div>
          <button
            onClick={() => setShowNewOrder(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Pedido
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por número ou cliente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'ALL')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="ALL">Todos os Status</option>
              <option value="PENDING">Pendente</option>
              <option value="APPROVED">Aprovado</option>
              <option value="SENT">Enviado</option>
              <option value="PROCESSING">Processando</option>
              <option value="SHIPPED">Enviado</option>
              <option value="DELIVERED">Entregue</option>
              <option value="CANCELLED">Cancelado</option>
            </select>
          </div>

          {/* Supplier Filter */}
          <div>
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="ALL">Todos os Fornecedores</option>
              {suppliers?.map((supplier: any) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Filter */}
        <div className="mt-4">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {dateFilter && (
              <button
                onClick={() => setDateFilter('')}
                className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800"
              >
                Limpar data
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Orders List */}
      <div className="bg-white rounded-lg shadow">
        {!filteredOrders || filteredOrders.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">Nenhum pedido encontrado</p>
            <button
              onClick={() => setShowNewOrder(true)}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Criar primeiro pedido
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Número
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Cliente
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                    Fornecedor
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
                      {order.orderNumber}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <div>{order.customerName}</div>
                      {order.customerEmail && (
                        <div className="text-xs text-gray-500">{order.customerEmail}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm">
                      {order.supplier?.name || 'N/A'}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(order.status)}`}>
                        {getStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm font-medium">
                      R$ {Number(order.total).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {new Date(order.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-1 text-gray-600 hover:text-blue-600"
                          title="Ver detalhes"
                        >
                          <Eye className="w-5 h-5" />
                        </button>

                        {order.status === 'PENDING' && (
                          <button
                            onClick={() => approveMutation.mutate(order.id)}
                            className="p-1 text-green-600 hover:text-green-700"
                            title="Aprovar"
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                        )}

                        {order.status === 'APPROVED' && (
                          <button
                            onClick={() => {
                              setOrderToSend(order);
                              setShowSendModal(true);
                            }}
                            className="p-1 text-purple-600 hover:text-purple-700"
                            title="Enviar ao fornecedor"
                          >
                            <Send className="w-5 h-5" />
                          </button>
                        )}

                        {['PENDING', 'APPROVED'].includes(order.status) && (
                          <button
                            onClick={() => {
                              setOrderToCancel(order);
                              setShowCancelModal(true);
                            }}
                            className="p-1 text-red-600 hover:text-red-700"
                            title="Cancelar"
                          >
                            <XCircle className="w-5 h-5" />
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

      {/* Cancel Order Confirmation Modal */}
      <ConfirmModal
        isOpen={showCancelModal}
        onClose={() => {
          setShowCancelModal(false);
          setOrderToCancel(null);
        }}
        onConfirm={() => {
          if (orderToCancel) {
            updateMutation.mutate({
              orderId: orderToCancel.id,
              data: { status: 'CANCELLED' }
            });
          }
          setShowCancelModal(false);
          setOrderToCancel(null);
        }}
        title="Cancelar Pedido"
        message={`Tem certeza que deseja cancelar o pedido #${orderToCancel?.orderNumber}? Esta ação não pode ser desfeita.`}
        confirmText="Cancelar Pedido"
        type="danger"
        isLoading={updateMutation.isPending}
      />

      {/* Send to Supplier Modal */}
      {showSendModal && orderToSend && (
        <SendToSupplierModal
          order={orderToSend}
          onClose={() => {
            setShowSendModal(false);
            setOrderToSend(null);
          }}
          onSend={(method) => {
            handleSendToSupplier(orderToSend.id, method);
            setShowSendModal(false);
            setOrderToSend(null);
          }}
        />
      )}

      {/* Order Details Modal */}
      {selectedOrder && (
        <OrderDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdate={() => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            setSelectedOrder(null);
          }}
        />
      )}

      {/* New Order Modal */}
      {showNewOrder && (
        <NewOrderForm
          onClose={() => setShowNewOrder(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            setShowNewOrder(false);
          }}
        />
      )}
    </div>
  );
}

// Send to Supplier Modal Component
function SendToSupplierModal({
  order,
  onClose,
  onSend
}: {
  order: Order;
  onClose: () => void;
  onSend: (method: 'email' | 'whatsapp' | 'pdf') => void;
}) {
  const [selectedMethod, setSelectedMethod] = useState<'email' | 'whatsapp' | 'pdf'>('email');

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-gray-800">
            Enviar Pedido ao Fornecedor
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            Pedido #{order.orderNumber}
          </p>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Selecione o método de envio:
            </label>
            <div className="space-y-3">
              <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="method"
                  value="email"
                  checked={selectedMethod === 'email'}
                  onChange={(e) => setSelectedMethod(e.target.value as 'email')}
                  className="mr-3"
                />
                <div className="flex-1">
                  <div className="font-medium">Email</div>
                  <div className="text-sm text-gray-600">
                    Enviar pedido por email para o fornecedor
                  </div>
                </div>
              </label>

              <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="method"
                  value="whatsapp"
                  checked={selectedMethod === 'whatsapp'}
                  onChange={(e) => setSelectedMethod(e.target.value as 'whatsapp')}
                  className="mr-3"
                />
                <div className="flex-1">
                  <div className="font-medium">WhatsApp</div>
                  <div className="text-sm text-gray-600">
                    Enviar pedido via WhatsApp
                  </div>
                </div>
              </label>

              <label className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="method"
                  value="pdf"
                  checked={selectedMethod === 'pdf'}
                  onChange={(e) => setSelectedMethod(e.target.value as 'pdf')}
                  className="mr-3"
                />
                <div className="flex-1">
                  <div className="font-medium">Baixar PDF</div>
                  <div className="text-sm text-gray-600">
                    Gerar e baixar PDF do pedido
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Fornecedor:</strong> {order.supplier?.name}
            </p>
            {order.supplier?.email && selectedMethod === 'email' && (
              <p className="text-sm text-blue-800 mt-1">
                <strong>Email:</strong> {order.supplier.email}
              </p>
            )}
            {order.supplier?.whatsapp && selectedMethod === 'whatsapp' && (
              <p className="text-sm text-blue-800 mt-1">
                <strong>WhatsApp:</strong> {order.supplier.whatsapp}
              </p>
            )}
          </div>
        </div>

        <div className="p-6 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={() => onSend(selectedMethod)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
          >
            <Send className="w-4 h-4" />
            Enviar
          </button>
        </div>
      </div>
    </div>
  );
}

// Order Details Modal Component
function OrderDetailsModal({
  order,
  onClose,
  onUpdate
}: {
  order: Order;
  onClose: () => void;
  onUpdate: () => void;
}) {
  const [trackingCode, setTrackingCode] = useState(order.trackingCode || '');
  const [notes, setNotes] = useState(order.notes || '');

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put(`/orders/${order.id}`, data),
    onSuccess: () => {
      toast.success('Pedido atualizado!');
      onUpdate();
    },
    onError: () => {
      toast.error('Erro ao atualizar pedido');
    },
  });

  const handleUpdate = () => {
    updateMutation.mutate({ trackingCode, notes });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">
                Pedido {order.orderNumber}
              </h2>
              <span className={`inline-block mt-2 px-3 py-1 text-sm rounded-full ${
                order.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                order.status === 'APPROVED' ? 'bg-blue-100 text-blue-800' :
                order.status === 'SENT' ? 'bg-purple-100 text-purple-800' :
                order.status === 'DELIVERED' ? 'bg-green-100 text-green-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {order.status}
              </span>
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
          {/* Customer Info */}
          <div>
            <h3 className="font-semibold text-gray-800 mb-3">Informações do Cliente</h3>
            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-sm text-gray-600">Nome</p>
                <p className="font-medium">{order.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Email</p>
                <p className="font-medium">{order.customerEmail || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Telefone</p>
                <p className="font-medium">{order.customerPhone || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div>
            <h3 className="font-semibold text-gray-800 mb-3">Endereço de Entrega</h3>
            <div className="bg-gray-50 p-4 rounded-lg">
              <p>{order.shippingStreet}</p>
              <p>{order.shippingCity} - {order.shippingState}</p>
              <p>CEP: {order.shippingZip}</p>
              <p>{order.shippingCountry}</p>
            </div>
          </div>

          {/* Items */}
          <div>
            <h3 className="font-semibold text-gray-800 mb-3">Itens do Pedido</h3>
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-2 px-4 text-sm">Produto</th>
                    <th className="text-left py-2 px-4 text-sm">Qtd</th>
                    <th className="text-left py-2 px-4 text-sm">Preço Unit.</th>
                    <th className="text-left py-2 px-4 text-sm">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="py-2 px-4">{item.product.name}</td>
                      <td className="py-2 px-4">{item.quantity}</td>
                      <td className="py-2 px-4">R$ {Number(item.price).toFixed(2)}</td>
                      <td className="py-2 px-4">
                        R$ {(Number(item.price) * item.quantity).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 font-semibold">
                  <tr className="border-t">
                    <td colSpan={3} className="py-2 px-4 text-right">Subtotal:</td>
                    <td className="py-2 px-4">R$ {Number(order.subtotal).toFixed(2)}</td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="py-2 px-4 text-right">Frete:</td>
                    <td className="py-2 px-4">R$ {Number(order.shipping).toFixed(2)}</td>
                  </tr>
                  <tr className="text-lg">
                    <td colSpan={3} className="py-2 px-4 text-right">Total:</td>
                    <td className="py-2 px-4">R$ {Number(order.total).toFixed(2)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Tracking and Notes */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Código de Rastreamento
              </label>
              <input
                type="text"
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="BR123456789"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fornecedor
              </label>
              <input
                type="text"
                value={order.supplier?.name}
                disabled
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Observações
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Observações sobre o pedido..."
            />
          </div>
        </div>

        <div className="p-6 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Fechar
          </button>
          <button
            onClick={handleUpdate}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
}
