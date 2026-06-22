import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabaseUrl, supabaseAnonKey, isPlaceholder, rawUrl, rawKey, updateSupabaseCredentials, clearSupabaseCredentials, setForceSimulator, forceSim } from '../lib/supabase';
import { Eye, EyeOff, Mail, Lock, User, Briefcase, Sparkles, Sun, Moon, Settings, Check, AlertTriangle, Key } from 'lucide-react';

interface LoginViewProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
}

// Helper to clean and format authentication error messages safely
const cleanErrorMessage = (err: any, defaultMsg: string): string => {
  if (!err) return defaultMsg;
  
  // Unpack and serialize all details, including non-enumerable ones, to avoid empty "{}" logs
  const errorDetails: Record<string, any> = {};
  try {
    const keys = Object.getOwnPropertyNames(err);
    for (const key of keys) {
      errorDetails[key] = err[key];
    }
  } catch {
    errorDetails.fallback = String(err);
  }
  
  console.error("Auth error detail:", JSON.stringify(errorDetails, null, 2));

  // Detect network blockages, AdBlock exceptions or invalid DNS (AuthRetryableFetchError)
  const isNetworkOrAuthFetchErr = 
    errorDetails.name === 'AuthRetryableFetchError' ||
    (errorDetails.message && errorDetails.message.includes('AuthRetryableFetchError')) ||
    (errorDetails.stack && errorDetails.stack.includes('AuthRetryableFetchError')) ||
    (errorDetails.fallback && errorDetails.fallback.includes('AuthRetryableFetchError'));

  if (isNetworkOrAuthFetchErr) {
    return 'Conexão recusada pelo Supabase. Isso ocorre porque a chave fornecida não é um token JWT válido para o Supabase (chave atual inicia com "sb_publishable_"), impossibilitando a comunicação. Verifique os campos de conexão avançados.';
  }

  let msg = '';
  if (typeof err === 'string') {
    msg = err;
  } else if (err.message && typeof err.message === 'string') {
    msg = err.message;
  } else if (err.error_description && typeof err.error_description === 'string') {
    msg = err.error_description;
  } else if (err.error && typeof err.error === 'string') {
    msg = err.error;
  } else {
    // Attempt fallback from unpacked details
    msg = errorDetails.message || errorDetails.error_description || errorDetails.error || errorDetails.msg || '';
    if (!msg) {
      try {
        msg = JSON.stringify(err);
      } catch {
        msg = String(err);
      }
    }
  }

  // If the parsed message is a JSON string, try to extract the internal message
  if (msg.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(msg);
      if (parsed && typeof parsed === 'object') {
        if (parsed.message && typeof parsed.message === 'string') {
          msg = parsed.message;
        } else if (parsed.error && typeof parsed.error === 'string') {
          msg = parsed.error;
        } else if (parsed.error_description && typeof parsed.error_description === 'string') {
          msg = parsed.error_description;
        } else if (parsed.msg && typeof parsed.msg === 'string') {
          msg = parsed.msg;
        } else {
          msg = ''; // Empty out if no readable fields
        }
      }
    } catch {}
  }

  // Final check for invalid/placeholder/empty/brackets strings
  const invalidStrings = ['', '{}', 'null', 'undefined', '[object Object]', '{"info":"{}"}', '{"info":""}'];
  if (invalidStrings.includes(msg.trim())) {
    return 'Erro de conexão/infraestrutura com o banco de dados. Verifique as credenciais fornecidas no painel de conexão.';
  }

  return msg;
};

