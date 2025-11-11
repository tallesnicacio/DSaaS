import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Product, Supplier, ProductVariation } from '../types';
import { FormInput, FormTextarea, FormSelect } from './FormInput';
import { useFormValidation } from '../hooks/useFormValidation';
import { orderSchema } from '../utils/validation';
import { X, Plus, Trash2 } from 'lucide-react';

interface OrderItem {
  productId: string;
  quantity: number;
  price: number;
  variationId?: string;
  color?: string;
  size?: string;
}

interface NewOrderFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function NewOrderForm({ onClose, onSuccess }: NewOrderFormProps) {
  const [supplierId, setSupplierId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [shippingStreet, setShippingStreet] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingState, setShippingState] = useState('');
  const [shippingZip, setShippingZip] = useState('');
  const [shippingCountry] = useState('Brasil');
  const [shipping, setShipping] = useState(0);
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);

  const { validate, validateField, touchField, getFieldError } = useFormValidation(orderSchema);

  // Fetch suppliers
  const { data: suppliers } = useQuery<Supplier[]>({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const response = await api.get('/suppliers');
      return response.data;
    },
  });

  // Fetch products filtered by supplier
  const { data: products } = useQuery<Product[]>({
    queryKey: ['products', supplierId],
    queryFn: async () => {
      const params = supplierId ? `?supplierId=${supplierId}` : '';
      const response = await api.get(`/products${params}`);
      return response.data;
    },
    enabled: !!supplierId,
  });

  // Create order mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => api.post('/orders', data),
    onSuccess: () => {
      toast.success('Pedido criado com sucesso!');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao criar pedido');
    },
  });

  const addItem = () => {
    if (!supplierId) {
      toast.error('Selecione um fornecedor primeiro');
      return;
    }
    setItems([...items, { productId: '', quantity: 1, price: 0, variationId: '', color: '', size: '' }]);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index: number, field: keyof OrderItem, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };

    // Auto-fill price when product is selected
    if (field === 'productId' && value) {
      const product = products?.find(p => p.id === value);
      if (product) {
        newItems[index].price = Number(product.price);
        // Reset variation fields when product changes
        newItems[index].variationId = '';
        newItems[index].color = '';
        newItems[index].size = '';
      }
    }

    // Auto-fill variation details when variation is selected
    if (field === 'variationId' && value) {
      const product = products?.find(p => p.id === newItems[index].productId);
      const variation = product?.variations?.find((v: ProductVariation) => v.id === value);
      if (variation) {
        newItems[index].color = variation.color || '';
        newItems[index].size = variation.size || '';
      }
    }

    setItems(newItems);
  };

  const calculateTotal = () => {
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    return subtotal + shipping;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const orderData = {
      supplierId,
      customerName,
      customerEmail,
      customerPhone,
      shippingStreet,
      shippingCity,
      shippingState: shippingState.toUpperCase(),
      shippingZip,
      shippingCountry,
      items,
      shipping,
      notes,
    };

    // Validate form data
    const validationResult = validate(orderData);
    if (!validationResult.success) {
      toast.error('Por favor, corrija os erros no formulário');
      return;
    }

    createMutation.mutate(validationResult.data);
  };

  const handleFieldChange = (field: string, value: any) => {
    // Update the specific field
    switch (field) {
      case 'customerName':
        setCustomerName(value);
        break;
      case 'customerEmail':
        setCustomerEmail(value);
        break;
      case 'customerPhone':
        setCustomerPhone(value);
        break;
      case 'shippingStreet':
        setShippingStreet(value);
        break;
      case 'shippingCity':
        setShippingCity(value);
        break;
      case 'shippingState':
        setShippingState(value);
        break;
      case 'shippingZip':
        setShippingZip(value);
        break;
      case 'shipping':
        setShipping(value);
        break;
      case 'notes':
        setNotes(value);
        break;
    }

    // Validate field
    const currentData = {
      supplierId,
      customerName,
      customerEmail,
      customerPhone,
      shippingStreet,
      shippingCity,
      shippingState,
      shippingZip,
      shippingCountry,
      items,
      shipping,
      notes,
      [field]: value,
    };
    validateField(field, value, currentData);
  };

  const handleFieldBlur = (field: string) => {
    touchField(field);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-4xl w-full my-8">
        <form onSubmit={handleSubmit}>
          {/* Header */}
          <div className="p-6 border-b">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Novo Pedido</h2>
              <button
                type="button"
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
            {/* Supplier Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fornecedor *
              </label>
              <select
                value={supplierId}
                onChange={(e) => {
                  setSupplierId(e.target.value);
                  setItems([]); // Clear items when changing supplier
                }}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Selecione um fornecedor</option>
                {suppliers?.filter(s => s.active).map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Customer Info */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-3">Informações do Cliente</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormInput
                  label="Nome"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => handleFieldChange('customerName', e.target.value)}
                  onBlur={() => handleFieldBlur('customerName')}
                  error={getFieldError('customerName')}
                  placeholder="Nome do cliente"
                />
                <FormInput
                  label="Email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => handleFieldChange('customerEmail', e.target.value)}
                  onBlur={() => handleFieldBlur('customerEmail')}
                  error={getFieldError('customerEmail')}
                  placeholder="email@example.com"
                />
                <FormInput
                  label="Telefone"
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => handleFieldChange('customerPhone', e.target.value)}
                  onBlur={() => handleFieldBlur('customerPhone')}
                  error={getFieldError('customerPhone')}
                  placeholder="(11) 98765-4321"
                />
              </div>
            </div>

            {/* Shipping Address */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-3">Endereço de Entrega</h3>
              <div className="grid grid-cols-1 gap-4">
                <FormInput
                  label="Rua/Avenida"
                  type="text"
                  required
                  value={shippingStreet}
                  onChange={(e) => handleFieldChange('shippingStreet', e.target.value)}
                  onBlur={() => handleFieldBlur('shippingStreet')}
                  error={getFieldError('shippingStreet')}
                  placeholder="Rua Exemplo, 123"
                />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormInput
                    label="Cidade"
                    type="text"
                    required
                    value={shippingCity}
                    onChange={(e) => handleFieldChange('shippingCity', e.target.value)}
                    onBlur={() => handleFieldBlur('shippingCity')}
                    error={getFieldError('shippingCity')}
                    placeholder="São Paulo"
                  />
                  <FormInput
                    label="Estado"
                    type="text"
                    required
                    maxLength={2}
                    value={shippingState}
                    onChange={(e) => handleFieldChange('shippingState', e.target.value.toUpperCase())}
                    onBlur={() => handleFieldBlur('shippingState')}
                    error={getFieldError('shippingState')}
                    placeholder="SP"
                    helperText="2 letras (ex: SP)"
                  />
                  <FormInput
                    label="CEP"
                    type="text"
                    required
                    value={shippingZip}
                    onChange={(e) => handleFieldChange('shippingZip', e.target.value)}
                    onBlur={() => handleFieldBlur('shippingZip')}
                    error={getFieldError('shippingZip')}
                    placeholder="01234-567"
                  />
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="font-semibold text-gray-800">Itens do Pedido</h3>
                <button
                  type="button"
                  onClick={addItem}
                  disabled={!supplierId}
                  className="flex items-center gap-2 px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Adicionar Item
                </button>
              </div>

              {items.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed">
                  <p className="text-gray-500">Nenhum item adicionado</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Selecione um fornecedor e clique em "Adicionar Item"
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {items.map((item, index) => {
                    const selectedProduct = products?.find(p => p.id === item.productId);
                    const variations = selectedProduct?.variations || [];
                    const hasVariations = selectedProduct?.hasVariations && variations.length > 0;

                    return (
                      <div key={index} className="bg-gray-50 p-3 rounded-lg">
                        <div className="flex gap-3 items-start">
                          <div className="flex-1">
                            <select
                              value={item.productId}
                              onChange={(e) => updateItem(index, 'productId', e.target.value)}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                            >
                              <option value="">Selecione um produto</option>
                              {products?.filter(p => p.active).map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.name} - R$ {Number(product.price).toFixed(2)}
                                  {product.hasVariations ? ' (com variações)' : ''}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="w-24">
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value))}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                              placeholder="Qtd"
                            />
                          </div>
                          <div className="w-32">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={item.price}
                              onChange={(e) => updateItem(index, 'price', parseFloat(e.target.value))}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                              placeholder="Preço"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeItem(index)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>

                        {/* Variations selector */}
                        {hasVariations && item.productId && (
                          <div className="mt-3 pl-3 border-l-2 border-purple-300">
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                              Selecione a Variação:
                            </label>
                            <select
                              value={item.variationId || ''}
                              onChange={(e) => updateItem(index, 'variationId', e.target.value)}
                              className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 text-sm bg-white"
                            >
                              <option value="">Sem variação específica</option>
                              {variations.map((variation: ProductVariation) => (
                                <option key={variation.id} value={variation.id}>
                                  {variation.color && `Cor: ${variation.color}`}
                                  {variation.color && variation.size && ' | '}
                                  {variation.size && `Tamanho: ${variation.size}`}
                                  {' '}(SKU: {variation.sku})
                                  {variation.stock <= 0 && ' - SEM ESTOQUE'}
                                </option>
                              ))}
                            </select>
                            {item.variationId && (
                              <div className="text-xs text-gray-500 mt-1">
                                {item.color && <span className="mr-2">Cor: {item.color}</span>}
                                {item.size && <span>Tamanho: {item.size}</span>}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Shipping and Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Valor do Frete (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={shipping}
                  onChange={(e) => setShipping(parseFloat(e.target.value) || 0)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Total do Pedido
                </label>
                <div className="text-2xl font-bold text-green-600 px-4 py-2">
                  R$ {calculateTotal().toFixed(2)}
                </div>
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

          {/* Footer */}
          <div className="p-6 border-t flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createMutation.isPending ? 'Criando...' : 'Criar Pedido'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
