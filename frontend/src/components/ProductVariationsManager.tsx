import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { ProductVariation } from '../types';
import { Plus, Trash2, Edit2, Save, X } from 'lucide-react';

interface ProductVariationsManagerProps {
  productId: string;
  productName: string;
}

export default function ProductVariationsManager({
  productId,
  productName,
}: ProductVariationsManagerProps) {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    color: '',
    size: '',
    sku: '',
    stock: 0,
    imageUrl: '',
  });

  // Fetch variations
  const { data: variations, isLoading } = useQuery<ProductVariation[]>({
    queryKey: ['variations', productId],
    queryFn: async () => {
      const response = await api.get(`/variations/product/${productId}`);
      return response.data;
    },
  });

  // Create variation mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return api.post(`/variations/product/${productId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variations', productId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Variação criada com sucesso!');
      setIsAdding(false);
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao criar variação');
    },
  });

  // Update variation mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      return api.put(`/variations/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variations', productId] });
      toast.success('Variação atualizada com sucesso!');
      setEditingId(null);
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao atualizar variação');
    },
  });

  // Delete variation mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/variations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['variations', productId] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('Variação excluída com sucesso!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao excluir variação');
    },
  });

  const resetForm = () => {
    setFormData({
      color: '',
      size: '',
      sku: '',
      stock: 0,
      imageUrl: '',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.sku) {
      toast.error('SKU é obrigatório');
      return;
    }

    if (editingId) {
      updateMutation.mutate({ id: editingId, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleEdit = (variation: ProductVariation) => {
    setEditingId(variation.id);
    setFormData({
      color: variation.color || '',
      size: variation.size || '',
      sku: variation.sku,
      stock: variation.stock,
      imageUrl: variation.imageUrl || '',
    });
    setIsAdding(true);
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    resetForm();
  };

  const handleDelete = (id: string) => {
    if (confirm('Tem certeza que deseja excluir esta variação?')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">Variações do Produto</h3>
          <p className="text-sm text-gray-600">{productName}</p>
        </div>
        {!isAdding && (
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Adicionar Variação
          </button>
        )}
      </div>

      {isAdding && (
        <form onSubmit={handleSubmit} className="mb-6 p-4 border border-blue-200 rounded-lg bg-blue-50">
          <h4 className="font-medium text-gray-800 mb-3">
            {editingId ? 'Editar Variação' : 'Nova Variação'}
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cor/Estampa
              </label>
              <input
                type="text"
                value={formData.color}
                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                placeholder="Ex: Azul, Listrado..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tamanho
              </label>
              <input
                type="text"
                value={formData.size}
                onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                placeholder="Ex: P, M, G, 2, 4..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                SKU <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                placeholder="SKU único da variação"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Estoque
              </label>
              <input
                type="number"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                URL da Imagem
              </label>
              <input
                type="url"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {editingId ? 'Atualizar' : 'Salvar'}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              className="flex items-center gap-2 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
            >
              <X className="w-4 h-4" />
              Cancelar
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="text-center py-8">
          <p className="text-gray-500">Carregando variações...</p>
        </div>
      ) : variations && variations.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                  Cor/Estampa
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                  Tamanho
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                  SKU
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                  Estoque
                </th>
                <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                  Status
                </th>
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-600">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody>
              {variations.map((variation) => (
                <tr key={variation.id} className="border-b hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm">
                    {variation.color || '-'}
                  </td>
                  <td className="py-3 px-4 text-sm">
                    {variation.size || '-'}
                  </td>
                  <td className="py-3 px-4 text-sm font-mono">
                    {variation.sku}
                  </td>
                  <td className="py-3 px-4 text-sm">
                    <span className={`font-medium ${variation.stock <= 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {variation.stock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm">
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      variation.active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {variation.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-right">
                    <button
                      onClick={() => handleEdit(variation)}
                      className="text-blue-600 hover:text-blue-800 mr-3"
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4 inline" />
                    </button>
                    <button
                      onClick={() => handleDelete(variation.id)}
                      className="text-red-600 hover:text-red-800"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4 inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500">Nenhuma variação cadastrada ainda.</p>
          <p className="text-sm text-gray-400 mt-1">
            Clique em "Adicionar Variação" para começar.
          </p>
        </div>
      )}
    </div>
  );
}
