import React from 'react';
import { Users, Cpu, FileText, Wrench, AlertTriangle, ArrowUpRight, TrendingUp, DollarSign, Package, CheckSquare } from 'lucide-react';
import { Client, Equipment, Contract, Ticket, InventoryItem, AuditLog } from '../types';

interface DashboardViewProps {
  clients: Client[];
  equipments: Equipment[];
  contracts: Contract[];
  tickets: Ticket[];
  inventory: InventoryItem[];
  auditLogs: AuditLog[];
  onNavigate: (view: string) => void;
  status: 'active' | 'paused';
}

export default function DashboardView({
  clients,
  equipments,
  contracts,
  tickets,
  inventory,
  auditLogs,
  onNavigate,
  status
}: DashboardViewProps) {
  // Calculated stats
  const totalClients = clients.length;
  const totalEquipment = equipments.length;
  
  const activeContracts = contracts.filter(c => c.status === 'Ativo');
  const totalMonthlyValue = activeContracts.reduce((sum, c) => sum + c.monthlyValue, 0);

  const openTickets = tickets.filter(t => t.status !== 'Finalizado');
  const criticalOpenTickets = tickets.filter(t => t.status === 'Aberto');

  const maintenanceEquipments = equipments.filter(e => e.status === 'Em manutenção');
  const availableEquipments = equipments.filter(e => e.status === 'Disponível');

  // Inventory warnings
  const lowStockItems = inventory.filter(item => item.quantity <= item.minQuantity);

  // Equipment categories breakdowns
  const equipmentTypeCounts = equipments.reduce((acc, curr) => {
    acc[curr.type] = (acc[curr.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      {/* Dynamic Status Banner */}
      {status === 'paused' && (
        <div className="bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 p-4 rounded-2xl flex items-center gap-3 animate-pulse">
          <AlertTriangle className="text-amber-500 shrink-0" size={20} />
          <div>
            <h4 className="text-sm font-bold font-display">Workspace em Modo de Pausa Técnica</h4>
            <p className="text-xs opacity-90">Sincronização estática ativada. Atividades operacionais externas estão no modo offline.</p>
          </div>
        </div>
      )}

      {/* Bento Grid Indicators Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Clientes */}
        <div 
          onClick={() => onNavigate('clientes')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Clientes</span>
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl group-hover:scale-105 transition-transform">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-slate-100">{totalClients}</span>
              <span className="text-xs text-emerald-500 dark:text-emerald-400 font-bold flex items-center font-mono">
                <TrendingUp size={12} className="mr-0.5" /> +12%
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Empresas e Prefeituras ativas no Vale</p>
          </div>
        </div>

        {/* Metric 2: Equipamentos */}
        <div 
          onClick={() => onNavigate('equipamentos')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Maquinas</span>
            <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl group-hover:scale-105 transition-transform">
              <Cpu size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-slate-100">{totalEquipment}</span>
              <span className="text-xs text-slate-400 font-medium">unidades</span>
            </div>
            <div className="flex gap-2 mt-1">
              <span className="text-[9px] px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold rounded-md">
                {equipments.filter(e => e.status === 'Instalado').length} Alugados
              </span>
              <span className="text-[9px] px-1.5 py-0.2 bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold rounded-md animate-pulse">
                {maintenanceEquipments.length} Oficinas
              </span>
            </div>
          </div>
        </div>

        {/* Metric 3: Contratos Ativos */}
        <div 
          onClick={() => onNavigate('contratos')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Faturamento</span>
            <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl group-hover:scale-105 transition-transform">
              <DollarSign size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-bold font-display tracking-tight text-slate-900 dark:text-slate-100">
                R$ {totalMonthlyValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <span className="text-[10px] text-slate-400 font-medium">/mês</span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              {activeContracts.length} contratos ativos de locação
            </p>
          </div>
        </div>

        {/* Metric 4: Chamados em Aberto */}
        <div 
          onClick={() => onNavigate('chamados')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex flex-col justify-between group"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Chamados</span>
            <div className={`p-2.5 rounded-xl group-hover:scale-105 transition-transform ${
              criticalOpenTickets.length > 0 
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400' 
                : 'bg-slate-50 dark:bg-slate-800 text-slate-600'
            }`}>
              <Wrench size={18} />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-display tracking-tight text-slate-900 dark:text-slate-100">{openTickets.length}</span>
              {criticalOpenTickets.length > 0 && (
                <span className="text-xs bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 font-bold px-1.5 py-0.5 rounded-md animate-pulse">
                  {criticalOpenTickets.length} Críticos
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Chamados em aguardo ou atendimento técnico</p>
          </div>
        </div>
      </div>

      {/* Main Bento Grid Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1 & 2: Large main indicators */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Bento Cell: Client Hierarchy & Active Contracts Overview */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Atividades e Contratos Recentes</h3>
                <p className="text-xs text-slate-500">Locações vigentes com maiores faturamentos mensais</p>
              </div>
              <button 
                onClick={() => onNavigate('contratos')}
                className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold hover:underline flex items-center gap-1"
              >
                Ver Contratos <ArrowUpRight size={14} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 pb-2 text-slate-400 font-semibold">
                    <th className="py-2">Contrato</th>
                    <th className="py-2">Cliente / Parceiro</th>
                    <th className="py-2 text-right">Valor Faturado</th>
                    <th className="py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                  {contracts.slice(0, 3).map((item) => {
                    const matchedClient = clients.find(c => c.id === item.clientId);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/10">
                        <td className="py-2.5 font-bold font-mono text-slate-700 dark:text-slate-300">{item.contractNumber}</td>
                        <td className="py-2.5 font-semibold text-slate-900 dark:text-slate-100">
                          {matchedClient ? matchedClient.nomeFantasia : 'Cliente Não Localizado'}
                        </td>
                        <td className="py-2.5 text-right font-bold text-slate-800 dark:text-slate-200">
                          R$ {item.monthlyValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-2.5 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === 'Ativo' 
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400' 
                              : item.status === 'Vencido'
                                ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bento Cell: Equipment Breakdown List / Types Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Subcell: Types Layout */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 mb-3">Mix de Equipamentos</h3>
                <div className="space-y-2">
                  {Object.entries(equipmentTypeCounts).map(([type, count]) => {
                    const percentage = Math.round((count / totalEquipment) * 100);
                    return (
                      <div key={type} className="space-y-1">
                        <div className="flex justify-between items-center text-xs font-semibold">
                          <span className="text-slate-700 dark:text-slate-300">{type}</span>
                          <span className="text-slate-400 font-mono">{count} ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-indigo-600 h-full rounded-full" style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                Diversificação sólida do portfólio de TI Raupp.
              </p>
            </div>

            {/* Subcell: Active Alarm Centre / Warnings */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between border border-slate-950">
              <div className="space-y-4">
                <div className="flex justify-between items-start">
                  <div className="p-2 bg-white/10 rounded-xl text-yellow-400">
                    <AlertTriangle className="animate-pulse" size={18} />
                  </div>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Centro de Alertas</span>
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-100">Disponibilidade do Inventário</h4>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Existem {lowStockItems.length} insumos vitais em níveis de estoque crítico ou abaixo do limite de segurança.
                  </p>
                </div>
              </div>
              <button 
                onClick={() => onNavigate('estoque')}
                className="mt-4 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-bold transition-all w-full text-center"
              >
                Ver Estoque & Suprimentos
              </button>
            </div>

          </div>

          {/* Bento Cell: Interactive Quick Tax Reform Overview */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-slate-50 dark:bg-slate-950 rounded-xl flex items-center justify-center border border-slate-100 dark:border-slate-800 shrink-0 shadow-xs">
                <FileText className="text-indigo-600 dark:text-indigo-400" size={26} />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 font-display">Simulação Tributária (IBS/CBS)</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-sm leading-relaxed">
                  Controle de créditos tributários acumulados sobre as Notas Fiscais de Entrada para a reforma tributária nacional.
                </p>
              </div>
            </div>

            <div className="flex gap-4 shrink-0 bg-slate-50/50 dark:bg-slate-950/50 p-4 rounded-xl border border-slate-200 dark:border-slate-800 w-full md:w-auto justify-around">
              <div className="text-center md:text-left px-2">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Créditos de IBS (17.7%)</span>
                <span className="text-base font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-0.5">R$ 591,18</span>
              </div>
              <div className="w-[1px] bg-slate-200 dark:bg-slate-800 self-stretch" />
              <div className="text-center md:text-left px-2">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Créditos de CBS (8.8%)</span>
                <span className="text-base font-bold font-mono text-indigo-600 dark:text-indigo-400 block mt-0.5">R$ 293,92</span>
              </div>
            </div>
          </div>

        </div>

        {/* Column 3: Sideboards of bento box */}
        <div className="space-y-6">
          
          {/* Bento Cell: Critical Supplies / Stock Warnings */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Insumos Abaixo do Mínimo</h3>
            
            <div className="space-y-3 flex-grow">
              {lowStockItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-2.5 rounded-xl border border-red-100 dark:border-red-950 bg-red-50/50 dark:bg-red-950/20 text-xs">
                  <div>
                    <h4 className="font-bold text-slate-800 dark:text-slate-200 leading-tight">{item.name}</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">Mínimo: {item.minQuantity} {item.unit}</p>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-300 rounded-md font-bold text-[10px] animate-pulse">
                      {item.quantity} {item.unit}
                    </span>
                  </div>
                </div>
              ))}
              {lowStockItems.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">Estoque totalmente regulado.</p>
              )}
            </div>
            
            <button
              onClick={() => onNavigate('estoque')}
              className="text-xs text-indigo-600 dark:text-indigo-400 font-bold uppercase hover:underline text-left mt-4 inline-flex items-center gap-1"
            >
              Consultar Todos Itens →
            </button>
          </div>

          {/* Bento Cell: Open Tickets List / Tech SLA */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Chamados Pendentes</h3>
              <span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-bold rounded-full text-[9px]">
                {openTickets.length} ativos
              </span>
            </div>

            <div className="space-y-3">
              {openTickets.map((ticket) => {
                const client = clients.find(c => c.id === ticket.clientId);
                return (
                  <div 
                    key={ticket.id} 
                    onClick={() => onNavigate('chamados')}
                    className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-indigo-200 cursor-pointer transition-all"
                  >
                    <div className="flex justify-between items-start gap-1">
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-100 truncate flex-1 leading-tight">{ticket.title}</h4>
                      <span className={`px-1.5 py-0.2 rounded-md font-bold text-[8px] uppercase tracking-wider shrink-0 ${
                        ticket.status === 'Aberto' 
                          ? 'bg-red-100 text-red-800' 
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {ticket.status}
                      </span>
                    </div>
                    <div className="flex justify-between items-center mt-2 text-[10px] text-slate-400">
                      <span className="font-semibold">{client ? client.nomeFantasia : 'N/A'}</span>
                      <span className="font-mono text-[9px]">{ticket.ticketNumber}</span>
                    </div>
                  </div>
                );
              })}
              {openTickets.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-6">Nenhum chamado de manutenção em aberto.</p>
              )}
            </div>
          </div>

          {/* Bento Cell: Audit timeline snippet */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Linha de Auditoria</h3>
            <div className="space-y-3">
              {auditLogs.slice(0, 3).map((log) => (
                <div key={log.id} className="relative pl-3 border-l-2 border-indigo-500 text-xs py-0.5">
                  <div className="flex justify-between items-baseline">
                    <span className="font-bold text-slate-800 dark:text-slate-200">{log.action}</span>
                    <span className="text-[9px] text-slate-400">{log.timestamp.split(' ')[1]}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{log.details}</p>
                </div>
              ))}
            </div>
            <button
              onClick={() => onNavigate('usuarios')}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline uppercase mt-4 block text-left"
            >
              Auditoria Completa →
            </button>
          </div>

        </div>

      </div>
    </div>
  );
}
