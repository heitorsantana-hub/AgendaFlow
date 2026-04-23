import { supabase } from "../../index.js";

class AgendamentoModel {
  // Busca os espaços para o <select> do formulário
  static async listarEspacos() {
    const { data, error } = await supabase.from("espacos").select("id, nome");

    if (error) throw error;
    return data;
  }

  static async store(dadosAgendamento) {
    // 1. Puxa o telefone de dentro do req.body
    const { nome, email, telefone, espaco, data, hora } = dadosAgendamento;

    const estaLivre = await this.verificarDisponibilidade(espaco, data, hora);
    if (!estaLivre) {
      throw new Error("HORARIO_INDISPONIVEL");
    }

    const { data: cliente, error: erroCliente } = await supabase
      .from("clientes")
      .insert([{ nome, email }])
      .select()
      .single();

    if (erroCliente) throw erroCliente;

    const { error: erroAgendamento } = await supabase
      .from("agendamentos")
      .insert([
        {
          cliente_id: cliente.id,
          telefone_cliente: telefone, // <-- Salva o número aqui!
          espaco_id: espaco,
          data_agendamento: data,
          horario_agendamento: hora,
          status_id: 1,
        },
      ]);

    if (erroAgendamento) throw erroAgendamento;
    return true;
  }

  static async listarTodos() {
    // O sinal de '!' no clientes(...) faz o JOIN no Supabase
    const { data, error } = await supabase
      .from("agendamentos")
      .select(
        `
      *,
      clientes (
        nome
      )
    `,
      )
      .order("data_agendamento", { ascending: true });

    if (error) throw error;
    return data;
  }

  // --- ADICIONE ESTA FUNÇÃO NO SEU MODEL ---
  // Atualiza o status de um agendamento específico
  static async atualizarStatus(id, novoStatusId) {
    const { error } = await supabase
      .from("agendamentos")
      .update({ status_id: novoStatusId })
      .eq("id", id); // "eq" significa "equal" (onde id = id do parâmetro)

    if (error) throw error;
    return true;
  }

  // Salva um bloqueio na agenda (cliente fica vazio)
  static async criarBloqueio(dadosBloqueio) {
    const { espaco, data, hora, motivo } = dadosBloqueio;

    const { error } = await supabase.from("agendamentos").insert([
      {
        cliente_id: null, // Não tem cliente!
        espaco_id: espaco,
        data_agendamento: data,
        horario_agendamento: hora,
        status_id: 5, // 5 = Bloqueado
        observacoes: motivo, // Salva o motivo (reunião, almoço, etc)
      },
    ]);

    if (error) throw error;
    return true;
  }

  static async verificarDisponibilidade(espacoId, data, hora) {
    const { data: conflitos, error } = await supabase
      .from("agendamentos")
      .select("id")
      .eq("espaco_id", espacoId)
      .eq("data_agendamento", data)
      .eq("horario_agendamento", hora)
      .neq("status_id", 4) // 4 = Cancelado (horário livre)
      .maybeSingle();

    if (error) throw error;
    return conflitos === null; // Retorna TRUE se estiver livre
  }
}

export default AgendamentoModel;
