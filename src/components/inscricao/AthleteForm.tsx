"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { YesNoField } from "@/components/inscricao/YesNoField";
import { PhotoField } from "@/components/inscricao/PhotoField";
import { CategoryTiles, Field, FormSection } from "@/components/inscricao/form-parts";
import { TERMO_PARAGRAFOS, TERMO_TITULO } from "@/lib/terms";
import { calculateAge, formatCpfInput, formatPhoneInput } from "@/lib/utils/format";
import { ADULT_AGE, RELATIONSHIP_OPTIONS, UNIFORM_SIZE_OPTIONS } from "@/lib/validation/athlete";
import type { Category, Athlete } from "@/lib/types";

export type AthleteActionState = { error: string | null; ok: boolean };

const TOTAL_STEPS = 3;

const CONSENTS = [
  { name: "consent_lgpd", text: "Concordo com o uso dos meus dados conforme a LGPD e a Política de privacidade." },
  { name: "consent_terms", text: "Li e aceito o termo de responsabilidade acima e assumo os riscos da prática esportiva." },
  { name: "consent_image", text: "Autorizo o uso da minha imagem em fotos e vídeos do time." },
];

export function AthleteForm({
  mode,
  categories,
  action,
  submitLabel,
  athlete,
  photoUrl,
  defaultFee,
  prefill,
}: {
  mode: "public" | "admin";
  categories: Category[];
  action: (prev: AthleteActionState, formData: FormData) => Promise<AthleteActionState>;
  submitLabel: string;
  athlete?: Athlete;
  photoUrl?: string | null;
  /** padrão das configurações, mostrado como sugestão nos campos de mensalidade (só admin) */
  defaultFee?: { amount: number; dueDay: number };
  /** dados iniciais para cadastrar alguém que veio de uma aula experimental (só admin) */
  prefill?: { full_name?: string; phone?: string; category_ids?: string[] };
}) {
  const initialState: AthleteActionState = { error: null, ok: false };
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [fullName, setFullName] = useState(athlete?.full_name ?? prefill?.full_name ?? "");
  const [cpf, setCpf] = useState(formatCpfInput(athlete?.cpf ?? ""));
  const [phone, setPhone] = useState(formatPhoneInput(athlete?.phone ?? prefill?.phone ?? ""));
  const [emergencyPhone, setEmergencyPhone] = useState(formatPhoneInput(athlete?.emergency_phone ?? ""));
  const [birthDate, setBirthDate] = useState(athlete?.birth_date ?? "");
  const [guardianCpf, setGuardianCpf] = useState(formatCpfInput(athlete?.guardian_cpf ?? ""));
  const [guardianPhone, setGuardianPhone] = useState(formatPhoneInput(athlete?.guardian_phone ?? ""));

  // menor de 18 anos precisa dos dados do responsável; maior de idade faz uma declaração
  const age = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) ? calculateAge(birthDate) : null;
  const isMinor = age !== null && age < ADULT_AGE;
  const isAdult = age !== null && age >= ADULT_AGE;

  // No link público a ficha é dividida em passos curtos; no painel ela fica numa página só.
  const isPublic = mode === "public";
  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState<string | null>(null);
  const step1Ref = useRef<HTMLDivElement>(null);
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);
  const stepRefs = [step1Ref, step2Ref, step3Ref];

  /** Confere só os campos do passo. Os checkboxes do Radix são checados na mão (o balão nativo não aparece neles). */
  function validateStep(n: number, report = true): boolean {
    const el = stepRefs[n - 1].current;
    const form = formRef.current;
    if (!el || !form) return true;
    const data = new FormData(form);
    // as turmas aparecem antes dos campos do passo 2, então são conferidas primeiro
    if (n === 2 && data.getAll("category_ids").length === 0) {
      if (report) setStepError("Escolha pelo menos uma turma.");
      return false;
    }
    const controls = el.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
    for (const control of controls) {
      if (control.getAttribute("aria-hidden") === "true" || control.type === "hidden") continue;
      if (!control.checkValidity()) {
        if (report) control.reportValidity();
        return false;
      }
    }
    if (n === 3 && isAdult && isPublic && !data.get("adult_declaration")) {
      if (report) setStepError("Marque a declaração de que você é maior de idade.");
      return false;
    }
    if (n === 3 && !(data.get("consent_lgpd") && data.get("consent_terms") && data.get("consent_image"))) {
      if (report) setStepError("Marque as três autorizações para enviar a inscrição.");
      return false;
    }
    if (report) setStepError(null);
    return true;
  }

  function goTo(n: number) {
    setStep(n);
    setStepError(null);
    const top = formRef.current ? formRef.current.getBoundingClientRect().top + window.scrollY - 24 : 0;
    window.scrollTo({ top, behavior: "smooth" });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formRef.current) return;
    if (isPublic) {
      // Enter num campo avança o passo em vez de tentar enviar
      if (step < TOTAL_STEPS) {
        if (validateStep(step)) goTo(step + 1);
        return;
      }
      for (const n of [1, 2, 3]) {
        if (!validateStep(n, n === step)) {
          if (n !== step) {
            goTo(n);
            requestAnimationFrame(() => validateStep(n));
          }
          return;
        }
      }
    }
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

  const photoField = <PhotoField athleteName={fullName} initialPreviewUrl={photoUrl} onFileChange={setPhotoFile} />;

  // e-mail, profissão e uniforme são opcionais: no link público ficam recolhidos
  const optionalFields = (
    <>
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
    </>
  );

  const stepOne = (
    <FormSection title="Seus dados">
      {!isPublic && photoField}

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
          <Input
            id="birth_date"
            name="birth_date"
            type="date"
            required
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
          />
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
        {!isPublic && optionalFields}
      </div>

      {isPublic && (
        <details className="group rounded-2xl border border-border">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 font-semibold [&::-webkit-details-marker]:hidden">
            Foto e mais dados (opcional)
            <CaretDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="flex flex-col gap-4 px-4 pt-1 pb-4">
            {photoField}
            <div className="grid gap-4 md:grid-cols-2">{optionalFields}</div>
          </div>
        </details>
      )}
    </FormSection>
  );

  const stepTwo = (
    <>
      <FormSection title="Turmas" hint="Marque todas em que você treina. Pode ser mais de uma.">
        <CategoryTiles
          categories={categories}
          defaultIds={athlete ? athlete.categories.map((c) => c.id) : (prefill?.category_ids ?? [])}
        />
      </FormSection>

      <FormSection title="Em caso de emergência">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nome do contato" htmlFor="emergency_name">
            <Input id="emergency_name" name="emergency_name" required defaultValue={athlete?.emergency_name} />
          </Field>
          <Field label="Parentesco (opcional)" htmlFor="emergency_relationship">
            <Select name="emergency_relationship" defaultValue={athlete?.emergency_relationship ?? undefined}>
              <SelectTrigger id="emergency_relationship" className="w-full">
                <SelectValue placeholder="Escolha" />
              </SelectTrigger>
              <SelectContent>
                {RELATIONSHIP_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
    </>
  );

  const stepThree = (
    <>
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

      {isMinor && (
        <FormSection
          title="Responsável"
          hint="Você é menor de 18 anos. Informe os dados do pai, mãe ou responsável legal, que também dá as autorizações abaixo."
        >
          <Field label="Nome do pai, mãe ou responsável" htmlFor="guardian_name">
            <Input id="guardian_name" name="guardian_name" required defaultValue={athlete?.guardian_name ?? ""} />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="CPF do responsável" htmlFor="guardian_cpf">
              <Input
                id="guardian_cpf"
                name="guardian_cpf"
                required
                inputMode="numeric"
                placeholder="000.000.000-00"
                value={guardianCpf}
                onChange={(e) => setGuardianCpf(formatCpfInput(e.target.value))}
              />
            </Field>
            <Field label="RG do responsável" htmlFor="guardian_rg">
              <Input id="guardian_rg" name="guardian_rg" required defaultValue={athlete?.guardian_rg ?? ""} />
            </Field>
            <Field label="Telefone do responsável" htmlFor="guardian_phone">
              <Input
                id="guardian_phone"
                name="guardian_phone"
                required
                inputMode="numeric"
                placeholder="(19) 99999-9999"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(formatPhoneInput(e.target.value))}
              />
            </Field>
          </div>
        </FormSection>
      )}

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

      {isPublic && (
        <FormSection title="Autorizações">
          <div className="rounded-2xl border border-border bg-secondary/40 p-4">
            <h3 className="font-semibold">{TERMO_TITULO}</h3>
            <div className="mt-2 flex max-h-56 flex-col gap-2.5 overflow-y-auto pr-1 text-sm leading-relaxed text-muted-foreground">
              {TERMO_PARAGRAFOS.map((paragraph, i) => (
                <p key={i}>
                  <span className="font-semibold text-foreground">{i + 1}.</span> {paragraph}
                </p>
              ))}
            </div>
            <p className="mt-3 text-sm">
              <a href="/termos" target="_blank" rel="noreferrer" className="font-semibold text-gold underline">
                Termos de uso
              </a>
              {" · "}
              <a href="/privacidade" target="_blank" rel="noreferrer" className="font-semibold text-gold underline">
                Política de privacidade
              </a>
            </p>
          </div>
          <div className="divide-y divide-border">
            {isAdult && (
              <label className="flex cursor-pointer items-start gap-3 py-3.5">
                <Checkbox name="adult_declaration" required className="mt-0.5" />
                <span className="leading-snug">Declaro que sou maior de idade (18 anos ou mais).</span>
              </label>
            )}
            {CONSENTS.map((c) => (
              <label key={c.name} className="flex cursor-pointer items-start gap-3 py-3.5">
                <Checkbox name={c.name} required className="mt-0.5" />
                <span className="leading-snug">{c.text}</span>
              </label>
            ))}
          </div>
        </FormSection>
      )}
    </>
  );

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate={isPublic}
      className={isPublic ? "flex flex-col gap-8" : "flex flex-col gap-10"}
    >
      {/* honeypot: invisível para pessoas, robôs costumam preencher todo campo */}
      {isPublic && (
        <div aria-hidden="true" className="absolute -left-[9999px]" tabIndex={-1}>
          <label>
            Deixe em branco
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      )}

      {isPublic ? (
        <>
          <div>
            <p className="font-semibold">
              Passo {step} de {TOTAL_STEPS}
            </p>
            <div
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
              role="progressbar"
              aria-valuemin={1}
              aria-valuemax={TOTAL_STEPS}
              aria-valuenow={step}
              aria-label="Progresso da inscrição"
            >
              <div
                className="h-full rounded-full bg-gold transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
              />
            </div>
          </div>

          <div ref={step1Ref} hidden={step !== 1} className="flex flex-col gap-10">
            {stepOne}
          </div>
          <div ref={step2Ref} hidden={step !== 2} className="flex flex-col gap-10">
            {stepTwo}
          </div>
          <div ref={step3Ref} hidden={step !== 3} className="flex flex-col gap-10">
            {stepThree}
          </div>
        </>
      ) : (
        <>
          {stepOne}
          {stepTwo}
          {stepThree}
        </>
      )}

      {(stepError || state.error) && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive">
          {stepError ?? state.error}
        </p>
      )}

      {isPublic ? (
        <div className="flex gap-3">
          {step > 1 && (
            <Button type="button" variant="outline" size="lg" onClick={() => goTo(step - 1)}>
              Voltar
            </Button>
          )}
          {step < TOTAL_STEPS ? (
            <Button
              type="button"
              size="lg"
              className="flex-1"
              onClick={() => {
                if (validateStep(step)) goTo(step + 1);
              }}
            >
              Continuar
            </Button>
          ) : (
            <Button type="submit" size="lg" variant="gold" className="flex-1" disabled={isPending}>
              {isPending ? "Enviando..." : submitLabel}
            </Button>
          )}
        </div>
      ) : (
        <Button type="submit" size="lg" className="w-full" disabled={isPending}>
          {isPending ? "Enviando..." : submitLabel}
        </Button>
      )}
    </form>
  );
}
