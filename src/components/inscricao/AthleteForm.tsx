"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { YesNoField } from "@/components/inscricao/YesNoField";
import { PhotoField } from "@/components/inscricao/PhotoField";
import { formatCpfInput, formatPhoneInput } from "@/lib/utils/format";
import { UNIFORM_SIZE_OPTIONS } from "@/lib/validation/athlete";
import type { Category, Athlete } from "@/lib/types";

export type AthleteActionState = { error: string | null; ok: boolean };

export function AthleteForm({
  mode,
  categories,
  action,
  submitLabel,
  athlete,
  photoUrl,
}: {
  mode: "public" | "admin";
  categories: Category[];
  action: (prev: AthleteActionState, formData: FormData) => Promise<AthleteActionState>;
  submitLabel: string;
  athlete?: Athlete;
  photoUrl?: string | null;
}) {
  const initialState: AthleteActionState = { error: null, ok: false };
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [fullName, setFullName] = useState(athlete?.full_name ?? "");
  const [cpf, setCpf] = useState(athlete?.cpf ?? "");
  const [phone, setPhone] = useState(athlete?.phone ?? "");
  const [emergencyPhone, setEmergencyPhone] = useState(athlete?.emergency_phone ?? "");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formRef.current) return;
    const formData = new FormData(formRef.current);
    if (photoFile) {
      formData.set("photo", photoFile, "foto.webp");
    } else {
      formData.delete("photo");
    }
    startTransition(() => {
      formAction(formData);
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-6">
      {/* honeypot — invisível para gente, bots costumam preencher todo campo */}
      {mode === "public" && (
        <div aria-hidden="true" className="absolute -left-[9999px]" tabIndex={-1}>
          <label>
            Deixe em branco
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      )}

      <PhotoField athleteName={fullName} initialPreviewUrl={photoUrl} onFileChange={setPhotoFile} />

      <div className="flex flex-col gap-2">
        <Label htmlFor="full_name">Nome completo</Label>
        <Input
          id="full_name"
          name="full_name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          autoComplete="name"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="birth_date">Data de nascimento</Label>
        <Input
          id="birth_date"
          name="birth_date"
          type="date"
          required
          defaultValue={athlete?.birth_date}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="phone">Telefone</Label>
        <Input
          id="phone"
          name="phone"
          required
          inputMode="numeric"
          placeholder="(19) 99999-9999"
          value={phone}
          onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="email">E-mail (opcional)</Label>
        <Input id="email" name="email" type="email" defaultValue={athlete?.email ?? ""} />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="cpf">CPF</Label>
        <Input
          id="cpf"
          name="cpf"
          required
          inputMode="numeric"
          placeholder="000.000.000-00"
          value={cpf}
          onChange={(e) => setCpf(formatCpfInput(e.target.value))}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="profession">Profissão (opcional)</Label>
        <Input id="profession" name="profession" defaultValue={athlete?.profession ?? ""} />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-base font-semibold">
          Em quais turmas você treina? <span className="font-normal text-muted-foreground">(pode marcar mais de uma)</span>
        </legend>
        <div className="flex flex-col gap-2">
          {categories.map((c) => (
            <label
              key={c.id}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-field border border-input px-3.5 py-2.5"
            >
              <Checkbox
                name="category_ids"
                value={c.id}
                defaultChecked={athlete?.categories.some((ac) => ac.id === c.id)}
              />
              <span className="text-base font-semibold">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="emergency_name">Contato de urgência — nome</Label>
        <Input
          id="emergency_name"
          name="emergency_name"
          required
          defaultValue={athlete?.emergency_name}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="emergency_phone">Contato de urgência — telefone</Label>
        <Input
          id="emergency_phone"
          name="emergency_phone"
          required
          inputMode="numeric"
          placeholder="(19) 99999-9999"
          value={emergencyPhone}
          onChange={(e) => setEmergencyPhone(formatPhoneInput(e.target.value))}
        />
      </div>

      <YesNoField
        name="continuous_med"
        question="Toma algum medicamento contínuo?"
        defaultChecked={athlete?.continuous_med}
        defaultDescription={athlete?.continuous_med_desc}
      />
      <YesNoField
        name="drug_allergy"
        question="Tem alergia a algum remédio?"
        defaultChecked={athlete?.drug_allergy}
        defaultDescription={athlete?.drug_allergy_desc}
      />
      <YesNoField
        name="disease"
        question="Tem alguma doença?"
        defaultChecked={athlete?.disease}
        defaultDescription={athlete?.disease_desc}
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="uniform_size">Tamanho de uniforme (opcional)</Label>
        <Select name="uniform_size" defaultValue={athlete?.uniform_size ?? undefined}>
          <SelectTrigger id="uniform_size" className="w-full">
            <SelectValue placeholder="Escolha o tamanho" />
          </SelectTrigger>
          <SelectContent>
            {UNIFORM_SIZE_OPTIONS.map((size) => (
              <SelectItem key={size} value={size}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {mode === "public" && (
        <div className="flex flex-col gap-4 rounded-card border border-border bg-card/50 p-4">
          <label className="flex items-start gap-3">
            <Checkbox name="consent_lgpd" required className="mt-0.5" />
            <span>Concordo com o uso dos meus dados conforme a LGPD.</span>
          </label>
          <label className="flex items-start gap-3">
            <Checkbox name="consent_terms" required className="mt-0.5" />
            <span>Li e aceito o termo de responsabilidade do Titans Araras.</span>
          </label>
          <label className="flex items-start gap-3">
            <Checkbox name="consent_image" required className="mt-0.5" />
            <span>Autorizo o uso da minha imagem em fotos e vídeos do time.</span>
          </label>
        </div>
      )}

      {state.error && (
        <p role="alert" className="text-base font-semibold text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={isPending}>
        {isPending ? "Enviando..." : submitLabel}
      </Button>
    </form>
  );
}
