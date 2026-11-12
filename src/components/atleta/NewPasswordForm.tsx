"use client";

import { useActionState } from "react";
import { changePasswordAction, type FormState } from "@/app/atleta/actions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/atleta/PasswordInput";

const initial: FormState = { error: null };

/**
 * Criar a própria senha. O campo escondido com o CPF (autocomplete="username") faz o gerenciador de
 * senhas do celular salvar a senha nova junto do CPF certo; os campos usam autocomplete="new-password",
 * e o iPhone/Android também oferece uma senha forte pronta.
 */
export function NewPasswordForm({ cpfFormatted }: { cpfFormatted: string }) {
  const [state, formAction, isPending] = useActionState(changePasswordAction, initial);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="text" name="username" autoComplete="username" value={cpfFormatted} readOnly hidden />
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Senha nova</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          minLength={6}
          required
          aria-describedby="password-hint"
          className="h-11 rounded-full px-5 text-base"
        />
        <p id="password-hint" className="text-sm text-muted-foreground">
          Pelo menos 6 caracteres. Não use o CPF nem a data de nascimento.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm">Repita a senha</Label>
        <PasswordInput
          id="confirm"
          name="confirm"
          autoComplete="new-password"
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
        {isPending ? "Salvando..." : "Salvar minha senha"}
      </Button>
    </form>
  );
}
