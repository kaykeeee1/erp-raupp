import React, { useState } from 'react';
import { Plus, FileText, CheckCircle2, Search, Sliders, Play, Calculator, ShieldCheck, HelpCircle, Layers, Trash2 } from 'lucide-react';
import { Supplier, InventoryItem, Invoice, InvoiceItem } from '../types';

interface NotasFiscaisViewProps {
  invoices: Invoice[];
  setInvoices: (invoices: Invoice[]) => void;
  suppliers: Supplier[];
  inventory: InventoryItem[];
  setInventory: (items: InventoryItem[]) => void;
  onAddActivityLog: (text: string, type: 'update' | 'upload' | 'planning' | 'priority' | 'system') => void;
}

export default function NotasFiscaisView({
  invoices,
  setInvoices,
  suppliers,
  inventory,
  setInventory,
  onAddActivityLog
}: NotasFiscaisViewProps) {
  // Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  // Form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNumber, setNewNumber] = useState('');
  const [newSeries, setNewSeries] = useState('1');
  const [newIssueDate, setNewIssueDate] = useState('');
  const [newEntryDate, setNewEntryDate] = useState('');
  const [newSuppId, setNewSuppId] = useState('');
  const [newAccessKey, setNewAccessKey] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Tax rates (Default reform standard)
  const [ibsRate, setIbsRate] = useState('17.7'); // Default standard IBS reform projection
  const [cbsRate, setCbsRate] = useState('8.8');  // Default standard CBS reform projection

  // Items for the invoice currently being created
  const [currentItems, setCurrentItems] = useState<Omit<InvoiceItem, 'productId'> []>([]);
  const [itemProductId, setItemProductId] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemUnitVal, setItemUnitVal] = useState('');
  const [itemNcm, setItemNcm] = useState('8443.99.23');
  const [itemCfop, setItemCfop] = useState('2.102');
  const [itemCst, setItemCst] = useState('020');

  const addRowItem = () => {
    if (!itemProductId || !itemQty || !itemUnitVal) {
      alert('Preencha os dados do item da nota fiscal para incluir.');
      return;
    }

    const matchedProduct = inventory.find(i => i.id === itemProductId);
    if (!matchedProduct) return;

    // Check if duplicate
    const qtyNum = parseInt(itemQty);
    const valNum = parseFloat(itemUnitVal);

    const newItemRow = {
      productName: matchedProduct.name,
      quantity: qtyNum,
      unitValue: valNum,
      totalValue: qtyNum * valNum,
      unit: matchedProduct.unit,
      ncm: itemNcm,
      cfop: itemCfop,
      cst: itemCst,
      // store custom field for matching
      _targetProductId: itemProductId
    };

    // Append internally
    (currentItems as any).push(newItemRow);
    setCurrentItems([...currentItems]);

    // reset fields
    setItemProductId('');
    setItemQty('');
    setItemUnitVal('');
  };

  const handleRegisterInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSuppId || !newNumber.trim() || currentItems.length === 0) {
      alert('Para cadastrar uma Nota Fiscal, preencha o cabeçalho e insira pelo menos um item físico na tabela.');
      return;
    }

    if (newAccessKey.trim() && newAccessKey.trim().length !== 44) {
      if (!confirm('A Chave de Acesso normalmente possui exatamente 44 dígitos. Deseja prosseguir assim mesmo?')) {
        return;
      }
    }

    // Calculations
    const itemsTotal = currentItems.reduce((sum, item) => sum + item.totalValue, 0);
    const calculatedIBS = itemsTotal * (parseFloat(ibsRate) / 100);
    const calculatedCBS = itemsTotal * (parseFloat(cbsRate) / 100);
    const calculatedCredits = calculatedIBS + calculatedCBS;

    // Build invoice record
    const invoiceRecord: Invoice = {
      id: 'nf_' + Date.now(),
      invoiceNumber: newNumber,
      series: newSeries,
      issueDate: newIssueDate || new Date().toISOString().substring(0, 10),
      entryDate: newEntryDate || new Date().toISOString().substring(0, 10),
      supplierId: newSuppId,
      totalValue: itemsTotal,
      accessKey: newAccessKey || '35XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
      notes: newNotes,
      ibsTaxRate: parseFloat(ibsRate),
      cbsTaxRate: parseFloat(cbsRate),
      ibsValue: calculatedIBS,
      cbsValue: calculatedCBS,
      taxCredits: calculatedCredits,
      items: currentItems.map((item: any) => ({
        productId: item._targetProductId,
        productName: item.productName,
        quantity: item.quantity,
        unitValue: item.unitValue,
        totalValue: item.totalValue,
        unit: item.unit,
        ncm: item.ncm,
        cfop: item.cfop,
        cst: item.cst
      }))
    };

    // Persist Invoice
    setInvoices([invoiceRecord, ...invoices]);

    // BUSINESS INTEGRATION MANDATE:
    // "Ao cadastrar a nota, aumentar automaticamente a quantidade desses insumos no estoque."
    const updatedInventory = inventory.map(orig => {
      // Find if this item matches any item in the invoice items row
      const matchedRow = currentItems.find((ci: any) => ci._targetProductId === orig.id);
      if (matchedRow) {
        return {
          ...orig,
          quantity: orig.quantity + matchedRow.quantity
        };
      }
      return orig;
    });

    setInventory(updatedInventory);
    const suppName = suppliers.find(s => s.id === newSuppId)?.razaoSocial || 'Distribuidor';
    onAddActivityLog(`Reforma Tributária: Efetuada entrada da NF-e ${invoiceRecord.invoiceNumber} do fornecedor ${suppName}. Saldo de ${currentItems.length} insumos atualizados no estoque automaticamente.`, 'update');

    // Clear form states
    setNewNumber('');
    setNewSeries('1');
    setNewIssueDate('');
    setNewEntryDate('');
    setNewSuppId('');
    setNewAccessKey('');
    setNewNotes('');
    setCurrentItems([]);
    setShowAddForm(false);
  };

  const handleRemoveInvoice = (id: string, ref: string) => {
    if (confirm(`Remover permanentemente a entrada fiscal da NFe "${ref}"? Observação: As quantidades no estoque não serão devolvidas automaticamente por segurança.`)) {
      setInvoices(invoices.filter(n => n.id !== id));
      if (selectedInvoice?.id === id) {
        setSelectedInvoice(null);
      }
      onAddActivityLog(`Registro fiscal da NF-e ${ref} removida dos arquivos.`, 'system');
    }
  };

  // Tax statistics
  const totalInvoicedAssets = invoices.reduce((sum, n) => sum + n.totalValue, 0);
  const totalIBSCreditsAccumulated = invoices.reduce((sum, n) => sum + (n.ibsValue || 0), 0);
  const totalCBSCreditsAccumulated = invoices.reduce((sum, n) => sum + (n.cbsValue || 0), 0);

  // Search filter
  const filtered = invoices.filter(item => {
    const numMatch = item.invoiceNumber.includes(searchQuery);
    const keyMatch = item.accessKey.includes(searchQuery);
    const suppName = suppliers.find(s => s.id === item.supplierId)?.razaoSocial.toLowerCase() || '';

    return numMatch || keyMatch || suppName.includes(searchQuery.toLowerCase());
  });

  return (
    <div className="space-y-6">

      {/* Hero control header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Calculator className="text-indigo-600 animate-pulse" size={22} />
            Entrada de Notas Fiscais e Simulador de Créditos (IBS/CBS)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Receba suprimentos fiscais de fornecedores e converta impostos automaticamente sob as novas regras da reforma tributária.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
        >
          <Plus size={14} />
          <span>Cadastrar NF-e de Compra</span>
        </button>
      </div>

      {/* Tax Reform simulation indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Total asset bought */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Valor de Entrada Lançado</span>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-slate-100 font-mono">
              R$ {totalInvoicedAssets.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Soma de NF-es processadas no almoxarifado</p>
          </div>
        </div>

        {/* Accumulated IBS Credit */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Créditos de Imposto IBS</span>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-display text-indigo-600 dark:text-indigo-400 font-mono">
              R$ {totalIBSCreditsAccumulated.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Créditos estimados de Imposto sobre Bens e Serviços (17.7%)</p>
          </div>
        </div>

        {/* Accumulated CBS Credit */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Créditos de Imposto CBS</span>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-display text-blue-600 dark:text-blue-400 font-mono">
              R$ {totalCBSCreditsAccumulated.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">Créditos estimados de Contribuição sobre Bens e Serviços (8.8%)</p>
          </div>
        </div>

      </div>

      {/* Main interface with list and tabular details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side listing panel */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="relative">
            <span className="absolute left-3 top-3 text-slate-400">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="Pesquisar por NFe, Chave ou Emissor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs font-semibold pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl outline-none text-slate-700"
            />
          </div>

          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
            {filtered.map(item => {
              const matchedSupp = suppliers.find(s => s.id === item.supplierId);
              const isActive = selectedInvoice?.id === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedInvoice(item)}
                  className={`p-3 border rounded-2xl transition-all cursor-pointer text-xs ${
                    isActive
                      ? 'border-indigo-650 bg-indigo-50/40 dark:bg-slate-800'
                      : 'border-slate-100 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-baseline font-mono text-[9px] font-bold text-slate-400">
                    <span>Nº {item.invoiceNumber}</span>
                    <span>Série {item.series}</span>
                  </div>

                  <h4 className="font-bold text-slate-800 dark:text-slate-100 mt-1 truncate">
                    {matchedSupp ? matchedSupp.razaoSocial : 'Fornecedor Fiscal'}
                  </h4>

                  <div className="flex justify-between items-center mt-2.5">
                    <span className="font-bold text-indigo-700 dark:text-indigo-400 text-[11px] font-mono">
                      R$ {item.totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-slate-400 font-semibold">{item.entryDate}</span>
                  </div>
                </div>
              );
            })}

            {filtered.length === 0 && (
              <p className="text-center py-10 text-slate-400 text-xs">Nenhuma fatura NFe localizada.</p>
            )}
          </div>
        </div>

        {/* Right Side detailing item expansion panel */}
        <div className="lg:col-span-2 space-y-6">
          {selectedInvoice ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
              
              <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                <div>
                  <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-200 px-2 py-0.5 font-bold rounded">
                    Série {selectedInvoice.series} • Entrada Comercial
                  </span>
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 mt-1">Notas Fiscal Nº {selectedInvoice.invoiceNumber}</h3>
                  <p className="text-[10px] text-slate-400 mt-1 select-all font-mono">Chave de Acordo: {selectedInvoice.accessKey}</p>
                </div>

                <button
                  onClick={() => handleRemoveInvoice(selectedInvoice.id, selectedInvoice.invoiceNumber)}
                  className="p-1 px-2 border border-rose-100 text-rose-500 hover:bg-rose-50 rounded"
                  title="Estornar Nota"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {/* Header details layout */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold">
                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Fornecedor</span>
                  <span className="text-slate-800 dark:text-slate-200 mt-0.5 truncate block">
                    {suppliers.find(s => s.id === selectedInvoice.supplierId)?.razaoSocial || 'N/A'}
                  </span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Emissão</span>
                  <span className="text-slate-800 dark:text-slate-300 mt-0.5 font-mono">{selectedInvoice.issueDate}</span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Entrada Fís.</span>
                  <span className="text-slate-800 dark:text-slate-300 mt-0.5 font-mono">{selectedInvoice.entryDate}</span>
                </div>

                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block">Valor Bruto</span>
                  <span className="text-indigo-600 dark:text-indigo-400 font-bold font-mono mt-0.5 font-display text-sm">R$ {selectedInvoice.totalValue.toFixed(2)}</span>
                </div>
              </div>

              {/* Tax Reform details cards */}
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-200 p-4 rounded-xl space-y-3">
                <div className="flex items-center gap-1">
                  <Calculator size={14} className="text-indigo-600" />
                  <p className="font-bold text-xs text-indigo-900 dark:text-indigo-400">Painel da Reforma Tributária (IBS e CBS)</p>
                </div>

                <div className="grid grid-cols-3 gap-3 text-xs leading-none">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-normal">Valor IBS ({selectedInvoice.ibsTaxRate}%)</span>
                    <span className="font-bold font-mono text-slate-800 dark:text-slate-200 block mt-1">R$ {selectedInvoice.ibsValue?.toFixed(2) || '0.00'}</span>
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400 block font-normal">Valor CBS ({selectedInvoice.cbsTaxRate}%)</span>
                    <span className="font-bold font-mono text-slate-800 dark:text-slate-200 block mt-1">R$ {selectedInvoice.cbsValue?.toFixed(2) || '0.00'}</span>
                  </div>

                  <div className="border-l border-slate-200 pl-3">
                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold uppercase tracking-wider block">Créditos Fiscais</span>
                    <span className="font-bold font-mono text-emerald-600 block mt-1">R$ {selectedInvoice.taxCredits?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              </div>

              {/* Table of items in this NFe */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Layers size={13} />
                  Itens e Suprimentos Adquiridos nesta Nota
                </h4>

                <div className="overflow-x-auto border rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs bg-slate-50/30">
                    <thead>
                      <tr className="bg-slate-100 border-b pb-2 text-slate-400 font-bold uppercase tracking-widest text-[9px]">
                        <th className="p-2">Nome Insumo</th>
                        <th className="p-2 text-center">NCM</th>
                        <th className="p-2 text-center">CFOP</th>
                        <th className="p-2 text-right">Unitário</th>
                        <th className="p-2 text-center">Qtd</th>
                        <th className="p-2 text-right">Total Item</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedInvoice.items?.map((p, index) => (
                        <tr key={index} className="hover:bg-white">
                          <td className="p-2 font-bold text-slate-800 dark:text-slate-300">{p.productName}</td>
                          <td className="p-2 text-center font-mono text-[10px] text-slate-400">{p.ncm}</td>
                          <td className="p-2 text-center font-mono text-[10px] text-slate-400">{p.cfop}</td>
                          <td className="p-2 text-right font-mono text-slate-700 dark:text-slate-300">R$ {p.unitValue.toFixed(2)}</td>
                          <td className="p-2 text-center font-bold text-slate-800 dark:text-slate-200">{p.quantity} {p.unit}</td>
                          <td className="p-2 text-right font-bold font-mono text-slate-900">R$ {p.totalValue.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedInvoice.notes && (
                <div className="text-[11px] text-slate-500 italic pt-2">
                  Obs: {selectedInvoice.notes}
                </div>
              )}

            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 border-dashed p-20 text-center flex flex-col items-center justify-center text-slate-400">
              <FileText size={36} className="text-slate-400" />
              <p className="text-xs font-bold mt-2">Guia Detalhada de Fatura</p>
              <p className="text-[10px] mt-1 max-w-[240px]">Selecione uma Nota Fiscal de Entrada ao lado para examinar cálculos de crédito tributário, itens, NCM/CFOP/CST.</p>
            </div>
          )}
        </div>

      </div>

      {/* Add Invoice dynamic form Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-1.5">
                <Calculator className="text-indigo-600" size={17} />
                Lançar NF-e de Compra e Entrada em Estoque
              </h3>
              <button onClick={() => setShowAddForm(false)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleRegisterInvoice} className="space-y-4 text-xs">
              
              {/* Supplier Header */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Fornecedor Fornecedor Emitente</label>
                  <select
                    required
                    value={newSuppId}
                    onChange={(e) => setNewSuppId(e.target.value)}
                    className="w-full mt-1 border rounded-xl p-2 bg-slate-50 outline-none"
                  >
                    <option value="">Selecione parceiro fiscal...</option>
                    {suppliers.map(sp => (
                      <option key={sp.id} value={sp.id}>{sp.razaoSocial}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Chave de Acesso NFe (44 dígitos)</label>
                  <input
                    type="text"
                    placeholder="Chave impressa no cabeçalho do Danfe"
                    value={newAccessKey}
                    onChange={(e) => setNewAccessKey(e.target.value)}
                    className="w-full mt-1 border rounded-xl p-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Nº do Documento NFe</label>
                  <input
                    type="text" required
                    placeholder="Ex: 110543"
                    value={newNumber}
                    onChange={(e) => setNewNumber(e.target.value)}
                    className="w-full mt-1 border rounded-xl p-2 font-bold font-mono text-center"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400">Série da Nota</label>
                  <input
                    type="text" required
                    value={newSeries}
                    onChange={(e) => setNewSeries(e.target.value)}
                    className="w-full mt-1 border rounded-xl p-2 text-center"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400">Data de Emissão</label>
                  <input
                    type="date"
                    value={newIssueDate}
                    onChange={(e) => setNewIssueDate(e.target.value)}
                    className="w-full mt-1 border rounded-xl p-2 font-mono text-center"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400">Data de Entrada Física</label>
                  <input
                    type="date"
                    value={newEntryDate}
                    onChange={(e) => setNewEntryDate(e.target.value)}
                    className="w-full mt-1 border rounded-xl p-2 font-mono text-center"
                  />
                </div>
              </div>

              {/* Tax simulator percentages */}
              <div className="bg-indigo-50/50 p-3 rounded-xl border border-indigo-100 flex gap-4 text-xs font-semibold">
                <div>
                  <span className="block text-[9px] text-slate-400 uppercase">Alíquota IBS (%)</span>
                  <input
                    type="number" step="0.1"
                    value={ibsRate}
                    onChange={(e) => setIbsRate(e.target.value)}
                    className="w-16 border rounded bg-white mt-1 p-0.5 text-center font-mono font-bold"
                  />
                </div>
                <div>
                  <span className="block text-[9px] text-slate-400 uppercase">Alíquota CBS (%)</span>
                  <input
                    type="number" step="0.1"
                    value={cbsRate}
                    onChange={(e) => setCbsRate(e.target.value)}
                    className="w-16 border rounded bg-white mt-1 p-0.5 text-center font-mono font-bold"
                  />
                </div>
                <div className="flex-1 flex items-center text-[10px] text-indigo-705 italic leading-tight">
                  Parâmetros de alíquotas oficiais de testes da reforma tributária (PEC 45/2019) cumulativas.
                </div>
              </div>

              {/* DYNAMIC ITEM ROWS BUILDING PANEL */}
              <div className="bg-slate-102 border p-3 rounded-xl space-y-3">
                <span className="font-extrabold uppercase text-[10px] text-slate-500 block leading-none">Vincular e Adicionar Itens à Nota (Entrada Direta em Estoque)</span>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <div>
                    <label className="text-[9px] text-slate-400 font-bold">Produto no Estoque</label>
                    <select
                      value={itemProductId}
                      onChange={(e) => setItemProductId(e.target.value)}
                      className="w-full border rounded p-1 bg-white"
                    >
                      <option value="">Escolher suprimento...</option>
                      {inventory.map(i => (
                        <option key={i.id} value={i.id}>{i.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] text-slate-400 font-bold">Qtd Comprada</label>
                      <input
                        type="number"
                        placeholder="Qtd"
                        value={itemQty}
                        onChange={(e) => setItemQty(e.target.value)}
                        className="w-full border rounded p-1 font-mono hover:outline"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-slate-400 font-bold">Preço Unitário (R$)</label>
                      <input
                        type="number" step="0.01"
                        placeholder="R$ custo"
                        value={itemUnitVal}
                        onChange={(e) => setItemUnitVal(e.target.value)}
                        className="w-full border rounded p-1 font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    <div>
                      <label className="text-[9px] text-slate-400 font-bold">NCM</label>
                      <input
                        type="text"
                        value={itemNcm}
                        onChange={(e) => setItemNcm(e.target.value)}
                        className="w-full border rounded p-1 text-[10px] font-mono text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-slate-400 font-bold">CFOP</label>
                      <input
                        type="text"
                        value={itemCfop}
                        onChange={(e) => setItemCfop(e.target.value)}
                        className="w-full border rounded p-1 text-[10px] font-mono text-center"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] text-slate-400 font-bold">CST</label>
                      <input
                        type="text"
                        value={itemCst}
                        onChange={(e) => setItemCst(e.target.value)}
                        className="w-full border rounded p-1 text-[10px] font-mono text-center"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={addRowItem}
                    className="px-3.5 py-1.2 bg-slate-800 hover:bg-slate-900 text-white rounded text-[10px] font-bold"
                  >
                    + Vincular à NF-e
                  </button>
                </div>

                {/* Rows listing in form */}
                <div className="border border-indigo-50 rounded-xl overflow-hidden text-[10px] max-h-32 overflow-y-auto">
                  <table className="w-full text-left">
                    <thead className="bg-indigo-50/40 text-[9px] text-slate-400 font-bold">
                      <tr>
                        <th className="p-1.5">Produto</th>
                        <th className="p-1.5 text-center">NCM</th>
                        <th className="p-1.5 text-right">Unitário</th>
                        <th className="p-1.5 text-center">Quant.</th>
                        <th className="p-1.5 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {currentItems.map((item, id) => (
                        <tr key={id}>
                          <td className="p-1.5 font-bold">{item.productName}</td>
                          <td className="p-1.5 text-center font-mono">{item.ncm}</td>
                          <td className="p-1.5 text-right font-mono">R$ {item.unitValue.toFixed(2)}</td>
                          <td className="p-1.5 text-center font-bold text-slate-800">{item.quantity} {item.unit}</td>
                          <td className="p-1.5 text-right font-bold font-mono">R$ {item.totalValue.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Observações Internas</label>
                <textarea
                  rows={2}
                  placeholder="Detalhamento complementar das mercadorias ou observações de transporte..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full border rounded-xl mt-1 p-2 outline-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold font-display cursor-pointer"
                >
                  Confirmar e Entrada de Estoque
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
