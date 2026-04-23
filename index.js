import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { engine } from "express-handlebars";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import session from "express-session";
import AgendamentoController from "./src/controllers/AgendamentoController.js";
import UsuarioController from "./src/controllers/UsuarioControllers.js";

// Recriando o __dirname no padrão ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carrega as variáveis de ambiente do arquivo .env
dotenv.config();

const app = express();

//Ler HTML e JSON do body da requisição
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Configura a pasta de arquivos estáticos (CSS, JS, imagens)
app.use(express.static(path.join(__dirname, "public")));

// 1. Registra a engine do Handlebars e define que usaremos a extensão .hbs
app.engine(
  "hbs",
  engine({
    extname: "hbs",
    defaultLayout: "main", // Já define o layout principal automaticamente
    helpers: {
      eq: function (a, b) {
        return a === b;
      },
    },
  }),
);

// 2. Define o Handlebars como o motor de visualização padrão
app.set("view engine", "hbs");

// 3. Aponta o caminho absoluto da pasta views
app.set("views", path.join(__dirname, "src", "views"));

app.use(
  session({
    secret: "segredo-agenda-flow", // Pode ser qualquer texto
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }, // Deixe false para rodar no localhost (HTTP)
  }),
);

// Configura o Supabase usando as variáveis de ambiente
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
export const supabase = createClient(supabaseUrl, supabaseKey); //Conexão banco de dados

// Rota principal
app.get("/", AgendamentoController.renderizarHome);

// Rota para salvar o agendamento
app.post("/agendar", AgendamentoController.salvarAgendamento);

app.get("/dashboard", AgendamentoController.renderizarDashboard);
// Rotas de Ação do Dashboard (O :id vira uma variável dinâmica)
app.post("/agendamento/:id/confirmar", AgendamentoController.confirmar);
app.post("/agendamento/:id/cancelar", AgendamentoController.cancelar);
app.post("/bloquear", AgendamentoController.salvarBloqueio);

// --- ROTAS DE AUTENTICAÇÃO ---
app.get("/login", UsuarioController.renderizarLogin);
app.post("/login", UsuarioController.autenticar);

app.listen(8000, () => {
  console.log("Servidor rodando liso na porta 3000 🚀");
});
