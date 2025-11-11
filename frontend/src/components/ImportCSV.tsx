import { useState } from 'react';
import Papa from 'papaparse';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { X, Upload, FileText, AlertCircle, CheckCircle, Download } from 'lucide-react';

interface ImportCSVProps {
  onClose: () => void;
  suppliers: Array<{ id: string; name: string }>;
}

interface CSVRow {
  nome: string;
  descricao: string;
  sku: string;
  preco: string;
  custo: string;
  estoque: string;
  fornecedor: string;
  imageUrl?: string;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  totalRows: number;
  validRows: number;
}

export default function ImportCSV({ onClose, suppliers }: ImportCSVProps) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<CSVRow[]>([]);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const importMutation = useMutation({
    mutationFn: async (products: any[]) => {
      const promises = products.map(product => api.post('/products', product));
      return Promise.all(promises);
    },
    onSuccess: (results) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success(`${results.length} produtos importados com sucesso!`);
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Erro ao importar produtos');
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (!selectedFile.name.endsWith('.csv')) {
        toast.error('Por favor, selecione um arquivo CSV');
        return;
      }
      setFile(selectedFile);
      parseCSV(selectedFile);
    }
  };

  const parseCSV = (file: File) => {
    setIsProcessing(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data as CSVRow[];
        setParsedData(data);
        validateData(data);
        setIsProcessing(false);
      },
      error: (error) => {
        toast.error(`Erro ao processar CSV: ${error.message}`);
        setIsProcessing(false);
      },
    });
  };

  const validateData = (data: CSVRow[]) => {
    const errors: string[] = [];
    const warnings: string[] = [];
    let validRows = 0;

    if (data.length === 0) {
      errors.push('Arquivo CSV está vazio');
      setValidation({ isValid: false, errors, warnings, totalRows: 0, validRows: 0 });
      return;
    }

    // Validar header
    const requiredFields = ['nome', 'sku', 'preco', 'estoque', 'fornecedor'];
    const firstRow = data[0];
    const missingFields = requiredFields.filter(field => !(field in firstRow));

    if (missingFields.length > 0) {
      errors.push(`Campos obrigatórios faltando: ${missingFields.join(', ')}`);
    }

    // Validar cada linha
    data.forEach((row, index) => {
      const rowNumber = index + 2; // +2 porque index começa em 0 e primeira linha é header
      let isRowValid = true;

      if (!row.nome || row.nome.trim() === '') {
        errors.push(`Linha ${rowNumber}: Nome é obrigatório`);
        isRowValid = false;
      }

      if (!row.sku || row.sku.trim() === '') {
        errors.push(`Linha ${rowNumber}: SKU é obrigatório`);
        isRowValid = false;
      }

      if (!row.preco || isNaN(parseFloat(row.preco))) {
        errors.push(`Linha ${rowNumber}: Preço inválido`);
        isRowValid = false;
      }

      if (!row.estoque || isNaN(parseInt(row.estoque))) {
        errors.push(`Linha ${rowNumber}: Estoque inválido`);
        isRowValid = false;
      }

      if (!row.fornecedor || row.fornecedor.trim() === '') {
        errors.push(`Linha ${rowNumber}: Fornecedor é obrigatório`);
        isRowValid = false;
      } else {
        // Validar se fornecedor existe
        const supplierExists = suppliers.find(s =>
          s.name.toLowerCase() === row.fornecedor.toLowerCase()
        );
        if (!supplierExists) {
          warnings.push(`Linha ${rowNumber}: Fornecedor "${row.fornecedor}" não encontrado. Produto será ignorado.`);
          isRowValid = false;
        }
      }

      if (row.custo && isNaN(parseFloat(row.custo))) {
        warnings.push(`Linha ${rowNumber}: Custo inválido, será ignorado`);
      }

      if (isRowValid) {
        validRows++;
      }
    });

    setValidation({
      isValid: errors.length === 0 && validRows > 0,
      errors,
      warnings,
      totalRows: data.length,
      validRows,
    });
  };

  const handleImport = () => {
    if (!validation?.isValid) {
      toast.error('Corrija os erros antes de importar');
      return;
    }

    const products = parsedData
      .map(row => {
        const supplier = suppliers.find(s =>
          s.name.toLowerCase() === row.fornecedor.toLowerCase()
        );

        if (!supplier) return null;

        return {
          name: row.nome.trim(),
          description: row.descricao?.trim() || '',
          sku: row.sku.trim(),
          price: parseFloat(row.preco),
          cost: row.custo ? parseFloat(row.custo) : undefined,
          stock: parseInt(row.estoque),
          imageUrl: row.imageUrl || null,
          supplierId: supplier.id,
          active: true,
        };
      })
      .filter(p => p !== null);

    importMutation.mutate(products);
  };

  const downloadTemplate = () => {
    const template = `nome,descricao,sku,preco,custo,estoque,fornecedor,imageUrl
Produto Exemplo,Descrição do produto,SKU-001,99.90,70.00,100,Nome do Fornecedor,
Produto Exemplo 2,Outra descrição,SKU-002,149.90,100.00,50,Nome do Fornecedor,`;

    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_produtos.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Template baixado com sucesso!');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-gray-800">Importar Produtos via CSV</h2>
              <p className="text-sm text-gray-600 mt-1">
                Importe múltiplos produtos de uma vez
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Download Template */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <h3 className="font-medium text-blue-900">Primeira vez importando?</h3>
                <p className="text-sm text-blue-700 mt-1">
                  Baixe nosso template CSV para garantir que seus dados estejam no formato correto.
                </p>
                <button
                  onClick={downloadTemplate}
                  className="mt-3 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                >
                  <Download className="w-4 h-4" />
                  Baixar Template
                </button>
              </div>
            </div>
          </div>

          {/* File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Selecione o arquivo CSV
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                id="csv-upload"
              />
              <label
                htmlFor="csv-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <Upload className="w-12 h-12 text-gray-400 mb-3" />
                <p className="text-sm font-medium text-gray-700">
                  {file ? file.name : 'Clique para selecionar ou arraste o arquivo'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Apenas arquivos CSV são aceitos
                </p>
              </label>
            </div>
          </div>

          {/* Processing */}
          {isProcessing && (
            <div className="text-center py-4">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <p className="text-sm text-gray-600 mt-2">Processando arquivo...</p>
            </div>
          )}

          {/* Validation Results */}
          {validation && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-medium text-gray-800 mb-2">Resumo da Validação</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Total de linhas:</span>
                    <span className="ml-2 font-medium">{validation.totalRows}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Linhas válidas:</span>
                    <span className="ml-2 font-medium text-green-600">{validation.validRows}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Erros:</span>
                    <span className="ml-2 font-medium text-red-600">{validation.errors.length}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Avisos:</span>
                    <span className="ml-2 font-medium text-yellow-600">{validation.warnings.length}</span>
                  </div>
                </div>
              </div>

              {/* Errors */}
              {validation.errors.length > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-medium text-red-900">
                        Erros encontrados ({validation.errors.length})
                      </h4>
                      <ul className="mt-2 space-y-1 text-sm text-red-700 max-h-40 overflow-y-auto">
                        {validation.errors.slice(0, 10).map((error, index) => (
                          <li key={index}>• {error}</li>
                        ))}
                        {validation.errors.length > 10 && (
                          <li className="text-xs italic">
                            ... e mais {validation.errors.length - 10} erros
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Warnings */}
              {validation.warnings.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-medium text-yellow-900">
                        Avisos ({validation.warnings.length})
                      </h4>
                      <ul className="mt-2 space-y-1 text-sm text-yellow-700 max-h-40 overflow-y-auto">
                        {validation.warnings.slice(0, 10).map((warning, index) => (
                          <li key={index}>• {warning}</li>
                        ))}
                        {validation.warnings.length > 10 && (
                          <li className="text-xs italic">
                            ... e mais {validation.warnings.length - 10} avisos
                          </li>
                        )}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Success */}
              {validation.isValid && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <p className="text-green-900 font-medium">
                      Arquivo válido! {validation.validRows} produtos prontos para importar.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Format Guide */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <h3 className="font-medium text-gray-800 mb-2">Formato do CSV</h3>
            <div className="text-sm text-gray-600 space-y-1">
              <p><strong>Campos obrigatórios:</strong> nome, sku, preco, estoque, fornecedor</p>
              <p><strong>Campos opcionais:</strong> descricao, custo, imageUrl</p>
              <p><strong>Observações:</strong></p>
              <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                <li>Use ponto (.) como separador decimal para preços</li>
                <li>O nome do fornecedor deve existir no sistema</li>
                <li>SKU deve ser único</li>
                <li>Estoque deve ser um número inteiro</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="p-6 border-t flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleImport}
            disabled={!validation?.isValid || importMutation.isPending}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {importMutation.isPending ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Importando...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Importar {validation?.validRows || 0} Produtos
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
