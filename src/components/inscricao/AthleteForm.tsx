"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { YesNoField } from "@/components/inscricao/YesNoField";
import { PhotoField } from "@/components/inscricao/PhotoField";
import { formatCpfInput, formatPhoneInput } from "@/lib/utils/format";
import { UNIFORM_SIZE_OPTIONS } from "@/lib/validation/athlete";
import type { Category, Athlete } from "@/lib/types";

export type AthleteActionState = { error: string | null; ok: boolean };

function FormSection({ id, title, hint, children }: { id?: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-4">
      <div>
        <h2 className="text-4xl">{title}</h2>
        {hint && <p className="mt-1 text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export function AthleteForm({
  mode,
  categories,
  action,
  submitLabel,
  athlete,
  photoUrl,
  defaultFee,
}: {
  mode: "public" | "admin";
  categories: Category[];
  action: (prev: AthleteActionState, formData: FormData) => Promise<AthleteActionState>;
  submitLabel: string;
  athlete?: Athlete;
  photoUrl?: string | null;
  /** padrão das configurações, mostrado como sugestão nos campos de mensalidade (só admin) */
  defaultFee?: { amount: number; dueDay: number };
}) {
  const initialState: AthleteActionState = { error: null, ok: false };
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [fullName, setFullName] = useState(athlete?.full_name ?? "");
  const [cpf, setCpf] = useState(formatCpfInput(athlete?.cpf ?? ""));
  const [phone, setPhone] = useState(formatPhoneInput(athlete?.phone ?? ""));
  const [emergencyPhone, setEmergencyPhone] = useState(formatPhoneInput(athlete?.emergency_phone ?? ""));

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
    <form ref={formRef} onSubmit={handleSubmit} className="flex flex-col gap-10">
      {/* honeypot: invisível para pessoas, robôs costumam preencher todo campo */}
      {mode === "public" && (
        <div aria-hidden="true" className="absolute -left-[9999px]" tabIndex={-1}>
          <label>
            Deixe em branco
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      )}

      <FormSection title="Seus dados">
        <PhotoField athleteName={fullName} initialPreviewUrl={photoUrl} onFileChange={setPhotoFile} />

        <Field label="Nome completo" htmlFor="full_name">
          <Input
            id="full_name"
            name="full_name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Data de nascimento" htmlFor="birth_date">
            <Input id="birth_date" name="birth_date" type="date" required defaultValue={athlete?.birth_date} />
          </Field>
          <Field label="CPF" htmlFor="cpf">
            <Input
              id="cpf"
              name="cpf"
              required
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCpfInput(e.target.value))}
            />
          </Field>
          <Field label="Telefone (WhatsApp)" htmlFor="phone">
            <Input
              id="phone"
              name="phone"
              required
              inputMode="numeric"
              placeholder="(19) 99999-9999"
              value={phone}
              onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            />
          </Field>
          <Field label="E-mail (opcional)" htmlFor="email">
            <Input id="email" name="email" type="email" defaultValue={athlete?.email ?? ""} />
          </Field>
          <Field label="Profissão (opcional)" htmlFor="profession">
            <Input id="profession" name="profession" defaultValue={athlete?.profession ?? ""} />
          </Field>
          <Field label="Tamanho de uniforme (opcional)" htmlFor="uniform_size">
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
          </Field>
        </div>
      </FormSection>

      <FormSection title="Turmas" hint="Marque todas em que você treina. Pode ser mais de uma.">
        <div className="grid gap-2.5 md:grid-cols-2">
          {categories.map((c) => (
            <label
              key={c.id}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-input px-4 py-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10"
            >
              <Checkbox
                name="category_ids"
                value={c.id}
                defaultChecked={athlete?.categories.some((ac) => ac.id === c.id)}
              />
              <span className="text-base leading-tight font-semibold">{c.name}</span>
            </label>
          ))}
        </div>
      </FormSection>

      <FormSection title="Em caso de emergência">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nome do contato" htmlFor="emergency_name">
            <Input id="emergency_name" name="emergency_name" required defaultValue={athlete?.emergency_name} />
          </Field>
          <Field label="Telefone do contato" htmlFor="emergency_phone">
            <Input
              id="emergency_phone"
              name="emergency_phone"
              required
              inputMode="numeric"
              placeholder="(19) 99999-9999"
              value={emergencyPhone}
              onChange={(e) => setEmergencyPhone(formatPhoneInput(e.target.value))}
            />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Saúde">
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
      </FormSection>

      {mode === "admin" && (
        <FormSection
          id="mensalidade"
          title="Mensalidade"
          hint="Valor e dia de vencimento desse atleta. Deixe em branco para usar o padrão das configurações."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Valor (R$)" htmlFor="fee_amount">
              <Input
                id="fee_amount"
                name="fee_amount"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                defaultValue={athlete?.fee_amount ?? ""}
                placeholder={defaultFee ? `Padrão: ${defaultFee.amount.toFixed(2).replace(".", ",")}` : "Ex: 100,00"}
              />
            </Field>
            <Field label="Dia do vencimento" htmlFor="fee_due_day">
              <Input
                id="fee_due_day"
                name="fee_due_day"
                type="number"
                min={1}
                max={28}
                inputMode="numeric"
                defaultValue={athlete?.fee_due_day ?? ""}
                placeholder={defaultFee ? `Padrão: dia ${defaultFee.dueDay}` : "Ex: 10"}
              />
            </Field>
          </div>
        </FormSection>
      )}

      {mode === "public" && (
        <FormSection title="Autorizações">
          <div className="flex flex-col gap-3">
            {[
              { name: "consent_lgpd", text: "Concordo com o uso dos meus dados conforme a LGPD." },
              { name: "consent_terms", text: "Li e aceito o termo de responsabilidade do Titans Araras." },
              { name: "consent_image", text: "Autorizo o uso da minha imagem em fotos e vídeos do time." },
            ].map((c) => (
              <label
                key={c.name}
                className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 border-input px-4 py-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/10"
              >
                <Checkbox name={c.name} required />
                <span className="leading-snug">{c.text}</span>
              </label>
            ))}
          </div>
        </FormSection>
      )}

      {state.error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive">
          {state.error}
        </p>
      )}

      <Button type="submit" size="lg" variant={mode === "public" ? "gold" : "default"} className="w-full" disabled={isPending}>
        {isPending ? "Enviando..." : submitLabel}
      </Button>
    </form>
  );
}
