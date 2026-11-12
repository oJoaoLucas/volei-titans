"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { Check, CircleNotch, Heartbeat, PhoneCall, ShieldCheck, TShirt, User, UsersThree } from "@phosphor-icons/react/dist/ssr";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { YesNoField } from "@/components/inscricao/YesNoField";
import { PhotoField } from "@/components/inscricao/PhotoField";
import { CategoryTiles, Field, FormSection, TermsAccept, UniformChips } from "@/components/inscricao/form-parts";
import { calculateAge, formatCpfInput, formatPhoneInput, isValidCpf, todayInSaoPaulo } from "@/lib/utils/format";
import { ADULT_AGE, RELATIONSHIP_OPTIONS, UNIFORM_SIZE_OPTIONS } from "@/lib/validation/athlete";
import { cn } from "cn";
import type { Category, Athlete } from "@/lib/types";

export type AthleteActionState = { error: string | null; ok: boolean };

const TOTAL_STEPS = 3;
const STEP_NAMES = ["Dados pessoais", "Turma e emergência", "Saúde e autorizações"];
const STEP_ANIMATION = "step-enter";

const digits = (v: string) => v.replace(/\D/g, "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Rule = { id: string; ok: boolean; message: string };

export function AthleteForm({
  mode,
  categories,
  action,
  submitLabel,
  athlete,
  photoUrl,
  defaultFee,
  prefill,
  showFee = true,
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
  /** campos de mensalidade: só para quem vê dinheiro (admin e financeiro); a comissão não vê */
  showFee?: boolean;
}) {
  const initialState: AthleteActionState = { error: null, ok: false };
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const submittingRef = useRef(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [fullName, setFullName] = useState(athlete?.full_name ?? prefill?.full_name ?? "");
  const [cpf, setCpf] = useState(formatCpfInput(athlete?.cpf ?? ""));
  const [phone, setPhone] = useState(formatPhoneInput(athlete?.phone ?? prefill?.phone ?? ""));
  const [emergencyPhone, setEmergencyPhone] = useState(formatPhoneInput(athlete?.emergency_phone ?? ""));
  const [birthDate, setBirthDate] = useState(athlete?.birth_date ?? "");
  const [guardianCpf, setGuardianCpf] = useState(formatCpfInput(athlete?.guardian_cpf ?? ""));
  const [guardianPhone, setGuardianPhone] = useState(formatPhoneInput(athlete?.guardian_phone ?? ""));

  // limites da data de nascimento: nada no futuro e nada com mais de 100 anos
  const [today] = useState(() => todayInSaoPaulo());
  const minBirth = `${Number(today.slice(0, 4)) - 100}${today.slice(4)}`;

  // menor de 18 anos precisa dos dados do responsável; maior de idade faz uma declaração
  const validBirth = /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && birthDate <= today && birthDate >= minBirth;
  const age = validBirth ? calculateAge(birthDate) : null;
  const isMinor = age !== null && age < ADULT_AGE;
  const isAdult = age !== null && age >= ADULT_AGE;

  // No link público a ficha é dividida em passos; no painel ela fica numa página só.
  const isPublic = mode === "public";
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const step1Ref = useRef<HTMLDivElement>(null);
  const step2Ref = useRef<HTMLDivElement>(null);
  const step3Ref = useRef<HTMLDivElement>(null);

  /** Regras de cada passo (só no link público). O servidor confere tudo de novo. */
  function rulesFor(n: number): Rule[] {
    const form = formRef.current;
    if (!form) return [];
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    if (n === 1) {
      return [
        { id: "full_name", ok: text("full_name").length >= 3, message: "Informe seu nome completo." },
        { id: "birth_date", ok: validBirth, message: "Informe uma data de nascimento válida." },
        { id: "cpf", ok: isValidCpf(text("cpf")), message: "Informe um CPF válido." },
        { id: "phone", ok: digits(text("phone")).length >= 10, message: "Informe seu WhatsApp com DDD." },
        { id: "email", ok: EMAIL_RE.test(text("email")), message: "Informe um e-mail válido." },
        { id: "uniform_size", ok: Boolean(text("uniform_size")), message: "Escolha o tamanho do uniforme." },
      ];
    }
    if (n === 2) {
      return [
        { id: "category_ids", ok: data.getAll("category_ids").length > 0, message: "Selecione pelo menos uma turma." },
        { id: "emergency_name", ok: text("emergency_name").length >= 2, message: "Informe o nome do contato de emergência." },
        { id: "emergency_phone", ok: digits(text("emergency_phone")).length >= 10, message: "Informe o telefone do contato com DDD." },
      ];
    }
    const rules: Rule[] = [];
    if (isMinor) {
      rules.push(
        { id: "guardian_name", ok: text("guardian_name").length >= 3, message: "Informe o nome do pai, mãe ou responsável." },
        { id: "guardian_cpf", ok: isValidCpf(text("guardian_cpf")), message: "Informe um CPF válido do responsável." },
        { id: "guardian_rg", ok: text("guardian_rg").length >= 5, message: "Informe o RG do responsável." },
        { id: "guardian_phone", ok: digits(text("guardian_phone")).length >= 10, message: "Informe o telefone do responsável com DDD." }
      );
    }
    if (isAdult) {
      rules.push({ id: "adult_declaration", ok: Boolean(data.get("adult_declaration")), message: "Marque a declaração de que você é maior de idade." });
    }
    rules.push(
      { id: "consent_terms", ok: Boolean(data.get("consent_terms")), message: "Para continuar, aceite o Termo de Responsabilidade." },
      { id: "consent_lgpd", ok: Boolean(data.get("consent_lgpd")), message: "Para continuar, aceite a Política de Privacidade." },
      { id: "consent_image", ok: Boolean(data.get("consent_image")), message: "Para continuar, marque a autorização de uso de imagem." }
    );
    return rules;
  }

  function focusError(id: string) {
    const el = document.getElementById(id) ?? document.querySelector<HTMLElement>(`[name="${id}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    if (el && "focus" in el) (el as HTMLElement).focus({ preventScroll: true });
  }

  /** Confere o passo, mostra o erro embaixo de cada campo e leva o foco ao primeiro problema. */
  function validateStep(n: number): boolean {
    const failed = rulesFor(n).filter((r) => !r.ok);
    // perguntas de saúde: se marcou "Sim", o detalhe é obrigatório (campo nativo)
    let nativeBad: HTMLTextAreaElement | null = null;
    if (n === 3) {
      nativeBad = [...(step3Ref.current?.querySelectorAll("textarea") ?? [])].find((t) => t.required && !t.value.trim()) ?? null;
    }
    setErrors(Object.fromEntries(failed.map((r) => [r.id, r.message])));
    if (failed.length > 0) {
      focusError(failed[0].id);
      return false;
    }
    if (nativeBad) {
      nativeBad.focus();
      nativeBad.reportValidity();
      return false;
    }
    return true;
  }

  /** Some com o aviso assim que a pessoa corrige o campo (sem criar avisos novos). */
  function clearFixedErrors() {
    setTimeout(() => {
      setErrors((current) => {
        if (Object.keys(current).length === 0) return current;
        const fixed = new Set(rulesFor(step).filter((r) => r.ok).map((r) => r.id));
        const next = Object.fromEntries(Object.entries(current).filter(([id]) => !fixed.has(id)));
        return Object.keys(next).length === Object.keys(current).length ? current : next;
      });
    }, 0);
  }

  function goTo(n: number) {
    setStep(n);
    setErrors({});
    const top = formRef.current ? formRef.current.getBoundingClientRect().top + window.scrollY - 24 : 0;
    window.scrollTo({ top, behavior: "smooth" });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!formRef.current || submittingRef.current) return;
    if (isPublic) {
      // Enter num campo avança o passo em vez de tentar enviar
      if (step < TOTAL_STEPS) {
        if (validateStep(step)) goTo(step + 1);
        return;
      }
      for (const n of [1, 2, 3]) {
        if (n !== step && rulesFor(n).some((r) => !r.ok)) {
          goTo(n);
          requestAnimationFrame(() => validateStep(n));
          return;
        }
      }
      if (!validateStep(step)) return;
    }
    const formData = new FormData(formRef.current);
    if (photoFile) {
      formData.set("photo", photoFile, "foto.webp");
    } else {
      formData.delete("photo");
    }
    submittingRef.current = true;
    startTransition(async () => {
      try {
        await formAction(formData);
      } finally {
        submittingRef.current = false;
      }
    });
  }

  const photoField = <PhotoField athleteName={fullName} initialPreviewUrl={photoUrl} onFileChange={setPhotoFile} />;

  const stepOne = (
    <>
      <FormSection title="Dados pessoais" icon={User}>
        {photoField}

        <Field label="Nome completo" htmlFor="full_name" error={errors.full_name}>
          <Input
            id="full_name"
            name="full_name"
            required={!isPublic}
            aria-invalid={Boolean(errors.full_name)}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Data de nascimento" htmlFor="birth_date" error={errors.birth_date}>
            <Input
              id="birth_date"
              name="birth_date"
              type="date"
              // no iPhone o campo de data tem largura mínima própria e empurra a página para os lados
              className="appearance-none text-left"
              required={!isPublic}
              min={minBirth}
              max={today}
              aria-invalid={Boolean(errors.birth_date)}
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
            />
          </Field>
          <Field label="CPF" htmlFor="cpf" error={errors.cpf}>
            <Input
              id="cpf"
              name="cpf"
              required={!isPublic}
              inputMode="numeric"
              placeholder="000.000.000-00"
              aria-invalid={Boolean(errors.cpf)}
              value={cpf}
              onChange={(e) => setCpf(formatCpfInput(e.target.value))}
            />
          </Field>
          <Field label="WhatsApp" htmlFor="phone" error={errors.phone}>
            <Input
              id="phone"
              name="phone"
              required={!isPublic}
              inputMode="numeric"
              placeholder="(00) 00000-0000"
              autoComplete="tel-national"
              aria-invalid={Boolean(errors.phone)}
              value={phone}
              onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            />
          </Field>
          <Field label={isPublic ? "E-mail" : "E-mail (opcional)"} htmlFor="email" error={errors.email}>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              placeholder="nome@email.com"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              defaultValue={athlete?.email ?? ""}
            />
          </Field>
          <Field label="Profissão (opcional)" htmlFor="profession">
            <Input id="profession" name="profession" defaultValue={athlete?.profession ?? ""} />
          </Field>
        </div>
      </FormSection>

      <FormSection title="Uniforme" icon={TShirt} hint={isPublic ? "Escolha o seu tamanho." : undefined}>
        <div>
          <UniformChips
            options={UNIFORM_SIZE_OPTIONS}
            defaultValue={athlete?.uniform_size}
            required={isPublic}
            onChange={clearFixedErrors}
          />
          {errors.uniform_size && (
            <p role="alert" className="mt-2 text-sm font-semibold text-destructive">
              {errors.uniform_size}
            </p>
          )}
        </div>
      </FormSection>
    </>
  );

  const stepTwo = (
    <>
      <FormSection title="Turma" icon={UsersThree} hint="Selecione a(s) turma(s) em que deseja participar.">
        <div>
          <CategoryTiles
            categories={categories}
            defaultIds={athlete ? athlete.categories.map((c) => c.id) : (prefill?.category_ids ?? [])}
          />
          {errors.category_ids && (
            <p role="alert" className="mt-2 text-sm font-semibold text-destructive">
              {errors.category_ids}
            </p>
          )}
        </div>
      </FormSection>

      <FormSection title="Contato de emergência" icon={PhoneCall} hint="Quem devemos chamar se você precisar de ajuda.">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Nome do contato" htmlFor="emergency_name" error={errors.emergency_name}>
            <Input
              id="emergency_name"
              name="emergency_name"
              required={!isPublic}
              aria-invalid={Boolean(errors.emergency_name)}
              defaultValue={athlete?.emergency_name}
            />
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
          <Field label="Telefone do contato" htmlFor="emergency_phone" error={errors.emergency_phone}>
            <Input
              id="emergency_phone"
              name="emergency_phone"
              required={!isPublic}
              inputMode="numeric"
              placeholder="(00) 00000-0000"
              aria-invalid={Boolean(errors.emergency_phone)}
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
      <FormSection title="Saúde" icon={Heartbeat}>
        <YesNoField
          name="continuous_med"
          question="Utiliza medicamento contínuo?"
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
          question="Tem alguma condição médica?"
          defaultChecked={athlete?.disease}
          defaultDescription={athlete?.disease_desc}
        />
      </FormSection>

      {isMinor && (
        <div className="reveal">
        <FormSection
          title="Responsável"
          icon={UsersThree}
          hint="Você é menor de 18 anos. Informe os dados do pai, mãe ou responsável legal, que também dá as autorizações abaixo."
        >
          <Field label="Nome do pai, mãe ou responsável" htmlFor="guardian_name" error={errors.guardian_name}>
            <Input
              id="guardian_name"
              name="guardian_name"
              required={!isPublic}
              aria-invalid={Boolean(errors.guardian_name)}
              defaultValue={athlete?.guardian_name ?? ""}
            />
          </Field>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="CPF do responsável" htmlFor="guardian_cpf" error={errors.guardian_cpf}>
              <Input
                id="guardian_cpf"
                name="guardian_cpf"
                required={!isPublic}
                inputMode="numeric"
                placeholder="000.000.000-00"
                aria-invalid={Boolean(errors.guardian_cpf)}
                value={guardianCpf}
                onChange={(e) => setGuardianCpf(formatCpfInput(e.target.value))}
              />
            </Field>
            <Field label="RG do responsável" htmlFor="guardian_rg" error={errors.guardian_rg}>
              <Input
                id="guardian_rg"
                name="guardian_rg"
                required={!isPublic}
                aria-invalid={Boolean(errors.guardian_rg)}
                defaultValue={athlete?.guardian_rg ?? ""}
              />
            </Field>
            <Field label="Telefone do responsável" htmlFor="guardian_phone" error={errors.guardian_phone}>
              <Input
                id="guardian_phone"
                name="guardian_phone"
                required={!isPublic}
                inputMode="numeric"
                placeholder="(00) 00000-0000"
                aria-invalid={Boolean(errors.guardian_phone)}
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(formatPhoneInput(e.target.value))}
              />
            </Field>
          </div>
        </FormSection>
        </div>
      )}

      {mode === "admin" && showFee && (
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
        <FormSection title="Autorizações" icon={ShieldCheck}>
          <div className="divide-y divide-border">
            {isAdult && (
              <ConsentRow name="adult_declaration" error={errors.adult_declaration}>
                Declaro que sou maior de idade (18 anos ou mais).
              </ConsentRow>
            )}
            <TermsAccept name="consent_terms" error={errors.consent_terms} />
            <ConsentRow name="consent_lgpd" error={errors.consent_lgpd}>
              Li e concordo com a{" "}
              <a href="/privacidade" target="_blank" rel="noreferrer" className="font-semibold text-gold underline">
                Política de Privacidade
              </a>{" "}
              e com o tratamento dos meus dados, inclusive os dados de saúde, conforme informado.
            </ConsentRow>
            <ConsentRow name="consent_image" error={errors.consent_image}>
              Autorizo o uso da minha imagem em fotos e vídeos do time.
            </ConsentRow>
          </div>
        </FormSection>
      )}
    </>
  );

  return (
    <form
      ref={formRef}
      // sem isso, um toque antes do React carregar manda os campos (CPF, telefone) na URL
      method="post"
      onSubmit={handleSubmit}
      onInput={isPublic ? clearFixedErrors : undefined}
      onClick={isPublic ? clearFixedErrors : undefined}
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
          <Progress step={step} />

          <div ref={step1Ref} hidden={step !== 1} className={cn("flex flex-col gap-10", STEP_ANIMATION)}>
            {stepOne}
          </div>
          <div ref={step2Ref} hidden={step !== 2} className={cn("flex flex-col gap-10", STEP_ANIMATION)}>
            {stepTwo}
          </div>
          <div ref={step3Ref} hidden={step !== 3} className={cn("flex flex-col gap-10", STEP_ANIMATION)}>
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

      {state.error && (
        <p role="alert" className="rounded-2xl bg-destructive/10 px-4 py-3 text-base font-semibold text-destructive">
          {isPublic ? `Não foi possível enviar sua inscrição. ${state.error}` : state.error}
        </p>
      )}

      {isPublic ? (
        <div className="flex gap-3">
          {step > 1 && (
            <Button type="button" variant="outline" size="lg" className="px-5" onClick={() => goTo(step - 1)} disabled={isPending}>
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
            <Button type="submit" size="lg" variant="gold" className="flex-1 px-4" disabled={isPending}>
              {isPending ? (
                <>
                  <CircleNotch className="size-5 animate-spin" /> Enviando...
                </>
              ) : (
                submitLabel
              )}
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

function ConsentRow({ name, error, children }: { name: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex cursor-pointer items-start gap-3 py-3.5">
        <Checkbox name={name} required className="mt-0.5" />
        <span className="leading-snug">{children}</span>
      </label>
      {error && (
        <p role="alert" className="text-sm font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Progresso: "Etapa X de 3" com barra no celular; passos numerados com ✓ no computador. */
function Progress({ step }: { step: number }) {
  return (
    <div aria-label="Progresso da inscrição">
      <div className="md:hidden">
        <p className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">
            Etapa {step} de {TOTAL_STEPS}
          </span>
          <span className="text-muted-foreground">{STEP_NAMES[step - 1]}</span>
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
          aria-valuenow={step}
        >
          <div
            className="h-full rounded-full bg-gold transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      <ol className="hidden items-center md:flex">
        {STEP_NAMES.map((name, i) => {
          const n = i + 1;
          const done = n < step;
          const current = n === step;
          return (
            <li key={name} className="flex flex-1 items-center last:flex-none" aria-current={current ? "step" : undefined}>
              <span className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition-colors",
                    done && "border-gold bg-gold text-gold-foreground",
                    current && "border-gold text-gold",
                    !done && !current && "border-input text-muted-foreground"
                  )}
                >
                  {done ? <Check className="check-pop size-4" weight="bold" /> : n}
                </span>
                <span className={cn("text-sm font-semibold", current ? "text-foreground" : "text-muted-foreground")}>{name}</span>
              </span>
              {n < TOTAL_STEPS && <span className={cn("mx-3 h-px flex-1", done ? "bg-gold" : "bg-border")} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
