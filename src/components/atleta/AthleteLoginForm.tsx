"use client";

import { useActionState, useState } from "react";
import { athleteLoginAction, type FormState } from "@/app/atleta/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/atleta/PasswordInput";
import { formatCpfInput } from "@/lib/utils/format";

const initial: FormState = { error: null };

/**
 * Entrar com CPF e senha. Os nomes e o autocomplete dos campos (username / current-password) fazem
 * o iPhone e o Android oferecerem "salvar senha" e preencherem sozinhos nas próximas vezes.
 */
export function AthleteLoginForm() {
  const [state, formAction, isPending] = useActionState(athleteLoginAction, initial);
  const [cpf, setCpf] = useState("");

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Label htmlFor="cpf">CPF</Label>
        <Input
          id="cpf"
          name="cpf"
          inputMode="numeric"
          autoComplete="username"
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(e) => setCpf(formatCpfInput(e.target.value))}
          required
          className="h-11 rounded-full px-5 text-base tracking-wide"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Senha</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="current-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          className="h-11 rounded-full px-5 text-base"
        />
      </div>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-destructive/15 px-4 py-3 font-semibold text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" variant="gold" className="h-11 w-full text-base" disabled={isPending}>
        {isPending ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}
