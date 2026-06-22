import React, { useState, useEffect, useRef } from 'react';
import { 
  Building, 
  Cpu, 
  FileText, 
  Wrench, 
  Package, 
  Calculator, 
  Shield, 
  Menu, 
  User, 
  LayoutDashboard, 
  Activity, 
  Settings,
  X,
  CreditCard,
  LogOut,
  AlertTriangle,
  Sun,
  Moon,
  Database
} from 'lucide-react';

// Import modular views
import DashboardView from './components/DashboardView';
import ClientesView from './components/ClientesView';
import EquipamentosView from './components/EquipamentosView';
import ContratosView from './components/ContratosView';
import ChamadosView from './components/ChamadosView';
import EstoqueView from './components/EstoqueView';
import NotasFiscaisView from './components/NotasFiscaisView';
import UsuariosView from './components/UsuariosView';

import { useAuth } from './contexts/AuthContext';
import { LoginView } from './components/LoginView';
import { supabase, isPlaceholder } from './lib/supabase';

// Types & Seed Data
import { Client, Location, Equipment, Contract, Ticket, Supplier, InventoryItem, Invoice, AuditLog, UserProfile } from './types';
import { 
  INITIAL_CLIENTS, 
  INITIAL_LOCATIONS, 
  INITIAL_EQUIPMENT, 
  INITIAL_CONTRACTS, 
  INITIAL_TICKETS, 
  INITIAL_SUPPLIERS, 
  INITIAL_INVENTORY, 
  INITIAL_INVOICES, 
  INITIAL_AUDIT_LOGS, 
  DEFAULT_USER 
} from './data/mockData';

