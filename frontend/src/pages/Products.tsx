import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { Product, Supplier } from '../types';
import ConfirmModal from '../components/ConfirmModal';
import ImportCSV from '../components/ImportCSV';
import ProductVariationsManager from '../components/ProductVariationsManager';
import { ProductCardSkeleton } from '../components/SkeletonLoader';
import { FormInput, FormTextarea, FormSelect } from '../components/FormInput';
import { useFormValidation } from '../hooks/useFormValidation';
import { productSchema } from '../utils/validation';
import { exportProductsToPDF, exportProductsToExcel } from '../utils/reportExport';
import {
  Plus,
  Edit2,
  Trash2,
  Package,
  Search,
  Image as ImageIcon,
  DollarSign,
  Box,
  Upload,
  Download,
  FileText,
  Layers,
  X,
} from 'lucide-react';

export default function Products() {
  const queryClient = useQueryClient();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showImportCSV, setShowImportCSV] = useState(false);
  const [showVariationsModal, setShowVariationsModal] = useState(false);
  const [productForVariations, setProductForVariations] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('ALL');

  // Fetch products
  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ['products'],
    queryFn: async () => {
      const response = await api.get('/products');
      return response.data;
    },
  });

  // Fetch suppliers for filter
  const { data: suppliers } = useQuery<Supplier[]>({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const response = await api.get('/suppliers');
      return response.data;
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Produto excluído com sucesso!');
    },
    onError: () => {
      toast.error('Erro ao excluir produto');
    },
  });

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setShowForm(true);
  };

  const handleDelete = (product: Product) => {
    setProductToDelete(product);
    setShowDeleteModal(true);
  };

  const filteredProducts = products?.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSupplier =
      supplierFilter === 'ALL' || product.supplierId === supplierFilter;
    return matchesSearch && matchesSupplier;
  });

  if (isLoading) {
    return (
      <div>
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Produtos</h1>
            <p className="text-gray-600 mt-1">Gerencie o catálogo de produtos</p>
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        </div>
      </div>
    );
  }

  const handleExportPDF = () => {
    if (!filteredProducts || !suppliers) {
      toast.error('Não há dados para exportar');
      return;
    }
    try {
      exportProductsToPDF(filteredProducts, suppliers);
      toast.success('Relatório PDF gerado com sucesso!');
    } catch (error) {
      toast.error('Erro ao gerar relatório PDF');
    }
  };

  const handleExportExcel = () => {
    if (!filteredProducts || !suppliers) {
      toast.error('Não há dados para exportar');
      return;
    }
    try {
      exportProductsToExcel(filteredProducts, suppliers);
      toast.success('Relatório Excel gerado com sucesso!');
    } catch (error) {
      toast.error('Erro ao gerar relatório Excel');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Produtos</h1>
          <p className="text-gray-600 mt-1">
            Gerencie o catálogo de produtos
          </p>
        </div>
        <div className="flex gap-3">
          {/* Export Dropdown */}
          <div className="relative group">
            <button className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors">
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
            onClick={() => setShowImportCSV(true)}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
          >
            <Upload className="w-5 h-5" />
            Importar CSV
          </button>
          <button
            onClick={() => {
              setSelectedProduct(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Novo Produto
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por nome ou SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Supplier Filter */}
          <div className="w-full md:w-64">
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="ALL">Todos os Fornecedores</option>
              {suppliers?.map(supplier => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Products Grid */}
      <div className="bg-white rounded-lg shadow">
        {!filteredProducts || filteredProducts.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">Nenhum produto encontrado</p>
            <button
              onClick={() => {
                setSelectedProduct(null);
                setShowForm(true);
              }}
              className="mt-4 text-blue-600 hover:text-blue-700"
            >
              Criar primeiro produto
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 p-6">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="border rounded-lg overflow-hidden hover:shadow-lg transition-shadow"
              >
                {/* Product Image */}
                <div className="aspect-square bg-gray-100 flex items-center justify-center overflow-hidden">
                  {product.imageUrl ? (
                    <img
                      src={`${import.meta.env.VITE_BASE_URL || 'http://localhost:3000'}${product.imageUrl}`}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-16 h-16 text-gray-300" />
                  )}
                </div>

                {/* Product Info */}
                <div className="p-4">
                  <h3 className="font-semibold text-gray-800 mb-1 truncate">
                    {product.name}
                  </h3>
                  <p className="text-sm text-gray-500 mb-2">SKU: {product.sku}</p>

                  <div className="space-y-1 mb-3">
                    <div className="flex items-center gap-2 text-sm">
                      <DollarSign className="w-4 h-4 text-green-600" />
                      <span className="font-medium text-green-600">
                        R$ {Number(product.price).toFixed(2)}
                      </span>
                    </div>
                    {product.cost && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <span>Custo: R$ {Number(product.cost).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Box className="w-4 h-4" />
                      <span>Estoque: {product.stock}</span>
                    </div>
                  </div>

                  <div className="text-xs text-gray-500 mb-3 truncate">
                    {product.supplier?.name}
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex-1 text-xs px-2 py-1 rounded-full text-center ${
                          product.active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {product.active ? 'Ativo' : 'Inativo'}
                      </span>
                      <button
                        onClick={() => handleEdit(product)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(product)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title="Excluir"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <button
                      onClick={() => {
                        setProductForVariations(product);
                        setShowVariationsModal(true);
                      }}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm bg-purple-50 text-purple-700 hover:bg-purple-100 rounded transition-colors"
                      title="Gerenciar Variações"
                    >
                      <Layers className="w-4 h-4" />
                      Variações
                      {product.hasVariations && (
                        <span className="text-xs bg-purple-200 px-2 py-0.5 rounded-full">
                          ✓
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setProductToDelete(null);
        }}
        onConfirm={() => {
          if (productToDelete) {
            deleteMutation.mutate(productToDelete.id);
          }
          setShowDeleteModal(false);
          setProductToDelete(null);
        }}
        title="Excluir Produto"
        message={`Tem certeza que deseja excluir o produto "${productToDelete?.name}"? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        type="danger"
        isLoading={deleteMutation.isPending}
      />

      {/* Product Form Modal */}
      {showForm && (
        <ProductForm
          product={selectedProduct}
          suppliers={suppliers || []}
          onClose={() => {
            setShowForm(false);
            setSelectedProduct(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['products'] });
            setShowForm(false);
            setSelectedProduct(null);
          }}
        />
      )}

      {/* Import CSV Modal */}
      {showImportCSV && (
        <ImportCSV
          onClose={() => setShowImportCSV(false)}
          suppliers={suppliers || []}
        />
      )}

      {/* Variations Modal */}
      {showVariationsModal && productForVariations && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-800">
                Gerenciar Variações
              </h2>
              <button
                onClick={() => {
                  setShowVariationsModal(false);
                  setProductForVariations(null);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <ProductVariationsManager
                productId={productForVariations.id}
                productName={productForVariations.name}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Product Form Component
function ProductForm({
  product,
  suppliers,
  onClose,
  onSuccess,
}: {
  product: Product | null;
  suppliers: Supplier[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [formData, setFormData] = useState({
    name: product?.name || '',
    description: product?.description || '',
    sku: product?.sku || '',
    price: product?.price ? Number(product.price) : 0,
    cost: product?.cost ? Number(product.cost) : null,
    stock: product?.stock || 0,
    imageUrl: product?.imageUrl || '',
    supplierId: product?.supplierId || '',
    active: product?.active !== false,
  });

  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>(
    product?.imageUrl ? `${import.meta.env.VITE_BASE_URL || 'http://localhost:3000'}${product.imageUrl}` : ''
  );
  const [uploading, setUploading] = useState(false);

  const { validate, validateField, touchField, getFieldError } = useFormValidation(productSchema);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (product) {
        return api.put(`/products/${product.id}`, data);
      } else {
        return api.post('/products', data);
      }
    },
    onSuccess: () => {
      toast.success(product ? 'Produto atualizado!' : 'Produto criado!');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao salvar produto');
    },
  });

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageFile) return formData.imageUrl;

    setUploading(true);
    try {
      const uploadFormData = new FormData();
      uploadFormData.append('image', imageFile);

      const response = await api.post('/products/upload', uploadFormData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data.imageUrl;
    } catch (error) {
      alert('Erro ao fazer upload da imagem');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate form data
    const validationResult = validate(formData);
    if (!validationResult.success) {
      toast.error('Por favor, corrija os erros no formulário');
      return;
    }

    // Upload image first if there's a new one
    let imageUrl = formData.imageUrl;
    if (imageFile) {
      const uploadedUrl = await uploadImage();
      if (!uploadedUrl) return; // Stop if upload failed
      imageUrl = uploadedUrl;
    }

    // Convert empty string to null for database
    const finalImageUrl = imageUrl && imageUrl.trim() !== '' ? imageUrl : null;

    saveMutation.mutate({
      ...validationResult.data,
      imageUrl: finalImageUrl,
    });
  };

  const handleFieldChange = (field: string, value: any) => {
    const newFormData = { ...formData, [field]: value };
    setFormData(newFormData);
    validateField(field, value, newFormData);
  };

  const handleFieldBlur = (field: string) => {
    touchField(field);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <div className="flex justify-between items-start">
            <h2 className="text-2xl font-bold text-gray-800">
              {product ? 'Editar Produto' : 'Novo Produto'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Image Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Imagem do Produto
            </label>
            <div className="flex items-center gap-4">
              <div className="w-32 h-32 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden relative group">
                {imagePreview ? (
                  <>
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview('');
                        setImageFile(null);
                        setFormData({ ...formData, imageUrl: '' });
                      }}
                      className="absolute inset-0 bg-black bg-opacity-50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                      title="Remover imagem"
                    >
                      <Trash2 className="w-6 h-6" />
                    </button>
                  </>
                ) : (
                  <ImageIcon className="w-12 h-12 text-gray-300" />
                )}
              </div>
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                <p className="text-xs text-gray-500 mt-1">
                  PNG, JPG, GIF até 5MB
                </p>
                {imagePreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview('');
                      setImageFile(null);
                      setFormData({ ...formData, imageUrl: '' });
                    }}
                    className="text-sm text-red-600 hover:text-red-700 mt-2 flex items-center gap-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remover imagem
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Name */}
          <FormInput
            label="Nome"
            type="text"
            required
            value={formData.name}
            onChange={(e) => handleFieldChange('name', e.target.value)}
            onBlur={() => handleFieldBlur('name')}
            error={getFieldError('name')}
            placeholder="Nome do produto"
          />

          {/* Description */}
          <FormTextarea
            label="Descrição"
            value={formData.description}
            onChange={(e) => handleFieldChange('description', e.target.value)}
            onBlur={() => handleFieldBlur('description')}
            error={getFieldError('description')}
            rows={3}
            placeholder="Descrição detalhada do produto"
          />

          {/* SKU and Supplier */}
          <div className="grid grid-cols-2 gap-4">
            <FormInput
              label="SKU"
              type="text"
              required
              value={formData.sku}
              onChange={(e) => handleFieldChange('sku', e.target.value.toUpperCase())}
              onBlur={() => handleFieldBlur('sku')}
              error={getFieldError('sku')}
              placeholder="EX: PROD-001"
              helperText="Apenas letras maiúsculas, números e hífens"
            />
            <FormSelect
              label="Fornecedor"
              required
              value={formData.supplierId}
              onChange={(e) => handleFieldChange('supplierId', e.target.value)}
              onBlur={() => handleFieldBlur('supplierId')}
              error={getFieldError('supplierId')}
            >
              <option value="">Selecione...</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </FormSelect>
          </div>

          {/* Price, Cost, and Stock */}
          <div className="grid grid-cols-3 gap-4">
            <FormInput
              label="Preço"
              type="number"
              step="0.01"
              required
              value={formData.price}
              onChange={(e) => handleFieldChange('price', parseFloat(e.target.value) || 0)}
              onBlur={() => handleFieldBlur('price')}
              error={getFieldError('price')}
              placeholder="0.00"
              helperText="Preço de venda"
            />
            <FormInput
              label="Custo"
              type="number"
              step="0.01"
              value={formData.cost || ''}
              onChange={(e) => handleFieldChange('cost', e.target.value ? parseFloat(e.target.value) : null)}
              onBlur={() => handleFieldBlur('cost')}
              error={getFieldError('cost')}
              placeholder="0.00"
              helperText="Custo de aquisição"
            />
            <FormInput
              label="Estoque"
              type="number"
              required
              value={formData.stock}
              onChange={(e) => handleFieldChange('stock', parseInt(e.target.value) || 0)}
              onBlur={() => handleFieldBlur('stock')}
              error={getFieldError('stock')}
              placeholder="0"
              helperText="Quantidade em estoque"
            />
          </div>

          {/* Active Status */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="active"
              checked={formData.active}
              onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <label htmlFor="active" className="text-sm font-medium text-gray-700">
              Produto ativo
            </label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending || uploading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {uploading ? 'Enviando...' : saveMutation.isPending ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
