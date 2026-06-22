import React, { useState } from 'react';
import { Plus, Cpu, Search, Filter, Edit2, Trash2, Sliders, Check, CircleDot, RefreshCw, X, FileSpreadsheet } from 'lucide-react';
import { Client, Location, Equipment } from '../types';
import TableImporter from './TableImporter';

interface EquipamentosViewProps {
  equipments: Equipment[];
  setEquipments: (equipments: Equipment[]) => void;
  clients: Client[];
  locations: Location[];
  onAddActivityLog: (text: string, type: 'update' | 'upload' | 'planning' | 'priority' | 'system') => void;
}

export default function EquipamentosView({
  equipments,
  setEquipments,
  clients,
  locations,
  onAddActivityLog
}: EquipamentosViewProps) {
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [clientFilter, setClientFilter] = useState('');

  // Importer state
  const [showImporter, setShowImporter] = useState(false);

  // Add Equipment Form modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newType, setNewType] = useState('Multifuncional');
  const [newBrand, setNewBrand] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newSerial, setNewSerial] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newStatus, setNewStatus] = useState<'Instalado' | 'Disponível' | 'Em manutenção'>('Disponível');
  const [newClientId, setNewClientId] = useState('');
  const [newLocationId, setNewLocationId] = useState('');
  const [newInstallDate, setNewInstallDate] = useState('');
  const [newObs, setNewObs] = useState('');

  // Editing state
  const [editingEquip, setEditingEquip] = useState<Equipment | null>(null);

  // Filtered locations based on selected client (for forms)
  const getLocationsForClient = (cid: string) => {
    return locations.filter(l => l.clientId === cid);
  };

  const handleAddEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBrand.trim() || !newModel.trim()) return;

    // Strict validation: if is "Instalado", needs client & location
    if (newStatus === 'Instalado' && !newClientId) {
      alert('Equipamentos instalados precisam estar vinculados a um Cliente e uma Localização.');
      return;
    }

    const item: Equipment = {
      id: 'e_' + Date.now(),
      type: newType,
      brand: newBrand,
      model: newModel,
      serialNumber: newSerial,
      tag: newTag,
      clientId: newStatus === 'Instalado' ? newClientId : '',
      locationId: newStatus === 'Instalado' ? newLocationId : '',
      status: newStatus,
      installDate: newStatus === 'Instalado' ? (newInstallDate || new Date().toISOString().substring(0, 10)) : '',
      observacoes: newObs
    };

    setEquipments([item, ...equipments]);
    onAddActivityLog(`Cadastrou equipamento: ${item.brand} ${item.model} (Tag ${item.tag || 'S/N'})`, 'update');

    // clear inputs
    setNewBrand('');
    setNewModel('');
    setNewSerial('');
    setNewTag('');
    setNewStatus('Disponível');
    setNewClientId('');
    setNewLocationId('');
    setNewInstallDate('');
    setNewObs('');
    setShowAddModal(false);
  };

  const handleUpdateEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEquip) return;

    // Ensure state cleanups based on status business rule
    let updated = { ...editingEquip };
    if (updated.status !== 'Instalado') {
      updated.clientId = '';
      updated.locationId = '';
      updated.installDate = '';
    } else if (!updated.clientId) {
      alert('Selecione um Cliente para reatar a instalação.');
      return;
    }

    setEquipments(equipments.map(eq => eq.id === updated.id ? updated : eq));
    onAddActivityLog(`Alterou status / dados do equipamento Tag: ${updated.tag || 's/n'} para ${updated.status}`, 'update');
    setEditingEquip(null);
  };

  const handleDeleteEquipment = (id: string, tag: string) => {
    if (confirm(`Excluir permanentemente o equipamento código patrimonial Label: ${tag || id}?`)) {
      setEquipments(equipments.filter(e => e.id !== id));
      onAddActivityLog(`Removido equipamento patrimônio ${tag || id} do cadastro de TI.`, 'system');
    }
  };

  // Filter application
  const filtered = equipments.filter(eq => {
    const textMatch = 
      eq.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      eq.model.toLowerCase().includes(searchQuery.toLowerCase()) ||
      eq.serialNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      eq.tag.toLowerCase().includes(searchQuery.toLowerCase());
    
    const typeMatch = typeFilter === '' || eq.type === typeFilter;
    const statusMatch = statusFilter === '' || eq.status === statusFilter;
    const clientMatch = clientFilter === '' || eq.clientId === clientFilter;

    return textMatch && typeMatch && statusMatch && clientMatch;
  });

  return (
    <div className="space-y-6">

      {/* Hero control header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Cpu className="text-indigo-600 animate-spin-slow" size={22} />
            Parque de Equipamentos (Ativos de TI)
          </h2>
          <p className="text-xs text-slate-500 mt-1">Controle de impressoras, computadores e notebooks alugados ou disponíveis no estoque.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowImporter(true)}
            className="px-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 transition-all cursor-pointer font-sans"
          >
            <FileSpreadsheet size={14} className="text-emerald-600 dark:text-emerald-400" />
            <span>Importar Tabela</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all font-sans"
          >
            <Plus size={14} />
            <span>Cadastrar Ativo</span>
          </button>
        </div>
      </div>

      {/* Advanced filters card */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-3xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 font-display">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
            <Sliders size={13} />
            Filtros do Parque
          </span>

          <button 
            onClick={() => {
              setSearchQuery('');
              setTypeFilter('');
              setStatusFilter('');
              setClientFilter('');
            }}
            className="text-[10px] text-slate-400 hover:text-indigo-600 font-bold uppercase transition-colors"
          >
            Limpar Filtros
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          {/* Text Search */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Procurar</label>
            <input
              type="text"
              placeholder="Pesquisar por S/N, Tag, Marca, Modelo..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-2 rounded-xl outline-none"
            />
          </div>

          {/* Type Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Selecione o Tipo</label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-805 bg-slate-50 dark:bg-slate-950 p-2 rounded-xl text-slate-700 dark:text-slate-300"
            >
              <option value="">Todos Tipos</option>
              <option value="Multifuncional">Multifuncional</option>
              <option value="Impressora">Impressora</option>
              <option value="Notebook">Notebook</option>
              <option value="Computador">Computador</option>
              <option value="Monitor">Monitor</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Status Operacional</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-805 bg-slate-50 dark:bg-slate-950 p-2 rounded-xl text-slate-700 dark:text-slate-300"
            >
              <option value="">Qualquer Status</option>
              <option value="Instalado">Instalado (Alugado)</option>
              <option value="Disponível">Disponível em Estoque</option>
              <option value="Em manutenção">Em manutenção na Raupp</option>
            </select>
          </div>

          {/* Client filter */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-400 uppercase">Cliente Vinculado</label>
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="w-full border border-slate-200 dark:border-slate-805 bg-slate-50 dark:bg-slate-950 p-2 rounded-xl text-slate-700 dark:text-slate-300"
            >
              <option value="">Qualquer Cliente</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.nomeFantasia}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main equipment catalog board */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-3 py-1 font-bold rounded-lg uppercase tracking-wider">
            Mostrando {filtered.length} de {equipments.length} Equipamentos
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-850 pb-2 text-slate-400 font-bold uppercase tracking-wider">
                <th className="py-3">TAG / Patrimônio</th>
                <th className="py-3">Tipo / Descrição</th>
                <th className="py-3">Localização Vinculada</th>
                <th className="py-3">Status</th>
                <th className="py-3">Instalação</th>
                <th className="py-3 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800/40">
              {filtered.map((item) => {
                const client = clients.find(c => c.id === item.clientId);
                const loc = locations.find(l => l.id === item.locationId);

                return (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                    <td className="py-3 font-mono font-bold text-slate-950 dark:text-slate-100">
                      {item.tag || 'N/A'}
                    </td>
                    <td className="py-3">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.brand} {item.model}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {item.type} • S/N: <span className="font-mono">{item.serialNumber}</span>
                      </div>
                    </td>
                    <td className="py-3 text-slate-700 dark:text-slate-300">
                      {item.status === 'Instalado' ? (
                        <div>
                          <p className="font-bold text-indigo-700 dark:text-indigo-400 text-[11px] leading-tight-3">
                            {client ? client.nomeFantasia : 'N/A'}
                          </p>
                          <p className="text-[10px] text-slate-400 leading-none">{loc ? loc.name : 'Localização ausente'}</p>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Armazenado em Oficina Raupp</span>
                      )}
                    </td>
                    <td className="py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.status === 'Instalado'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400'
                          : item.status === 'Em manutenção'
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400'
                            : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-400'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 font-mono text-slate-500 font-semibold text-[11px]">
                      {item.installDate ? item.installDate : 'Sem data'}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => setEditingEquip(item)}
                          className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-indigo-600"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteEquipment(item.id, item.tag)}
                          className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded"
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
                    Nenhum ativo de TI atende aos filtros atuais.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Ativo modal popup window */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Cpu size={18} className="text-indigo-600" />
                Cadastrar Novo Ativo no Parque
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 font-bold p-1 hover:text-slate-600"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleAddEquipment} className="space-y-4 text-xs">
              
              <div className="grid grid-cols-2 gap-3">
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Tipo de Máquina</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="w-full border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none font-semibold text-slate-800 dark:text-slate-200"
                  >
                    <option value="Multifuncional">Multifuncional</option>
                    <option value="Impressora">Impressora</option>
                    <option value="Notebook">Notebook</option>
                    <option value="Computador">Computador</option>
                    <option value="Monitor">Monitor</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Marca fabricante</label>
                  <input
                    type="text" required
                    placeholder="Ex: HP, Brother, Dell"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Modelo Comercial</label>
                  <input
                    type="text" required
                    placeholder="Ex: LaserJet Pro MFP M428fdw"
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    className="w-full border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Número de Série (S/N)</label>
                  <input
                    type="text" required
                    placeholder="S/N global único"
                    value={newSerial}
                    onChange={(e) => setNewSerial(e.target.value)}
                    className="w-full border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Cód. Patrimônio / Tag Raupp</label>
                  <input
                    type="text" required
                    placeholder="Ex: R-PRN-0941"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    className="w-full border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none font-mono placeholder-rose-250"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Status Operativo</label>
                  <select
                    value={newStatus}
                    onChange={(e: any) => setNewStatus(e.target.value)}
                    className="w-full border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none text-slate-800 dark:text-slate-200 font-bold"
                  >
                    <option value="Disponível">Disponível em Estoque</option>
                    <option value="Instalado">Instalado (Vincular Cliente)</option>
                    <option value="Em manutenção">Em manutenção interna</option>
                  </select>
                </div>

                {newStatus === 'Instalado' && (
                  <div className="bg-indigo-50/50 dark:bg-slate-950 col-span-2 p-3.5 rounded-2xl border border-indigo-100 flex flex-col gap-3">
                    <p className="font-semibold text-indigo-805 leading-none mb-1">Vincular Ativo a Cliente</p>
                    
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400">Cliente Destinatário</label>
                        <select
                          value={newClientId}
                          required
                          onChange={(e) => {
                            setNewClientId(e.target.value);
                            setNewLocationId('');
                          }}
                          className="w-full mt-1 border border-slate-200 bg-white dark:bg-slate-900 rounded p-1.5 focus:outline-none"
                        >
                          <option value="">Selecione Cliente...</option>
                          {clients.map(c => (
                            <option key={c.id} value={c.id}>{c.nomeFantasia}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold text-slate-400">Sublocalização Organizacional</label>
                        <select
                          value={newLocationId}
                          required
                          onChange={(e) => setNewLocationId(e.target.value)}
                          className="w-full mt-1 border border-slate-200 bg-white dark:bg-slate-900 rounded p-1.5 focus:outline-none"
                        >
                          <option value="">Selecione Local...</option>
                          {getLocationsForClient(newClientId).map(l => (
                            <option key={l.id} value={l.id}>{l.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-2 mt-1">
                        <label className="block text-[9px] font-bold text-slate-400">Data de Entrega / Instalação</label>
                        <input
                          type="date"
                          value={newInstallDate}
                          onChange={(e) => setNewInstallDate(e.target.value)}
                          className="w-full mt-1 border border-slate-200 bg-white dark:bg-slate-900 p-1 rounded font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Anotações do Ativo</label>
                  <textarea
                    rows={2}
                    placeholder="Histórico técnico, revisões necessárias..."
                    value={newObs}
                    onChange={(e) => setNewObs(e.target.value)}
                    className="w-full border border-slate-200 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold font-display shadow-xs cursor-pointer"
                >
                  Salvar Ativo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Editing sheet inline popup */}
      {editingEquip && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-2xl max-w-lg w-full">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-sm font-bold font-display text-slate-900">
                Editar Ativo: TAG {editingEquip.tag}
              </h3>
              <button onClick={() => setEditingEquip(null)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleUpdateEquipment} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-400">Marca</label>
                  <input
                    type="text" required
                    value={editingEquip.brand}
                    onChange={(e) => setEditingEquip({ ...editingEquip, brand: e.target.value })}
                    className="w-full border border-slate-200 rounded p-1.5"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400">Modelo</label>
                  <input
                    type="text" required
                    value={editingEquip.model}
                    onChange={(e) => setEditingEquip({ ...editingEquip, model: e.target.value })}
                    className="w-full border border-slate-200 rounded p-1.5"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400">Status Ativo</label>
                  <select
                    value={editingEquip.status}
                    onChange={(e: any) => setEditingEquip({ ...editingEquip, status: e.target.value })}
                    className="w-full border border-slate-200 bg-white rounded p-1.5 font-bold"
                  >
                    <option value="Disponível">Disponível em Estoque</option>
                    <option value="Instalado">Instalado (Vincular Cliente)</option>
                    <option value="Em manutenção">Em manutenção interna</option>
                  </select>
                </div>

                {editingEquip.status === 'Instalado' && (
                  <div className="col-span-2 border border-dashed border-indigo-200 p-3 rounded-xl bg-indigo-50/30">
                    <p className="font-bold text-indigo-700 text-[10px] mb-2 uppercase">Destino da Instalação</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] text-slate-400 font-bold">Cliente</label>
                        <select
                          value={editingEquip.clientId}
                          required
                          onChange={(e) => setEditingEquip({ ...editingEquip, clientId: e.target.value, locationId: '' })}
                          className="w-full mt-1 border border-slate-200 bg-white rounded p-1"
                        >
                          <option value="">Selecione...</option>
                          {clients.map(c => (
                            <option key={c.id} value={c.id}>{c.nomeFantasia}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] text-slate-400 font-bold">Localização</label>
                        <select
                          value={editingEquip.locationId}
                          required
                          onChange={(e) => setEditingEquip({ ...editingEquip, locationId: e.target.value })}
                          className="w-full mt-1 border border-slate-200 bg-white rounded p-1"
                        >
                          <option value="">Selecione...</option>
                          {getLocationsForClient(editingEquip.clientId).map(l => (
                            <option key={l.id} value={l.id}>{l.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400">Observações Técnicas</label>
                  <textarea
                    rows={2}
                    value={editingEquip.observacoes}
                    onChange={(e) => setEditingEquip({ ...editingEquip, observacoes: e.target.value })}
                    className="w-full border border-slate-200 rounded p-1.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingEquip(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold font-display"
                >
                  Salvar Mudança
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TableImporter
        isOpen={showImporter}
        onClose={() => setShowImporter(false)}
        importType="equipamentos"
        onImport={(importedData) => {
          setEquipments([...equipments, ...importedData]);
          onAddActivityLog(`Importou ${importedData.length} equipamentos de TI via assistente`, 'upload');
        }}
      />

    </div>
  );
}
