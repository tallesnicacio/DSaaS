import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Trash2, ArrowLeft, Check, Heart, Home } from 'lucide-react';
import { useCart } from '../../contexts/CartContext';
import toast from 'react-hot-toast';
import { formatPrice, toNumber } from '../../utils/formatters';
import axios from 'axios';

interface CheckoutData {
  customerFirstName: string;
  customerLastName: string;
  customerPhone: string;
  paymentMethod: string;
}

export default function Checkout() {
  const { items, removeItem, updateQuantity, clearCart, getTotalPrice } = useCart();
  const [step, setStep] = useState<'cart' | 'info' | 'success'>('cart');

  const [formData, setFormData] = useState<CheckoutData>({
    customerFirstName: '',
    customerLastName: '',
    customerPhone: '',
    paymentMethod: 'PIX',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const WHATSAPP_NUMBER = '5527999639996';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validar campos obrigatórios
    if (!formData.customerFirstName || !formData.customerLastName || !formData.customerPhone) {
      toast.error('Por favor, preencha todos os campos obrigatórios');
      return;
    }

    try {
      // Criar pedido no sistema
      const orderData = {
        customerFirstName: formData.customerFirstName,
        customerLastName: formData.customerLastName,
        customerEmail: `${formData.customerPhone.replace(/\D/g, '')}@retirada.local`, // Email fictício
        customerPhone: formData.customerPhone,
        deliveryType: 'PICKUP',
        shippingStreet: 'Retirada no Local',
        shippingNumber: 'S/N',
        shippingDistrict: 'Centro',
        shippingCity: 'Vitória',
        shippingState: 'ES',
        shippingZip: '29000-000',
        paymentMethod: formData.paymentMethod,
        items: items.map(item => ({
          productId: item.productId,
          variationId: item.variationId || null,
          quantity: item.quantity,
        })),
        notes: 'Pedido realizado via catálogo online - Retirada no local',
      };

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/public/checkout`,
        orderData
      );

      const order = response.data;

      // Criar mensagem do WhatsApp com número do pedido
      const customerName = `${formData.customerFirstName} ${formData.customerLastName}`;

      let message = `🛒 *NOVO PEDIDO #${order.orderNumber}*\n\n`;
      message += `👤 *Cliente:* ${customerName}\n`;
      message += `📱 *Telefone:* ${formData.customerPhone}\n`;
      message += `💳 *Pagamento:* ${formData.paymentMethod}\n\n`;

      message += `📦 *Itens do Pedido:*\n`;
      items.forEach((item, index) => {
        message += `\n${index + 1}. ${item.productName}\n`;
        if (item.color) message += `   • Cor: ${item.color}\n`;
        if (item.size) message += `   • Tamanho: ${item.size}\n`;
        message += `   • SKU: ${item.sku}\n`;
        message += `   • Quantidade: ${item.quantity}\n`;
        message += `   • Valor unitário: ${formatPrice(item.price)}\n`;
        message += `   • Subtotal: ${formatPrice(item.price * item.quantity)}\n`;
      });

      message += `\n💰 *Total: ${formatPrice(getTotalPrice())}*\n`;
      message += `\n🏪 *Retirada no local*`;
      message += `\n\n📋 *Número do Pedido: ${order.orderNumber}*`;

      // Encode mensagem para URL
      const encodedMessage = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;

      // Abrir WhatsApp
      window.open(whatsappUrl, '_blank');

      // Limpar carrinho e mostrar sucesso
      toast.success('Pedido criado com sucesso! Abrindo WhatsApp...');
      clearCart();
      setStep('success');
    } catch (error: any) {
      console.error('Erro ao criar pedido:', error);
      toast.error(error.response?.data?.error || 'Erro ao criar pedido. Tente novamente.');
    }
  };

  const handlePhoneChange = (phone: string) => {
    // Remove tudo que não é número
    const cleanPhone = phone.replace(/\D/g, '');

    // Se não tiver números, deixar vazio
    if (cleanPhone.length === 0) {
      setFormData({ ...formData, customerPhone: '' });
      return;
    }

    // Aplica máscara (00) 00000-0000 ou (00) 0000-0000
    let maskedPhone = '';

    if (cleanPhone.length === 1) {
      maskedPhone = `(${cleanPhone}`;
    } else if (cleanPhone.length <= 2) {
      maskedPhone = `(${cleanPhone}`;
    } else if (cleanPhone.length <= 6) {
      maskedPhone = `(${cleanPhone.slice(0, 2)}) ${cleanPhone.slice(2)}`;
    } else if (cleanPhone.length <= 10) {
      maskedPhone = `(${cleanPhone.slice(0, 2)}) ${cleanPhone.slice(2, 6)}-${cleanPhone.slice(6)}`;
    } else {
      maskedPhone = `(${cleanPhone.slice(0, 2)}) ${cleanPhone.slice(2, 7)}-${cleanPhone.slice(7, 11)}`;
    }

    setFormData({ ...formData, customerPhone: maskedPhone });
  };

  const validatePhone = (phone: string): boolean => {
    const cleanPhone = phone.replace(/\D/g, '');
    return cleanPhone.length === 10 || cleanPhone.length === 11;
  };

  const clearError = (field: string) => {
    if (errors[field]) {
      setErrors({ ...errors, [field]: '' });
    }
  };

  if (items.length === 0 && step !== 'success') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Carrinho vazio</h2>
          <p className="text-gray-500 mb-6">Adicione produtos para continuar</p>
          <Link
            to="/catalog"
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Voltar ao Catálogo
          </Link>
        </div>
      </div>
    );
  }

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-50 bg-white shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-2">
                <Heart className="w-8 h-8 text-pink-500 fill-current" />
                <h1 className="text-2xl font-bold text-gray-900">Achados da Vivi</h1>
              </div>
              <nav className="hidden md:flex space-x-8">
                <Link
                  to="/"
                  className="text-gray-700 hover:text-pink-600 transition-colors flex items-center"
                >
                  <Home className="w-4 h-4 mr-1" />
                  Home
                </Link>
                <Link
                  to="/catalog"
                  className="text-gray-700 hover:text-pink-600 transition-colors"
                >
                  Catálogo
                </Link>
              </nav>
              <Link
                to="/catalog"
                className="bg-pink-600 text-white px-6 py-2 rounded-lg hover:bg-pink-700 transition-colors font-medium"
              >
                Voltar ao Catálogo
              </Link>
            </div>
          </div>
        </header>

        {/* Success Content */}
        <div className="flex-1 bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full text-center border-2 border-green-200">
            <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <Check className="w-12 h-12 text-white" />
            </div>
            <h2 className="text-3xl font-black bg-gradient-to-r from-green-600 to-green-500 bg-clip-text text-transparent mb-4">
              Pedido Enviado!
            </h2>
            <p className="text-gray-600 mb-6 text-lg">
              Seu pedido foi enviado via WhatsApp. Aguarde o contato para confirmar a retirada no local!
            </p>

            <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl p-6 mb-6 border border-green-200">
              <p className="text-sm text-gray-700 flex items-center justify-center">
                <span className="text-2xl mr-2">🏪</span>
                <span className="font-semibold">Retirada no Local</span>
              </p>
            </div>

            <div className="space-y-3">
              <Link
                to="/catalog"
                className="block w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 text-white py-4 px-6 rounded-2xl hover:shadow-2xl hover:scale-105 transition-all duration-200 font-bold text-lg"
              >
                Continuar Comprando
              </Link>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="bg-gray-900 text-gray-300 py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div>
                <div className="flex items-center space-x-2 mb-4">
                  <Heart className="w-6 h-6 text-pink-500 fill-current" />
                  <h3 className="text-xl font-bold text-white">Achados da Vivi</h3>
                </div>
                <p className="text-sm">
                  Qualidade a preços justos.
                </p>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-white mb-4">Links Rápidos</h4>
                <ul className="space-y-2">
                  <li>
                    <Link to="/" className="hover:text-pink-400 transition-colors">
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link to="/catalog" className="hover:text-pink-400 transition-colors">
                      Catálogo
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h4 className="text-lg font-semibold text-white mb-4">Redes Sociais</h4>
                <p className="text-sm mb-4">Siga-nos no Instagram</p>
                <a
                  href="https://instagram.com/achadosdavivioficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-pink-400 transition-colors inline-block"
                >
                  @achadosdavivioficial
                </a>
              </div>
            </div>

            <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm">
              <p>&copy; 2025 Achados da Vivi. Todos os direitos reservados.</p>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2">
              <Heart className="w-6 h-6 sm:w-8 sm:h-8 text-pink-500 fill-current" />
              <h1 className="text-lg sm:text-2xl font-bold text-gray-900">Achados da Vivi</h1>
            </div>
            <nav className="hidden md:flex space-x-8">
              <Link
                to="/"
                className="text-gray-700 hover:text-pink-600 transition-colors flex items-center"
              >
                <Home className="w-4 h-4 mr-1" />
                Home
              </Link>
              <Link
                to="/catalog"
                className="text-gray-700 hover:text-pink-600 transition-colors"
              >
                Catálogo
              </Link>
            </nav>
            <Link
              to="/checkout"
              className="bg-pink-600 text-white px-3 py-2 sm:px-6 text-sm sm:text-base rounded-lg hover:bg-pink-700 transition-colors font-medium"
            >
              Checkout
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 py-4 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Title */}
        <div className="mb-6 sm:mb-8">
          <Link
            to="/catalog"
            className="inline-flex items-center text-purple-600 hover:text-purple-700 mb-3 sm:mb-4 font-semibold transition-colors text-sm sm:text-base"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
            Voltar ao catálogo
          </Link>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black bg-gradient-to-r from-pink-600 via-purple-600 to-blue-600 bg-clip-text text-transparent">
            🛒 Finalizar Pedido
          </h1>
        </div>

        {/* Steps */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center justify-center space-x-2 sm:space-x-4">
            <div
              className={`flex items-center transition-all ${
                step === 'cart' ? 'text-purple-600 scale-110' : 'text-gray-400'
              }`}
            >
              <div
                className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold shadow-md transition-all text-sm sm:text-base ${
                  step === 'cart' ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white' : 'bg-gray-200'
                }`}
              >
                1
              </div>
              <span className="ml-1 sm:ml-2 font-bold text-sm sm:text-base">Carrinho</span>
            </div>
            <div className="w-8 sm:w-16 h-1 bg-gradient-to-r from-purple-300 to-pink-300 rounded-full"></div>
            <div
              className={`flex items-center transition-all ${
                step === 'info' ? 'text-purple-600 scale-110' : 'text-gray-400'
              }`}
            >
              <div
                className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold shadow-md transition-all text-sm sm:text-base ${
                  step === 'info' ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white' : 'bg-gray-200'
                }`}
              >
                2
              </div>
              <span className="ml-1 sm:ml-2 font-bold text-sm sm:text-base">Dados</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {step === 'cart' && (
              <div className="bg-white rounded-2xl sm:rounded-3xl shadow-lg border-2 border-pink-100">
                <div className="p-4 sm:p-6">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center">
                    <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 mr-2 text-purple-600" />
                    Itens do Carrinho
                  </h2>

                  <div className="space-y-4">
                    {items.map((item) => (
                      <div
                        key={`${item.productId}-${item.variationId}`}
                        className="flex items-center space-x-4 pb-4 border-b"
                      >
                        <div className="w-20 h-20 bg-gray-200 rounded-lg flex-shrink-0">
                          {item.imageUrl ? (
                            <img
                              src={`${import.meta.env.VITE_BASE_URL}${item.imageUrl}`}
                              alt={item.productName}
                              className="w-full h-full object-cover rounded-lg"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ShoppingCart className="w-8 h-8 text-gray-400" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900">{item.productName}</h3>
                          {item.color && (
                            <p className="text-sm text-gray-500">Cor: {item.color}</p>
                          )}
                          {item.size && (
                            <p className="text-sm text-gray-500">Tamanho: {item.size}</p>
                          )}
                          <p className="text-sm font-medium text-blue-600 mt-1">
                            {formatPrice(item.price)}
                          </p>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.variationId,
                                item.quantity - 1
                              )
                            }
                            disabled={item.quantity <= 1}
                            className="p-1 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            -
                          </button>
                          <span className="w-8 text-center">{item.quantity}</span>
                          <button
                            onClick={() => {
                              // Se não tiver stock definido (itens antigos), permitir incremento
                              if (item.stock && item.quantity >= item.stock) {
                                toast.error(`Apenas ${item.stock} unidades disponíveis em estoque`);
                                return;
                              }
                              updateQuantity(
                                item.productId,
                                item.variationId,
                                item.quantity + 1
                              );
                            }}
                            disabled={item.stock ? item.quantity >= item.stock : false}
                            className="p-1 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            +
                          </button>
                        </div>
                        {item.stock !== undefined && (
                          <div className="text-xs text-gray-500">
                            {item.stock} disponíve{item.stock !== 1 ? 'is' : 'l'}
                          </div>
                        )}

                        <button
                          onClick={() => removeItem(item.productId, item.variationId)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>

                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            {formatPrice(toNumber(item.price) * item.quantity)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => setStep('info')}
                    className="mt-6 w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 text-white py-4 px-6 rounded-2xl hover:shadow-2xl hover:scale-105 transition-all duration-200 font-bold text-lg"
                  >
                    Continuar para Dados →
                  </button>
                </div>
              </div>
            )}

            {step === 'info' && (
              <div className="bg-white rounded-3xl shadow-lg border-2 border-pink-100">
                <form onSubmit={handleSubmit} className="p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <span className="text-purple-600 mr-2">📝</span>
                    Seus Dados
                  </h2>

                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nome *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.customerFirstName}
                        onChange={(e) => {
                          setFormData({ ...formData, customerFirstName: e.target.value });
                          clearError('customerFirstName');
                        }}
                        onBlur={(e) => {
                          if (!e.target.value.trim()) {
                            setErrors({ ...errors, customerFirstName: 'Nome é obrigatório' });
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                          errors.customerFirstName
                            ? 'border-red-500 focus:ring-red-500'
                            : 'border-gray-300 focus:ring-blue-500'
                        }`}
                      />
                      {errors.customerFirstName && (
                        <p className="text-red-500 text-xs mt-1">{errors.customerFirstName}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Sobrenome *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.customerLastName}
                        onChange={(e) => {
                          setFormData({ ...formData, customerLastName: e.target.value });
                          clearError('customerLastName');
                        }}
                        onBlur={(e) => {
                          if (!e.target.value.trim()) {
                            setErrors({ ...errors, customerLastName: 'Sobrenome é obrigatório' });
                          }
                        }}
                        className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                          errors.customerLastName
                            ? 'border-red-500 focus:ring-red-500'
                            : 'border-gray-300 focus:ring-blue-500'
                        }`}
                      />
                      {errors.customerLastName && (
                        <p className="text-red-500 text-xs mt-1">{errors.customerLastName}</p>
                      )}
                    </div>
                  </div>

                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Telefone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.customerPhone}
                      onChange={(e) => {
                        handlePhoneChange(e.target.value);
                        clearError('customerPhone');
                      }}
                      onBlur={(e) => {
                        if (!e.target.value.trim()) {
                          setErrors({ ...errors, customerPhone: 'Telefone é obrigatório' });
                        } else if (!validatePhone(e.target.value)) {
                          setErrors({ ...errors, customerPhone: 'Telefone inválido' });
                        }
                      }}
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:border-transparent ${
                        errors.customerPhone
                          ? 'border-red-500 focus:ring-red-500'
                          : 'border-gray-300 focus:ring-blue-500'
                      }`}
                    />
                    {errors.customerPhone && (
                      <p className="text-red-500 text-xs mt-1">{errors.customerPhone}</p>
                    )}
                  </div>

                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-4 mb-6 border border-blue-200">
                    <p className="text-sm text-gray-700 flex items-center">
                      <span className="text-2xl mr-2">🏪</span>
                      <span className="font-semibold">Retirada no Local</span>
                    </p>
                  </div>

                  <div className="flex space-x-4">
                    <button
                      type="button"
                      onClick={() => setStep('cart')}
                      className="flex-1 border-2 border-gray-300 text-gray-700 py-3 px-4 rounded-2xl hover:bg-gray-50 hover:border-gray-400 transition-all font-semibold"
                    >
                      ← Voltar
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 text-white py-3 px-4 rounded-2xl hover:shadow-2xl hover:scale-105 transition-all duration-200 font-bold"
                    >
                      ✓ Finalizar Pedido
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="lg:col-span-1">
            <div className="bg-gradient-to-br from-white via-pink-50 to-purple-50 rounded-3xl shadow-lg border-2 border-pink-200 p-6 sticky top-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                <span className="text-purple-600 mr-2">📊</span>
                Resumo do Pedido
              </h2>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-sm bg-white rounded-xl p-3 shadow-sm">
                  <span className="text-gray-600 font-medium">Subtotal</span>
                  <span className="font-bold text-gray-900">R$ {getTotalPrice().toFixed(2)}</span>
                </div>
              </div>

              <div className="bg-gradient-to-r from-purple-100 to-pink-100 rounded-2xl p-4 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-800">Total</span>
                  <span className="text-2xl font-black bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                    R$ {getTotalPrice().toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="bg-blue-50 rounded-xl p-4 text-xs text-gray-600 border border-blue-200">
                <p className="flex items-start">
                  <span className="text-blue-500 mr-2">ℹ️</span>
                  <span>
                    Ao finalizar o pedido, você concorda com nossos termos de uso e política de
                    privacidade.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Heart className="w-6 h-6 text-pink-500 fill-current" />
                <h3 className="text-xl font-bold text-white">Achados da Vivi</h3>
              </div>
              <p className="text-sm">
                Qualidade a preços justos.
              </p>
            </div>

            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Links Rápidos</h4>
              <ul className="space-y-2">
                <li>
                  <Link to="/" className="hover:text-pink-400 transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/catalog" className="hover:text-pink-400 transition-colors">
                    Catálogo
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="text-lg font-semibold text-white mb-4">Redes Sociais</h4>
              <p className="text-sm mb-4">Siga-nos no Instagram</p>
              <a
                href="https://instagram.com/achadosdavivioficial"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-pink-400 transition-colors inline-block"
              >
                @achadosdavivioficial
              </a>
            </div>
          </div>

          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm">
            <p>&copy; 2025 Achados da Vivi. Todos os direitos reservados.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
