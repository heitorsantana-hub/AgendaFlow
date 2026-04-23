import UsuarioModel from "../models/UsuarioModel.js";

class UsuarioController {
  // Renderiza a tela limpa de login
  static renderizarLogin(req, res) {
    res.render("login");
  }

  // Recebe o POST do formulário
  static async autenticar(req, res) {
    const { email, senha } = req.body;

    try {
      const usuario = await UsuarioModel.buscarPorEmail(email);

      // Regra de Sênior para o MVP: Como o tempo é curto, faremos a comparação direta.
      // (Em um projeto real de mercado, a senha no banco estaria criptografada e usaríamos o bcrypt aqui)
      if (usuario && usuario.senha === senha) {
        // Sucesso! Registra o usuário na sessão do Express
        req.session.usuarioId = usuario.id;
        req.session.usuarioNome = usuario.nome; // Útil se quiser colocar um "Olá, Profissional" no layout

        // Manda pro painel
        return res.redirect("/dashboard");
      } else {
        // Falha! Devolve a tela de login ativando a sua div vermelha de erro do Handlebars
        return res.render("login", {
          erro: "E-mail ou senha incorretos. Tente novamente.",
        });
      }
    } catch (error) {
      console.error("Erro no login:", error);
      return res.render("login", {
        erro: "Erro interno no servidor. Tente mais tarde.",
      });
    }
  }
}

export default UsuarioController;
