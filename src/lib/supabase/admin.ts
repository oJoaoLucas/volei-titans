import "server-only";
import { createClient } from "@supabase/supabase-js";

/**
 * Cliente Supabase com a service_role key — só pode ser importado em código
 * de servidor (server actions, route handlers, server components). Como não
 * existe Supabase Auth nesse projeto, TODO acesso ao banco passa por aqui,
 * sempre depois de validar a sessão do admin (ver src/lib/auth/session.ts).
 *
 * O `import "server-only"` faz o build falhar se algum componente client
 * tentar importar esse arquivo por engano.
 */

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  throw new Error(
    "Faltam as variáveis NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY no .env.local"
  );
}

export const supabaseAdmin = createClient(url, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});
