import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ShoppingCart, Search, Filter, Plus, Minus, X, Heart, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useCart } from '../../contexts/CartContext';
import toast from 'react-hot-toast';
import { formatPrice, toNumber } from '../../utils/formatters';

interface ProductImage {
  id: string;
  imageUrl: string;
  order: number;
}

interface ProductVariation {
  id: string;
  color?: string;
  size?: string;
  sku: string;
  stock: number;
  imageUrl?: string;
}

interface Product {
  id: string;
  name: string;
  description?: string;
  sku: string;
  price: number;
  stock: number;
  imageUrl?: string;
  hasVariations: boolean;
  variations: ProductVariation[];
  images: ProductImage[];
  supplier: {
    id: string;
    name: string;
  };
}

export default function Catalog() {
  const { addItem, getTotalItems } = useCart();
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState<string>('ALL');
  const [colorFilter, setColorFilter] = useState<string>('ALL');
  const [sizeFilter, setSizeFilter] = useState<string>('ALL');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariation, setSelectedVariation] = useState<string>('');
  const [quantity, setQuantity] = useState(1);

  // Fetch public catalog
  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ['public-catalog', genderFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (genderFilter !== 'ALL') {
        params.append('gender', genderFilter);
      }
      const url = `${import.meta.env.VITE_API_URL}/public/catalog${params.toString() ? `?${params.toString()}` : ''}`;
      const response = await axios.get(url);
      return response.data;
    },
    staleTime: 0, // Sempre buscar dados frescos
    refetchOnMount: true, // Re-buscar ao montar o componente
    refetchOnWindowFocus: true, // Re-buscar quando a janela ganhar foco
  });

  // Filtros únicos
  const availableColors = Array.from(
    new Set(
      products?.flatMap((p) => p.variations.map((v) => v.color).filter(Boolean)) || []
    )
  );

  const availableSizes = Array.from(
    new Set(
      products?.flatMap((p) => p.variations.map((v) => v.size).filter(Boolean)) || []
    )
  );

  // Filtrar produtos
  const filteredProducts = products?.filter((product) => {
    // Verificar se o preço é maior que 0
    if (toNumber(product.price) <= 0) return false;

    // Verificar se tem estoque disponível
    const hasStock = product.hasVariations
      ? product.variations.some((v) => v.stock > 0)
      : product.stock > 0;

    if (!hasStock) return false;

    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesColor =
      colorFilter === 'ALL' ||
      product.variations.some((v) => v.color === colorFilter && v.stock > 0);
    const matchesSize =
      sizeFilter === 'ALL' ||
      product.variations.some((v) => v.size === sizeFilter && v.stock > 0);

    return matchesSearch && matchesColor && matchesSize;
  });

  const handleAddToCart = () => {
    if (!selectedProduct) return;

    if (selectedProduct.hasVariations && !selectedVariation) {
      toast.error('Por favor, selecione uma variação');
      return;
    }

    const variation = selectedProduct.variations.find((v) => v.id === selectedVariation);

    // Validar estoque disponível
    const availableStock = variation ? variation.stock : selectedProduct.stock;

    if (availableStock <= 0) {
      toast.error('Produto sem estoque disponível');
      return;
    }

    if (quantity > availableStock) {
      toast.error(`Apenas ${availableStock} unidades disponíveis em estoque`);
      return;
    }

    addItem({
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      variationId: variation?.id,
      color: variation?.color,
      size: variation?.size,
      sku: variation?.sku || selectedProduct.sku,
      price: toNumber(selectedProduct.price),
      quantity,
      stock: availableStock,
      imageUrl: variation?.imageUrl || selectedProduct.imageUrl,
    });

    toast.success('Produto adicionado ao carrinho!');
    setSelectedProduct(null);
    setSelectedVariation('');
    setQuantity(1);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando catálogo...</p>
        </div>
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
                className="text-pink-600 font-medium transition-colors"
              >
                Catálogo
              </Link>
            </nav>
            <Link
              to="/checkout"
              className="relative bg-pink-600 text-white px-3 py-2 sm:px-6 text-sm sm:text-base rounded-lg hover:bg-pink-700 transition-colors font-medium flex items-center"
            >
              <ShoppingCart className="w-4 h-4 sm:w-5 sm:h-5 sm:mr-2" />
              <span className="hidden sm:inline">Carrinho</span>
              {getTotalItems() > 0 && (
                <span className="absolute -top-2 -right-2 bg-yellow-400 text-purple-900 text-xs font-bold rounded-full h-6 w-6 sm:h-7 sm:w-7 flex items-center justify-center shadow-md">
                  {getTotalItems()}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 min-h-screen">

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6 sm:px-6 lg:px-8">
        {/* Gender Filter Buttons */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-4 sm:p-6 mb-4 sm:mb-6 border border-pink-100">
          <h3 className="text-xs sm:text-sm font-semibold text-gray-600 mb-3 sm:mb-4 uppercase tracking-wide">Categorias</h3>
          <div className="flex flex-wrap gap-2 sm:gap-3">
            <button
              onClick={() => setGenderFilter('ALL')}
              className={`px-4 py-2 sm:px-8 sm:py-3 rounded-full text-xs sm:text-base font-semibold transition-all duration-200 ${
                genderFilter === 'ALL'
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg scale-105'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:scale-105'
              }`}
            >
              ✨ Todos
            </button>
            <button
              onClick={() => setGenderFilter('MASCULINO')}
              className={`px-4 py-2 sm:px-8 sm:py-3 rounded-full text-xs sm:text-base font-semibold transition-all duration-200 ${
                genderFilter === 'MASCULINO'
                  ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white shadow-lg scale-105'
                  : 'bg-blue-50 text-blue-700 hover:bg-blue-100 hover:scale-105'
              }`}
            >
              <span className="hidden sm:inline">👦 Masculino</span>
              <span className="sm:hidden">👦 Masc</span>
            </button>
            <button
              onClick={() => setGenderFilter('FEMININO')}
              className={`px-4 py-2 sm:px-8 sm:py-3 rounded-full text-xs sm:text-base font-semibold transition-all duration-200 ${
                genderFilter === 'FEMININO'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow-lg scale-105'
                  : 'bg-pink-50 text-pink-700 hover:bg-pink-100 hover:scale-105'
              }`}
            >
              <span className="hidden sm:inline">👧 Feminino</span>
              <span className="sm:hidden">👧 Fem</span>
            </button>
            <button
              onClick={() => setGenderFilter('UNISSEX')}
              className={`px-4 py-2 sm:px-8 sm:py-3 rounded-full text-xs sm:text-base font-semibold transition-all duration-200 ${
                genderFilter === 'UNISSEX'
                  ? 'bg-gradient-to-r from-yellow-400 to-orange-400 text-white shadow-lg scale-105'
                  : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100 hover:scale-105'
              }`}
            >
              🌟 Unissex
            </button>
          </div>
        </div>

        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg p-4 sm:p-6 mb-6 sm:mb-8 border border-purple-100">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {/* Search */}
            <div className="relative group sm:col-span-2 md:col-span-1">
              <Search className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-purple-400 w-4 h-4 sm:w-5 sm:h-5 group-focus-within:text-purple-600 transition-colors" />
              <input
                type="text"
                placeholder="🔍 Buscar..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 sm:pl-12 w-full px-3 py-2 sm:px-4 sm:py-3 text-sm sm:text-base border-2 border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-400 focus:border-purple-400 transition-all"
              />
            </div>

            {/* Color Filter */}
            <select
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value)}
              className="px-3 py-2 sm:px-4 sm:py-3 text-sm sm:text-base border-2 border-pink-200 rounded-xl focus:ring-2 focus:ring-pink-400 focus:border-pink-400 transition-all font-medium text-gray-700"
            >
              <option value="ALL">🎨 Cores</option>
              {availableColors.map((color) => (
                <option key={color} value={color}>
                  {color}
                </option>
              ))}
            </select>

            {/* Size Filter */}
            <select
              value={sizeFilter}
              onChange={(e) => setSizeFilter(e.target.value)}
              className="px-3 py-2 sm:px-4 sm:py-3 text-sm sm:text-base border-2 border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition-all font-medium text-gray-700"
            >
              <option value="ALL">📏 Tamanhos</option>
              {availableSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>

            {/* Clear Filters */}
            <button
              onClick={() => {
                setSearchTerm('');
                setGenderFilter('ALL');
                setColorFilter('ALL');
                setSizeFilter('ALL');
              }}
              className="px-3 py-2 sm:px-4 sm:py-3 bg-gradient-to-r from-gray-100 to-gray-200 text-gray-700 rounded-xl hover:from-gray-200 hover:to-gray-300 font-medium transition-all hover:shadow-md text-sm sm:text-base"
            >
              <Filter className="w-4 h-4 sm:w-5 sm:h-5 inline mr-1 sm:mr-2" />
              <span className="hidden sm:inline">Limpar Filtros</span>
              <span className="sm:hidden">Limpar</span>
            </button>
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
          {filteredProducts?.map((product) => (
            <div
              key={product.id}
              className="group bg-white rounded-3xl shadow-md overflow-hidden hover:shadow-2xl hover:-translate-y-2 transition-all duration-300 border-2 border-transparent hover:border-pink-200 flex flex-col h-[520px]"
            >
              {/* Product Image - Fixed Height */}
              <div className="relative h-64 bg-gradient-to-br from-pink-100 to-purple-100 overflow-hidden flex-shrink-0">
                {(() => {
                  // Usa SOMENTE imageUrl principal (mesma imagem do dashboard)
                  const localImageUrl = product.imageUrl?.startsWith('/uploads/') ? product.imageUrl : null;

                  if (localImageUrl) {
                    // Usa imageUrl principal (mesma do dashboard)
                    return (
                      <img
                        src={`${import.meta.env.VITE_BASE_URL}${localImageUrl}`}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                      />
                    );
                  } else {
                    // Sem imageUrl principal - mostra placeholder (igual ao dashboard)
                    return (
                      <div className="flex items-center justify-center h-full text-purple-300">
                        <ShoppingCart className="w-20 h-20" />
                      </div>
                    );
                  }
                })()}
                {/* Badge "Novo" decorativo */}
                <div className="absolute top-3 right-3 bg-gradient-to-r from-yellow-400 to-orange-400 text-white px-3 py-1 rounded-full text-xs font-bold shadow-lg">
                  ✨ Novo
                </div>
              </div>

              {/* Product Info - Fixed Layout */}
              <div className="p-5 flex flex-col flex-1">
                {/* Title - Fixed 2 lines */}
                <h3 className="text-lg font-bold text-gray-800 line-clamp-2 h-14 mb-2">
                  {product.name}
                </h3>

                {/* Supplier */}
                <p className="text-xs text-gray-500 mb-3 flex items-center">
                  <span className="inline-block w-2 h-2 bg-pink-400 rounded-full mr-2"></span>
                  {product.supplier.name}
                </p>

                {/* Price */}
                <div className="flex items-baseline gap-2 mb-3">
                  <p className="text-3xl font-black bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                    {formatPrice(product.price)}
                  </p>
                </div>

                {/* Info Badge - Fixed Height */}
                <div className="mb-4 h-8 flex items-center">
                  {product.hasVariations && product.variations.length > 0 ? (
                    <p className="text-xs text-purple-600 font-semibold">
                      🎨 {product.variations.filter((v) => v.stock > 0).length} opções disponíveis
                    </p>
                  ) : product.stock <= 5 ? (
                    <span className="text-xs bg-gradient-to-r from-orange-400 to-red-400 text-white px-3 py-1 rounded-full font-bold shadow-md">
                      🔥 Apenas {product.stock} restantes!
                    </span>
                  ) : (
                    <span className="text-xs text-green-600 font-semibold">
                      ✓ Em estoque
                    </span>
                  )}
                </div>

                {/* Button - Always at bottom */}
                <button
                  onClick={() => setSelectedProduct(product)}
                  className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 text-white py-3 px-4 rounded-2xl hover:shadow-xl hover:scale-105 transition-all duration-200 font-bold mt-auto"
                >
                  <ShoppingCart className="w-4 h-4 inline mr-2" />
                  Ver Detalhes
                </button>
              </div>
            </div>
          ))}
        </div>

        {filteredProducts?.length === 0 && (
          <div className="text-center py-12">
            <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Nenhum produto encontrado</p>
          </div>
        )}
      </div>

      {/* Product Modal */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-gradient-to-br from-white via-pink-50 to-purple-50 rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border-2 border-pink-200">
            <div className="p-8">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-3xl font-bold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent mb-2">
                    {selectedProduct.name}
                  </h2>
                  <p className="text-sm text-gray-500 flex items-center">
                    <span className="inline-block w-2 h-2 bg-pink-400 rounded-full mr-2"></span>
                    {selectedProduct.supplier.name}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    setSelectedVariation('');
                    setQuantity(1);
                  }}
                  className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full p-2 transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="bg-white rounded-2xl p-4 mb-6 shadow-md">
                <p className="text-4xl font-black bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                  {formatPrice(selectedProduct.price)}
                </p>
              </div>

              {/* Variations */}
              {selectedProduct.hasVariations && (
                <div className="mb-6">
                  <label className="block text-lg font-bold text-gray-800 mb-3">
                    🎨 Escolha a variação:
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {selectedProduct.variations
                      .filter((v) => v.stock > 0)
                      .map((variation) => (
                        <button
                          key={variation.id}
                          onClick={() => {
                            setSelectedVariation(variation.id);
                            setQuantity(1);
                          }}
                          className={`p-4 border-2 rounded-2xl text-sm transition-all ${
                            selectedVariation === variation.id
                              ? 'border-purple-500 bg-gradient-to-br from-purple-50 to-pink-50 shadow-lg scale-105'
                              : 'border-gray-200 bg-white hover:border-purple-300 hover:shadow-md'
                          }`}
                        >
                          {variation.color && <div className="font-bold text-gray-800">{variation.color}</div>}
                          {variation.size && <div className="text-gray-600 text-xs mt-1">Tamanho: {variation.size}</div>}
                          <div className="text-xs text-green-600 mt-2 font-semibold flex items-center">
                            <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-1"></span>
                            {variation.stock} disponíve{variation.stock !== 1 ? 'is' : 'l'}
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Quantity */}
              <div className="mb-6">
                <label className="block text-lg font-bold text-gray-800 mb-3">
                  📦 Quantidade:
                </label>
                {(() => {
                  const variation = selectedProduct.variations.find((v) => v.id === selectedVariation);
                  const maxStock = variation ? variation.stock : selectedProduct.stock;

                  return (
                    <>
                      <div className="flex items-center space-x-4 bg-white rounded-2xl p-4 shadow-md">
                        <button
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="p-3 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl hover:from-gray-200 hover:to-gray-300 transition-all shadow-sm"
                        >
                          <Minus className="w-5 h-5 text-gray-700" />
                        </button>
                        <input
                          type="number"
                          value={quantity}
                          onChange={(e) => {
                            const value = parseInt(e.target.value) || 1;
                            setQuantity(Math.min(maxStock, Math.max(1, value)));
                          }}
                          max={maxStock}
                          className="w-20 text-center px-3 py-3 border-2 border-purple-200 rounded-xl text-xl font-bold focus:ring-2 focus:ring-purple-400 focus:border-purple-400"
                        />
                        <button
                          onClick={() => setQuantity(Math.min(maxStock, quantity + 1))}
                          disabled={quantity >= maxStock}
                          className="p-3 bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-5 h-5 text-white" />
                        </button>
                      </div>
                      {selectedProduct.hasVariations && !selectedVariation ? (
                        <p className="text-sm text-gray-500 mt-2 flex items-center">
                          <span className="text-yellow-500 mr-1">⚠️</span>
                          Selecione uma variação para ver o estoque
                        </p>
                      ) : (
                        <p className="text-sm text-green-600 mt-2 font-medium flex items-center">
                          <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                          {maxStock} unidades disponíveis
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>

              <button
                onClick={handleAddToCart}
                className="w-full bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 text-white py-4 px-6 rounded-2xl hover:shadow-2xl hover:scale-105 transition-all duration-200 font-bold text-lg"
              >
                <ShoppingCart className="w-5 h-5 inline mr-2" />
                Adicionar ao Carrinho
              </button>
            </div>
          </div>
        </div>
      )}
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