export default function App() {
  const { user, profile, loading, signOut, setSimulatedSession } = useAuth();

  // Supabase Database real-time sync status
  const [supabaseSyncStatus, setSupabaseSyncStatus] = useState<'connected' | 'offline' | 'loading' | 'error'>(
    isPlaceholder ? 'offline' : 'loading'
  );
  const [supabaseApiError, setSupabaseApiError] = useState<string | null>(null);
  const initialLoadDone = useRef<boolean>(false);

  // Navigation
  const [currentView, setCurrentView] = useState<string>(() => {
    return localStorage.getItem('raupp_current_view') || 'dashboard';
  });

  // Dark theme mode state (defaults to dark mode to alleviate eye-strain)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const cached = localStorage.getItem('raupp_dark_mode');
    return cached ? cached === 'true' : true;
  });

  // Sidebar responsive mobile state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core database states with local storage cache persistence
  const [status, setStatus] = useState<'active' | 'paused'>(() => {
    const cached = localStorage.getItem('nexus_status');
    return cached ? (cached as any) : 'active';
  });

  const [clients, setClients] = useState<Client[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_clients');
      return cached ? JSON.parse(cached) : INITIAL_CLIENTS;
    } catch {
      return INITIAL_CLIENTS;
    }
  });

  const [locations, setLocations] = useState<Location[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_locations');
      return cached ? JSON.parse(cached) : INITIAL_LOCATIONS;
    } catch {
      return INITIAL_LOCATIONS;
    }
  });

  const [equipments, setEquipments] = useState<Equipment[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_equipment');
      return cached ? JSON.parse(cached) : INITIAL_EQUIPMENT;
    } catch {
      return INITIAL_EQUIPMENT;
    }
  });

  const [contracts, setContracts] = useState<Contract[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_contracts');
      return cached ? JSON.parse(cached) : INITIAL_CONTRACTS;
    } catch {
      return INITIAL_CONTRACTS;
    }
  });

  const [tickets, setTickets] = useState<Ticket[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_tickets');
      return cached ? JSON.parse(cached) : INITIAL_TICKETS;
    } catch {
      return INITIAL_TICKETS;
    }
  });

  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_suppliers');
      return cached ? JSON.parse(cached) : INITIAL_SUPPLIERS;
    } catch {
      return INITIAL_SUPPLIERS;
    }
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_inventory');
      return cached ? JSON.parse(cached) : INITIAL_INVENTORY;
    } catch {
      return INITIAL_INVENTORY;
    }
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_invoices');
      return cached ? JSON.parse(cached) : INITIAL_INVOICES;
    } catch {
      return INITIAL_INVOICES;
    }
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_audit_logs');
      return cached ? JSON.parse(cached) : INITIAL_AUDIT_LOGS;
    } catch {
      return INITIAL_AUDIT_LOGS;
    }
  });

  const [users, setUsers] = useState<UserProfile[]>(() => {
    try {
      const cached = localStorage.getItem('raupp_users');
      if (cached) return JSON.parse(cached);
    } catch {}
    
    return [
      {
        id: 'sim_admin_123',
        name: 'Samuel Raupp',
        email: 'suporte.raupp@gmail.com',
        role: 'Administrador',
        avatarBg: 'bg-indigo-600'
      },
      {
        id: 'sim_tec_456',
        name: 'Rodrigo Medeiros',
        email: 'tecnico@raupp.com.br',
        role: 'Técnico',
        avatarBg: 'bg-blue-600'
      },
      {
        id: 'sim_com_789',
        name: 'Karina Vendas',
        email: 'comercial@raupp.com.br',
        role: 'Comercial',
        avatarBg: 'bg-amber-600'
      },
      {
        id: 'sim_fin_999',
        name: 'Pedro Contas',
        email: 'financeiro@raupp.com.br',
        role: 'Financeiro',
        avatarBg: 'bg-emerald-600'
      }
    ];
  });

  // Sync users list to localStorage and link to simulated authentication accounts in real-time
  useEffect(() => {
    localStorage.setItem('raupp_users', JSON.stringify(users));

    try {
      const stored = localStorage.getItem('raupp_sim_users');
      let simUsers = stored ? JSON.parse(stored) : [];
      if (!Array.isArray(simUsers) || simUsers.length === 0) {
        simUsers = [
          {
            id: 'sim_admin_123',
            email: 'suporte.raupp@gmail.com',
            password: '123',
            nome_completo: 'Samuel Raupp',
            username: 'samuel_raupp',
            role: 'administrador',
            status: 'ativo'
          },
          {
            id: 'sim_tec_456',
            email: 'tecnico@raupp.com.br',
            password: '123',
            nome_completo: 'Rodrigo Medeiros',
            username: 'rodrigo_m',
            role: 'tecnico',
            status: 'ativo'
          },
          {
            id: 'sim_com_789',
            email: 'comercial@raupp.com.br',
            password: '123',
            nome_completo: 'Karina Vendas',
            username: 'karina_v',
            role: 'comercial',
            status: 'ativo'
          },
          {
            id: 'sim_fin_999',
            email: 'financeiro@raupp.com.br',
            password: '123',
            nome_completo: 'Pedro Contas',
            username: 'pedro_c',
            role: 'financeiro',
            status: 'ativo'
          }
        ];
      }

      let updated = false;
      const cleanUsers = [...simUsers];

      users.forEach(u => {
        const foundIndex = cleanUsers.findIndex(su => su.id === u.id || su.email.toLowerCase().trim() === u.email.toLowerCase().trim());
        const normRole = u.role.toLowerCase() === 'administrador' ? 'administrador' : u.role.toLowerCase() === 'técnico' ? 'tecnico' : u.role.toLowerCase() === 'comercial' ? 'comercial' : 'financeiro';
        
        if (foundIndex === -1) {
          cleanUsers.push({
            id: u.id,
            email: u.email,
            password: '123', // default credentials
            nome_completo: u.name,
            username: u.email.split('@')[0],
            role: normRole,
            status: 'ativo'
          });
          updated = true;
        } else {
          const su = cleanUsers[foundIndex];
          if (su.role !== normRole || su.nome_completo !== u.name || su.email !== u.email) {
            cleanUsers[foundIndex] = {
              ...su,
              email: u.email,
              nome_completo: u.name,
              role: normRole
            };
            updated = true;
          }
        }
      });

      // Handle deletion
      const filteredSimUsers = cleanUsers.filter(su => {
        const keeps = users.some(u => u.id === su.id || u.email.toLowerCase().trim() === su.email.toLowerCase().trim());
        if (!keeps) updated = true;
        return keeps;
      });

      if (updated || filteredSimUsers.length !== simUsers.length) {
        localStorage.setItem('raupp_sim_users', JSON.stringify(filteredSimUsers));
      }
    } catch (e) {
      console.error('Error syncing simulated users', e);
    }
  }, [users]);

  const currentUser = React.useMemo<UserProfile>(() => {
    if (!user) return DEFAULT_USER;
    
    const dbRole = profile?.role || 'comercial';
    let cleanRole: 'Administrador' | 'Técnico' | 'Comercial' | 'Financeiro' = 'Comercial';
    
    // Support lowercase and any role aliases beautifully
    const norm = dbRole.toLowerCase().trim();
    if (norm.includes('admin') || norm === 'gerente' || norm === 'master') cleanRole = 'Administrador';
    else if (norm.includes('tec') || norm === 'tecnico') cleanRole = 'Técnico';
    else if (norm.includes('finan') || norm === 'financeiro') cleanRole = 'Financeiro';
    else if (norm.includes('comercial') || norm === 'atendimento' || norm === 'vendas') cleanRole = 'Comercial';

    const bgMap = {
      'Administrador': 'bg-indigo-600',
      'Técnico': 'bg-blue-600',
      'Comercial': 'bg-amber-600',
      'Financeiro': 'bg-emerald-600'
    };

    return {
      id: user.id,
      name: profile?.nome_completo || user.email?.split('@')[0] || 'Usuário',
      role: cleanRole,
      email: user.email || '',
      avatarBg: bgMap[cleanRole] || 'bg-slate-600'
    };
  }, [user, profile]);

  // Navigations listings (Defined early for usage in route effects)
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'clientes', label: 'Clientes & Locais', icon: Building },
    { id: 'equipamentos', label: 'Equipamentos (Parque)', icon: Cpu },
    { id: 'contratos', label: 'Contratos Locação', icon: CreditCard },
    { id: 'chamados', label: 'Chamados Técnicos', icon: Wrench },
    { id: 'estoque', label: 'Estoque / Almox.', icon: Package },
    { id: 'notas_fiscais', label: 'Entrada Fiscal NFe', icon: Calculator },
    { id: 'usuarios', label: 'Usuários & Segurança', icon: Shield },
  ];

  // Routing synchronization effect
  useEffect(() => {
    if (!loading) {
      if (!user) {
        if (window.location.pathname !== '/login') {
          window.history.replaceState({}, '', '/login');
        }
      } else {
        const targetPath = currentView === 'dashboard' ? '/dashboard' : `/${currentView}`;
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, '', targetPath);
        }
      }
    }
  }, [user, currentView, loading]);

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (!user) return;
      
      const route = path.substring(1);
      if (menuItems.some(item => item.id === route)) {
        setCurrentView(route);
      } else if (path === '/dashboard' || path === '/') {
        setCurrentView('dashboard');
      }
    };
    
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  // Sync data dynamically from real Supabase Postgres instance
  useEffect(() => {
    if (isPlaceholder) {
      setSupabaseSyncStatus('offline');
      return;
    }

    const fetchAllSupabaseData = async () => {
      setSupabaseSyncStatus('loading');
      try {
        // 1. Fetch parceiros
        const { data: parceiros, error: pError } = await supabase
          .from('parceiros')
          .select('*');
        
        if (pError) throw pError;

        if (parceiros && parceiros.length > 0) {
          // Parse clients
          const dbClients = parceiros
            .filter((p: any) => p.categoria === 'Cliente')
            .map((p: any) => ({
              ...p,
              id: p.id_parceiros || p.id,
              razaoSocial: p.nome_principal || p.razaoSocial || '',
              nomeFantasia: p.nome_secundario || p.nomeFantasia || '',
              cnpj: p.doc_principal || p.cnpj || '',
              telefone: p.contato1_fone || p.telefone || '',
              email: p.contato1_email || p.email || '',
              contatoNome: p.contato1_nome || p.contatoNome || '',
              endereco: p.end_logradouro || p.endereco || '',
              cidade: p.end_cidade || p.cidade || '',
              estado: p.end_uf || p.estado || ''
            }));
          if (dbClients.length > 0) setClients(dbClients);

          // Parse suppliers
          const dbSuppliers = parceiros
            .filter((p: any) => p.categoria === 'Fornecedor')
            .map((p: any) => ({
              ...p,
              id: p.id_parceiros || p.id,
              razaoSocial: p.nome_principal || p.razaoSocial || '',
              nomeFantasia: p.nome_secundario || p.nomeFantasia || '',
              cnpj: p.doc_principal || p.cnpj || '',
              telefone: p.contato1_fone || p.telefone || '',
              email: p.contato1_email || p.email || '',
              contatoNome: p.contato1_nome || p.contato || '',
              endereco: p.end_logradouro || p.endereco || '',
              cidade: p.end_cidade || p.cidade || '',
              estado: p.end_uf || p.estado || ''
            }));
          if (dbSuppliers.length > 0) setSuppliers(dbSuppliers);
        }

        // 2. Fetch locations
        const { data: localizacoes, error: locError } = await supabase
          .from('parceiros_localizacao')
          .select('*');
        
        if (locError) {
          console.warn('Locations table may not exist yet or failed:', locError);
        } else if (localizacoes && localizacoes.length > 0) {
          const dbLocs = localizacoes.map((l: any) => ({
            ...l,
            id: l.id_parceiros_localizacao || l.id,
            clientId: l.parceiros_id || l.clientId,
            name: l.nome_site || l.name,
            address: l.end_logradouro || l.address,
            responsavel: l.contato1_nome || l.responsavel,
            telefone: l.contato1_fone || l.telefone
          }));
          setLocations(dbLocs);
        }

        // 3. Fetch equipments
        const { data: eqps, error: eqError } = await supabase
          .from('equipamentos')
          .select('*');
        
        if (eqError) {
          console.warn('Equipments table may not exist yet or failed:', eqError);
        } else if (eqps && eqps.length > 0) {
          const dbEqps = eqps.map((e: any) => ({
            ...e,
            id: e.id_equipamentos || e.id,
            type: e.tipo_equipamento || e.type || 'Impressora',
            brand: e.marca || e.brand || '',
            model: e.modelo || e.model || '',
            serialNumber: e.numero_serie || e.serialNumber || '',
            tag: e.patrimonio || e.tag || '',
            clientId: e.parceiros_id || e.clientId || '',
            locationId: e.parceiros_localizacao_id || e.locationId || ''
          }));
          setEquipments(dbEqps);
        }

        // 4. Fetch contracts
        const { data: contrs, error: cError } = await supabase
          .from('contratos')
          .select('*');
        
        if (cError) {
          console.warn('Contracts table may not exist yet or failed:', cError);
        } else if (contrs && contrs.length > 0) {
          const dbContrs = contrs.map((c: any) => ({
            ...c,
            id: c.id_contratos || c.id,
            clientId: c.parceiros_id || c.clientId,
            startDate: c.data_inicio || c.startDate,
            endDate: c.data_vencimento || c.endDate,
            monthlyValue: c.valor_total || c.monthlyValue,
            contractNumber: c.id || c.contractNumber || `CT-${c.id_contratos?.substring(0, 8)}`
          }));
          setContracts(dbContrs);
        }

        // 5. Fetch logs auditoria
        const { data: logs, error: lError } = await supabase
          .from('logs_auditoria')
          .select('*')
          .order('criado_em', { ascending: false });
        
        if (lError) {
          console.warn('Audit logs table may not exist yet or failed:', lError);
        } else if (logs && logs.length > 0) {
          const dbLogs = logs.map((lg: any) => ({
            ...lg,
            id: lg.id_logs_auditoria || lg.id,
            user: lg.username || lg.user || 'Sistema',
            role: lg.role || 'Usuário',
            action: lg.acao || lg.action,
            timestamp: lg.criado_em?.replace('T', ' ').substring(0, 16) || lg.timestamp,
            module: lg.nome_tabela || lg.module,
            details: (() => {
              let text = '';
              if (lg.dados_novos) {
                if (typeof lg.dados_novos === 'object' && lg.dados_novos !== null) {
                  if ('info' in lg.dados_novos && lg.dados_novos.info) {
                    text = String(lg.dados_novos.info);
                  } else if (Object.keys(lg.dados_novos).length > 0) {
                    text = JSON.stringify(lg.dados_novos);
                  }
                } else if (typeof lg.dados_novos === 'string') {
                  try {
                    const parsed = JSON.parse(lg.dados_novos);
                    if (parsed && typeof parsed === 'object') {
                      if (parsed.info) {
                        text = String(parsed.info);
                      } else if (Object.keys(parsed).length > 0) {
                        text = JSON.stringify(parsed);
                      }
                    } else {
                      text = lg.dados_novos;
                    }
                  } catch {
                    text = lg.dados_novos;
                  }
                } else {
                  text = String(lg.dados_novos);
                }
              }

              // Fallback to lg.details if text is still empty
              if (!text || text === '{}' || text.trim() === '') {
                text = lg.details || '';
              }

              // Final robust cleaning: if empty, null, or literal '{}'
              if (!text || text === '{}' || text === '{"info":"{}"}' || text === '{"info":""}' || text.trim() === '') {
                const actionName = lg.acao || lg.action || 'Atividade';
                const moduleName = lg.nome_tabela || lg.module || 'Sistema';
                const userName = lg.username || lg.user || 'Sistema';
                text = `Conformidade registrada para a ação de "${actionName}" no módulo de ${moduleName} pelo usuário ${userName}.`;
              }

              return text;
            })()
          }));
          setAuditLogs(dbLogs);
        }

        setSupabaseSyncStatus('connected');
        setSupabaseApiError(null);
      } catch (err: any) {
        console.error('Error fetching Supabase database records:', err);
        setSupabaseSyncStatus('error');
        setSupabaseApiError(err?.message || 'Erro de conexão ou tabela ausente.');
      } finally {
        initialLoadDone.current = true;
      }
    };

    fetchAllSupabaseData();
  }, [user]);

  // Auto write effects
  useEffect(() => {
    localStorage.setItem('raupp_current_view', currentView);
  }, [currentView]);

  useEffect(() => {
    localStorage.setItem('nexus_status', status);
  }, [status]);

  useEffect(() => {
    localStorage.setItem('raupp_clients', JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    localStorage.setItem('raupp_suppliers', JSON.stringify(suppliers));
  }, [suppliers]);

  // Combined real-time sync for 'parceiros' (clients + suppliers) in Supabase
  useEffect(() => {
    if (isPlaceholder || !initialLoadDone.current || status !== 'active') return;

    const syncParceiros = async () => {
      try {
        const mappedClients = clients.map(c => ({
          id_parceiros: c.id,
          categoria: 'Cliente',
          tipo_pessoa: c.cnpj?.replace(/\D/g, '').length > 11 ? 'PJ' : 'PF',
          doc_principal: c.cnpj,
          doc_secundario: c.ie || '',
          nome_principal: c.razaoSocial,
          nome_secundario: c.nomeFantasia,
          end_logradouro: c.endereco,
          end_cidade: c.cidade,
          end_uf: c.estado,
          contato1_nome: c.contatoNome,
          contato1_email: c.email,
          contato1_fone: c.telefone,
          observacoes: c.observacoes || '',
          status: 'Ativo'
        }));

        const mappedSuppliers = suppliers.map(s => ({
          id_parceiros: s.id,
          categoria: 'Fornecedor',
          tipo_pessoa: 'PJ',
          doc_principal: s.cnpj,
          doc_secundario: '',
          nome_principal: s.razaoSocial,
          nome_secundario: s.nomeFantasia,
          end_logradouro: s.endereco || '',
          end_cidade: s.cidade || '',
          end_uf: s.estado || '',
          contato1_nome: s.contatoNome,
          contato1_email: s.email,
          contato1_fone: s.telefone,
          observacoes: s.observacoes || '',
          status: 'Ativo'
        }));

        const allMapped = [...mappedClients, ...mappedSuppliers];
        if (allMapped.length === 0) return;

        const { error: upsertError } = await supabase
          .from('parceiros')
          .upsert(allMapped, { onConflict: 'id_parceiros' });

        if (upsertError) {
          console.error('Error syncing parceiros to Supabase:', upsertError);
          return;
        }

        const allIds = allMapped.map(item => item.id_parceiros);
        const { data: currentRows, error: selectError } = await supabase
          .from('parceiros')
          .select('id_parceiros');

        if (!selectError && currentRows) {
          const idsToDelete = currentRows
            .map((r: any) => r.id_parceiros)
            .filter((id: string) => !allIds.includes(id));

          if (idsToDelete.length > 0) {
            await supabase
              .from('parceiros')
              .delete()
              .in('id_parceiros', idsToDelete);
          }
        }
      } catch (err) {
        console.warn('Sync error for parceiros:', err);
      }
    };

    syncParceiros();
  }, [clients, suppliers]);

  useEffect(() => {
    localStorage.setItem('raupp_locations', JSON.stringify(locations));

    if (isPlaceholder || !initialLoadDone.current || status !== 'active') return;

    const syncLocations = async () => {
      try {
        const mapped = locations.map(l => ({
          id_parceiros_localizacao: l.id,
          parceiros_id: l.clientId,
          nome_site: l.name,
          end_logradouro: l.address,
          contato1_nome: l.responsavel,
          contato1_fone: l.telefone,
          observacoes: l.observacoes || '',
          status: 'Ativo'
        }));

        if (mapped.length === 0) return;

        const { error: upsertError } = await supabase
          .from('parceiros_localizacao')
          .upsert(mapped, { onConflict: 'id_parceiros_localizacao' });

        if (upsertError) {
          console.error('Error syncing locations to Supabase:', upsertError);
          return;
        }

        const allIds = mapped.map(item => item.id_parceiros_localizacao);
        const { data: currentRows, error: selectError } = await supabase
          .from('parceiros_localizacao')
          .select('id_parceiros_localizacao');

        if (!selectError && currentRows) {
          const idsToDelete = currentRows
            .map((r: any) => r.id_parceiros_localizacao)
            .filter((id: string) => !allIds.includes(id));

          if (idsToDelete.length > 0) {
            await supabase
              .from('parceiros_localizacao')
              .delete()
              .in('id_parceiros_localizacao', idsToDelete);
          }
        }
      } catch (err) {
        console.warn('Sync error for locations:', err);
      }
    };

    syncLocations();
  }, [locations]);

  useEffect(() => {
    localStorage.setItem('raupp_equipment', JSON.stringify(equipments));

    if (isPlaceholder || !initialLoadDone.current || status !== 'active') return;

    const syncEquipments = async () => {
      try {
        const mapped = equipments.map(e => ({
          id_equipamentos: e.id,
          patrimonio: e.tag,
          tipo_equipamento: e.type,
          marca: e.brand,
          modelo: e.model,
          numero_serie: e.serialNumber,
          status: e.status || 'Disponível',
          parceiros_localizacao_id: e.locationId || null,
          parceiros_id: e.clientId || null,
          contador_inicial: e.contadorInicial || 0,
          observacoes: e.observacoes || ''
        }));

        if (mapped.length === 0) return;

        const { error: upsertError } = await supabase
          .from('equipamentos')
          .upsert(mapped, { onConflict: 'id_equipamentos' });

        if (upsertError) {
          console.error('Error syncing equipments to Supabase:', upsertError);
          return;
        }

        const allIds = mapped.map(item => item.id_equipamentos);
        const { data: currentRows, error: selectError } = await supabase
          .from('equipamentos')
          .select('id_equipamentos');

        if (!selectError && currentRows) {
          const idsToDelete = currentRows
            .map((r: any) => r.id_equipamentos)
            .filter((id: string) => !allIds.includes(id));

          if (idsToDelete.length > 0) {
            await supabase
              .from('equipamentos')
              .delete()
              .in('id_equipamentos', idsToDelete);
          }
        }
      } catch (err) {
        console.warn('Sync error for equipments:', err);
      }
    };

    syncEquipments();
  }, [equipments]);

  useEffect(() => {
    localStorage.setItem('raupp_contracts', JSON.stringify(contracts));

    if (isPlaceholder || !initialLoadDone.current || status !== 'active') return;

    const syncContracts = async () => {
      try {
        const mapped = contracts.map(c => ({
          id_contratos: c.id,
          parceiros_id: c.clientId,
          data_inicio: c.startDate,
          data_vencimento: c.endDate,
          valor_total: c.monthlyValue,
          status: c.status || 'Ativo'
        }));

        if (mapped.length === 0) return;

        const { error: upsertError } = await supabase
          .from('contratos')
          .upsert(mapped, { onConflict: 'id_contratos' });

        if (upsertError) {
          console.error('Error syncing contracts to Supabase:', upsertError);
          return;
        }

        const allIds = mapped.map(item => item.id_contratos);
        const { data: currentRows, error: selectError } = await supabase
          .from('contratos')
          .select('id_contratos');

        if (!selectError && currentRows) {
          const idsToDelete = currentRows
            .map((r: any) => r.id_contratos)
            .filter((id: string) => !allIds.includes(id));

          if (idsToDelete.length > 0) {
            await supabase
              .from('contratos')
              .delete()
              .in('id_contratos', idsToDelete);
          }
        }
      } catch (err) {
        console.warn('Sync error for contracts:', err);
      }
    };

    syncContracts();
  }, [contracts]);

  useEffect(() => {
    localStorage.setItem('raupp_tickets', JSON.stringify(tickets));
  }, [tickets]);

  useEffect(() => {
    localStorage.setItem('raupp_inventory', JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem('raupp_invoices', JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem('raupp_audit_logs', JSON.stringify(auditLogs));

    if (isPlaceholder || !initialLoadDone.current || status !== 'active') return;

    const syncAuditLogs = async () => {
      try {
        const mapped = auditLogs.map(l => {
          let cleanDetails = l.details || '';
          if (!cleanDetails || cleanDetails === '{}' || cleanDetails.trim() === '') {
            cleanDetails = `Atividade de "${l.action}" realizada no módulo de ${l.module} pelo usuário ${l.user}.`;
          }
          return {
            id_logs_auditoria: l.id,
            username: l.user,
            role: l.role,
            acao: l.action,
            nome_tabela: l.module,
            criado_em: l.timestamp ? new Date(l.timestamp).toISOString() : new Date().toISOString(),
            dados_novos: { info: cleanDetails }
          };
        });

        if (mapped.length === 0) return;

        await supabase
          .from('logs_auditoria')
          .upsert(mapped, { onConflict: 'id_logs_auditoria' });
      } catch (err) {
        console.warn('Sync error for audit logs:', err);
      }
    };

    syncAuditLogs();
  }, [auditLogs]);

  // Sync dark class list on document root for Tailwind CSS dark modifiers
  useEffect(() => {
    localStorage.setItem('raupp_dark_mode', String(darkMode));
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Append new action line to immutability audit logs
  const handleAddAuditLog = (text: string, moduleType: string) => {
    const newLog: AuditLog = {
      id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      user: currentUser.name,
      role: currentUser.role,
      action: text,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      module: moduleType,
      details: `Executado e persistido via console sob o perfil ${currentUser.role}.`
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleRoleChangeSimulate = (newRole: 'Administrador' | 'Técnico' | 'Comercial' | 'Financeiro') => {
    setSimulatedSession(currentUser.id, currentUser.name, currentUser.email, newRole);
    handleAddAuditLog(`Sessão: Perfil alterado para "${newRole}" para testes de auditoria de conformidade.`, 'Segurança');
  };

  const handleSwitchSession = (userObj: UserProfile) => {
    setSimulatedSession(userObj.id, userObj.name, userObj.email, userObj.role);
    setCurrentView('usuarios');
    handleAddAuditLog(`Sessão: Efetuado login alternativo de "${userObj.name}" (Perfil: ${userObj.role}).`, 'Segurança');
  };

  // Checking permissions
  const isAllowed = (actions: 'view' | 'write', targetModule: string) => {
    if (currentUser.role === 'Administrador') return true;

    if (currentUser.role === 'Técnico') {
      return targetModule === 'dashboard' || targetModule === 'equipamentos' || targetModule === 'chamados' || targetModule === 'estoque';
    }

    if (currentUser.role === 'Comercial') {
      return targetModule === 'dashboard' || targetModule === 'clientes' || targetModule === 'contratos';
    }

    if (currentUser.role === 'Financeiro') {
      return targetModule === 'dashboard' || targetModule === 'contratos' || targetModule === 'notas_fiscais' || targetModule === 'estoque';
    }

    return false;
  };

  if (loading) {
    return (
      <div className={`min-h-screen w-full flex flex-col items-center justify-center ${darkMode ? 'bg-[#030712] text-white' : 'bg-slate-50 text-slate-900'} transition-colors duration-200`}>
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4" />
        <span className="text-xs font-bold font-sans tracking-wide">Iniciando ERP Raupp Tecnologia...</span>
      </div>
    );
  }

  if (!user) {
    return <LoginView darkMode={darkMode} setDarkMode={setDarkMode} />;
  }

  return (
    <div className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 min-h-screen flex flex-col md:flex-row antialiased font-sans">
      
      {/* Sidebar navigation drawer */}
      <aside className="w-full md:w-64 bg-slate-900 text-white shrink-0 flex flex-col border-r border-slate-950 z-30">
        {/* Brand logo bar */}
        <div className="p-6 border-b border-white/5 flex justify-between items-center bg-slate-950">
          <div>
            <span className="text-[10px] uppercase font-black text-indigo-400 tracking-widest block leading-none">ERP Corporativo</span>
            <h1 className="text-lg font-black font-display text-white tracking-tight mt-1">Raupp Tecnologia</h1>
          </div>
          
          <div className="flex items-center gap-1">
            {/* Theme Toggle Button */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-1.5 hover:bg-white/10 rounded-xl text-slate-300 hover:text-white transition-all cursor-pointer flex items-center justify-center mr-1"
              title={darkMode ? "Mudar para modo claro" : "Mudar para modo escuro"}
              id="theme-toggler"
            >
              {darkMode ? <Sun size={16} className="text-amber-400" /> : <Moon size={16} className="text-slate-300" />}
            </button>

            <button 
              className="md:hidden p-1.5 hover:bg-white/10 rounded"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <Menu size={20} />
            </button>
          </div>
        </div>

        {/* User simple active profile widget representation with logout button */}
        <div className="p-4 border-b border-white/5 bg-slate-900/50 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className={`w-8 h-8 rounded-lg ${currentUser.avatarBg} text-white font-black text-xs flex items-center justify-center shrink-0`}>
              {currentUser.name.charAt(0)}
            </div>
            <div className="overflow-hidden leading-tight">
              <h5 className="font-bold text-xs text-slate-100 truncate">{currentUser.name}</h5>
              <span className="text-[9px] text-slate-400 select-none uppercase tracking-widest font-bold block mt-0.5">{currentUser.role}</span>
            </div>
          </div>

          <button
            onClick={() => signOut()}
            className="p-1.5 hover:bg-white/10 rounded-xl text-slate-400 hover:text-rose-400 transition-all cursor-pointer flex items-center justify-center"
            title="Sair do sistema"
          >
            <LogOut size={16} />
          </button>
        </div>

        {/* Supabase Status Banner */}
        <div className="px-5 py-2.5 border-b border-white/5 bg-slate-950/40 text-[10px] flex items-center justify-between gap-1 select-none">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Database size={12} className={supabaseSyncStatus === 'connected' ? "text-emerald-400 animate-pulse shrink-0" : "text-amber-400 shrink-0"} />
            <span className="truncate">Banco: <strong className="text-slate-100">{isPlaceholder ? "Simulado" : "Supabase Real"}</strong></span>
          </div>
          {supabaseSyncStatus === 'connected' && (
            <span className="bg-emerald-500/10 text-emerald-400 px-1.5 py-0.5 rounded-sm font-bold uppercase tracking-wider text-[8px] whitespace-nowrap">ONLINE</span>
          )}
          {supabaseSyncStatus === 'offline' && (
            <span className="bg-amber-500/10 text-amber-400 px-1.5 py-0.5 rounded-sm font-bold uppercase tracking-wider text-[8px] whitespace-nowrap" title="Usando armazenamento local">LOCAL</span>
          )}
          {supabaseSyncStatus === 'loading' && (
            <span className="bg-blue-500/10 text-blue-400 px-1.5 py-0.5 rounded-sm font-bold uppercase tracking-wider text-[8px] animate-pulse whitespace-nowrap">SINKING</span>
          )}
          {supabaseSyncStatus === 'error' && (
            <span className="bg-rose-500/10 text-rose-400 px-1.5 py-0.5 rounded-sm font-bold uppercase tracking-wider text-[8px] whitespace-nowrap" title={supabaseApiError || ""}>ERRO</span>
          )}
        </div>

        {/* Navigation list nodes */}
        <nav className={`flex-1 p-3 space-y-1 ${mobileMenuOpen ? 'block' : 'hidden md:block'} bg-slate-900/40`}>
          {menuItems.map(item => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            const hasPermission = isAllowed('view', item.id);

            return (
              <button
                key={item.id}
                disabled={!hasPermission}
                onClick={() => {
                  setCurrentView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition-all text-left ${
                  !hasPermission 
                    ? 'opacity-30 cursor-not-allowed text-slate-500' 
                    : isActive
                      ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={16} className={isActive ? 'text-white' : 'text-slate-400'} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sync toggle status and quick utilities at footer */}
        <div className="p-4 border-t border-white/5 space-y-3 bg-slate-950 text-xs text-slate-400 hidden md:block">
          <div className="flex justify-between items-center">
            <span className="text-[10px] uppercase font-bold tracking-wider">Sync SGBD</span>
            <button 
              onClick={() => {
                setStatus(status === 'active' ? 'paused' : 'active');
                handleAddAuditLog(`Alterou sincronização do SGBD para ${status === 'active' ? 'Modo Pausa' : 'Online'}`, 'Segurança');
              }}
              className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                status === 'active' ? 'bg-emerald-950 text-emerald-400' : 'bg-amber-950 text-amber-400'
              }`}
            >
              • {status === 'active' ? 'Online' : 'Pausa'}
            </button>
          </div>
          <p className="text-[9px] leading-relaxed opacity-60 text-slate-400">
            Sincronizado estável com PostgreSQL central.
          </p>
        </div>
      </aside>

      {/* Main operational panel workspace viewport */}
      <main className="flex-1 overflow-y-auto w-full min-w-0">
        <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6 w-full">
          
          {/* Permission restriction barrier shield overlay */}
          {!isAllowed('view', currentView) ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4 max-w-xl mx-auto mt-20 shadow-2xl">
              <div className="p-4 bg-rose-50 text-rose-600 rounded-2xl">
                <Shield size={32} />
              </div>
              <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">Acesso Restrito / Permissão Negada</h3>
              <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                O seu perfil técnico ativo de <span className="font-bold text-slate-800 dark:text-slate-300">"{currentUser.role}"</span> não possui autoridade para consultar as faturas fiscais ou cadastros do módulo selecionado.
              </p>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 w-full text-center">
                <p className="text-[10px] text-slate-400 italic">Contate um administrador para alterar o seu perfil de acesso.</p>
              </div>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-150">
              {/* Conditional Views Router */}
              {currentView === 'dashboard' && (
                <DashboardView
                  clients={clients}
                  equipments={equipments}
                  contracts={contracts}
                  tickets={tickets}
                  inventory={inventory}
                  auditLogs={auditLogs}
                  onNavigate={setCurrentView}
                  status={status}
                />
              )}

              {currentView === 'clientes' && (
                <ClientesView
                  clients={clients}
                  setClients={setClients}
                  locations={locations}
                  setLocations={setLocations}
                  equipments={equipments}
                  onAddActivityLog={handleAddAuditLog}
                />
              )}

              {currentView === 'equipamentos' && (
                <EquipamentosView
                  equipments={equipments}
                  setEquipments={setEquipments}
                  clients={clients}
                  locations={locations}
                  onAddActivityLog={handleAddAuditLog}
                />
              )}

              {currentView === 'contratos' && (
                <ContratosView
                  contracts={contracts}
                  setContracts={setContracts}
                  clients={clients}
                  onAddActivityLog={handleAddAuditLog}
                />
              )}

              {currentView === 'chamados' && (
                <ChamadosView
                  tickets={tickets}
                  setTickets={setTickets}
                  clients={clients}
                  equipments={equipments}
                  inventory={inventory}
                  setInventory={setInventory}
                  onAddActivityLog={handleAddAuditLog}
                  currentUserRole={currentUser.role}
                />
              )}

              {currentView === 'estoque' && (
                <EstoqueView
                  inventory={inventory}
                  setInventory={setInventory}
                  suppliers={suppliers}
                  setSuppliers={setSuppliers}
                  onAddActivityLog={handleAddAuditLog}
                />
              )}

              {currentView === 'notas_fiscais' && (
                <NotasFiscaisView
                  invoices={invoices}
                  setInvoices={setInvoices}
                  suppliers={suppliers}
                  inventory={inventory}
                  setInventory={setInventory}
                  onAddActivityLog={handleAddAuditLog}
                />
              )}

              {currentView === 'usuarios' && (
                <UsuariosView
                  currentUser={currentUser}
                  setCurrentUser={handleSwitchSession}
                  users={users}
                  setUsers={setUsers}
                  onChangeUserRole={handleRoleChangeSimulate}
                  auditLogs={auditLogs}
                  onAddActivityLog={handleAddAuditLog}
                />
              )}
            </div>
          )}
        </div>
      </main>

    </div>
  );
}