export const LoginView: React.FC<LoginViewProps> = ({ darkMode, setDarkMode }) => {
  const { signIn, signUp } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  
  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nomeCompleto, setNomeCompleto] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState('administrador'); // default to first option in selection
  
  // UI states
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Connection options modal / accordion states
  const [showConfig, setShowConfig] = useState(false);
  const isDefaultPlaceholder = rawUrl.includes('placeholder-project') || rawKey.includes('.placeholder');
  const [inputUrl, setInputUrl] = useState(isDefaultPlaceholder ? '' : rawUrl);
  const [inputKey, setInputKey] = useState(isDefaultPlaceholder ? '' : rawKey);

  const handleQuickLogin = async (quickEmail: string, quickPass: string) => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      setEmail(quickEmail);
      setPassword(quickPass);
      const res = await signIn(quickEmail, quickPass);
      if (res.error) throw res.error;
      setSuccessMsg('Autenticando...');
    } catch (err: any) {
      setErrorMsg(cleanErrorMessage(err, 'Erro ao realizar login rápido no simulador.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (isSignUp) {
        if (!nomeCompleto || !username) {
          throw new Error('Por favor, preencha o Nome Completo e o Nome de Usuário.');
        }
        if (!isPlaceholder && password.length < 6) {
          throw new Error('A sua senha de cadastro no Supabase real deve conter no mínimo 6 caracteres.');
        }
        const cleanedUsername = username.toLowerCase().replace(/[^a-z0-9_-]/g, '');
        const res = await signUp(email, password, nomeCompleto, cleanedUsername, role);
        if (res.error) {
          throw res.error;
        }
        setSuccessMsg('Cadastro realizado com sucesso! Faça login para prosseguir. (Se você ativou "email confirmation" no Supabase, verifique seu e-mail).');
        setIsSignUp(false);
        setPassword('');
      } else {
        if (!isPlaceholder && password.length < 6) {
          throw new Error('A senha deve conter no mínimo 6 caracteres para autenticação no Supabase real.');
        }
        const res = await signIn(email, password);
        if (res.error) {
          throw res.error;
        }
        setSuccessMsg('Autenticando...');
      }
    } catch (err: any) {
      setErrorMsg(cleanErrorMessage(err, 'Erro na operação de autenticação. Verifique suas credenciais, conexão com a internet e se o e-mail/senha são válidos (senha mín. 6 caracteres).'));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUrl || !inputKey) {
      setErrorMsg('Preencha os campos de URL e Chave Anon do Supabase.');
      return;
    }
    updateSupabaseCredentials(inputUrl, inputKey);
  };

  const handleResetCredentials = () => {
    clearSupabaseCredentials();
  };

  return (
    <div className="min-h-screen w-full flex bg-slate-50 dark:bg-[#030712] transition-colors duration-200">
      
      {/* Visual branding section left (Hidden on small devices) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-slate-900 overflow-hidden items-center justify-center p-12">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/40 via-slate-950/80 to-[#030712]" />
        
        {/* Subtle grid patterns */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none custom-grid" style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
          backgroundSize: '24px 24px'
        }} />

        <div className="relative z-10 max-w-md text-white space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full text-xs font-bold text-indigo-300">
            <Sparkles size={13} className="text-indigo-400" />
            <span>Sistema Homologado Supabase</span>
          </div>

          <div className="space-y-2">
            <span className="text-xs uppercase font-black tracking-widest text-indigo-400">ERP Corporativo</span>
            <h2 className="text-4xl font-black font-display tracking-tight leading-tight">
              Raupp Tecnologia
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed font-sans">
              Plataforma unificada de gestão de assistência, gestão de contratos, controle de parque de máquinas e compliance fiscal com persistência no Supabase.
            </p>
          </div>

          <div className="space-y-3 pt-6 border-t border-white/10">
            <div className="flex gap-3">
              <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg h-9 w-9 flex items-center justify-center shrink-0">
                <Check size={16} />
              </div>
              <div>
                <h4 className="text-xs font-bold">Autenticação Integrada</h4>
                <p className="text-[10.5px] text-slate-400">Login e registro sincronizados diretamente com o Auth do Supabase.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg h-9 w-9 flex items-center justify-center shrink-0">
                <Key size={16} />
              </div>
              <div>
                <h4 className="text-xs font-bold">Profiles e Permissões</h4>
                <p className="text-[10.5px] text-slate-400">Sincroniza automaticamente com o `public.profiles` para buscar o nível de acesso.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Login / Register Card Area Right */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center p-6 sm:p-12 md:p-20 relative">
        
        {/* Dark/Light mode float button */}
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="absolute top-6 right-6 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-all cursor-pointer shadow-xs"
        >
          {darkMode ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
        </button>

        <div className="mx-auto w-full max-w-md space-y-8">
          
          <div className="space-y-2 text-center lg:text-left">
            <div className="lg:hidden inline-flex items-center gap-1.5 justify-center mb-2">
              <span className="text-[10px] uppercase font-black text-indigo-500 tracking-wider">ERP Corporativo</span>
              <h1 className="text-lg font-black font-display text-slate-900 dark:text-white">Raupp Tecnologia</h1>
            </div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white font-display tracking-tight">
              {isSignUp ? 'Criar nova conta' : 'Acesse o ERP'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isSignUp ? 'Cadastre suas credenciais corporativas de acesso' : 'Efetue autenticação para monitorar as operações'}
            </p>
          </div>

          {/* If using placeholder credentials, show a beautiful informative badge to assist configuration */}
          {isPlaceholder && (
            <div className="bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800/80 p-4 rounded-2xl text-[11px] leading-relaxed space-y-3">
              <div className="flex gap-2 font-bold items-center text-indigo-600 dark:text-indigo-400">
                <Sparkles size={14} className="shrink-0 animate-pulse" />
                <span>Modo de Demonstração / Simulador de Login</span>
              </div>
              <p className="text-slate-500 dark:text-slate-400">Você pode se cadastrar livremente ou clicar em um perfil corporativo abaixo para testar instantaneamente as permissões específicas:</p>
              
              {!isSignUp && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleQuickLogin('suporte.raupp@gmail.com', '123')}
                    className="flex flex-col text-left p-1.5 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/80 border border-indigo-100 dark:border-indigo-900/50 rounded-xl transition-all font-sans cursor-pointer"
                  >
                    <span className="font-bold text-[10px] text-indigo-700 dark:text-indigo-400">Administrador</span>
                    <span className="text-[9px] text-slate-400 font-mono truncate">suporte.raupp@...</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('tecnico@raupp.com.br', '123')}
                    className="flex flex-col text-left p-1.5 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-950/80 border border-blue-100 dark:border-blue-900/50 rounded-xl transition-all font-sans cursor-pointer"
                  >
                    <span className="font-bold text-[10px] text-blue-700 dark:text-blue-400">Técnico</span>
                    <span className="text-[9px] text-slate-400 font-mono truncate">tecnico@raupp...</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('comercial@raupp.com.br', '123')}
                    className="flex flex-col text-left p-1.5 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/80 border border-amber-100 dark:border-amber-900/50 rounded-xl transition-all font-sans cursor-pointer"
                  >
                    <span className="font-bold text-[10px] text-amber-700 dark:text-amber-400">Comercial</span>
                    <span className="text-[9px] text-slate-400 font-mono truncate">comercial@raupp...</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickLogin('financeiro@raupp.com.br', '123')}
                    className="flex flex-col text-left p-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-950/80 border border-emerald-100 dark:border-emerald-900/50 rounded-xl transition-all font-sans cursor-pointer"
                  >
                    <span className="font-bold text-[10px] text-emerald-700 dark:text-emerald-400">Financeiro</span>
                    <span className="text-[9px] text-slate-400 font-mono truncate">financeiro@raupp...</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 p-4 rounded-2xl text-xs font-semibold leading-relaxed animate-in fade-in zoom-in-95 duration-150 space-y-3">
              <div>{errorMsg}</div>
              <div className="pt-2.5 border-t border-rose-200/50 dark:border-rose-900/40 flex flex-col gap-2">
                <p className="text-[10px] text-rose-500/90 font-normal leading-tight">
                  Se a sua conexão de rede local, provedor de internet ou roteador estiver bloqueando chamadas para o Supabase, você pode ativar o <strong>Simulador Local Offline</strong>. Esse modo simula 100% das funcionalidades do ERP diretamente no seu navegador.
                </p>
                <button
                  type="button"
                  onClick={() => setForceSimulator(true)}
                  className="w-full py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-[10px] transition-all cursor-pointer text-center"
                >
                  🚀 Ativar Simulador Local Offline
                </button>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/50 p-4 rounded-2xl text-xs font-semibold leading-relaxed animate-in fade-in zoom-in-95 duration-150">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {isSignUp && (
              <>
                {/* Nome Completo */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Nome Completo</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                      <User size={15} />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Samuel Raupp"
                      value={nomeCompleto}
                      onChange={(e) => setNomeCompleto(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl py-2 px-3 pl-10 text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {/* Username */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Nome de Usuário (Username)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none mb-0.5 font-bold">
                      @
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Ex: samuel_raupp"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl py-2 px-3 pl-9 text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                    />
                  </div>
                </div>

                {/* Role/Funcão */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Perfil de Acesso / Função</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                      <Briefcase size={15} />
                    </span>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl py-2 px-3 pl-10 text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-indigo-500 appearance-none"
                    >
                      <option value="administrador">Administrador</option>
                      <option value="tecnico">Técnico</option>
                      <option value="comercial">Comercial</option>
                      <option value="financeiro">Financeiro</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">E-mail</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                  <Mail size={15} />
                </span>
                <input
                  type="email"
                  required
                  placeholder="seu@email.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl py-2 px-3 pl-10 text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Senha</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
                  <Lock size={15} />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder={isPlaceholder ? "Mínimo 3 caracteres (Ex: 123)" : "Mínimo 6 caracteres"}
                  minLength={isPlaceholder ? 3 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-xl py-2 px-3 pl-10 pr-10 text-xs text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {!isPlaceholder && (
                <p className="text-[9px] text-slate-400 italic">No banco Supabase real, a senha precisa de pelo menos 6 caracteres.</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-md shadow-indigo-600/10 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Processando...
                </span>
              ) : (
                isSignUp ? 'Registrar Nova Conta' : 'Acessar Painel ERP'
              )}
            </button>
          </form>

          <div className="flex flex-col gap-4 text-center">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="text-xs text-indigo-500 hover:text-indigo-600 font-bold transition-colors cursor-pointer"
            >
              {isSignUp ? 'Voltar para o Login' : 'Não tem uma conta? Crie uma'}
            </button>

            <div className="border-t border-slate-200 dark:border-slate-800/80 pt-4">
              <button
                type="button"
                onClick={() => setShowConfig(!showConfig)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
              >
                <Settings size={13} className="animate-spin-slow" />
                <span>Configurações do Supabase</span>
              </button>

              {showConfig && (
                <form onSubmit={handleSaveCredentials} className="mt-3 text-left p-4 bg-slate-100 dark:bg-slate-950/80 rounded-2xl border border-slate-200/60 dark:border-slate-800/50 space-y-3 animate-in slide-in-from-top-2 duration-200">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Credenciais Ativas</span>
                  
                  <div className="py-1 px-1 rounded-xl">
                    {forceSim ? (
                      <div className="flex flex-col gap-1 text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 text-[10px] leading-relaxed space-y-1.5">
                        <div className="flex items-center gap-1.5 font-bold">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          <span>Simulador Local Ativo (Forçado)</span>
                        </div>
                        <span className="text-slate-500 dark:text-slate-400 font-normal">Você ativou o Simulador Local para contornar problemas de rede com o Supabase. Todas as operações estão rodando offline.</span>
                        <button
                          type="button"
                          onClick={() => setForceSimulator(false)}
                          className="w-full py-1 px-2 bg-indigo-600 hover:bg-slate-750 dark:hover:bg-slate-800 text-white rounded-md text-[9px] font-bold transition cursor-pointer text-center"
                        >
                          🔄 Experimentar Supabase Real Novamente
                        </button>
                      </div>
                    ) : isPlaceholder ? (
                      <div className="flex flex-col gap-1 text-amber-600 dark:text-amber-400 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20 text-[10px] leading-relaxed">
                        <div className="flex items-center gap-1.5 font-bold">
                          <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                          <span>Modo Simulador Offline</span>
                        </div>
                        <span className="text-slate-500 dark:text-slate-400 font-normal">Rodando em modo sandbox local do navegador. Preencha seus dados para conectar seu banco de dados Supabase real.</span>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20 text-[10px] leading-relaxed">
                        <div className="flex items-center gap-1.5 font-bold justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Conectado ao seu Supabase Real!</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setForceSimulator(true)}
                            className="py-0.5 px-1.5 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded text-[8px] transition cursor-pointer text-center"
                          >
                            Forçar Simulador
                          </button>
                        </div>
                        <span className="text-slate-500 dark:text-slate-400 font-normal">Seu ERP Raupp Tecnologia está integrado diretamente às tabelas reais do seu projeto Supabase.</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase block">URL do Supabase</label>
                    <input
                      type="url"
                      required
                      placeholder="https://xxxx.supabase.co"
                      value={inputUrl}
                      onChange={(e) => setInputUrl(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1.5 text-[11px] outline-none font-mono focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-slate-500 uppercase block">Anon Public Key</label>
                    <input
                      type="text"
                      required
                      placeholder="eyJhbGciOiJIUzI1Ni..."
                      value={inputKey}
                      onChange={(e) => setInputKey(e.target.value)}
                      className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-1.5 text-[11px] outline-none font-mono focus:ring-1 focus:ring-indigo-500"
                    />
                    {inputKey && !inputKey.startsWith('eyJ') && (
                      <span className="text-[9.5px] text-amber-600 dark:text-amber-400 font-medium block mt-1 leading-normal bg-amber-500/5 p-1.5 rounded-lg border border-amber-500/10">
                        ⚠️ <strong>Atenção:</strong> Chaves de acesso do Supabase obrigatoriamente começam com <strong>"eyJ..."</strong> (padrão JWT). O prefixo <strong>"sb_publishable_"</strong> inserido pertence ao <strong>Stack Auth</strong> e não funcionará com o Supabase. Por favor, utilize a "anon public" correta do seu painel do Supabase.
                      </span>
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="flex-1 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-[10px] transition-all cursor-pointer text-center"
                    >
                      Salvar e Conectar
                    </button>
                    {!isPlaceholder && (
                      <button
                        type="button"
                        onClick={handleResetCredentials}
                        className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 dark:text-rose-400 font-bold rounded-lg text-[10px] transition-all cursor-pointer"
                      >
                        Resetar
                      </button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/50 space-y-1.5">
                    <span className="text-[9px] font-bold text-slate-500 uppercase block">Script SQL de Tabelas (Opcional)</span>
                    <p className="text-[9.5px] text-slate-400 leading-tight"><strong>Aviso:</strong> Se você já possui e executou essas tabelas no seu Supabase, ignore esta seção! Suas tabelas existentes serão reutilizadas pelo sistema normalmente. Esse script serve apenas como guia caso queira zerar ou portar para um projeto Supabase novo:</p>
                    <textarea
                      readOnly
                      onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                      value={`-- 1. TABELA DE PROFILES (Para gerenciar permissões no ERP)
CREATE TABLE IF NOT EXISTS public.profiles (
    id_profiles TEXT PRIMARY KEY,
    usuario_id UUID NOT NULL UNIQUE,
    username TEXT NOT NULL,
    nome_completo TEXT,
    role TEXT DEFAULT 'comercial',
    status TEXT DEFAULT 'ativo',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 2. TABELA DE PARCEIROS (Para clientes e fornecedores)
CREATE TABLE IF NOT EXISTS public.parceiros (
    id_parceiros TEXT PRIMARY KEY,
    categoria TEXT DEFAULT 'Cliente',
    tipo_pessoa TEXT DEFAULT 'PJ',
    doc_principal TEXT,
    doc_secundario TEXT,
    nome_principal TEXT NOT NULL,
    nome_secundario TEXT,
    end_logradouro TEXT,
    end_numero TEXT,
    end_complemento TEXT,
    end_bairro TEXT,
    end_cidade TEXT,
    end_uf TEXT,
    end_cep TEXT,
    contato1_depto TEXT,
    contato1_nome TEXT,
    contato1_fone TEXT,
    contato1_email TEXT,
    contato2_depto TEXT,
    contato2_nome TEXT,
    contato2_fone TEXT,
    contato2_email TEXT,
    status TEXT DEFAULT 'Ativo',
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TABELA DE LOCALIZAÇÕES
CREATE TABLE IF NOT EXISTS public.parceiros_localizacao (
    id_parceiros_localizacao TEXT PRIMARY KEY,
    parceiros_id TEXT REFERENCES public.parceiros(id_parceiros) ON DELETE CASCADE,
    nome_site TEXT NOT NULL,
    end_logradouro TEXT,
    end_numero TEXT,
    end_complemento TEXT,
    end_bairro TEXT,
    end_cidade TEXT,
    end_uf TEXT,
    end_cep TEXT,
    contato1_depto TEXT,
    contato1_nome TEXT,
    contato1_fone TEXT,
    contato1_email TEXT,
    status TEXT DEFAULT 'Ativo',
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TABELA DE EQUIPAMENTOS
CREATE TABLE IF NOT EXISTS public.equipamentos (
    id_equipamentos TEXT PRIMARY KEY,
    patrimonio TEXT UNIQUE,
    tipo_equipamento TEXT DEFAULT 'Impressora',
    marca TEXT,
    modelo TEXT,
    numero_serie TEXT,
    status TEXT DEFAULT 'Disponível',
    parceiros_localizacao_id TEXT REFERENCES public.parceiros_localizacao(id_parceiros_localizacao) ON DELETE SET NULL,
    parceiros_id TEXT REFERENCES public.parceiros(id_parceiros) ON DELETE SET NULL,
    contador_inicial INTEGER DEFAULT 0,
    observacoes TEXT,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TABELA DE CONTRATOS
CREATE TABLE IF NOT EXISTS public.contratos (
    id_contratos TEXT PRIMARY KEY,
    parceiros_id TEXT REFERENCES public.parceiros(id_parceiros) ON DELETE CASCADE,
    data_inicio DATE,
    data_vencimento DATE,
    dia_vencimento INTEGER DEFAULT 10,
    valor_total NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'Ativo',
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TABELA DE LOGS DE AUDITORIA
CREATE TABLE IF NOT EXISTS public.logs_auditoria (
    id_logs_auditoria TEXT PRIMARY KEY,
    username TEXT,
    role TEXT,
    acao TEXT NOT NULL,
    nome_tabela TEXT,
    registro_id TEXT,
    dados_antigos JSONB,
    dados_novos JSONB,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);`}
                      className="w-full h-32 p-2 bg-slate-950 border border-slate-805 rounded text-[9px] font-mono text-indigo-300 outline-none select-all scrollbar-thin"
                    />
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};
