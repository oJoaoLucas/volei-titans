"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { CaretDown, Eye, EyeSlash } from "@phosphor-icons/react/dist/ssr";
import { loginAction, type LoginState } from "@/app/admin/entrar/actions";
import { ROLE_LABEL, ROLES, type Role } from "@/lib/auth/roles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: LoginState = { error: null };
// só lembra QUEM entrou por último neste aparelho (nunca a senha), para não escolher toda vez
const LAST_USER_KEY = "titans_ultimo_usuario";

/** Login do painel no jeito do sistema do Jura: escolhe o usuário na bandeja e digita a senha dele. */
export function LoginForm() {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [role, setRole] = useState<Role | "">("");
  const [show, setShow] = useState(false);
  const password = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const last = localStorage.getItem(LAST_USER_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lê o navegador só depois de montar (sem diferença no SSR)
      if (last && (ROLES as string[]).includes(last)) setRole(last as Role);
    } catch {}
  }, []);

  // erro: limpa e volta o foco pra senha
  useEffect(() => {
    if (state.error && password.current) {
      password.current.value = "";
      password.current.focus();
    }
  }, [state]);

  function choose(next: Role | "") {
    setRole(next);
    try {
      if (next) localStorage.setItem(LAST_USER_KEY, next);
    } catch {}
    if (next) requestAnimationFrame(() => password.current?.focus());
  }

  return (
    <form
      // envio manual: com action direto o React limpa o formulário e o usuário escolhido sumia no erro
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="role">Usuário</Label>
        <div className="relative">
          <select
            id="role"
            name="role"
            required
            value={role}
            onChange={(e) => choose(e.target.value as Role | "")}
            className="h-11 w-full appearance-none rounded-full border border-input bg-card pr-11 pl-5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <option value="" disabled>Escolha...</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
          <CaretDown className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-muted-foreground" weight="bold" />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Senha</Label>
        <div className="relative">
          <Input
            ref={password}
            id="password"
            name="password"
            type={show ? "text" : "password"}
            required
            autoComplete="current-password"
            aria-invalid={!!state.error}
            className="h-11 rounded-full pr-12 pl-5 text-base"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Esconder senha" : "Mostrar senha"}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
          >
            {show ? <EyeSlash className="size-5" /> : <Eye className="size-5" />}
          </button>
        </div>
      </div>

      {state.error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" className="mt-1 w-full" disabled={isPending}>
        {isPending ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}
