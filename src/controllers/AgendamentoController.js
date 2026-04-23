import AgendamentoModel from "../models/AgendamentoModel.js";

class AgendamentoController {
  // Renderiza a página inicial (Formulário)
  static async renderizarHome(req, res) {
    try {
      const espacos = await AgendamentoModel.listarEspacos();
      res.render("home", { espacos: espacos });
    } catch (error) {
      console.error("Erro ao carregar home:", error);
      res.render("home", { espacos: [] });
    }
  }

  // Recebe os dados do POST e manda pro Model salvar
  static async salvarAgendamento(req, res) {
    try {
      // req.body tem tudo que veio do HTML
      await AgendamentoModel.store(req.body); // <-- Mantenha 'store' aqui, mas atualize o Model!

      console.log("Agendamento salvo com sucesso!");
      res.redirect("/?sucesso=true");
    } catch (error) {
      // --- A MÁGICA ACONTECE AQUI ---
      if (error.message === "HORARIO_INDISPONIVEL") {
        console.log("Tentativa de agendamento barrada: Horário ocupado.");
        return res.redirect("/?erro=Esse_horario_ja_esta_ocupado_ou_bloqueado");
      }
      // ------------------------------

      console.error("Erro ao salvar agendamento:", error);
      res.redirect("/?erro=Falha_ao_agendar");
    }
  }

  // --- ADICIONE ESTAS DUAS FUNÇÕES NO SEU CONTROLLER ---

  // Ação do botão verde
  static async confirmar(req, res) {
    try {
      // Pega o ID que veio na URL (ex: /agendamento/5/confirmar -> id = 5)
      const { id } = req.params;

      // Manda atualizar para o status 2 (Confirmado)
      await AgendamentoModel.atualizarStatus(id, 2);

      // Recarrega o dashboard para mostrar a cor verde atualizada
      res.redirect("/dashboard");
    } catch (error) {
      console.error("Erro ao confirmar:", error);
      res.redirect("/dashboard?erro=Falha_ao_confirmar");
    }
  }

  // Ação do botão vermelho
  static async cancelar(req, res) {
    try {
      const { id } = req.params;

      // Manda atualizar para o status 4 (Cancelado)
      await AgendamentoModel.atualizarStatus(id, 4);

      res.redirect("/dashboard");
    } catch (error) {
      console.error("Erro ao cancelar:", error);
      res.redirect("/dashboard?erro=Falha_ao_cancelar");
    }
  }

  static async renderizarDashboard(req, res) {
    try {
      // 1. Pega os dados do banco
      const dadosBrutos = await AgendamentoModel.listarTodos();

      // 2. Dicionário de tradução
      const mapaDeStatus = {
        1: "Agendado",
        2: "Confirmado",
        3: "Pendente",
        4: "Cancelado",
        5: "Bloqueado",
      };

      const mapaEspacos = {
        1: "Consultório A", // Ajuste esses nomes de acordo com o seu banco
        2: "Laboratório 1",
      };

      const agendamentos = dadosBrutos.map((item) => {
        // 1. FORMATAR DATA E HORA (Sempre primeiro)
        const partesData = item.data_agendamento.split("-");
        const dataFormatada = `${partesData[2]}/${partesData[1]}/${partesData[0]}`;
        const horaFormatada = item.horario_agendamento.substring(0, 5);

        // 2. DEFINIR NOMES E STATUS (Base para os links)
        const mapaEspacos = {
          1: "Consultório A",
          2: "Sala de Reunião",
          3: "Auditório",
        };

        const isBloqueio = item.status_id === 5;
        const nomeLocalReal =
          mapaEspacos[item.espaco_id] || `Espaço ${item.espaco_id}`;

        // Aqui pegamos o nome do JOIN (item.clientes.nome)
        const nomeClienteReal = isBloqueio
          ? "Bloqueio de Agenda"
          : item.clientes?.nome || `Cliente ID: ${item.cliente_id}`;

        const mostrarBotoes = item.status_id === 1 || item.status_id === 3;

        // 3. MONTAR LINKS (Agora que todas as variáveis acima existem)

        // Link WhatsApp
        const numeroLimpo = item.telefone_cliente
          ? item.telefone_cliente.replace(/\D/g, "")
          : "";
        const textoLembrete = `Olá! Passando para lembrar do seu agendamento dia ${dataFormatada} às ${horaFormatada}. Confirma?`;
        const linkWhatsapp = numeroLimpo
          ? `https://wa.me/55${numeroLimpo}?text=${encodeURIComponent(textoLembrete)}`
          : "#";

        // Link Google Calendar
        const dataGCal = item.data_agendamento.replace(/-/g, "");
        const horaGCal = `${horaFormatada.replace(":", "")}00`;
        const tituloGCal = encodeURIComponent(
          `Atendimento: ${nomeClienteReal}`,
        );
        const detalhesGCal = encodeURIComponent(
          `👤 Cliente: ${nomeClienteReal}\n📍 Local: ${nomeLocalReal}\n📞 WhatsApp: ${item.telefone_cliente || "Não informado"}`,
        );

        const linkGoogleCalendar = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${tituloGCal}&dates=${dataGCal}T${horaGCal}/${dataGCal}T${horaGCal}&location=${encodeURIComponent(nomeLocalReal)}&details=${detalhesGCal}`;

        // 4. RETORNAR PARA A VIEW
        return {
          id: item.id,
          data: dataFormatada,
          hora: horaFormatada,
          clienteNome: nomeClienteReal,
          espacoNome: nomeLocalReal,
          status: mapaDeStatus[item.status_id] || "Desconhecido",
          mostrarBotoes: mostrarBotoes,
          linkZap: linkWhatsapp,
          linkGCal: linkGoogleCalendar,
        };
      });

      res.render("dashboard", { agendamentos });
    } catch (error) {
      console.error("Erro ao carregar painel:", error);
      res.send("Erro interno ao carregar a agenda.");
    }
  }

  // --- FUNÇÃO DE BLOQUEIO ATUALIZADA ---
  static async salvarBloqueio(req, res) {
    try {
      await AgendamentoModel.criarBloqueio(req.body);
      res.redirect("/dashboard?sucesso=Horario_Bloqueado");
    } catch (error) {
      // --- A MÁGICA ACONTECE AQUI TAMBÉM ---
      if (error.message === "HORARIO_INDISPONIVEL") {
        console.log("Tentativa de bloqueio barrada: Já tem cliente aqui.");
        return res.redirect(
          "/dashboard?erro=Ja_existe_um_agendamento_neste_horario",
        );
      }
      // -------------------------------------

      console.error("Erro ao bloquear:", error);
      res.redirect("/dashboard?erro=Falha_ao_bloquear");
    }
  }
}

export default AgendamentoController;
