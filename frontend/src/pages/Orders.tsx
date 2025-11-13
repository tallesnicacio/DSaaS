import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Order, OrderStatus } from '../types';
import NewOrderForm from '../components/NewOrderForm';
import ConfirmModal from '../components/ConfirmModal';
import { TableRowSkeleton } from '../components/SkeletonLoader';
import {
  Plus,
  Eye,
  CheckCircle,
  Send,
  XCircle,
  Search,
  FileText,
  Download,
  Trash2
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
  const [dateFilter, setDateFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch orders
  const { data: orders, isLoading } = useQuery<Order[]>({
    queryKey: ['orders', statusFilter],
    queryFn: async () => {
      const params = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const response = await api.get(`/admin/orders${params}`);
      return response.data;
    },
  });


  // Approve order mutation
  const approveMutation = useMutation({
    mutationFn: (orderId: string) => api.post(`/admin/orders/${orderId}/approve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Pedido aprovado com sucesso! Estoque atualizado.');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao aprovar pedido');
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

  // Cancel/Reject order mutation
  const cancelMutation = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) =>
      api.post(`/admin/orders/${orderId}/reject`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Pedido cancelado com sucesso! Estoque devolvido (se aplicável).');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao cancelar pedido');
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
      CANCELED: 'bg-red-100 text-red-800',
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
      CANCELED: 'Cancelado',
    };
    return labels[status] || status;
  };

  const filteredOrders = orders?.filter(order => {
    const matchesSearch =
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDate = !dateFilter ||
      new Date(order.createdAt).toISOString().split('T')[0] === dateFilter;

    return matchesSearch && matchesDate;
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

  const handleExportPDF = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const token = localStorage.getItem('token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/admin/reports/orders/pdf?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error('Erro ao gerar PDF');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio-pedidos-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('Relatório PDF gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar PDF:', error);
      toast.error('Erro ao gerar relatório PDF');
    }
  };

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.append('status', statusFilter);

      const token = localStorage.getItem('token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/admin/reports/orders/csv?${params}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error('Erro ao gerar CSV');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `pedidos-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('Relatório CSV gerado com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar CSV:', error);
      toast.error('Erro ao gerar relatório CSV');
    }
  };

  const handleExportSupplierQueue = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/admin/reports/supplier-queue/pdf`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) throw new Error('Erro ao gerar picking list');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fila-fornecedores-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success('Picking List gerada com sucesso!');
    } catch (error) {
      console.error('Erro ao exportar picking list:', error);
      toast.error('Erro ao gerar Picking List');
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
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 hidden group-hover:block z-10">
              <button
                onClick={handleExportPDF}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2 text-gray-700 border-b"
              >
                <FileText className="w-4 h-4 text-red-500" />
                <div>
                  <div className="font-medium">Exportar PDF</div>
                  <div className="text-xs text-gray-500">Relatório formatado</div>
                </div>
              </button>
              <button
                onClick={handleExportCSV}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2 text-gray-700 border-b"
              >
                <FileText className="w-4 h-4 text-green-500" />
                <div>
                  <div className="font-medium">Exportar CSV</div>
                  <div className="text-xs text-gray-500">Dados em planilha</div>
                </div>
              </button>
              <button
                onClick={handleExportSupplierQueue}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2 text-gray-700 rounded-b-lg"
              >
                <FileText className="w-4 h-4 text-blue-500" />
                <div>
                  <div className="font-medium">Picking List</div>
                  <div className="text-xs text-gray-500">Para fornecedores</div>
                </div>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                      {order.customerPhone && (
                        <div className="text-xs text-gray-500">{order.customerPhone}</div>
                      )}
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
            cancelMutation.mutate({
              orderId: orderToCancel.id,
              reason: 'Cancelado pelo admin'
            });
          }
          setShowCancelModal(false);
          setOrderToCancel(null);
        }}
        title="Cancelar Pedido"
        message={`Tem certeza que deseja cancelar o pedido #${orderToCancel?.orderNumber}? ${orderToCancel?.status !== 'PENDING' ? 'O estoque será devolvido automaticamente.' : ''}`}
        confirmText="Cancelar Pedido"
        type="danger"
        isLoading={cancelMutation.isPending}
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
  const [isEditing, setIsEditing] = useState(false);
  const [editedItems, setEditedItems] = useState(order.items);
  const [customerName, setCustomerName] = useState(order.customerName);
  const [customerPhone, setCustomerPhone] = useState(order.customerPhone || '');

  const updateMutation = useMutation({
    mutationFn: (data: any) => api.put(`/admin/orders/${order.id}/edit`, data),
    onSuccess: () => {
      toast.success('Pedido atualizado com sucesso!');
      setIsEditing(false);
      onUpdate();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao atualizar pedido');
    },
  });

  const handleSave = () => {
    // Preparar dados para envio
    const [firstName, ...lastNameParts] = customerName.split(' ');
    const lastName = lastNameParts.join(' ') || firstName;

    updateMutation.mutate({
      customerFirstName: firstName,
      customerLastName: lastName,
      customerPhone,
      items: editedItems.map(item => ({
        id: item.id,
        quantity: item.quantity,
      })),
    });
  };

  const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    setEditedItems(prev =>
      prev.map(item =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const handleRemoveItem = (itemId: string) => {
    if (editedItems.length === 1) {
      toast.error('O pedido deve ter pelo menos 1 item');
      return;
    }
    setEditedItems(prev => prev.filter(item => item.id !== itemId));
  };

  const calculateTotal = () => {
    return editedItems.reduce((sum, item) => sum + (Number(item.unitPrice) * item.quantity), 0);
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
            <div className="flex items-center gap-2">
              {order.status === 'PENDING' && !isEditing && (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  ✏️ Editar Pedido
                </button>
              )}
              {isEditing && (
                <>
                  <button
                    onClick={handleSave}
                    disabled={updateMutation.isPending}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium disabled:opacity-50"
                  >
                    {updateMutation.isPending ? 'Salvando...' : '✓ Salvar'}
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setEditedItems(order.items);
                      setCustomerName(order.customerName);
                      setCustomerPhone(order.customerPhone || '');
                    }}
                    className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm font-medium"
                  >
                    Cancelar
                  </button>
                </>
              )}
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Customer Info */}
          <div>
            <h3 className="font-semibold text-gray-800 mb-3">Informações do Cliente</h3>
            <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
              <div>
                <p className="text-sm text-gray-600 mb-1">Nome</p>
                {isEditing ? (
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                ) : (
                  <p className="font-medium">{order.customerName}</p>
                )}
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Telefone</p>
                {isEditing ? (
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                ) : (
                  <p className="font-medium">{order.customerPhone || 'N/A'}</p>
                )}
              </div>
            </div>
          </div>

          {/* Pickup info - sempre retirada no local */}
          <div>
            <h3 className="font-semibold text-gray-800 mb-3">Forma de Entrega</h3>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-blue-800 font-medium">🏪 Retirada no Local</p>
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
                  {(isEditing ? editedItems : order.items).map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="py-2 px-4">
                        {item.name || item.product?.name || 'Produto'}
                        {item.colorOrPrint && <span className="text-gray-500 text-sm ml-2">({item.colorOrPrint})</span>}
                        {item.size && <span className="text-gray-500 text-sm ml-1">- Tam: {item.size}</span>}
                      </td>
                      <td className="py-2 px-4">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                              className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-100"
                            >
                              -
                            </button>
                            <span className="w-12 text-center">{item.quantity}</span>
                            <button
                              onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                              className="px-2 py-1 border border-gray-300 rounded hover:bg-gray-100"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          item.quantity
                        )}
                      </td>
                      <td className="py-2 px-4">R$ {Number(item.unitPrice).toFixed(2)}</td>
                      <td className="py-2 px-4">
                        <div className="flex items-center justify-between">
                          <span>R$ {(Number(item.unitPrice) * item.quantity).toFixed(2)}</span>
                          {isEditing && (
                            <button
                              onClick={() => handleRemoveItem(item.id)}
                              className="ml-2 text-red-600 hover:text-red-700"
                              title="Remover item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-gray-50 font-semibold">
                  <tr className="border-t text-lg">
                    <td colSpan={3} className="py-2 px-4 text-right">Total:</td>
                    <td className="py-2 px-4">
                      R$ {isEditing ? calculateTotal().toFixed(2) : Number(order.total).toFixed(2)}
                      {isEditing && calculateTotal() !== Number(order.total) && (
                        <span className="ml-2 text-sm text-orange-600">
                          (antes: R$ {Number(order.total).toFixed(2)})
                        </span>
                      )}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

        </div>

        <div className="p-6 border-t flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
