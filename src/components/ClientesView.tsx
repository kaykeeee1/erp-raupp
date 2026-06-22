import React, { useState } from 'react';
import { Plus, User, MapPin, Search, Edit2, Trash2, Building, Layers, Eye, Smartphone, Mail, X, FileSpreadsheet } from 'lucide-react';
import { Client, Location, Equipment } from '../types';
import TableImporter from './TableImporter';

interface ClientesViewProps {
  clients: Client[];
  setClients: (clients: Client[]) => void;
  locations: Location[];
  setLocations: (locations: Location[]) => void;
  equipments: Equipment[];
  onAddActivityLog: (text: string, type: 'update' | 'upload' | 'planning' | 'priority' | 'system') => void;
}

export default function ClientesView({
  clients,
  setClients,
  locations,
  setLocations,
  equipments,
  onAddActivityLog
}: ClientesViewProps) {
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  
  // Importer state
  const [showImporter, setShowImporter] = useState(false);

  // Selected client for detail modal/sheet
  const [viewingClient, setViewingClient] = useState<Client | null>(null);

  // New Client Form Modal states
  const [showAddClientForm, setShowAddClientForm] = useState(false);
  const [newRazao, setNewRazao] = useState('');
  const [newFantasia, setNewFantasia] = useState('');
  const [newCnpj, setNewCnpj] = useState('');
  const [newIe, setNewIe] = useState('');
  const [newEndereco, setNewEndereco] = useState('');
  const [newCidade, setNewCidade] = useState('');
  const [newEstado, setNewEstado] = useState('SP');
  const [newContatoName, setNewContatoName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newTelefone, setNewTelefone] = useState('');
  const [newObs, setNewObs] = useState('');
  const [newClientType, setNewClientType] = useState<'PJ' | 'PF'>('PJ');
  const [editClientType, setEditClientType] = useState<'PJ' | 'PF'>('PJ');

  const formatCnpjOrCpf = (value: string, type: 'PJ' | 'PF') => {
    const clean = value.replace(/\D/g, '');
    if (type === 'PF') {
      const match = clean.match(/^(\d{0,3})(\d{0,3})(\d{0,3})(\d{0,2})$/);
      if (!match) return clean;
      return !match[2] ? match[1] 
           : !match[3] ? `${match[1]}.${match[2]}` 
           : !match[4] ? `${match[1]}.${match[2]}.${match[3]}` 
           : `${match[1]}.${match[2]}.${match[3]}-${match[4]}`;
    } else {
      const match = clean.match(/^(\d{0,2})(\d{0,3})(\d{0,3})(\d{0,4})(\d{0,2})$/);
      if (!match) return clean;
      return !match[2] ? match[1]
           : !match[3] ? `${match[1]}.${match[2]}`
           : !match[4] ? `${match[1]}.${match[2]}.${match[3]}`
           : !match[5] ? `${match[1]}.${match[2]}.${match[3]}/${match[4]}`
           : `${match[1]}.${match[2]}.${match[3]}/${match[4]}-${match[5]}`;
    }
  };

  const handleStartEdit = (client: Client) => {
    setEditingClient(client);
    const cleanDoc = (client.cnpj || '').replace(/\D/g, '');
    const isCpf = cleanDoc.length <= 11 && cleanDoc.length > 0;
    setEditClientType(isCpf ? 'PF' : 'PJ');
  };

  // Editing Client state
  const [editingClient, setEditingClient] = useState<Client | null>(null);

  // New Location state inside viewing detail
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [newLocName, setNewLocName] = useState('');
  const [newLocAddress, setNewLocAddress] = useState('');
  const [newLocResponsavel, setNewLocResponsavel] = useState('');
  const [newLocTelefone, setNewLocTelefone] = useState('');
  const [newLocObs, setNewLocObs] = useState('');

  // Handlers for client CRUD
  const handleAddClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRazao.trim()) return;

    const newClient: Client = {
      id: 'c_' + Date.now(),
      razaoSocial: newRazao,
      nomeFantasia: newFantasia || newRazao,
      cnpj: newCnpj,
      inscricaoEstadual: newIe || (newClientType === 'PF' ? 'PF - Isento' : 'Isento'),
      endereco: newEndereco,
      cidade: newCidade,
      estado: newEstado,
      contatoNome: newContatoName,
      email: newEmail,
      telefone: newTelefone,
      observacoes: newObs
    };

    setClients([...clients, newClient]);
    onAddActivityLog(`Cadastrou novo cliente (${newClientType}): ${newClient.nomeFantasia}`, 'update');
    
    // Clear inputs
    setNewRazao('');
    setNewFantasia('');
    setNewCnpj('');
    setNewIe('');
    setNewEndereco('');
    setNewCidade('');
    setNewEstado('SP');
    setNewContatoName('');
    setNewEmail('');
    setNewTelefone('');
    setNewObs('');
    setNewClientType('PJ');
    setShowAddClientForm(false);
  };

  const handleUpdateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;

    setClients(clients.map(c => c.id === editingClient.id ? editingClient : c));
    onAddActivityLog(`Atualizou cadastro do cliente: ${editingClient.nomeFantasia}`, 'update');
    
    // sync modal
    if (viewingClient?.id === editingClient.id) {
      setViewingClient(editingClient);
    }
    setEditingClient(null);
  };

  const handleDeleteClient = (id: string, name: string) => {
    if (confirm(`Excluir o cliente "${name}"? Os equipamentos instalados perderão associação.`)) {
      setClients(clients.filter(c => c.id !== id));
      onAddActivityLog(`Cliente excluído do sistema: ${name}`, 'system');
      if (viewingClient?.id === id) {
        setViewingClient(null);
      }
    }
  };

  // Handlers for Location CRUD
  const handleAddLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!viewingClient || !newLocName.trim()) return;

    const newLoc: Location = {
      id: 'l_' + Date.now(),
      clientId: viewingClient.id,
      name: newLocName,
      address: newLocAddress,
      responsavel: newLocResponsavel,
      telefone: newLocTelefone,
      observacoes: newLocObs
    };

    setLocations([...locations, newLoc]);
    onAddActivityLog(`Adicionou localização "${newLoc.name}" para cliente ${viewingClient.nomeFantasia}`, 'update');

    // clear states
    setNewLocName('');
    setNewLocAddress('');
    setNewLocResponsavel('');
    setNewLocTelefone('');
    setNewLocObs('');
    setShowAddLocation(false);
  };

  const handleDeleteLocation = (id: string, name: string) => {
    if (confirm(`Deseja remover a localização "${name}"?`)) {
      setLocations(locations.filter(l => l.id !== id));
      onAddActivityLog(`Removida localização do cliente: ${name}`, 'system');
    }
  };

  // Filters
  const filteredClients = clients.filter(c => 
    c.razaoSocial.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.nomeFantasia.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.cnpj.includes(searchQuery) ||
    c.cidade.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Title Bar containing button triggers */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Building className="text-indigo-600" size={22} />
            Gestão de Clientes e Localizações
          </h2>
          <p className="text-xs text-slate-500 mt-1">Cadastre clientes e estruture suas localizações e equipamentos organizacionais.</p>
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
            onClick={() => setShowAddClientForm(true)}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 transition-all cursor-pointer font-sans"
          >
            <Plus size={14} strokeWidth={2.5} />
            <span>Cadastrar Cliente</span>
          </button>
        </div>
      </div>

      {/* Main layouts, left search list, right detailing */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Side: Client Registry Directory */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="relative">
            <span className="absolute left-3.5 top-3 text-slate-400">
              <Search size={16} />
            </span>
            <input
              type="text"
              placeholder="Pesquisar por Razão, Fantasia, CNPJ ou Cidade do Cliente..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl pl-10 pr-4 py-2.5 outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 dark:text-slate-300"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-850 pb-2 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5">Nome Fantasia / CNPJ</th>
                  <th className="py-2.5">Cidade</th>
                  <th className="py-2.5">Localizações</th>
                  <th className="py-2.5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/40">
                {filteredClients.map((client) => {
                  const clientLocs = locations.filter(l => l.clientId === client.id);
                  return (
                    <tr 
                      key={client.id} 
                      className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/10 cursor-pointer ${
                        viewingClient?.id === client.id ? 'bg-indigo-50/40 dark:bg-slate-800/20' : ''
                      }`}
                      onClick={() => setViewingClient(client)}
                    >
                      <td className="py-3">
                        <p className="font-bold text-slate-900 dark:text-slate-100">{client.nomeFantasia}</p>
                        <p className="text-[10px] text-slate-400 font-medium font-mono">
                          {(client.cnpj || '').replace(/\D/g, '').length <= 11 ? 'CPF' : 'CNPJ'}: {client.cnpj || 'Sem documentação'}
                        </p>
                      </td>
                      <td className="py-3 font-semibold text-slate-700 dark:text-slate-300">
                        {client.cidade} - {client.estado}
                      </td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-md font-bold text-[10px]">
                          {clientLocs.length} cadastradas
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="flex gap-1.5 justify-end" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => setViewingClient(client)}
                            className="p-1 px-2 border border-slate-200 hover:border-slate-400 rounded-lg text-[10px] uppercase font-bold text-slate-600 dark:text-slate-300"
                            title="Explorar Hierarquia e Carga"
                          >
                            Hierarquia
                          </button>
                          <button
                            onClick={() => handleStartEdit(client)}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 hover:text-indigo-600"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteClient(client.id, client.nomeFantasia)}
                            className="p-1 hover:bg-red-50 dark:hover:bg-red-950 text-slate-400 hover:text-red-600 rounded"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center py-10 text-slate-400">
                      Nenhum cliente cadastrado com este critério de pesquisa.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Side: Client Hierarchy Detail Tree: Cliente -> Localização -> Equipamento */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          {viewingClient ? (
            <div className="space-y-4">
              <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[9px] font-bold rounded uppercase tracking-wider">
                  Detalhamento Organizacional
                </span>
                <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 mt-1">{viewingClient.nomeFantasia}</h3>
                <p className="text-[10px] text-slate-500">{viewingClient.razaoSocial}</p>
              </div>

              {/* Client Registry details */}
              <div className="bg-slate-50 dark:bg-slate-950/40 p-3 rounded-xl border border-slate-100 dark:border-slate-850 space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {(viewingClient.cnpj || '').replace(/\D/g, '').length <= 11 ? 'Documento (RG)' : 'Inscrição Estadual'}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{viewingClient.inscricaoEstadual}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Endereço</span>
                  <span className="text-slate-800 dark:text-slate-200 text-right">{viewingClient.endereco}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {(viewingClient.cnpj || '').replace(/\D/g, '').length <= 11 ? 'E-mail de Contato' : 'Email Fiscal'}
                  </span>
                  <span className="text-slate-800 dark:text-slate-200 select-all font-semibold font-mono">{viewingClient.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Contato Operacional</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{viewingClient.contatoNome} ({viewingClient.telefone})</span>
                </div>
                {viewingClient.observacoes && (
                  <div className="pt-2 border-t border-slate-200/20 text-slate-500 italic">
                    Obs: {viewingClient.observacoes}
                  </div>
                )}
              </div>

              {/* Hierarchy tree box */}
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Layers size={13} />
                    Localizações e Equipamentos
                  </h4>
                  <button
                    onClick={() => setShowAddLocation(true)}
                    className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                  >
                    + Nova Localidade
                  </button>
                </div>

                {/* Locations Add Subform */}
                {showAddLocation && (
                  <form onSubmit={handleAddLocation} className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-805 space-y-2 text-xs">
                    <p className="font-bold text-slate-700 dark:text-slate-300">Nova Localidade</p>
                    <input
                      type="text"
                      required
                      placeholder="Nome da Localidade (ex: Secretaria de Saúde)"
                      value={newLocName}
                      onChange={(e) => setNewLocName(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Endereço da sub-localidade"
                      value={newLocAddress}
                      onChange={(e) => setNewLocAddress(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="Responsável local"
                        value={newLocResponsavel}
                        onChange={(e) => setNewLocResponsavel(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded p-1.5 focus:outline-none bg-white"
                      />
                      <input
                        type="text"
                        placeholder="Telefone ramal"
                        value={newLocTelefone}
                        onChange={(e) => setNewLocTelefone(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded p-1.5 focus:outline-none bg-white"
                      />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowAddLocation(false)}
                        className="px-2 py-1 text-slate-500 hover:text-slate-700"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold"
                      >
                        Salvar Local
                      </button>
                    </div>
                  </form>
                )}

                {/* Listed expansion nodes for locations */}
                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {locations.filter(l => l.clientId === viewingClient.id).map(loc => {
                    const locEquips = equipments.filter(e => e.locationId === loc.id);
                    return (
                      <div key={loc.id} className="border border-slate-100 dark:border-slate-800 rounded-xl p-3 bg-white dark:bg-slate-900 shadow-3xs space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <h5 className="font-bold text-xs text-slate-800 dark:text-slate-100 flex items-center gap-1">
                              <MapPin size={12} className="text-indigo-600 shrink-0" />
                              {loc.name}
                            </h5>
                            <p className="text-[10px] text-slate-400">{loc.address}</p>
                          </div>
                          
                          <button
                            onClick={() => handleDeleteLocation(loc.id, loc.name)}
                            className="text-slate-300 hover:text-rose-600"
                            title="Remover localização"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>

                        {/* Hierarchical subnode: Equipment inside current location */}
                        <div className="pl-4 border-l-2 border-indigo-100 dark:border-slate-800 space-y-1.5">
                          {locEquips.map(eq => (
                            <div key={eq.id} className="text-[10px] flex items-center justify-between p-1 px-2 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                              <div>
                                <span className="font-bold text-slate-700 dark:text-slate-300">{eq.type} {eq.brand}</span>
                                <span className="text-slate-400 block font-mono text-[9px]">TAG: {eq.tag} | S/N: {eq.serialNumber}</span>
                              </div>
                              <span className={`px-1 rounded text-[8px] font-bold ${
                                eq.status === 'Instalado' 
                                  ? 'bg-emerald-50 text-emerald-700' 
                                  : 'bg-amber-100 text-amber-800'
                              }`}>
                                {eq.status}
                              </span>
                            </div>
                          ))}

                          {locEquips.length === 0 && (
                            <p className="text-[9px] text-slate-400 italic">Sem equipamentos instalados nesta localidade.</p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {locations.filter(l => l.clientId === viewingClient.id).length === 0 && (
                    <div className="text-center py-6 border border-dashed border-slate-100 rounded-xl">
                      <p className="text-[11px] text-slate-400">Nenhuma localização cadastrada para este cliente.</p>
                    </div>
                  )}
                </div>

              </div>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400 text-center">
              <Building size={32} className="text-slate-300 mb-2" />
              <p className="text-xs font-semibold">Exibição de Hierarquia</p>
              <p className="text-[10px] mt-1 max-w-[180px]">Selecione um cliente ao lado para navegar nas suas localizações e equipamentos.</p>
            </div>
          )}
        </div>

      </div>

      {/* Add Client Full Form Modal Popup window */}
      {showAddClientForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <Building className="text-indigo-600" size={18} />
                Cadastrar Novo Cliente
              </h3>
              <button
                onClick={() => setShowAddClientForm(false)}
                className="p-1 px-2 text-slate-400 hover:text-slate-600 font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleAddClient} className="space-y-4 text-xs">
              <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setNewClientType('PJ');
                    setNewCnpj('');
                  }}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    newClientType === 'PJ' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Pessoa Jurídica (CNPJ)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewClientType('PF');
                    setNewCnpj('');
                  }}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    newClientType === 'PF' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Pessoa Física (CPF)
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {newClientType === 'PF' ? 'Nome Completo' : 'Razão Social'}
                  </label>
                  <input
                    type="text" required
                    placeholder={newClientType === 'PF' ? 'Nome Completo do Cliente' : 'Razão Social Completa'}
                    value={newRazao}
                    onChange={(e) => setNewRazao(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 focus:ring-1 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {newClientType === 'PF' ? 'Nome de Tratamento / Apelido' : 'Nome Fantasia'}
                  </label>
                  <input
                    type="text" required
                    placeholder={newClientType === 'PF' ? 'Como prefere ser chamado' : 'Nome Fantasia'}
                    value={newFantasia}
                    onChange={(e) => setNewFantasia(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {newClientType === 'PF' ? 'CPF' : 'CNPJ'}
                  </label>
                  <input
                    type="text" required
                    placeholder={newClientType === 'PF' ? '000.000.000-00' : '00.000.000/0001-00'}
                    value={newCnpj}
                    onChange={(e) => setNewCnpj(formatCnpjOrCpf(e.target.value, newClientType))}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none font-mono text-slate-700 dark:text-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {newClientType === 'PF' ? 'RG (Opcional)' : 'Inscrição Estadual (IE)'}
                  </label>
                  <input
                    type="text"
                    placeholder={newClientType === 'PF' ? 'Número do RG' : 'Número da IE ou Isento'}
                    value={newIe}
                    onChange={(e) => setNewIe(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none text-slate-700 dark:text-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Cidade</label>
                  <input
                    type="text"
                    placeholder="Ex: Cajati"
                    value={newCidade}
                    onChange={(e) => setNewCidade(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Endereço Completo</label>
                  <input
                    type="text"
                    placeholder="Rua, Número, Bairro"
                    value={newEndereco}
                    onChange={(e) => setNewEndereco(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Gabinete / Contato Principal</label>
                  <input
                    type="text"
                    placeholder="Nome do Responsável comercial"
                    value={newContatoName}
                    onChange={(e) => setNewContatoName(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Telefone de Contato</label>
                  <input
                    type="text"
                    placeholder="(13) 99999-9999"
                    value={newTelefone}
                    onChange={(e) => setNewTelefone(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">E-mail de Cobrança / Financeiro</label>
                  <input
                    type="email"
                    placeholder="fiscal@cliente.com.br"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none font-mono"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Observações Internas</label>
                  <textarea
                    rows={2}
                    placeholder="Notas comerciais..."
                    value={newObs}
                    onChange={(e) => setNewObs(e.target.value)}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddClientForm(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-xs cursor-pointer"
                >
                  Cadastrar Cliente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Editing Client Inline Overlay Sheet */}
      {editingClient && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 dark:text-slate-100">
                Editar Cadastro: {editingClient.nomeFantasia}
              </h3>
              <button onClick={() => setEditingClient(null)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleUpdateClient} className="space-y-4 text-xs">
              <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditClientType('PJ');
                  }}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    editClientType === 'PJ' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Pessoa Jurídica (CNPJ)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditClientType('PF');
                  }}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                    editClientType === 'PF' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Pessoa Física (CPF)
                </button>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {editClientType === 'PF' ? 'Nome Completo' : 'Razão Social'}
                </label>
                <input
                  type="text"
                  required
                  value={editingClient.razaoSocial}
                  onChange={(e) => setEditingClient({ ...editingClient, razaoSocial: e.target.value })}
                  className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 focus:ring-1 focus:ring-indigo-500 outline-none text-slate-700 dark:text-slate-300"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {editClientType === 'PF' ? 'Nome de Tratamento / Apelido' : 'Nome Fantasia'}
                </label>
                <input
                  type="text"
                  required
                  value={editingClient.nomeFantasia}
                  onChange={(e) => setEditingClient({ ...editingClient, nomeFantasia: e.target.value })}
                  className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none text-slate-700 dark:text-slate-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {editClientType === 'PF' ? 'CPF' : 'CNPJ'}
                  </label>
                  <input
                    type="text"
                    required
                    value={editingClient.cnpj}
                    onChange={(e) => setEditingClient({ ...editingClient, cnpj: formatCnpjOrCpf(e.target.value, editClientType) })}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none font-mono text-slate-700 dark:text-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {editClientType === 'PF' ? 'RG (Opcional)' : 'Inscrição Estadual (IE)'}
                  </label>
                  <input
                    type="text"
                    value={editingClient.inscricaoEstadual}
                    onChange={(e) => setEditingClient({ ...editingClient, inscricaoEstadual: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none text-slate-700 dark:text-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Telefone</label>
                  <input
                    type="text"
                    value={editingClient.telefone}
                    onChange={(e) => setEditingClient({ ...editingClient, telefone: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none text-slate-700 dark:text-slate-300"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">E-mail</label>
                  <input
                    type="email"
                    value={editingClient.email}
                    onChange={(e) => setEditingClient({ ...editingClient, email: e.target.value })}
                    className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none text-slate-700 dark:text-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Observações Comerciais</label>
                <textarea
                  rows={2}
                  value={editingClient.observacoes}
                  onChange={(e) => setEditingClient({ ...editingClient, observacoes: e.target.value })}
                  className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl p-2 outline-none text-slate-700 dark:text-slate-300"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingClient(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"
                >
                  Salvar Edição
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <TableImporter
        isOpen={showImporter}
        onClose={() => setShowImporter(false)}
        importType="clientes"
        onImport={(importedData) => {
          setClients([...clients, ...importedData]);
          onAddActivityLog(`Importou ${importedData.length} clientes via importador de planilhas`, 'upload');
        }}
      />

    </div>
  );
}
