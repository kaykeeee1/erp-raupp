import React, { useState, useRef } from 'react';
import { Upload, X, Check, Table, ChevronRight, Sparkles, Clipboard, FileSpreadsheet, AlertCircle } from 'lucide-react';

interface ColumnMapping {
  csvIndex: number;
  systemKey: string;
}

interface TableImporterProps {
  isOpen: boolean;
  onClose: () => void;
  importType: 'clientes' | 'equipamentos' | 'estoque';
  onImport: (parsedData: any[]) => void;
}

export default function TableImporter({ isOpen, onClose, importType, onImport }: TableImporterProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [delimiter, setDelimiter] = useState<',' | ';' | '\t'>(';');
  const [rows, setRows] = useState<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mappings, setMappings] = useState<ColumnMapping[]>([]);
  const [hasHeaderRow, setHasHeaderRow] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // System keys configured for translation and field mappings
  const fieldsConfig = {
    clientes: [
      { key: 'nomeFantasia', label: 'Nome Fantasia [Obrigatório]', required: true },
      { key: 'razaoSocial', label: 'Razão Social', required: false },
      { key: 'cnpj', label: 'CNPJ ou CPF', required: false },
      { key: 'email', label: 'E-mail', required: false },
      { key: 'telefone', label: 'Telefone', required: false },
      { key: 'contatoNome', label: 'Nome do Contato', required: false },
      { key: 'cidade', label: 'Cidade', required: false },
      { key: 'estado', label: 'Estado (e.g. SP)', required: false },
      { key: 'endereco', label: 'Endereço completo', required: false },
      { key: 'inscricaoEstadual', label: 'Inscrição Estadual', required: false },
      { key: 'observacoes', label: 'Observações', required: false }
    ],
    equipamentos: [
      { key: 'brand', label: 'Marca / Fabricante [Obrigatório]', required: true },
      { key: 'model', label: 'Modelo [Obrigatório]', required: true },
      { key: 'tag', label: 'Código de Patrimônio (Tag)', required: false },
      { key: 'serialNumber', label: 'Número de Série', required: false },
      { key: 'type', label: 'Tipo (Multifuncional, Impressora, Notebook)', required: false },
      { key: 'status', label: 'Status (Disponível, Instalado, Em manutenção)', required: false },
      { key: 'installDate', label: 'Data de Instalação (AAAA-MM-DD)', required: false },
      { key: 'observacoes', label: 'Observações', required: false }
    ],
    estoque: [
      { key: 'name', label: 'Nome do Item [Obrigatório]', required: true },
      { key: 'quantity', label: 'Quantidade Atual', required: false },
      { key: 'minQuantity', label: 'Estoque Mínimo', required: false },
      { key: 'costPrice', label: 'Preço de Custo (R$)', required: false },
      { key: 'type', label: 'Categoria (Toner, Tinta, Peça, Cilindro)', required: false },
      { key: 'unit', label: 'Unidade (UN, CX, KG)', required: false },
      { key: 'location', label: 'Localização Física', required: false }
    ]
  };

  const currentFieldsConfig = fieldsConfig[importType];

  const detectDelimiter = (text: string): ',' | ';' | '\t' => {
    const firstLine = text.split('\n')[0] || '';
    const tabs = (firstLine.match(/\t/g) || []).length;
    const semicolons = (firstLine.match(/;/g) || []).length;
    const commas = (firstLine.match(/,/g) || []).length;

    if (tabs > semicolons && tabs > commas) return '\t';
    if (semicolons >= commas) return ';';
    return ',';
  };

  const parseData = (textToParse: string, customDelim?: ',' | ';' | '\t') => {
    if (!textToParse.trim()) return;

    const detected = customDelim || detectDelimiter(textToParse);
    setDelimiter(detected);

    const rawLines = textToParse.split(/\r?\n/).filter(line => line.trim().length > 0);
    
    const parsedRows = rawLines.map(line => {
      let parts: string[] = [];
      if (detected === '\t') {
        parts = line.split('\t');
      } else {
        // Simple CSV parser ignoring values inside quotes optionally
        let current = '';
        let insideQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const char = line[i];
          if (char === '"') {
            insideQuotes = !insideQuotes;
          } else if (char === detected && !insideQuotes) {
            parts.push(current.trim().replace(/^"|"$/g, ''));
            current = '';
          } else {
            current += char;
          }
        }
        parts.push(current.trim().replace(/^"|"$/g, ''));
      }
      return parts;
    });

    if (parsedRows.length === 0) return;

    // Detect headers
    let headerRow: string[] = [];
    let startRowIndex = 0;

    if (hasHeaderRow) {
      headerRow = parsedRows[0];
      startRowIndex = 1;
    } else {
      headerRow = parsedRows[0].map((_, idx) => `Coluna ${idx + 1}`);
    }

    setHeaders(headerRow);
    setRows(parsedRows.slice(startRowIndex));

    // Try auto-mapping headers using semantic names
    const initialMappings: ColumnMapping[] = [];
    headerRow.forEach((headerVal, hIdx) => {
      const lowerHeader = headerVal.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
      
      const matchedField = currentFieldsConfig.find(f => {
        const testLabel = f.label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const testKey = f.key.toLowerCase();
        
        return (
          lowerHeader === testKey ||
          testLabel.includes(lowerHeader) ||
          lowerHeader.includes(testKey) ||
          (f.key === 'nomeFantasia' && (lowerHeader.includes('fantasia') || lowerHeader.includes('nome') || lowerHeader.includes('cliente') || lowerHeader.includes('empresa'))) ||
          (f.key === 'razaoSocial' && (lowerHeader.includes('razao') || lowerHeader.includes('social') || lowerHeader.includes('razaosocial'))) ||
          (f.key === 'cnpj' && (lowerHeader.includes('cnpj') || lowerHeader.includes('cpf') || lowerHeader.includes('documento'))) ||
          (f.key === 'brand' && (lowerHeader.includes('marca') || lowerHeader.includes('fabricante') || lowerHeader.includes('brand'))) ||
          (f.key === 'model' && (lowerHeader.includes('modelo') || lowerHeader.includes('model'))) ||
          (f.key === 'serialNumber' && (lowerHeader.includes('serie') || lowerHeader.includes('sn') || lowerHeader.includes('serial'))) ||
          (f.key === 'tag' && (lowerHeader.includes('patrimonio') || lowerHeader.includes('tag') || lowerHeader.includes('codigo'))) ||
          (f.key === 'type' && (lowerHeader.includes('tipo') || lowerHeader.includes('categoria'))) ||
          (f.key === 'quantity' && (lowerHeader.includes('qtd') || lowerHeader.includes('quantidade') || lowerHeader.includes('estoque'))) ||
          (f.key === 'minQuantity' && (lowerHeader.includes('minimo') || lowerHeader.includes('min'))) ||
          (f.key === 'costPrice' && (lowerHeader.includes('preco') || lowerHeader.includes('custo') || lowerHeader.includes('valor')))
        );
      });

      if (matchedField) {
        initialMappings.push({ csvIndex: hIdx, systemKey: matchedField.key });
      }
    });

    setMappings(initialMappings);
    setStep(2);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setRawText(text);
      parseData(text);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleOnDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setRawText(text);
      parseData(text);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleMappingChange = (csvIndex: number, systemKey: string) => {
    setMappings(prev => {
      // Remove existing mapping for this key or index
      const filtered = prev.filter(m => m.csvIndex !== csvIndex && m.systemKey !== systemKey);
      if (systemKey === '') return filtered;
      return [...filtered, { csvIndex, systemKey }];
    });
  };

  const executeImport = () => {
    // Collect imported objects
    const importedList = rows.map((row, rIdx) => {
      const obj: any = {};
      
      // Seed default/calculated properties
      if (importType === 'clientes') {
        obj.id = 'c_' + (Date.now() + rIdx);
        obj.razaoSocial = '';
        obj.nomeFantasia = '';
        obj.cnpj = '';
        obj.inscricaoEstadual = 'Isento';
        obj.endereco = '';
        obj.cidade = '';
        obj.estado = 'SP';
        obj.contatoNome = '';
        obj.email = '';
        obj.telefone = '';
        obj.observacoes = 'Importado via Tabela Excel';
      } else if (importType === 'equipamentos') {
        obj.id = 'e_' + (Date.now() + rIdx);
        obj.type = 'Multifuncional';
        obj.brand = '';
        obj.model = '';
        obj.serialNumber = '';
        obj.tag = '';
        obj.clientId = '';
        obj.locationId = '';
        obj.status = 'Disponível';
        obj.installDate = '';
        obj.observacoes = 'Importado via Tabela Excel';
      } else if (importType === 'estoque') {
        obj.id = 'inv_' + (Date.now() + rIdx);
        obj.name = '';
        obj.type = 'Toner';
        obj.quantity = 0;
        obj.minQuantity = 5;
        obj.unit = 'UN';
        obj.costPrice = 0;
        obj.supplierId = undefined;
        obj.location = 'Almoxarifado Principal';
      }

      // Map values
      mappings.forEach(m => {
        let val = (row[m.csvIndex] || '').trim();
        
        if (m.systemKey === 'quantity' || m.systemKey === 'minQuantity') {
          obj[m.systemKey] = parseInt(val.replace(/\D/g, '')) || 0;
        } else if (m.systemKey === 'costPrice') {
          // Normalize currency numbers (e.g. 1.250,50 -> 1250.50)
          let cleanedNum = val.replace(/R\$\s?/i, '').trim();
          if (cleanedNum.includes(',') && cleanedNum.includes('.')) {
            cleanedNum = cleanedNum.replace(/\./g, '').replace(',', '.');
          } else if (cleanedNum.includes(',')) {
            cleanedNum = cleanedNum.replace(',', '.');
          }
          obj[m.systemKey] = parseFloat(cleanedNum) || 0;
        } else {
          obj[m.systemKey] = val;
        }
      });

      // Business fallback checks
      if (importType === 'clientes') {
        if (!obj.nomeFantasia && obj.razaoSocial) obj.nomeFantasia = obj.razaoSocial;
        if (!obj.razaoSocial && obj.nomeFantasia) obj.razaoSocial = obj.nomeFantasia;
        if (!obj.nomeFantasia) obj.nomeFantasia = `Cliente Importado ${rIdx + 1}`;
        if (!obj.razaoSocial) obj.razaoSocial = obj.nomeFantasia;
      } else if (importType === 'equipamentos') {
        if (!obj.brand) obj.brand = 'Genérico';
        if (!obj.model) obj.model = 'Dispositivo';
        if (!obj.tag) obj.tag = `PAT-${Date.now().toString().slice(-6)}-${rIdx}`;
      } else if (importType === 'estoque') {
        if (!obj.name) obj.name = `Item Importador #${rIdx + 1}`;
      }

      return obj;
    });

    onImport(importedList);
    onClose();
    // reset states
    setStep(1);
    setRawText('');
    setFileName('');
    setRows([]);
  };

  const getSystemLabelForKey = (key: string) => {
    return currentFieldsConfig.find(f => f.key === key)?.label || key;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-4xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header Modal */}
        <div className="flex justify-between items-center px-6 py-5 border-b border-slate-150 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-950/20">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950 rounded-2xl text-indigo-600 dark:text-indigo-400">
              <FileSpreadsheet size={22} className="animate-pulse" />
            </div>
            <div>
              <h3 className="font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Assistente de Importação Inteligente
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 px-2 py-0.5 rounded-full font-bold">
                  {importType === 'clientes' ? 'Clientes' : importType === 'equipamentos' ? 'Equipamentos' : 'Estoque'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">Alimente o sistema com sua planilha copiando e colando células ou arrastando um arquivo CSV.</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 px-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Stepper Status Indicator */}
        <div className="grid grid-cols-3 border-b border-slate-100 dark:border-slate-850 px-6 py-3 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-400 font-sans">
          <div className={`flex items-center gap-2 ${step >= 1 ? 'text-indigo-600 dark:text-indigo-450 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] border ${step >= 1 ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500' : 'border-slate-300'}`}>1</span>
            Selecione ou Cole a Tabela
          </div>
          <div className={`flex items-center gap-2 justify-center ${step >= 2 ? 'text-indigo-600 dark:text-indigo-450 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] border ${step >= 2 ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500' : 'border-slate-300'}`}>2</span>
            Mapeie as Colunas
          </div>
          <div className={`flex items-center gap-2 justify-end ${step >= 3 ? 'text-indigo-600 dark:text-indigo-450 font-bold' : ''}`}>
            <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] border ${step >= 3 ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500' : 'border-slate-300'}`}>3</span>
            Sucesso & Conclusão
          </div>
        </div>

        {/* Modal Content container */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">

          {/* STEP 1: Paste Text or File upload */}
          {step === 1 && (
            <div className="space-y-4">
              <div 
                onDrop={handleOnDrop}
                onDragOver={handleDragOver}
                className="border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 rounded-2xl p-6 text-center transition-all cursor-pointer bg-slate-50/50 dark:bg-slate-950/10 space-y-2 flex flex-col items-center justify-center"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-xs">
                  <Upload size={20} />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Arraste seu arquivo CSV ou clique para selecionar</p>
                  <p className="text-[10px] text-slate-400 mt-1">Carrega planilhas exportadas diretamente do Excel ou Sheets (.csv, .txt de até 2MB)</p>
                </div>
                {fileName && (
                  <div className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs font-bold flex items-center gap-1.5 mt-2">
                    <Check size={12} strokeWidth={3} />
                    <span>Carregado: {fileName}</span>
                  </div>
                )}
                <input 
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".csv,.txt"
                  className="hidden"
                />
              </div>

              <div className="relative">
                <div className="absolute right-3 top-3 text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-mono font-bold flex items-center gap-1.5">
                  <Clipboard size={10} />
                  <span>Área de Colagem</span>
                </div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">Ou cole as linhas de sua tabela diretamente (Copiado do Excel/Sheets):</label>
                <textarea
                  className="w-full h-44 text-xs font-mono p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl outline-none focus:ring-1 focus:ring-indigo-500 resize-none text-slate-700 dark:text-slate-300"
                  placeholder="Nome do Cliente	CNPJ	Cidade	Estado	E-mail&#10;Tecnoprint LTDA	34.123.456/0001-99	Porto Alegre	RS	comercial@tecnoprint.com&#10;Raupp Serviços ME	12.987.654/0001-00	São Paulo	SP	admin@raupp.com.br"
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                />
              </div>

              {/* Advanced controls */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-1.5 text-xs text-slate-500 bg-slate-50 dark:bg-slate-950/20 p-4 rounded-xl border border-slate-100 dark:border-slate-850">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasHeaderRow}
                    onChange={(e) => setHasHeaderRow(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                  />
                  <span>A primeira linha de colagem contém cabeçalhos da tabela</span>
                </label>

                <div className="flex items-center gap-2">
                  <span>Separador padrão:</span>
                  <select
                    value={delimiter}
                    onChange={(e) => {
                      const newDelim = e.target.value as ',' | ';' | '\t';
                      setDelimiter(newDelim);
                    }}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-0.5 text-[11px] outline-none"
                  >
                    <option value=";">Ponto-e-vírgula ( ; )</option>
                    <option value=",">Vírgula ( , )</option>
                    <option value="&#9;">Tabulação ( Excel / Tab )</option>
                  </select>
                </div>
              </div>

              {/* Form trigger action */}
              <div className="flex justify-end pt-3">
                <button
                  type="button"
                  disabled={!rawText.trim()}
                  onClick={() => parseData(rawText, delimiter)}
                  className={`px-5 py-2.5 text-xs font-semibold rounded-xl flex items-center gap-1.5 transition-all text-white cursor-pointer ${
                    rawText.trim() 
                      ? 'bg-indigo-600 hover:bg-indigo-700 shadow-sm' 
                      : 'bg-slate-300 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span>Analisar Planilha e Mapear</span>
                  <ChevronRight size={14} strokeWidth={2.5} />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Map columns dropdown visually */}
          {step === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 rounded-xl flex gap-3 text-xs text-amber-800 dark:text-amber-400">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <p>Mapeie cada uma das colunas importadas da sua planilha para os campos internos correspondentes no ERP. Campos obrigatórios precisam ser vinculados para completar a carga de dados.</p>
              </div>

              {/* Interactive Column Mapping Box */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Mapeamento de Cabeçalhos:</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {headers.map((hdr, hIdx) => {
                    const currentMappingObj = mappings.find(m => m.csvIndex === hIdx);
                    const selectedKey = currentMappingObj ? currentMappingObj.systemKey : '';
                    
                    return (
                      <div 
                        key={hIdx} 
                        className="p-3 bg-slate-50 dark:bg-slate-950/30 rounded-xl border border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="truncate flex-1">
                          <p className="text-[10px] text-slate-450 uppercase font-mono font-bold">Coluna {hIdx + 1} no arquivo</p>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">{hdr || '[Coluna Vazia]'}</p>
                          {/* Sample preview cell */}
                          <p className="text-[10px] text-slate-400 italic truncate mt-0.5">
                            Ex: {rows[0]?.[hIdx] || '(em branco)'}
                          </p>
                        </div>

                        <div className="shrink-0">
                          <select
                            value={selectedKey}
                            onChange={(e) => handleMappingChange(hIdx, e.target.value)}
                            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-indigo-500 w-44"
                          >
                            <option value="">-- Ignorar Coluna --</option>
                            {currentFieldsConfig.map(f => (
                              <option key={f.key} value={f.key}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Split layout: live table preview */}
              <div className="space-y-2 pt-2">
                <div className="flex justify-between items-center text-xs">
                  <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Table size={13} className="text-indigo-600" />
                    Prévia dos Registros ({rows.length} linhas detectadas)
                  </h4>
                  <span className="text-[10px] text-slate-400">Exibindo as primeiras de {rows.length} de linhas da tabela</span>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto max-h-[160px] bg-slate-50/50 dark:bg-slate-950/10">
                  <table className="w-full text-left text-[10px] border-collapse">
                    <thead>
                      <tr className="bg-slate-100 dark:bg-slate-900/60 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-800 font-sans">
                        {headers.map((h, idx) => (
                          <th key={idx} className="p-2 border-r border-slate-150 dark:border-slate-800/40 truncate max-w-[120px]">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-850 text-slate-600 dark:text-slate-400">
                      {rows.slice(0, 4).map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-white dark:hover:bg-slate-900/30">
                          {headers.map((_, hIdx) => (
                            <td key={hIdx} className="p-2 border-r border-slate-150 dark:border-slate-800/20 truncate max-w-[125px]">{row[hIdx] || ''}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Status summary mappings & validator */}
              <div className="pt-4 border-t border-slate-200/50 dark:border-slate-800/50 flex flex-col sm:flex-row justify-between items-center gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 border border-slate-200 hover:border-slate-300 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer"
                >
                  Voltar
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={executeImport}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Check size={14} strokeWidth={2.5} />
                    <span>Concluir Importação ({rows.length} itens)</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
