import React, { useState } from 'react';
import { Plus, Package, AlertTriangle, ShieldCheck, TrendingDown, ArrowUp, ArrowDown, Search, Truck, Edit2, Trash2, FileSpreadsheet } from 'lucide-react';
import { Supplier, InventoryItem } from '../types';
import TableImporter from './TableImporter';

interface EstoqueViewProps {
  inventory: InventoryItem[];
  setInventory: (items: InventoryItem[]) => void;
  suppliers: Supplier[];
  setSuppliers: (suppliers: Supplier[]) => void;
  onAddActivityLog: (text: string, type: 'update' | 'upload' | 'planning' | 'priority' | 'system') => void;
}

export default function EstoqueView({
  inventory,
  setInventory,
  suppliers,
  setSuppliers,
  onAddActivityLog
}: EstoqueViewProps) {
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  // Importer state
  const [showImporter, setShowImporter] = useState(false);

  // Suppliers form
  const [showSuppForm, setShowSuppForm] = useState(false);
  const [suppRazao, setSuppRazao] = useState('');
  const [suppCnpj, setSuppCnpj] = useState('');
  const [suppContato, setSuppContato] = useState('');
  const [suppPhone, setSuppPhone] = useState('');
  const [suppEmail, setSuppEmail] = useState('');
  const [suppAddress, setSuppAddress] = useState('');
  const [suppObs, setSuppObs] = useState('');

  // New inventory manual addition modal
  const [showInvForm, setShowInvForm] = useState(false);
  const [invName, setInvName] = useState('');
  const [invType, setInvType] = useState('Toner');
  const [invQty, setInvQty] = useState('');
  const [invMin, setInvMin] = useState('5');
  const [invUnit, setInvUnit] = useState('UN');
  const [invCost, setInvCost] = useState('');
  const [invSuppId, setInvSuppId] = useState('');
  const [invLoc, setInvLoc] = useState('');

  // Manual adjustment selection
  const [adjustingItem, setAdjustingItem] = useState<InventoryItem | null>(null);
  const [adjustQty, setAdjustQty] = useState('');

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!suppRazao.trim()) return;

    const newSupp: Supplier = {
      id: 'supp_' + Date.now(),
      razaoSocial: suppRazao,
      cnpj: suppCnpj,
      contato: suppContato,
      telefone: suppPhone,
      email: suppEmail,
      endereco: suppAddress,
      observacoes: suppObs
    };

    setSuppliers([...suppliers, newSupp]);
    onAddActivityLog(`Fornecedores: Cadastrou fornecedor parceiro ${newSupp.razaoSocial}`, 'update');
    
    // clear inputs
    setSuppRazao('');
    setSuppCnpj('');
    setSuppContato('');
    setSuppPhone('');
    setSuppEmail('');
    setSuppAddress('');
    setSuppObs('');
    setShowSuppForm(false);
  };

  const handleAddInventoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invName.trim() || !invQty) return;

    const newItem: InventoryItem = {
      id: 'inv_' + Date.now(),
      name: invName,
      type: invType,
      quantity: parseInt(invQty) || 0,
      minQuantity: parseInt(invMin) || 0,
      unit: invUnit,
      costPrice: parseFloat(invCost) || 0,
      supplierId: invSuppId || undefined,
      location: invLoc
    };

    setInventory([...inventory, newItem]);
    onAddActivityLog(`Suprimentos: Cadastrou item de estoque: ${newItem.name}`, 'update');

    // clear states
    setInvName('');
    setInvType('Toner');
    setInvQty('');
    setInvMin('5');
    setInvUnit('UN');
    setInvCost('');
    setInvSuppId('');
    setInvLoc('');
    setShowInvForm(false);
  };

  const handleManualAdjust = (direction: 'up' | 'down') => {
    if (!adjustingItem || !adjustQty) return;

    const value = parseInt(adjustQty);
    if (isNaN(value) || value <= 0) return;

    const factor = direction === 'up' ? 1 : -1;
    let finalQty = adjustingItem.quantity + (value * factor);

    if (finalQty < 0) {
      alert('Quantidade final não pode ser negativa.');
      return;
    }

    setInventory(inventory.map(item => {
      if (item.id === adjustingItem.id) {
        return { ...item, quantity: finalQty };
      }
      return item;
    }));

    onAddActivityLog(`Estoque: Ajuste manual quantitativo de ${adjustingItem.name} (${direction === 'up' ? '+' : '-'}${value})`, 'update');
    setAdjustQty('');
    setAdjustingItem(null);
  };

  // Calculations
  const lowStockCount = inventory.filter(p => p.quantity <= p.minQuantity).length;
  const totalFinancialAssetVal = inventory.reduce((total, i) => total + (i.quantity * i.costPrice), 0);

  // Search filter
  const filtered = inventory.filter(item => {
    const textMatch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                     (item.location && item.location.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const typeMatch = typeFilter === '' || item.type === typeFilter;
    return textMatch && typeMatch;
  });

  return (
    <div className="space-y-6">

      {/* Hero control header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Package className="text-indigo-600" size={22} />
            Almoxarifado Central e Estoque de Suprimentos
          </h2>
          <p className="text-xs text-slate-500 mt-1">Níveis de toners compatíveis, peças sobressalentes e histórico de fornecedores do polo.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSuppForm(true)}
            className="px-4 py-2 border border-slate-200 hover:border-slate-400 dark:border-slate-800 rounded-xl text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all bg-white dark:bg-slate-900 font-sans"
          >
            <Truck size={14} />
            <span>Fabricantes</span>
          </button>

          <button
            onClick={() => setShowImporter(true)}
            className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 transition-all cursor-pointer font-sans"
          >
            <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400" />
            <span>Importar Tabela</span>
          </button>

          <button
            onClick={() => setShowInvForm(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all font-sans"
          >
            <Plus size={14} />
            <span>Cadastrar Insumo</span>
          </button>
        </div>
      </div>

      {/* Alerts and financial stats indicators */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Low Stock count bento card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex items-center gap-4">
          <div className={`p-4 rounded-xl shrink-0 ${
            lowStockCount > 0 ? 'bg-red-50 text-red-600 dark:bg-red-950/40' : 'bg-green-50 text-green-600 dark:bg-green-950/40'
          }`}>
            <AlertTriangle size={24} className={lowStockCount > 0 ? 'animate-pulse' : ''} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Insumos Críticos</span>
            <h3 className="text-2xl font-bold font-display text-slate-900 mt-0.5">{lowStockCount}</h3>
            <p className="text-[10px] text-slate-500">Itens com nível igual ou inferior ao mínimo de segurança</p>
          </div>
        </div>

        {/* Total financial valuation */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex items-center gap-4">
          <div className="p-4 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 rounded-xl shrink-0">
            <ShieldCheck size={24} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Ativos de Almoxarifado</span>
            <h3 className="text-2xl font-bold font-display text-slate-900 mt-0.5">
              R$ {totalFinancialAssetVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[10px] text-slate-500">Valor de custo total acumulado em estoque físico</p>
          </div>
        </div>

        {/* Suppliers quick total */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex items-center gap-4">
          <div className="p-4 bg-blue-50 dark:bg-blue-950/40 text-blue-600 rounded-xl shrink-0">
            <Truck size={24} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Fornecedores Parcerias</span>
            <h3 className="text-2xl font-bold font-display text-slate-900 mt-0.5">{suppliers.length}</h3>
            <p className="text-[10px] text-slate-500 font-semibold">Contatos fiscais de suprimentos</p>
          </div>
        </div>

      </div>

      {/* Main Grid and Inventory listing */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left main inventory tree */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2 font-display">
            {/* Search Input */}
            <div className="relative flex-grow">
              <span className="absolute left-3 top-3 text-slate-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder="Pesquisar por nome de toner ou localização no almoxarifado..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50 rounded-xl outline-none"
              />
            </div>

            {/* Type Filter Select */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs border border-slate-200 bg-slate-50 rounded-xl px-3 outline-none"
            >
              <option value="">Apenas Tipo...</option>
              <option value="Toner">Toner</option>
              <option value="Cilindro">Cilindro</option>
              <option value="Tinta">Tinta</option>
              <option value="Peça">Peça de Reposição</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 pb-2 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5">Descrição Insumo</th>
                  <th className="py-2.5">Localização Prato</th>
                  <th className="py-2.5">Fornecedor</th>
                  <th className="py-2.5 text-right">Preço Un.</th>
                  <th className="py-2.5 text-center">Quant.</th>
                  <th className="py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-805/40">
                {filtered.map(item => {
                  const itemSupp = suppliers.find(s => s.id === item.supplierId);
                  const isCritical = item.quantity <= item.minQuantity;

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-55/40 cursor-pointer ${
                        adjustingItem?.id === item.id ? 'bg-indigo-50/20' : ''
                      }`}
                      onClick={() => setAdjustingItem(item)}
                    >
                      <td className="py-3">
                        <p className={`font-bold ${isCritical ? 'text-red-700 dark:text-red-405' : 'text-slate-900 dark:text-slate-100'}`}>
                          {item.name}
                        </p>
                        <p className="text-[9px] text-slate-400 font-medium">Tipo: {item.type} | Nível mín: {item.minQuantity} {item.unit}</p>
                      </td>
                      <td className="py-3 font-semibold text-slate-700 dark:text-slate-400">{item.location || 'Não informado'}</td>
                      <td className="py-3 font-mono text-[10px] text-slate-400">{itemSupp ? itemSupp.razaoSocial.split(' ')[0] : 'N/C'}</td>
                      <td className="py-3 text-right font-bold text-slate-800 dark:text-slate-300">R$ {item.costPrice.toFixed(2)}</td>
                      <td className="py-3 text-center">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          isCritical ? 'bg-red-100 text-red-800 text-[11px] animate-pulse font-display' : 'bg-slate-100 text-slate-880'
                        }`}>
                          {item.quantity} {item.unit}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setAdjustingItem(item);
                          }}
                          className="text-[10px] font-bold text-indigo-600 hover:underline hover:text-indigo-800"
                        >
                          Lançar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right side manual adjustment sidebar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            Ajustar Inventário Manualmente
          </h4>

          {adjustingItem ? (
            <div className="space-y-4 animate-in fade-in zoom-in-95 duration-100 text-xs">
              <div className="p-3 bg-indigo-50/50 rounded-xl border border-indigo-100">
                <p className="text-[10px] font-extrabold uppercase text-slate-400">Ativo Selecionado</p>
                <p className="font-bold text-slate-900 mt-1">{adjustingItem.name}</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Saldo Físico Atual: <span className="font-bold">{adjustingItem.quantity} {adjustingItem.unit}</span></p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 block">Quantidade do Movimento</label>
                <input
                  type="number"
                  placeholder="Ex: 5"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-2 outline-none font-semibold font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleManualAdjust('down')}
                  className="py-2.5 border border-red-200 text-red-700 hover:bg-red-50 hover:text-red-900 flex items-center justify-center gap-1 rounded-xl font-bold cursor-pointer transition-colors"
                >
                  <ArrowDown size={14} /> Saída
                </button>

                <button
                  type="button"
                  onClick={() => handleManualAdjust('up')}
                  className="py-2.5 bg-indigo-600 text-white hover:bg-indigo-700 flex items-center justify-center gap-1 rounded-xl font-bold cursor-pointer transition-colors"
                >
                  <ArrowUp size={14} /> Entrada
                </button>
              </div>

              <button
                type="button"
                className="w-full text-center text-slate-400 hover:text-slate-605 pt-2 tracking-wide font-bold"
                onClick={() => setAdjustingItem(null)}
              >
                Cancelar
              </button>
            </div>
          ) : (
            <div className="py-14 text-center border border-slate-100 border-dashed rounded-xl text-slate-400 flex flex-col items-center justify-center">
              <Package size={24} className="text-slate-300" />
              <p className="text-[11px] mt-2">Nenhum insumo selecionado.</p>
              <p className="text-[9px] text-slate-400 mt-1 max-w-[150px]">Clique em qualquer item da tabela para lançar ajustes rápidos.</p>
            </div>
          )}
        </div>

      </div>

      {/* Add Supplier Modal */}
      {showSuppForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-1.5">
                <Truck className="text-indigo-600" size={17} />
                Cadastrar Fabricante / Fornecedor
              </h3>
              <button onClick={() => setShowSuppForm(false)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleAddSupplier} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Razão Social Fornecedor</label>
                <input
                  type="text" required
                  placeholder="Sua Distribuidora Ltda"
                  value={suppRazao}
                  onChange={(e) => setSuppRazao(e.target.value)}
                  className="w-full border rounded-xl mt-1 p-2 bg-slate-50 outline-none focus:ring-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">CNPJ Fiscal</label>
                  <input
                    type="text" required
                    placeholder="00.000.000/0001-00"
                    value={suppCnpj}
                    onChange={(e) => setSuppCnpj(e.target.value)}
                    className="w-full border rounded-xl mt-1 p-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Contato Nome</label>
                  <input
                    type="text"
                    placeholder="Nome vendedor"
                    value={suppContato}
                    onChange={(e) => setSuppContato(e.target.value)}
                    className="w-full border rounded-xl mt-1 p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Telefone</label>
                  <input
                    type="text"
                    placeholder="(11) 9999-9999"
                    value={suppPhone}
                    onChange={(e) => setSuppPhone(e.target.value)}
                    className="w-full border rounded-xl mt-1 p-2"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase">Email Vendedor</label>
                  <input
                    type="email"
                    placeholder="vendas@fornecedor.com.br"
                    value={suppEmail}
                    onChange={(e) => setSuppEmail(e.target.value)}
                    className="w-full border rounded-xl mt-1 p-2 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Logradouro / Endereço</label>
                <input
                  type="text"
                  placeholder="Rua das Oficinas, S/N"
                  value={suppAddress}
                  onChange={(e) => setSuppAddress(e.target.value)}
                  className="w-full border rounded-xl mt-1 p-2"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400">Observações adicionais de faturamento</label>
                <textarea
                  rows={2}
                  value={suppObs}
                  onChange={(e) => setSuppObs(e.target.value)}
                  className="w-full border rounded-xl mt-1 p-2"
                />
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowSuppForm(false)}
                  className="px-4 py-2 border rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Inventory Item Modal */}
      {showInvForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-1.5">
                <Package className="text-indigo-600" size={17} />
                Cadastrar Insumo Técnico / Toner
              </h3>
              <button onClick={() => setShowInvForm(false)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleAddInventoryItem} className="space-y-4 text-xs">
              
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Nome Descritivo do Insumo</label>
                <input
                  type="text" required
                  placeholder="Ex: Toner Brother TN-3472 High Yield"
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  className="w-full border border-slate-200 bg-slate-50 rounded-xl p-2 outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Categoria</label>
                  <select
                    value={invType}
                    onChange={(e) => setInvType(e.target.value)}
                    className="w-full border bg-white rounded-xl p-2 font-semibold"
                  >
                    <option value="Toner">Toner</option>
                    <option value="Cilindro">Cilindro</option>
                    <option value="Tinta">Tinta</option>
                    <option value="Peça">Peça de Reposição</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Unidade</label>
                  <input
                    type="text" required
                    placeholder="UN, KIT, CX, FR"
                    value={invUnit}
                    onChange={(e) => setInvUnit(e.target.value)}
                    className="w-full border rounded-xl p-2 font-semibold text-center"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Quantidade em Estoque</label>
                  <input
                    type="number" required
                    placeholder="Saldo físico inicial"
                    value={invQty}
                    onChange={(e) => setInvQty(e.target.value)}
                    className="w-full border rounded-xl p-2 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Ponto Crítico de segurança</label>
                  <input
                    type="number" required
                    placeholder="Quantidade mínima"
                    value={invMin}
                    onChange={(e) => setInvMin(e.target.value)}
                    className="w-full border rounded-xl p-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Preço de Custo (R$)</label>
                  <input
                    type="number" required step="0.01"
                    placeholder="Custo unitário"
                    value={invCost}
                    onChange={(e) => setInvCost(e.target.value)}
                    className="w-full border rounded-xl p-2 font-mono font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">Fornecedor Preferencial</label>
                  <select
                    value={invSuppId}
                    onChange={(e) => setInvSuppId(e.target.value)}
                    className="w-full border bg-white rounded-xl p-2"
                  >
                    <option value="">Selecione distribuidor...</option>
                    {suppliers.map(sp => (
                      <option key={sp.id} value={sp.id}>{sp.razaoSocial}</option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Local de Armazenagem interna</label>
                  <input
                    type="text"
                    placeholder="Ex: Prateleira Estante A, Lado B"
                    value={invLoc}
                    onChange={(e) => setInvLoc(e.target.value)}
                    className="w-full border rounded-xl p-2"
                  />
                </div>

              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowInvForm(false)}
                  className="px-4 py-2 border rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold cursor-pointer"
                >
                  Confirmar Cadastro
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      <TableImporter
        isOpen={showImporter}
        onClose={() => setShowImporter(false)}
        importType="estoque"
        onImport={(importedData) => {
          setInventory([...inventory, ...importedData]);
          onAddActivityLog(`Importou ${importedData.length} insumos de estoque via planilha`, 'upload');
        }}
      />

    </div>
  );
}
