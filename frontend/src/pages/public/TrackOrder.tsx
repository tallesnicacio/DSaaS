import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Package, Truck, CheckCircle, Clock, XCircle, ArrowLeft, MapPin } from 'lucide-react';
import axios from 'axios';

interface OrderItem {
  name: string;
  colorOrPrint?: string;
  size?: string;
  quantity: number;
}

interface Shipment {
  carrier?: string;
  trackingCode?: string;
  shippedAt?: string;
  deliveredAt?: string;
}

interface Order {
  orderNumber: string;
  status: string;
  customerFirstName: string;
  customerLastName: string;
  shippingCity: string;
  shippingState: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  shipment?: Shipment;
}

const statusConfig: Record<
  string,
  { label: string; color: string; icon: React.ReactNode; description: string }
> = {
  PENDING: {
    label: 'Aguardando Aprovação',
    color: 'yellow',
    icon: <Clock className="w-6 h-6" />,
    description: 'Seu pedido foi recebido e está sendo analisado',
  },
  APPROVED: {
    label: 'Aprovado',
    color: 'blue',
    icon: <CheckCircle className="w-6 h-6" />,
    description: 'Pedido aprovado e enviado ao fornecedor',
  },
  PROCESSING: {
    label: 'Em Processamento',
    color: 'purple',
    icon: <Package className="w-6 h-6" />,
    description: 'Fornecedor está preparando seu pedido',
  },
  SHIPPED: {
    label: 'Despachado',
    color: 'green',
    icon: <Truck className="w-6 h-6" />,
    description: 'Pedido despachado para entrega',
  },
  DELIVERED: {
    label: 'Entregue',
    color: 'green',
    icon: <CheckCircle className="w-6 h-6" />,
    description: 'Pedido entregue com sucesso!',
  },
  CANCELED: {
    label: 'Cancelado',
    color: 'red',
    icon: <XCircle className="w-6 h-6" />,
    description: 'Pedido cancelado',
  },
};

export default function TrackOrder() {
  const { hash } = useParams<{ hash: string }>();

  const { data: order, isLoading, error } = useQuery<Order>({
    queryKey: ['track-order', hash],
    queryFn: async () => {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/public/orders/${hash}`
      );
      return response.data;
    },
    enabled: !!hash,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando informações do pedido...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Pedido não encontrado</h2>
          <p className="text-gray-600 mb-6">
            Não foi possível encontrar o pedido com este código
          </p>
          <Link
            to="/catalog"
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Voltar ao Catálogo
          </Link>
        </div>
      </div>
    );
  }

  const statusInfo = statusConfig[order.status] || statusConfig.PENDING;
  const colorClasses = {
    yellow: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    blue: 'bg-blue-100 text-blue-800 border-blue-200',
    purple: 'bg-purple-100 text-purple-800 border-purple-200',
    green: 'bg-green-100 text-green-800 border-green-200',
    red: 'bg-red-100 text-red-800 border-red-200',
  };

  const statusOrder = ['PENDING', 'APPROVED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
  const currentStatusIndex = statusOrder.indexOf(order.status);

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Link
            to="/catalog"
            className="inline-flex items-center text-blue-600 hover:text-blue-700 mb-4"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Voltar ao catálogo
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Acompanhar Pedido</h1>
          <p className="text-gray-500 mt-1">Pedido #{order.orderNumber}</p>
        </div>

        {/* Status Card */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className={`p-3 rounded-full ${colorClasses[statusInfo.color as keyof typeof colorClasses]}`}>
                {statusInfo.icon}
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{statusInfo.label}</h2>
                <p className="text-gray-600">{statusInfo.description}</p>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="relative">
            <div className="absolute top-5 left-0 right-0 h-0.5 bg-gray-200"></div>
            <div
              className="absolute top-5 left-0 h-0.5 bg-blue-600 transition-all duration-500"
              style={{
                width: `${(currentStatusIndex / (statusOrder.length - 1)) * 100}%`,
              }}
            ></div>

            <div className="relative flex justify-between">
              {statusOrder.slice(0, -1).map((status, index) => {
                const config = statusConfig[status];
                const isActive = index <= currentStatusIndex;
                const isCurrent = index === currentStatusIndex;

                return (
                  <div key={status} className="flex flex-col items-center">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                        isActive
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-white border-gray-300 text-gray-400'
                      }`}
                    >
                      {isCurrent ? (
                        <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                      ) : (
                        index + 1
                      )}
                    </div>
                    <p className="text-xs text-gray-600 mt-2 text-center max-w-[80px]">
                      {config.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Shipping Info */}
          {order.shipment?.trackingCode && (
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center space-x-3 mb-4">
                <Truck className="w-6 h-6 text-blue-600" />
                <h3 className="text-lg font-semibold">Informações de Envio</h3>
              </div>

              <div className="space-y-3">
                {order.shipment.carrier && (
                  <div>
                    <p className="text-sm text-gray-500">Transportadora</p>
                    <p className="font-medium">{order.shipment.carrier}</p>
                  </div>
                )}

                <div>
                  <p className="text-sm text-gray-500">Código de Rastreio</p>
                  <p className="font-mono font-medium text-blue-600">
                    {order.shipment.trackingCode}
                  </p>
                </div>

                {order.shipment.shippedAt && (
                  <div>
                    <p className="text-sm text-gray-500">Data de Despacho</p>
                    <p className="font-medium">
                      {new Date(order.shipment.shippedAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Delivery Address */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <div className="flex items-center space-x-3 mb-4">
              <MapPin className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-semibold">Endereço de Entrega</h3>
            </div>

            <div>
              <p className="text-sm text-gray-500">Destinatário</p>
              <p className="font-medium mb-3">
                {order.customerFirstName.charAt(0)}***{' '}
                {order.customerLastName.charAt(0)}***
              </p>

              <p className="text-sm text-gray-500">Cidade/Estado</p>
              <p className="font-medium">
                {order.shippingCity} - {order.shippingState}
              </p>
            </div>
          </div>

          {/* Order Items */}
          <div className="bg-white rounded-lg shadow-sm p-6 md:col-span-2">
            <div className="flex items-center space-x-3 mb-4">
              <Package className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-semibold">Itens do Pedido</h3>
            </div>

            <div className="space-y-3">
              {order.items.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between py-3 border-b last:border-b-0"
                >
                  <div>
                    <p className="font-medium text-gray-900">{item.name}</p>
                    {item.colorOrPrint && (
                      <p className="text-sm text-gray-500">Cor: {item.colorOrPrint}</p>
                    )}
                    {item.size && (
                      <p className="text-sm text-gray-500">Tamanho: {item.size}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Quantidade</p>
                    <p className="font-semibold">{item.quantity}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Order Details */}
          <div className="bg-white rounded-lg shadow-sm p-6 md:col-span-2">
            <h3 className="text-lg font-semibold mb-4">Detalhes do Pedido</h3>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Data do Pedido</p>
                <p className="font-medium">
                  {new Date(order.createdAt).toLocaleString('pt-BR')}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Última Atualização</p>
                <p className="font-medium">
                  {new Date(order.updatedAt).toLocaleString('pt-BR')}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Help Section */}
        <div className="mt-6 bg-blue-50 rounded-lg p-6 text-center">
          <p className="text-gray-700">
            Precisa de ajuda com seu pedido?{' '}
            <a href="mailto:contato@achadosdavivi.com" className="text-blue-600 font-medium hover:underline">
              Entre em contato
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
