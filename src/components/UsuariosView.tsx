import React, { useState } from 'react';
import { 
  User, 
  Shield, 
  Key, 
  FileText, 
  CheckCircle2, 
  RefreshCw, 
  AlertTriangle, 
  UserCheck, 
  Plus, 
  Trash2, 
  UserPlus, 
  Mail, 
  Tag
} from 'lucide-react';
import { AuditLog, UserProfile } from '../types';

interface UsuariosViewProps {
  currentUser: UserProfile;
  setCurrentUser: (user: UserProfile) => void;
  users: UserProfile[];
  setUsers: (users: UserProfile[]) => void;
  onChangeUserRole: (role: 'Administrador' | 'Técnico' | 'Comercial' | 'Financeiro') => void;
  auditLogs: AuditLog[];
  onAddActivityLog: (text: string, moduleType: string) => void;
}

export default function UsuariosView({
  currentUser,
  setCurrentUser,
  users,
  setUsers,
  onChangeUserRole,
  auditLogs,
  onAddActivityLog
}: UsuariosViewProps) {
  
  // Registration Form States
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<'Administrador' | 'Técnico' | 'Comercial' | 'Financeiro'>('Técnico');
  const [newAvatarBg, setNewAvatarBg] = useState('bg-blue-600');

  // Search Filter for Users and Logs
  const [userSearchText, setUserSearchText] = useState('');
  const [logSearchText, setLogSearchText] = useState('');

  // Available simulation roles metadata
  const ROLES_INFO = [
    {
      role: 'Administrador' as const,
      color: 'bg-indigo-600',
      desc: 'Acesso total e irrestrito a todos os módulos operacionais, técnicos, comerciais e fiscais do ERP.',
      badge: 'bg-indigo-100 text-indigo-800'
    },
    {
      role: 'Técnico' as const,
      color: 'bg-blue-600',
      desc: 'Módulo de chamados técnicos, cadastro de ativos de TI e log de visitas. Restrito de Contratos de Faturamento e Notas Fiscais.',
      badge: 'bg-blue-100 text-blue-800'
    },
    {
      role: 'Comercial' as const,
      color: 'bg-amber-600',
      desc: 'Cadastro de Clientes, Localizações e Contratos de locação. Restrito de configurações técnicas avançadas e faturamento contábil.',
      badge: 'bg-amber-100 text-amber-800'
    },
    {
      role: 'Financeiro' as const,
      color: 'bg-emerald-600',
      desc: 'Entrada de Notas Fiscais, consulta de créditos acumulados IBS/CBS e análise de faturamento recorrente ativo.',
      badge: 'bg-emerald-100 text-emerald-800'
    }
  ];

  // Pre-configured colors for avatar selector
  const AVATAR_COLORS = [
    { class: 'bg-indigo-600', label: 'Índigo' },
    { class: 'bg-blue-600', label: 'Azul' },
    { class: 'bg-cyan-600', label: 'Ciano' },
    { class: 'bg-emerald-600', label: 'Esmeralda' },
    { class: 'bg-amber-600', label: 'Âmbar' },
    { class: 'bg-rose-600', label: 'Rosa' },
    { class: 'bg-purple-600', label: 'Roxo' },
    { class: 'bg-slate-700', label: 'Grafite' }
  ];

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      alert('Por favor, preencha o Nome e o E-mail.');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(newUserEmail)) {
      alert('Insira um formato de e-mail corporativo válido (ex: nome@raupp.com.br).');
      return;
    }

    const nextId = 'u_' + Date.now();
    const newUserRecord: UserProfile = {
      id: nextId,
      name: newUserName.trim(),
      email: newUserEmail.trim().toLowerCase(),
      role: newUserRole,
      avatarBg: newAvatarBg
    };

    setUsers([...users, newUserRecord]);
    onAddActivityLog(`Compliance: Criado novo usuário "${newUserRecord.name}" com o perfil de "${newUserRecord.role}".`, 'Segurança');

    // Reset fields
    setNewUserName('');
    setNewUserEmail('');
    setNewUserRole('Técnico');
    alert(`Usuário "${newUserRecord.name}" cadastrado com sucesso!`);
  };

  const handleSwitchSession = (user: UserProfile) => {
    setCurrentUser(user);
    onAddActivityLog(`Sessão: Efetuado login do usuário "${user.name}" (Perfil: ${user.role}).`, 'Segurança');
  };

  const handleDeleteUser = (id: string, name: string) => {
    if (currentUser.id === id) {
      alert('Operação Negada: Você não pode excluir o seu próprio usuário ativo em sessão.');
      return;
    }
    if (confirm(`Tem certeza de que deseja banir o usuário "${name}" do banco de credenciais corporativas?`)) {
      setUsers(users.filter(u => u.id !== id));
      onAddActivityLog(`Compliance: Usuário "${name}" revogado do sistema de segurança.`, 'Segurança');
    }
  };

  // Filtragem de Usuários e Eventos de logs
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(userSearchText.toLowerCase()) || 
    u.email.toLowerCase().includes(userSearchText.toLowerCase()) ||
    u.role.toLowerCase().includes(userSearchText.toLowerCase())
  );

  const filteredLogs = auditLogs.filter(log => 
    log.action.toLowerCase().includes(logSearchText.toLowerCase()) || 
    log.user.toLowerCase().includes(logSearchText.toLowerCase()) ||
    log.module.toLowerCase().includes(logSearchText.toLowerCase()) ||
    log.details.toLowerCase().includes(logSearchText.toLowerCase())
  );

  return (
    <div className="space-y-6">

      {/* Hero control header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl">
        <div>
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Shield className="text-indigo-600 animate-pulse" size={22} />
            Módulo de Controle de Acesso, Perfis & Segurança (Compliance)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Cadastre novos colaboradores (incluindo Administradores e Técnicos), simule credenciais em tempo real e consulte logs imutáveis.
          </p>
        </div>
      </div>

      {/* Main operational layouts structure */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Active Session & Form to Register User */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* Active Session Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="border-b pb-3">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Sessão Operacional Ativa</h3>
              
              <div className="flex items-center gap-3 mt-3">
                <div className={`w-12 h-12 rounded-xl text-white font-black font-display text-base flex items-center justify-center ${currentUser.avatarBg}`}>
                  {currentUser.name ? currentUser.name.charAt(0) : '?'}
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">{currentUser.name}</h4>
                  <p className="font-mono text-[10px] text-slate-500 truncate">{currentUser.email}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[8px] font-extrabold uppercase ${
                    currentUser.role === 'Administrador' ? 'bg-indigo-100 text-indigo-800' :
                    currentUser.role === 'Técnico' ? 'bg-blue-100 text-blue-800' :
                    currentUser.role === 'Comercial' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                  }`}>
                    Perfil: {currentUser.role}
                  </span>
                </div>
              </div>
            </div>

            {/* Change Profile Role in real time */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Atalho: Simular Papel do Usuário Atual</h4>
              <div className="grid grid-cols-2 gap-1.5">
                {ROLES_INFO.map(r => {
                  const isSelected = currentUser.role === r.role;
                  return (
                    <button
                      key={r.role}
                      type="button"
                      onClick={() => onChangeUserRole(r.role)}
                      className={`py-1.5 px-2 border rounded-xl text-[10px] font-bold text-left transition-all cursor-pointer ${
                        isSelected 
                          ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 dark:bg-slate-800 dark:text-indigo-200' 
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <span className="block truncate">{r.role}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Create User Form Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus size={15} className="text-indigo-600" />
                Cadastrar Novo Usuário (Equipe)
              </h3>
              <p className="text-[10px] text-slate-400 mt-1">Crie credenciais para novos funcionários acessarem o ERP Raupp.</p>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-3.5 text-xs">
              
              {/* Full Name Input */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Nome do colaborador (ex: Pedro Alves)"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full border rounded-xl p-2.5 outline-none bg-slate-50 focus:bg-white transition-colors"
                />
              </div>

              {/* Email Input */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">E-mail Corporativo</label>
                <div className="relative">
                  <span className="absolute left-3 top-3 text-slate-400">
                    <Mail size={13} />
                  </span>
                  <input
                    type="email"
                    required
                    placeholder="exemplo@raupp.com.br"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="w-full border rounded-xl pl-8 pr-3 p-2.5 outline-none bg-slate-50 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {/* Functional Role Select */}
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Perfil / Permissões</label>
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as any)}
                  className="w-full border rounded-xl p-2.5 outline-none bg-slate-50"
                >
                  <option value="Administrador">Administrador (Acesso Irrestrito)</option>
                  <option value="Técnico">Técnico (Assistência e Estoque)</option>
                  <option value="Comercial">Comercial (Parque e Contratos)</option>
                  <option value="Financeiro">Financeiro (Faturas e Contratos)</option>
                </select>
              </div>

              {/* Avatar Color selector */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Tema de Cor Visual</label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_COLORS.map(c => {
                    const isSelected = newAvatarBg === c.class;
                    return (
                      <button
                        key={c.class}
                        type="button"
                        onClick={() => setNewAvatarBg(c.class)}
                        className={`w-6 h-6 rounded-full ${c.class} transition-all relative ${
                          isSelected ? 'ring-2 ring-indigo-500 ring-offset-2' : 'hover:scale-110'
                        }`}
                        title={c.label}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-colors mt-2"
              >
                <Plus size={14} />
                <span>Salvar Colaborador</span>
              </button>

            </form>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 text-amber-800 p-4 rounded-xl text-[11px] leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <AlertTriangle className="text-amber-600" size={13} />
              <span>Simulação de Permissões ativas</span>
            </div>
            <p>
              Ao criar um perfil <strong>Técnico</strong>, por exemplo, o usuário de sessão correspondente perderá acesso aos módulos de Notas Fiscais e Cobranças Operacionais para fins de compliance.
            </p>
          </div>

        </div>

        {/* Right Columns (Center and Right tabs & tables) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Registered Users Section */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Base de Usuários do Workspace ({users.length})</h3>
                <p className="text-[10px] text-slate-500">Examine ou altere logins e logins fictícios para experimentar o sistema.</p>
              </div>

              <input
                type="text"
                placeholder="Pesquisar usuários..."
                value={userSearchText}
                onChange={(e) => setUserSearchText(e.target.value)}
                className="text-xs px-3 py-1.5 border rounded-xl outline-none bg-slate-50 w-full sm:w-48"
              />
            </div>

            {/* Users grid list */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[310px] overflow-y-auto pr-1">
              {filteredUsers.map(user => {
                const isActive = currentUser.id === user.id;
                const matchedRoleMeta = ROLES_INFO.find(r => r.role === user.role);

                return (
                  <div 
                    key={user.id}
                    className={`p-3.5 border rounded-2xl flex items-center justify-between gap-3 text-xs ${
                      isActive 
                        ? 'border-indigo-600 bg-indigo-50/30' 
                        : 'border-slate-200 bg-slate-50/30 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-9 h-9 rounded-lg font-black text-white flex items-center justify-center shrink-0 ${user.avatarBg}`}>
                        {user.name.charAt(0)}
                      </div>
                      <div className="min-w-0 leading-tight">
                        <h4 className="font-bold text-slate-850 dark:text-slate-100 truncate">{user.name}</h4>
                        <p className="text-[10px] text-slate-400 font-mono truncate">{user.email}</p>
                        <span className={`inline-block mt-1 px-1.5 py-0.2 rounded text-[8px] font-bold ${
                          user.role === 'Administrador' ? 'bg-indigo-100 text-indigo-800' :
                          user.role === 'Técnico' ? 'bg-blue-100 text-blue-800' :
                          user.role === 'Comercial' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {user.role}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isActive ? (
                        <span className="px-2 py-0.5 bg-indigo-600 text-white rounded text-[9px] font-bold uppercase tracking-wider animate-pulse whitespace-nowrap">
                          Ativo
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSwitchSession(user)}
                          className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 hover:text-indigo-600 border rounded-lg text-[10px] font-bold whitespace-nowrap cursor-pointer transition-colors"
                          title="Alternar login principal"
                        >
                          Logar
                        </button>
                      )}

                      {!isActive && (
                        <button
                          onClick={() => handleDeleteUser(user.id, user.name)}
                          className="p-1 px-1.5 text-rose-500 hover:bg-rose-50 border rounded-lg hover:border-rose-200 cursor-pointer"
                          title="Excluir Usuário"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {filteredUsers.length === 0 && (
                <p className="col-span-2 text-center py-8 text-xs text-slate-400 font-medium">Nenhum funcionário localizado.</p>
              )}
            </div>
          </div>

          {/* Security & Audit Logs Section */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Trilha de Compliance e Auditoria de Segurança</h3>
                <p className="text-xs text-slate-500 mt-0.5">Logs inalteráveis em cache registrando modificações e transações operacionais.</p>
              </div>

              <input
                type="text"
                placeholder="Filtrar auditoria..."
                value={logSearchText}
                onChange={(e) => setLogSearchText(e.target.value)}
                className="text-xs px-3 py-1.5 border rounded-xl outline-none bg-slate-50 w-full sm:w-48"
              />
            </div>

            <div className="overflow-x-auto border rounded-2xl overflow-hidden shadow-3xs max-h-[300px] overflow-y-auto">
              <table className="w-full text-left text-xs bg-slate-50/20">
                <thead className="sticky top-0 bg-slate-100 border-b pb-2 text-slate-400 font-bold uppercase tracking-wider text-[9px] z-10 shadow-3xs">
                  <tr>
                    <th className="p-2.5">Horário</th>
                    <th className="p-2.5">Usuário / Perfil</th>
                    <th className="p-2.5">Ação Efetuada</th>
                    <th className="p-2.5">Histórico do Registro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredLogs.map(log => (
                    <tr key={log.id} className="hover:bg-white">
                      <td className="p-2.5 font-mono text-[10px] text-slate-400 whitespace-nowrap">{log.timestamp}</td>
                      <td className="p-2.5 whitespace-nowrap">
                        <p className="font-bold text-slate-800 dark:text-slate-200">{log.user}</p>
                        <span className="text-[8px] text-indigo-600 font-bold uppercase">{log.role}</span>
                      </td>
                      <td className="p-2.5">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-slate-700 dark:text-slate-300">{log.action}</span>
                          <span className="text-[8px] font-bold text-slate-500 uppercase bg-slate-100 dark:bg-slate-800 px-1 py-0.2 rounded w-max">
                            {log.module}
                          </span>
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-500 text-[10px] leading-relaxed select-all max-w-xs truncate" title={log.details}>
                        {log.details}
                      </td>
                    </tr>
                  ))}
                  {filteredLogs.length === 0 && (
                    <tr>
                      <td colSpan={4} className="text-center py-10 text-xs text-slate-400 font-medium">Nenhum evento localizado.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
