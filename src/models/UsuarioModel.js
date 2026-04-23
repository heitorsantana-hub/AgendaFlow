import { supabase } from "../../index.js";

class UsuarioModel {
  // Busca um usuário específico pelo e-mail
  static async buscarPorEmail(email) {
    // Usamos o .single() porque o e-mail deve ser único
    const { data, error } = await supabase
      .from("usuarios")
      .select("*")
      .eq("email", email)
      .single();

    // Se der erro (ex: e-mail não existe), retornamos null para o Controller tratar
    if (error) {
      return null;
    }

    return data;
  }
}

export default UsuarioModel;
