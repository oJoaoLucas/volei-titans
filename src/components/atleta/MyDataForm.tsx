"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { updateMyDataAction, type FormState } from "@/app/atleta/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPhoneInput } from "@/lib/utils/format";

const initial: FormState = { error: null };

type Values = {
  phone: string;
  email: string;
  emergency_name: string;
  emergency_relationship: string;
  emergency_phone: string;
};

/** O que o atleta corrige sozinho: contato dele e o contato de urgência. */
export function MyDataForm({ defaults }: { defaults: Values }) {
  const [state, formAction, isPending] = useActionState(updateMyDataAction, initial);
  const [phone, setPhone] = useState(defaults.phone);
  const [emergencyPhone, setEmergencyPhone] = useState(defaults.emergency_phone);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-heading tracking-wide">Meu contato</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Celular / WhatsApp</Label>
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" value={phone}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))} required className="h-10" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none"
            defaultValue={defaults.email} className="h-10" />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-xl font-heading tracking-wide">Contato de urgência</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="emergency_name">Nome</Label>
          <Input id="emergency_name" name="emergency_name" autoComplete="off" defaultValue={defaults.emergency_name} required className="h-10" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="emergency_relationship">Parentesco</Label>
          <Input id="emergency_relationship" name="emergency_relationship" autoComplete="off" placeholder="Ex: mãe, esposa, irmão"
            defaultValue={defaults.emergency_relationship} className="h-10" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="emergency_phone">Telefone</Label>
          <Input id="emergency_phone" name="emergency_phone" type="tel" inputMode="tel" autoComplete="off" value={emergencyPhone}
            onChange={(e) => setEmergencyPhone(formatPhoneInput(e.target.value))} required className="h-10" />
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-destructive/15 px-4 py-3 font-semibold text-destructive">{state.error}</p>
      )}
      {state.ok && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-emerald-500/15 px-4 py-3 font-semibold text-emerald-300">
          <CheckCircle className="size-5 shrink-0" weight="fill" /> Dados salvos.
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg" variant="gold" className="h-10 min-w-0 flex-1" disabled={isPending}>
          {isPending ? "Salvando..." : "Salvar"}
        </Button>
        <Button asChild size="lg" variant="outline" className="h-10 min-w-0 flex-1">
          <Link href="/atleta">Voltar</Link>
        </Button>
      </div>
    </form>
  );
}
