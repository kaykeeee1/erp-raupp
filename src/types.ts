// Supabase Schema Interfaces (PostgreSQL)

export type UserRole = 'atendimento' | 'master' | 'tecnico' | 'financeiro';
export type UserStatus = 'ativo' | 'inativo';

export interface Profile {
  id_profiles?: string;
  usuario_id?: string;
  username?: string;
  nome_completo?: string;
  role?: UserRole;
  status?: UserStatus;
  created_at?: string;
  updated_at?: string;
}

export interface LogAuditoria {
  id_logs_auditoria?: string;
  profiles_id?: string;
  acao?: string;
  nome_tabela?: string;
  registro_id?: string;
  dados_antigos?: any;
  dados_novos?: any;
  criado_em?: string;

  // Compatibility fields
  id?: string;
  user?: string;
  role?: string;
  action?: string;
  timestamp?: string;
  module?: string;
  details?: string;
}

export type ParceiroCategoria = 'Cliente' | 'Fornecedor' | 'Transportadora' | 'Colaborador';
export type ParceiroTipoPessoa = 'PF' | 'PJ';
export type ParceiroStatus = 'Ativo' | 'Inativo' | 'Bloqueado';

export interface Parceiro {
  id_parceiros?: string;
  categoria?: ParceiroCategoria;
  tipo_pessoa?: ParceiroTipoPessoa;
  doc_principal?: string; // CNPJ / CPF
  doc_secundario?: string; // IE / RG
  nome_principal?: string; // Razão Social / Nome completo
  nome_secundario?: string; // Nome Fantasia
  end_logradouro?: string;
  end_numero?: string;
  end_complemento?: string;
  end_bairro?: string;
  end_cidade?: string;
  end_uf?: string;
  end_cep?: string;
  contato1_depto?: string;
  contato1_nome?: string;
  contato1_fone?: string;
  contato1_email?: string;
  contato2_depto?: string;
  contato2_nome?: string;
  contato2_fone?: string;
  contato2_email?: string;
  status?: ParceiroStatus;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string;

  // Compatibility fields with Client and Supplier
  id: string;
  razaoSocial?: string;
  nomeFantasia?: string;
  cnpj?: string;
  inscricaoEstadual?: string;
  endereco?: string;
  cidade?: string;
  estado?: string;
  contatoNome?: string;
  email?: string;
  telefone?: string;
  observacoes?: string;
  contato?: string; // Supplier compatibility
}

export interface ParceiroLocalizacao {
  id_parceiros_localizacao?: string;
  parceiros_id?: string;
  nome_site?: string; // Nome do local
  end_logradouro?: string;
  end_numero?: string;
  end_complemento?: string;
  end_bairro?: string;
  end_cidade?: string;
  end_uf?: string;
  end_cep?: string;
  contato1_depto?: string;
  contato1_nome?: string;
  contato1_fone?: string;
  contato1_email?: string;
  contato2_depto?: string;
  contato2_nome?: string;
  contato2_fone?: string;
  contato2_email?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string;
  status?: string; // Compatibility status field

  // Compatibility fields
  id: string;
  clientId: string;
  name: string;
  address: string;
  responsavel?: string;
  telefone?: string;
  observacoes?: string;
}

export type EquipamentoStatus = 'Disponível' | 'Locado' | 'Em Manutenção' | 'Descartado' | 'Instalado' | 'Em manutenção' | 'Reserva' | 'Inativo';

export interface Equipamento {
  id_equipamentos?: string;
  patrimonio?: string;
  tipo_equipamento?: string;
  marca?: string;
  modelo?: string;
  numero_serie?: string;
  status: EquipamentoStatus;
  parceiros_localizacao_id?: string;
  contador_inicial?: number;
  detalhes_tecnicos?: any;
  observacoes?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string;

  // Compatibility fields
  id: string;
  type?: string;
  brand?: string;
  model?: string;
  serialNumber?: string;
  tag?: string;
  clientId?: string;
  locationId?: string;
  installDate?: string;
}

export interface EquipamentoMovimentacao {
  id_equipamentos_movimentacao?: string;
  equipamentos_id?: string;
  parceiros_localizacao_origem_id?: string;
  parceiros_localizacao_destino_id?: string;
  data_movimentacao?: string;
  motivo?: string;
  profiles_id?: string;
  created_at?: string;
}

export type ContratoStatus = 'Ativo' | 'Encerrado' | 'Pausado' | 'Vencido' | 'Suspenso';

export interface Contrato {
  id_contratos?: string;
  parceiros_id?: string;
  data_inicio?: string;
  data_vencimento?: string;
  dia_vencimento?: number;
  dia_inicio_ciclo?: number;
  dia_fim_ciclo?: number;
  valor_total?: number;
  status: ContratoStatus;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string;

  // Compatibility fields
  id: string;
  clientId: string;
  contractNumber: string;
  startDate: string;
  endDate: string;
  monthlyValue: number;
  observacoes?: string;
}

export type ModalidadeCobranca = 'Franquia' | 'Produção' | 'Fixo + Produção' | 'Fixo (Sem Franquia)';

export interface ContratoItem {
  id_contratos_itens?: string;
  contratos_id?: string;
  equipamentos_id?: string;
  parceiros_localizacao_id?: string;
  modalidade_cobranca?: ModalidadeCobranca;
  valor_unitario_mensal?: number;
  franquia_paginas_pb?: number;
  franquia_paginas_cor?: number;
  valor_excedente_pb?: number;
  valor_excedente_cor?: number;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string;
}

export interface ContadorLeitura {
  id_contadores?: string;
  contratos_itens_id?: string;
  data_leitura?: string;
  contador_anterior?: number;
  contador_atual?: number;
  paginas_produzidas?: number;
  origem_leitura?: string;
  status_faturamento?: string;
  observacoes?: string;
  created_at?: string;
  updated_at?: string;
}

// Support aliases for cleaner integration
export type Client = Parceiro;
export type Supplier = Parceiro;
export type Location = ParceiroLocalizacao;
export type Equipment = Equipamento;
export type Contract = Contrato;
export type AuditLog = LogAuditoria;

// Other non-database fields used in the UI
export type TicketStatus = 'Aberto' | 'Em andamento' | 'Aguardando peça' | 'Finalizado';

export interface Ticket {
  id: string;
  ticketNumber: string;
  clientId: string;
  equipmentId: string;
  title: string;
  description: string;
  status: TicketStatus;
  technician: string;
  partsUsed: string[];
  visitsLog: { date: string; description: string; tech: string }[];
  createdAt: string;
}

export type InventoryItemType = 'Toner' | 'Tinta' | 'Cilindro' | 'Peça' | 'Equipamento';

export interface InventoryItem {
  id: string;
  name: string;
  type: InventoryItemType;
  quantity: number;
  minQuantity: number;
  unit: string;
  costPrice: number;
  supplierId: string;
  location: string;
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  quantity: number;
  unitValue: number;
  totalValue: number;
  unit: string;
  ncm: string;
  cfop: string;
  cst: string;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  series: string;
  issueDate: string;
  entryDate: string;
  supplierId: string;
  totalValue: number;
  accessKey: string;
  notes: string;
  items: InvoiceItem[];
  ibsTaxRate: number;
  cbsTaxRate: number;
  ibsValue: number;
  cbsValue: number;
  taxCredits: number;
}

export interface UserProfile {
  id: string;
  name: string;
  role: 'Administrador' | 'Técnico' | 'Comercial' | 'Financeiro';
  email: string;
  avatarBg: string;
}
