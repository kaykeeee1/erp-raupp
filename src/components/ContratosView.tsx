import React, { useState } from 'react';
import { Plus, FileText, Calendar, DollarSign, Edit2, Trash2, CheckCircle2, AlertTriangle, PlayCircle, X } from 'lucide-react';
import { Client, Contract } from '../types';

interface ContratosViewProps {
  contracts: Contract[];
  setContracts: (contracts: Contract[]) => void;
  clients: Client[];
  onAddActivityLog: (text: string, type: 'update' | 'upload' | 'planning' | 'priority' | 'system') => void;
}

export default function ContratosView({
  contracts,
  setContracts,
  clients,
  onAddActivityLog
}: ContratosViewProps) {
  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Add contract Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newClientId, setNewClientId] = useState('');
  const [newNumber, setNewNumber] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newValue, setNewValue] = useState('');
  const [newStatus, setNewStatus] = useState<'Ativo' | 'Suspenso' | 'Vencido'>('Ativo');
  const [newObs, setNewObs] = useState('');

  // Editing state
  const [editingContract, setEditingContract] = useState<Contract | null>(null);

  const handleAddContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientId || !newNumber.trim() || !newValue) return;

    const cont: Contract = {
      id: 'ct_' + Date.now(),
      clientId: newClientId,
      contractNumber: newNumber,
      startDate: newStart || new Date().toISOString().substring(0, 10),
      endDate: newEnd,
      monthlyValue: parseFloat(newValue) || 0,
      status: newStatus,
      observacoes: newObs
    };

    setContracts([cont, ...contracts]);
    const name = clients.find(c => c.id === newClientId)?.nomeFantasia || 'Cliente';
    onAddActivityLog(`Registrou contrato ${cont.contractNumber} para ${name}`, 'update');

    // clear inputs
    setNewClientId('');
    setNewNumber('');
    setNewStart('');
    setNewEnd('');
    setNewValue('');
    setNewStatus('Ativo');
    setNewObs('');
    setShowAddModal(false);
  };

  const handleUpdateContract = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContract) return;

    setContracts(contracts.map(c => c.id === editingContract.id ? editingContract : c));
    onAddActivityLog(`Contrato ${editingContract.contractNumber} atualizado para status: ${editingContract.status}`, 'update');
    setEditingContract(null);
  };

  const handleDeleteContract = (id: string, num: string) => {
    if (confirm(`Excluir o registro do contrato patrimonial "${num}"?`)) {
      setContracts(contracts.filter(c => c.id !== id));
      onAddActivityLog(`Excluído contrato ${num} do banco de locação.`, 'system');
    }
  };

  // Calculations
  const activeContracts = contracts.filter(c => c.status === 'Ativo');
  const totalMonthlyRevenues = activeContracts.reduce((sum, c) => sum + c.monthlyValue, 0);
  const annualRecurrency = totalMonthlyRevenues * 12;
  const avgContractValue = activeContracts.length ? (totalMonthlyRevenues / activeContracts.length) : 0;

  // Search filter
  const filtered = contracts.filter(c => {
    const clientName = clients.find(cl => cl.id === c.clientId)?.nomeFantasia.toLowerCase() || '';
    const numMatch = c.contractNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const clientMatch = clientName.includes(searchQuery.toLowerCase());
    return numMatch || clientMatch;
  });

  return (
    <div className="space-y-6">

      {/* Hero control header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <FileText className="text-indigo-600" size={22} />
            Gestão Comercial de Contratos de Locação
          </h2>
          <p className="text-xs text-slate-500 mt-1">Valores recorrentes, prazos vigentes, renovações licitatórias e franquias de páginas.</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
        >
          <Plus size={14} />
          <span>Novo Contrato</span>
        </button>
      </div>

      {/* Financial stats calculators row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Recorrencia mensal */}
        <div className="bg-gradient-to-br from-indigo-900 to-indigo-950 p-6 rounded-2xl text-white shadow-xs border border-indigo-950 flex flex-col justify-between">
          <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest block">Recorrência Mensal (MRR)</span>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-display">
              R$ {totalMonthlyRevenues.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[10px] text-indigo-250 opacity-80 mt-1">Soma de parcelas recorrentes ativas</p>
          </div>
        </div>

        {/* Projeção anual */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Projeção Anual (ARR)</span>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-slate-100">
              R$ {annualRecurrency.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[10px] text-slate-500 mt-1">Previsão financeira para próximos 12 meses</p>
          </div>
        </div>

        {/* Ticket médio */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl flex flex-col justify-between">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Ticket Médio / Contrato</span>
          <div className="mt-4">
            <h3 className="text-2xl font-bold font-display text-slate-900 dark:text-slate-100">
              R$ {avgContractValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </h3>
            <p className="text-[10px] text-slate-500 mt-1">Média faturada por cliente ativo</p>
          </div>
        </div>

      </div>

      {/* Search toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <div className="relative">
          <span className="absolute left-3.5 top-3.5 text-slate-400">
            <Calendar size={15} />
          </span>
          <input
            type="text"
            placeholder="Filtrar por número do contrato ou nome fantasia do cliente..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs font-semibold pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none"
          />
        </div>

        {/* Listing grid */}
        <div className="overflow-x-auto mt-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 pb-2 text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3">Contrato Ref</th>
                <th className="py-3">Cliente / Entidade</th>
                <th className="py-3">Vigência de datas</th>
                <th className="py-3 text-right">Faturamento / Mês</th>
                <th className="py-3 text-center">Status</th>
                <th className="py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/40">
              {filtered.map((item) => {
                const client = clients.find(c => c.id === item.clientId);
                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                    <td className="py-3.5 font-bold font-mono text-slate-950 dark:text-slate-100">
                      {item.contractNumber}
                    </td>
                    <td className="py-3.5">
                      <p className="font-bold text-slate-900 dark:text-slate-100">{client ? client.nomeFantasia : 'N/A'}</p>
                      <p className="text-[10px] text-slate-400">{client ? client.razaoSocial : 'Cliente externo'}</p>
                    </td>
                    <td className="py-3.5">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                        <span className="font-mono">{item.startDate}</span>
                        <span className="text-slate-300">até</span>
                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{item.endDate || 'Tempo Indet.'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 text-right font-bold text-indigo-600 dark:text-indigo-400 font-mono text-sm">
                      R$ {item.monthlyValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 text-center">
                      <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        item.status === 'Ativo'
                          ? 'bg-emerald-100 text-emerald-805 dark:bg-emerald-950 dark:text-emerald-400'
                          : item.status === 'Suspenso'
                            ? 'bg-amber-100 text-amber-805 dark:bg-amber-950 dark:text-amber-400'
                            : 'bg-red-100 text-red-805 dark:bg-red-950 dark:text-red-400'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setEditingContract(item)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-indigo-605"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteContract(item.id, item.contractNumber)}
                          className="p-1 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    Nenhum contrato cadastrado ou localizado.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Contract Modal Popup window */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-2xl max-w-md w-full">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-1.5">
                <FileText className="text-indigo-600" size={17} />
                Registrar Contrato de Locação
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleAddContract} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Cliente Solicitante / Contratante</label>
                <select
                  required
                  value={newClientId}
                  onChange={(e) => setNewClientId(e.target.value)}
                  className="w-full mt-1 border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 font-semibold"
                >
                  <option value="">Selecione um cliente...</option>
                  {clients.map(cl => (
                    <option key={cl.id} value={cl.id}>{cl.nomeFantasia}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Identificador Contrato</label>
                  <input
                    type="text" required
                    placeholder="Ex: CT-2025-001"
                    value={newNumber}
                    onChange={(e) => setNewNumber(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl p-2 font-semibold font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Valor do Aluguel (R$)</label>
                  <input
                    type="number" step="0.01" required
                    placeholder="Valor Fixo Mensal"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl p-2 font-semibold font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Início da Locação</label>
                  <input
                    type="date" required
                    value={newStart}
                    onChange={(e) => setNewStart(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl p-2 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Término Contrato</label>
                  <input
                    type="date"
                    value={newEnd}
                    onChange={(e) => setNewEnd(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl p-2 font-mono"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Status de Cobrança</label>
                  <select
                    value={newStatus}
                    onChange={(e: any) => setNewStatus(e.target.value)}
                    className="w-full mt-1 border border-slate-200 bg-white rounded-xl p-2 font-bold"
                  >
                    <option value="Ativo">Ativo (Faturando)</option>
                    <option value="Suspenso">Suspenso temporariamente</option>
                    <option value="Vencido">Vencido (Encerrado)</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Observações / Detalhes de SLAs</label>
                  <textarea
                    rows={2}
                    placeholder="Defina franquia de impressão, preço do excedente e condições..."
                    value={newObs}
                    onChange={(e) => setNewObs(e.target.value)}
                    className="w-full mt-1 border border-slate-200 rounded-xl p-2 outline-none"
                  />
                </div>

              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold font-display cursor-pointer"
                >
                  Salvar Contrato
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Editing sheet popup */}
      {editingContract && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border shadow-2xl max-w-md w-full">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-sm font-bold font-display text-slate-900">
                Editar Contrato Ref: {editingContract.contractNumber}
              </h3>
              <button onClick={() => setEditingContract(null)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleUpdateContract} className="space-y-4 text-xs">
              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Valor Mensal (R$)</label>
                  <input
                    type="number" step="0.01" required
                    value={editingContract.monthlyValue}
                    onChange={(e) => setEditingContract({ ...editingContract, monthlyValue: parseFloat(e.target.value) || 0 })}
                    className="w-full border border-slate-200 rounded p-1.5 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Status Vigente</label>
                  <select
                    value={editingContract.status}
                    onChange={(e: any) => setEditingContract({ ...editingContract, status: e.target.value })}
                    className="w-full border border-slate-200 bg-white rounded p-1.5 font-bold"
                  >
                    <option value="Ativo">Ativo</option>
                    <option value="Suspenso">Suspenso</option>
                    <option value="Vencido">Vencido</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Anotações do Contrato</label>
                  <textarea
                    rows={3}
                    value={editingContract.observacoes}
                    onChange={(e) => setEditingContract({ ...editingContract, observacoes: e.target.value })}
                    className="w-full border border-slate-200 rounded p-1.5"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingContract(null)}
                  className="px-4 py-2 border rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold font-display"
                >
                  Confirmar Edição
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
