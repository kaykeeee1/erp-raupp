import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase, isPlaceholder } from '../lib/supabase';

export interface SupabaseProfile {
  id_profiles: string;
  usuario_id: string;
  username: string;
  nome_completo: string;
  role: string;
  status: string;
  created_at?: string;
  updated_at?: string;
}

interface AuthContextType {
  user: User | null;
  profile: SupabaseProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, nomeCompleto: string, username: string, role: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<{ error: Error | null }>;
  refreshProfile: () => Promise<void>;
  setSimulatedSession: (id: string, name: string, email: string, role: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Default mock database for standard play-along
const INITIAL_SIM_USERS = [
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

export const mapRoleToDB = (clientRole: string): string => {
  const r = clientRole.toLowerCase().trim();
  if (r === 'administrador' || r === 'master' || r.includes('admin')) return 'master';
  if (r === 'tecnico' || r === 'técnico' || r.includes('tec')) return 'tecnico';
  if (r === 'comercial' || r === 'atendimento' || r.includes('com')) return 'atendimento';
  if (r === 'financeiro' || r.includes('fin')) return 'financeiro';
  return 'atendimento';
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<SupabaseProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Initialize sim users in localStorage if empty
  useEffect(() => {
    if (isPlaceholder) {
      const existing = localStorage.getItem('raupp_sim_users');
      if (!existing) {
        localStorage.setItem('raupp_sim_users', JSON.stringify(INITIAL_SIM_USERS));
      }
    }
  }, []);

  const fetchProfile = async (userId: string, userEmail?: string) => {
    if (isPlaceholder) {
      // Find in localStorage sim users
      try {
        const stored = localStorage.getItem('raupp_sim_users');
        const users = stored ? JSON.parse(stored) : INITIAL_SIM_USERS;
        const found = users.find((u: any) => u.id === userId);
        if (found) {
          setProfile({
            id_profiles: 'prof_' + found.id,
            usuario_id: found.id,
            username: found.username,
            nome_completo: found.nome_completo,
            role: found.role,
            status: found.status
          });
          return;
        }
      } catch (e) {
        console.error('Error fetching simulated profiles', e);
      }
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('usuario_id', userId)
        .single();

      if (error) {
        console.warn('Error fetching profile from Supabase profiles, utilizing fallback profile:', error);
        
        // Check metadata or generate fallback profile
        const emailPrefix = userEmail ? userEmail.split('@')[0] : 'usuario';
        const fallback: SupabaseProfile = {
          id_profiles: 'fallback_' + userId,
          usuario_id: userId,
          username: emailPrefix,
          nome_completo: emailPrefix.charAt(0).toUpperCase() + emailPrefix.slice(1).replace('.', ' '),
          role: 'administrador', // fallback role on failure
          status: 'ativo'
        };
        setProfile(fallback);
      } else if (data) {
        setProfile(data as SupabaseProfile);
      }
    } catch (err) {
      console.error('Fatal profile fetch error:', err);
    }
  };

  useEffect(() => {
    const checkSession = async () => {
      try {
        if (isPlaceholder) {
          const activeSimUserRaw = localStorage.getItem('raupp_active_sim_user');
          if (activeSimUserRaw) {
            const activeSimUser = JSON.parse(activeSimUserRaw);
            setUser({
              id: activeSimUser.id,
              email: activeSimUser.email,
              aud: 'authenticated',
              role: 'authenticated',
              created_at: new Date().toISOString(),
              app_metadata: {},
              user_metadata: {}
            } as User);
            setProfile({
              id_profiles: 'prof_' + activeSimUser.id,
              usuario_id: activeSimUser.id,
              username: activeSimUser.username,
              nome_completo: activeSimUser.nome_completo,
              role: activeSimUser.role,
              status: activeSimUser.status
            });
          } else {
            setUser(null);
            setProfile(null);
          }
          setLoading(false);
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          setUser(session.user);
          await fetchProfile(session.user.id, session.user.email);
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch (err) {
        console.error('Auth checkSession failure:', err);
      } finally {
        setLoading(false);
      }
    };

    checkSession();

    if (!isPlaceholder) {
      // Listen to auth state changes for physical Supabase clients
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          setUser(session.user);
          await fetchProfile(session.user.id, session.user.email);
        } else {
          setUser(null);
          setProfile(null);
        }
        setLoading(false);
      });

      return () => {
        subscription.unsubscribe();
      };
    }
  }, []);

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id, user.email);
    }
  };

  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.toLowerCase().trim();

    if (isPlaceholder) {
      try {
        const stored = localStorage.getItem('raupp_sim_users');
        const users = stored ? JSON.parse(stored) : INITIAL_SIM_USERS;
        const found = users.find((u: any) => u.email.toLowerCase().trim() === cleanEmail);
        
        if (!found) {
          throw new Error('Cadastro de usuário não localizado na simulação ou base Supabase corporativa.');
        }
        if (found.password !== password) {
          throw new Error('Senha incorreta.');
        }

        const simUser = {
          id: found.id,
          email: found.email,
          aud: 'authenticated',
          role: 'authenticated',
          created_at: new Date().toISOString(),
          app_metadata: {},
          user_metadata: {}
        } as User;

        setUser(simUser);
        setProfile({
          id_profiles: 'prof_' + found.id,
          usuario_id: found.id,
          username: found.username,
          nome_completo: found.nome_completo,
          role: found.role,
          status: found.status
        });

        localStorage.setItem('raupp_active_sim_user', JSON.stringify(found));
        return { error: null };
      } catch (err: any) {
        return { error: err as Error };
      }
    }

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      return { error: error as Error };
    }
  };

  const signUp = async (email: string, password: string, nomeCompleto: string, username: string, role: string) => {
    const cleanEmail = email.toLowerCase().trim();

    if (isPlaceholder) {
      try {
        const stored = localStorage.getItem('raupp_sim_users');
        const users = stored ? JSON.parse(stored) : [...INITIAL_SIM_USERS];
        
        const exists = users.some((u: any) => u.email.toLowerCase().trim() === cleanEmail);
        if (exists) {
          throw new Error('Este e-mail corporativo já se encontra registrado no sistema.');
        }

        const newSim = {
          id: 'sim_u_' + Date.now(),
          email: cleanEmail,
          password: password,
          nome_completo: nomeCompleto,
          username: username,
          role: role,
          status: 'ativo'
        };

        const list = [...users, newSim];
        localStorage.setItem('raupp_sim_users', JSON.stringify(list));

        // Let's auto sign-in right after registration in simulation mode for seamless UX!
        const simUser = {
          id: newSim.id,
          email: newSim.email,
          aud: 'authenticated',
          role: 'authenticated',
          created_at: new Date().toISOString(),
          app_metadata: {},
          user_metadata: {}
        } as User;

        setUser(simUser);
        setProfile({
          id_profiles: 'prof_' + newSim.id,
          usuario_id: newSim.id,
          username: newSim.username,
          nome_completo: newSim.nome_completo,
          role: newSim.role,
          status: newSim.status
        });

        localStorage.setItem('raupp_active_sim_user', JSON.stringify(newSim));
        return { error: null };
      } catch (err: any) {
        return { error: err as Error };
      }
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            nome_completo: nomeCompleto,
            username: username,
            role: role
          }
        }
      });
      if (error) throw error;

      if (data.user) {
        // Attempt to create or update the DB profile row mapping role appropriately
        const { error: profileError } = await supabase
          .from('profiles')
          .upsert(
            {
              id_profiles: 'prof_' + data.user.id,
              usuario_id: data.user.id,
              nome_completo: nomeCompleto,
              username: username,
              role: mapRoleToDB(role),
              status: 'ativo'
            },
            { onConflict: 'usuario_id' }
          );
        
        if (profileError) {
          console.warn('Profile row upsert warning (check RLS or trigger permissions):', profileError);
        }
      }

      return { error: null };
    } catch (error: any) {
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    if (isPlaceholder) {
      localStorage.removeItem('raupp_active_sim_user');
      setUser(null);
      setProfile(null);
      return { error: null };
    }

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      setProfile(null);
      return { error: null };
    } catch (error: any) {
      return { error: error as Error };
    }
  };

  const setSimulatedSession = (id: string, name: string, email: string, role: string) => {
    const normRole = role.toLowerCase() === 'administrador' ? 'administrador' : role.toLowerCase() === 'técnico' ? 'tecnico' : role.toLowerCase() === 'comercial' ? 'comercial' : 'financeiro';

    if (isPlaceholder) {
      const simUserObj = {
        id,
        email,
        aud: 'authenticated',
        role: 'authenticated',
        created_at: new Date().toISOString(),
        app_metadata: {},
        user_metadata: {}
      } as User;

      setUser(simUserObj);
      setProfile({
        id_profiles: 'prof_' + id,
        usuario_id: id,
        username: email.split('@')[0],
        nome_completo: name,
        role: normRole,
        status: 'ativo'
      });

      localStorage.setItem('raupp_active_sim_user', JSON.stringify({
        id,
        email,
        nome_completo: name,
        username: email.split('@')[0],
        role: normRole,
        status: 'ativo'
      }));
    } else {
      const dbRole = mapRoleToDB(role);
      setProfile(prev => prev ? {
        ...prev,
        nome_completo: name,
        role: dbRole
      } : {
        id_profiles: 'prof_' + id,
        usuario_id: id,
        username: email.split('@')[0],
        nome_completo: name,
        role: dbRole,
        status: 'ativo'
      });

      supabase
        .from('profiles')
        .update({ role: dbRole, nome_completo: name })
        .eq('usuario_id', id)
        .then(({ error }) => {
          if (error) console.warn('Could not persist profile role changes directly to Supabase table:', error);
        });
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signUp, signOut, refreshProfile, setSimulatedSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
};
