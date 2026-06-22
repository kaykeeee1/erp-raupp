import React, { useState } from 'react';
import { Plus, Wrench, CheckCircle, Clock, AlertCircle, Play, User, UserCheck, MessageSquare, PlusCircle, Trash2, Calendar, FileText } from 'lucide-react';
import { Client, Equipment, Ticket, InventoryItem } from '../types';

interface ChamadosViewProps {
  tickets: Ticket[];
  setTickets: (tickets: Ticket[]) => void;
  clients: Client[];
  equipments: Equipment[];
  inventory: InventoryItem[];
  setInventory: (items: InventoryItem[]) => void;
  onAddActivityLog: (text: string, type: 'update' | 'upload' | 'planning' | 'priority' | 'system') => void;
  currentUserRole: string;
}

export default function ChamadosView({
  tickets,
  setTickets,
  clients,
  equipments,
  inventory,
  setInventory,
  onAddActivityLog,
  currentUserRole
}: ChamadosViewProps) {
  // Navigation states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);

  // New ticket state
  const [showAddTicket, setShowAddTicket] = useState(false);
  const [newClientId, setNewClientId] = useState('');
  const [newEquipmentId, setNewEquipmentId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newTechnician, setNewTechnician] = useState('Samuel Ramos');

  // Visit log adding state inside selected panel
  const [visitText, setVisitText] = useState('');
  const [visitTech, setVisitTech] = useState('Samuel Ramos');

  // Parts list tracking
  const [selectedPart, setSelectedPart] = useState('');

  // Auto filter equipment matching client
  const clientInstalledEquipments = equipments.filter(e => e.clientId === newClientId && e.status === 'Instalado');

  const handleAddTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientId || !newTitle.trim()) return;

    // Generate Ticket numbers
    const count = tickets.length + 35;
    const serial = `CH-2026-00${count}`;

    const newTk: Ticket = {
      id: 'tk_' + Date.now(),
      ticketNumber: serial,
      clientId: newClientId,
      equipmentId: newEquipmentId || undefined,
      title: newTitle,
      description: newDesc,
      status: 'Aberto',
      technician: newTechnician,
      partsUsed: [],
      visitsLog: [
        {
          date: new Date().toISOString().substring(0, 10),
          description: 'Abertura de Chamado Técnico efetuada com sucesso no sistema Raupp ERP.',
          tech: 'Sistema'
        }
      ],
      createdAt: new Date().toISOString()
    };

    setTickets([newTk, ...tickets]);
    const name = clients.find(c => c.id === newClientId)?.nomeFantasia || 'Cliente';
    onAddActivityLog(`Suporte Raupp: Chamado triado ${newTk.ticketNumber} para ${name}`, 'update');

    // clear states
    setNewClientId('');
    setNewEquipmentId('');
    setNewTitle('');
    setNewDesc('');
    setShowAddTicket(false);
  };

  // Add work record
  const handleAddVisit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !visitText.trim()) return;

    const newLogItem = {
      date: new Date().toISOString().substring(0, 10),
      description: visitText,
      tech: visitTech
    };

    const updated = {
      ...selectedTicket,
      visitsLog: [...selectedTicket.visitsLog, newLogItem]
    };

    setTickets(tickets.map(t => t.id === selectedTicket.id ? updated : t));
    setSelectedTicket(updated);
    onAddActivityLog(`Técnico adicionou log de atendimento em ${selectedTicket.ticketNumber}`, 'update');
    
    setVisitText('');
  };

  // Add parts used & deduct from Stock (Real control)
  const handleAddPartUsed = () => {
    if (!selectedTicket || !selectedPart) return;

    const stockItem = inventory.find(i => i.id === selectedPart);
    if (!stockItem) return;

    if (stockItem.quantity < 1) {
      alert(`Quantidade insuficiente de "${stockItem.name}" no estoque (Estoque atual: 0).`);
      return;
    }

    // Deduct quantity by 1 in inventory (Real persistence & integration!)
    const updatedInventory = inventory.map(item => {
      if (item.id === selectedPart) {
        return { ...item, quantity: item.quantity - 1 };
      }
      return item;
    });
    setInventory(updatedInventory);

    // Append part into technical ticket list
    const updatedTicket = {
      ...selectedTicket,
      partsUsed: [...selectedTicket.partsUsed, stockItem.name],
      visitsLog: [
        ...selectedTicket.visitsLog,
        {
          date: new Date().toISOString().substring(0, 10),
          description: `Consumo de Componente Técnico: Deduzido 1x "${stockItem.name}" do Estoque Central para instalação.`,
          tech: 'Sistema Integrado'
        }
      ]
    };

    setTickets(tickets.map(t => t.id === selectedTicket.id ? updatedTicket : t));
    setSelectedTicket(updatedTicket);
    onAddActivityLog(`Integrado: Sistema baixou 1un de ${stockItem.name} para chamado ${selectedTicket.ticketNumber}`, 'update');
    setSelectedPart('');
  };

  const handleUpdateStatus = (newStatus: 'Aberto' | 'Em andamento' | 'Aguardando peça' | 'Finalizado') => {
    if (!selectedTicket) return;

    const updated = {
      ...selectedTicket,
      status: newStatus,
      visitsLog: [
        ...selectedTicket.visitsLog,
        {
          date: new Date().toISOString().substring(0, 10),
          description: `Atualização de Status de Triagem: Chamado movido operacionalmente para "${newStatus}".`,
          tech: 'Suporte Técnico'
        }
      ]
    };

    setTickets(tickets.map(t => t.id === selectedTicket.id ? updated : t));
    setSelectedTicket(updated);
    onAddActivityLog(`Modificou status do chamado ${selectedTicket.ticketNumber} para ${newStatus}`, 'update');
  };

  const handleDeleteTicket = (id: string, ref: string) => {
    if (confirm(`Excluir permanentemente o chamado técnico "${ref}"?`)) {
      setTickets(tickets.filter(t => t.id !== id));
      setSelectedTicket(null);
      onAddActivityLog(`Chamado técnico ${ref} deletado do banco de suporte.`, 'system');
    }
  };

  // Searching filter
  const filteredTickets = tickets.filter(t => {
    const matchedClient = clients.find(c => c.id === t.clientId)?.nomeFantasia.toLowerCase() || '';
    const numMatch = t.ticketNumber.toLowerCase().includes(searchQuery.toLowerCase());
    const subjectMatch = t.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchedClient.includes(searchQuery.toLowerCase()) || numMatch || subjectMatch;
  });

  return (
    <div className="space-y-6">
      
      {/* Hero control header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Wrench className="text-indigo-600" size={22} />
            Mesa de Suporte Técnico & Triagem de Chamados
          </h2>
          <p className="text-xs text-slate-500 mt-1">Abra chamados, filtre SLA por cliente, assinale técnicos e registre consumo de componentes.</p>
        </div>

        <button
          onClick={() => setShowAddTicket(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs flex items-center gap-2 cursor-pointer transition-all"
        >
          <Plus size={14} />
          <span>Registrar Chamado</span>
        </button>
      </div>

      {/* Main layout with list on left and extensive workspace detailer on right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Support ticket list */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="relative">
            <span className="absolute left-3 top-3 text-slate-400">
              <Clock size={14} />
            </span>
            <input
              type="text"
              placeholder="Pesquisar Chamado, Cliente ou Assunto..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs font-medium pl-9 pr-3 py-2 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 rounded-xl outline-none"
            />
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {filteredTickets.map(item => {
              const clientObj = clients.find(c => c.id === item.clientId);
              const isActive = selectedTicket?.id === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedTicket(item)}
                  className={`p-3.5 border rounded-2xl transition-all cursor-pointer text-xs ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-50/40 dark:bg-slate-850'
                      : 'border-slate-100 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-start gap-1">
                    <span className="font-mono text-[9px] font-bold text-slate-400">{item.ticketNumber}</span>
                    <span className={`px-2 py-0.2 rounded-md font-bold text-[8px] uppercase tracking-wider ${
                      item.status === 'Aberto'
                        ? 'bg-red-100 text-red-800'
                        : item.status === 'Em andamento'
                          ? 'bg-blue-100 text-blue-800'
                          : item.status === 'Aguardando peça'
                            ? 'bg-amber-100 text-amber-800 animate-pulse'
                            : 'bg-emerald-100 text-emerald-800'
                    }`}>
                      {item.status}
                    </span>
                  </div>

                  <h4 className="font-bold text-slate-800 dark:text-slate-100 mt-1 truncate leading-tight">{item.title}</h4>
                  <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2">
                    <span className="font-bold text-slate-500">{clientObj ? clientObj.nomeFantasia : 'N/A'}</span>
                    <span className="text-[9px]">{item.createdAt.split('T')[0]}</span>
                  </div>
                </div>
              );
            })}

            {filteredTickets.length === 0 && (
              <p className="text-center py-10 text-slate-400 text-xs">Nenhum chamado de triagem localizado.</p>
            )}
          </div>
        </div>

        {/* Right Col: Deep technical worksheet */}
        <div className="lg:col-span-2 space-y-6">
          {selectedTicket ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
              
              {/* Header with quick status trigger actions */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-slate-100 pb-4 gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-indigo-600 font-bold">{selectedTicket.ticketNumber}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-[10px] text-slate-400 font-semibold uppercase">{selectedTicket.createdAt}</span>
                  </div>
                  <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100 mt-1">{selectedTicket.title}</h3>
                </div>

                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => handleUpdateStatus('Em andamento')}
                    className={`px-2 py-1 text-[10px] font-bold rounded-lg transition-colors ${
                      selectedTicket.status === 'Em andamento'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Em Andamento
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('Aguardando peça')}
                    className={`px-2 py-1 text-[10px] font-bold rounded-lg transition-colors ${
                      selectedTicket.status === 'Aguardando peça'
                        ? 'bg-amber-500 text-white animate-pulse'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Aguardar Peça
                  </button>
                  <button
                    onClick={() => handleUpdateStatus('Finalizado')}
                    className={`px-2 py-1 text-[10px] font-bold rounded-lg transition-colors ${
                      selectedTicket.status === 'Finalizado'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Finalizar
                  </button>

                  <button
                    onClick={() => handleDeleteTicket(selectedTicket.id, selectedTicket.ticketNumber)}
                    className="p-1 text-slate-400 hover:text-red-500 rounded ml-2"
                    title="Excluir Chamado"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Grid Client & Equipment information nodes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Client detail card */}
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 text-xs space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Cliente Reclamante</p>
                  <p className="font-bold text-slate-900 dark:text-slate-100">
                    {clients.find(c => c.id === selectedTicket.clientId)?.nomeFantasia || 'N/A'}
                  </p>
                  <p className="text-slate-500 text-[11px]">
                    Endereço: {clients.find(c => c.id === selectedTicket.clientId)?.endereco || 'N/A'}
                  </p>
                </div>

                {/* Equipment matching detail card */}
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 text-xs space-y-1.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Dispositivo Afetado</p>
                  {selectedTicket.equipmentId ? (
                    (() => {
                      const eq = equipments.find(e => e.id === selectedTicket.equipmentId);
                      return eq ? (
                        <div>
                          <p className="font-bold text-indigo-700 dark:text-indigo-400">{eq.brand} {eq.model}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">TAG: {eq.tag} | S/N: {eq.serialNumber}</p>
                        </div>
                      ) : (
                        <p className="text-slate-400">Dados do dispositivo indisponíveis</p>
                      );
                    })()
                  ) : (
                    <p className="text-slate-400 italic">Chamado global sem ativo patrimonial assinalado.</p>
                  )}
                </div>

              </div>

              {/* Initial description block */}
              <div className="space-y-1 text-xs">
                <span className="font-bold uppercase text-[10px] text-slate-400 block">Descrição Inicial da Reclamação</span>
                <p className="bg-amber-50/50 dark:bg-slate-950 p-4 rounded-xl border border-amber-150/40 text-slate-700 dark:text-slate-300 leading-relaxed font-semibold italic">
                  "{selectedTicket.description}"
                </p>
              </div>

              {/* Technical Visit logs (Real visit tracker database) */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <MessageSquare size={13} />
                  Diário Técnico e Histórico de Visitas ({selectedTicket.visitsLog.length})
                </h4>

                <div className="space-y-3 pl-3 border-l-2 border-indigo-100">
                  {selectedTicket.visitsLog.map((visit, index) => (
                    <div key={index} className="text-xs bg-slate-50/30 p-3 rounded-lg border border-slate-100/50 relative">
                      <div className="flex justify-between items-baseline font-bold">
                        <span className="text-slate-800 dark:text-slate-300 flex items-center gap-1">
                          <User size={10} className="text-indigo-600" />
                          {visit.tech}
                        </span>
                        <span className="font-mono text-[9px] text-slate-400">{visit.date}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{visit.description}</p>
                    </div>
                  ))}
                </div>

                {/* Subform to log a technical visit */}
                <form onSubmit={handleAddVisit} className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 space-y-3 text-xs">
                  <p className="font-bold text-slate-800">Registrar Visita Técnica Presencial/Remota</p>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 block">Técnico Executante</label>
                      <select
                        value={visitTech}
                        onChange={(e) => setVisitTech(e.target.value)}
                        className="w-full mt-1 border border-slate-200 bg-white rounded p-1 text-xs font-semibold"
                      >
                        <option value="Samuel Ramos">Samuel Ramos</option>
                        <option value="Rodrigo Medeiros">Rodrigo Medeiros</option>
                        <option value="Bruno Lima">Bruno Lima</option>
                        <option value="Suporte Raupp">Suporte Raupp</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block">Descrição do Serviço Efetuado</label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Relate detalhadamente o diagnóstico, testes aplicados e feedback do usuário local..."
                      value={visitText}
                      onChange={(e) => setVisitText(e.target.value)}
                      className="w-full mt-1 border border-slate-200 bg-white rounded p-1.5 focus:outline-none"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold"
                    >
                      Salvar Visita no Diário
                    </button>
                  </div>
                </form>
              </div>

              {/* Integrated Parts usage deduction center */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <span className="font-bold uppercase text-[10px] text-slate-400 block">Peças e Insumos Consumidos</span>
                
                {/* Consumed parts checklist */}
                <div className="flex flex-wrap gap-1.5">
                  {selectedTicket.partsUsed.map((p, i) => (
                    <span key={i} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md font-bold text-[9px] flex items-center gap-1">
                      <CheckCircle size={9} />
                      {p}
                    </span>
                  ))}
                  {selectedTicket.partsUsed.length === 0 && (
                    <p className="text-[10px] text-slate-400 italic">Nenhum componente ou toner associado a este chamado ainda.</p>
                  )}
                </div>

                {/* Adding parts usage form deducted directly from warehouse */}
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 flex items-end gap-3 text-xs">
                  <div className="flex-1 space-y-1">
                    <label className="text-[10px] font-bold text-slate-700 block">Deduzir Item do Estoque Comercial</label>
                    <select
                      value={selectedPart}
                      onChange={(e) => setSelectedPart(e.target.value)}
                      className="w-full border border-slate-200 bg-white rounded p-1.5"
                    >
                      <option value="">Selecione suprimento em estoque...</option>
                      {inventory.map(item => (
                        <option key={item.id} value={item.id}>{item.name} (Saldo: {item.quantity})</option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddPartUsed}
                    disabled={!selectedPart}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold disabled:bg-slate-300 rounded-xl"
                  >
                    Aplicar Baixa
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 border-dashed p-20 text-center flex flex-col items-center justify-center text-slate-400">
              <Wrench size={36} className="text-slate-400 animate-bounce-slow" />
              <p className="text-xs font-bold mt-2">Mesa de Manutenção</p>
              <p className="text-[10px] mt-1 max-w-[240px]">Selecione um chamado ao lado na triagem operacional para abrir a folha técnica de atendimento.</p>
            </div>
          )}
        </div>

      </div>

      {/* Add support ticket Modal */}
      {showAddTicket && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border shadow-2xl max-w-md w-full">
            <div className="flex justify-between items-center border-b pb-3 mb-4">
              <h3 className="text-base font-bold font-display text-slate-900 flex items-center gap-1.5">
                <Wrench className="text-indigo-600" size={17} />
                Abocanhar Chamado Técnico / Triagem
              </h3>
              <button onClick={() => setShowAddTicket(false)} className="text-slate-400 font-bold">&times;</button>
            </div>

            <form onSubmit={handleAddTicket} className="space-y-4 text-xs">
              
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Cliente Solicitante</label>
                <select
                  required
                  value={newClientId}
                  onChange={(e) => {
                    setNewClientId(e.target.value);
                    setNewEquipmentId('');
                  }}
                  className="w-full mt-1 border border-slate-200 bg-white rounded-xl p-2 font-semibold"
                >
                  <option value="">Selecione Cliente...</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.nomeFantasia}</option>
                  ))}
                </select>
              </div>

              {newClientId && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Escolher Máquina Armada (Patrimônio)</label>
                  <select
                    value={newEquipmentId}
                    onChange={(e) => setNewEquipmentId(e.target.value)}
                    className="w-full mt-1 border border-slate-200 bg-white rounded-xl p-2"
                  >
                    <option value="">Sem máquina assinalada (Suporte global)</option>
                    {clientInstalledEquipments.map(eq => (
                      <option key={eq.id} value={eq.id}>{eq.type} {eq.brand} {eq.model} (TAG: {eq.tag})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Assunto / Alerta Reportado</label>
                <input
                  type="text" required
                  placeholder="Ex: Impressora HP atolando papel"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full mt-1 border border-slate-200 rounded-xl p-2 font-bold"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Descrição Detalhada do Sintoma</label>
                <textarea
                  required
                  rows={3}
                  placeholder="Seja descritivo sobre o que o cliente comunicou ao telefone..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full mt-1 border border-slate-200 rounded-xl p-2"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Técnico Assinalado Inicial</label>
                <select
                  value={newTechnician}
                  onChange={(e) => setNewTechnician(e.target.value)}
                  className="w-full mt-1 border border-slate-200 bg-white rounded-xl p-2 font-semibold"
                >
                  <option value="Samuel Ramos">Samuel Ramos (TI)</option>
                  <option value="Rodrigo Medeiros">Rodrigo Medeiros (Impressoras)</option>
                  <option value="Bruno Lima">Bruno Lima (Redes)</option>
                </select>
              </div>

              <div className="flex gap-2 justify-end pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddTicket(false)}
                  className="px-4 py-2 border rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold font-display cursor-pointer"
                >
                  Iniciar Matriz
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
