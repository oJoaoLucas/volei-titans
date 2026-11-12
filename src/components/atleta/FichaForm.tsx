"use client";

import { useActionState, useRef, useState } from "react";
import imageCompression from "browser-image-compression";
import { CaretLeft, CaretRight, FileArrowUp } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { submitFichaAction, type FichaFormState } from "@/app/atleta/ficha-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SignaturePad } from "@/components/atleta/SignaturePad";
import { PREGNANCY_QUESTION, SCREENING_QUESTIONS, TERMS, ADULT_DECLARATION, GUARDIAN_DECLARATION } from "@/lib/terms-v2";
import { formatCpfInput } from "@/lib/utils/format";

const initial: FichaFormState = { error: null };
const STEPS = ["Dados", "Saúde", "Termos"] as const;

type Defaults = {
  rg: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  district: string;
  city: string;
  state: string;
};

/** SIM / NÃO com rádio de verdade (vai no FormData e o navegador cobra se ficar sem resposta). */
function Choice({ name, question, value, onChange, required = true, options = [["nao", "Não"], ["sim", "Sim"]] }: {
  name: string;
  question: string;
  value?: string;
  onChange?: (v: string) => void;
  required?: boolean;
  options?: [string, string][];
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 text-sm leading-snug font-semibold">{question}</legend>
      <div className="flex gap-2">
        {options.map(([v, label]) => (
          <label key={v} className="flex-1">
            <input type="radio" name={name} value={v} required={required} className="peer sr-only"
              checked={value === undefined ? undefined : value === v} onChange={() => onChange?.(v)} />
            <span className="flex h-10 cursor-pointer items-center justify-center rounded-field border border-input text-sm font-bold transition-colors peer-checked:border-gold peer-checked:bg-gold peer-checked:text-gold-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Ficha completa em 3 etapas, pensada para o celular. Todos os campos ficam no mesmo formulário (as etapas
 * só escondem), então o envio leva tudo de uma vez; "Continuar" confere os campos da etapa antes de andar.
 */
export function FichaForm({ defaults, minor }: { defaults: Defaults; minor: boolean }) {
  const [state, formAction, isPending] = useActionState(submitFichaAction, initial);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [cepMsg, setCepMsg] = useState<string | null>(null);
  const [fileMsg, setFileMsg] = useState<string | null>(null);
  const [guardianCpf, setGuardianCpf] = useState("");
  const [signed, setSigned] = useState(false);
  const [signMsg, setSignMsg] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const anyYes = Object.values(answers).includes("sim");

  function next() {
    const box = stepRefs.current[step];
    const fields = box ? Array.from(box.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")) : [];
    for (const f of fields) {
      if (!f.checkValidity()) {
        f.reportValidity();
        return;
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function lookupCep(raw: string) {
    const cep = raw.replace(/\D/g, "");
    if (cep.length !== 8) return;
    setCepMsg("Buscando endereço...");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (data.erro) {
        setCepMsg("CEP não encontrado. Preencha o endereço à mão.");
        return;
      }
      const f = formRef.current!;
      const set = (n: string, v: string) => {
        const el = f.elements.namedItem(n) as HTMLInputElement | null;
        if (el && v && !el.value) el.value = v;
      };
      set("street", data.logradouro);
      set("district", data.bairro);
      set("city", data.localidade);
      set("state", data.uf);
      setCepMsg(null);
      (f.elements.namedItem("number") as HTMLInputElement | null)?.focus();
    } catch {
      setCepMsg("Não deu pra buscar o CEP agora. Preencha à mão.");
    }
  }

  /** Foto do atestado tirada no celular costuma ter 3 a 8 MB: reduz antes de enviar (limite 4 MB). */
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    setFileMsg(null);
    if (!file) return;
    setFileMsg(`Arquivo: ${file.name}`);
    if (file.type === "application/pdf") {
      if (file.size > 4 * 1024 * 1024) {
        setFileMsg("O PDF passa de 4 MB. Mande uma foto do atestado no lugar.");
        input.value = "";
      }
      return;
    }
    if (!file.type.startsWith("image/")) return;
    try {
      setFileMsg("Preparando a foto...");
      const small = await imageCompression(file, { maxSizeMB: 1.5, maxWidthOrHeight: 2200, useWebWorker: true, fileType: "image/jpeg" });
      const dt = new DataTransfer();
      dt.items.add(new File([small], "atestado.jpg", { type: "image/jpeg" }));
      input.files = dt.files;
      setFileMsg(`Foto pronta: ${file.name}`);
    } catch {
      setFileMsg(file.size > 4 * 1024 * 1024 ? "A foto é grande demais. Tente de novo ou mande um PDF." : null);
    }
  }

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4"
      onSubmit={(e) => {
        if (!signed) {
          e.preventDefault();
          setSignMsg(minor ? "Falta a assinatura do responsável. Assine no quadro com o dedo." : "Falta a sua assinatura. Assine no quadro com o dedo.");
          document.getElementById("assinatura")?.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }}>
      {/* etapas */}
      <ol className="flex gap-2" aria-label="Etapas da ficha">
        {STEPS.map((s, i) => (
          <li key={s} aria-current={i === step ? "step" : undefined}
            className={cn("flex-1 rounded-full py-1.5 text-center text-xs font-bold", i === step ? "bg-gold text-gold-foreground" : i < step ? "bg-secondary text-foreground" : "bg-secondary/50 text-muted-foreground")}>
            {i + 1}. {s}
          </li>
        ))}
      </ol>

      {/* 1. Dados */}
      <div ref={(el) => { stepRefs.current[0] = el; }} hidden={step !== 0} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="rg">RG</Label>
          <Input id="rg" name="rg" defaultValue={defaults.rg} required minLength={4} autoComplete="off" className="h-10" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="cep">CEP</Label>
          <Input id="cep" name="cep" inputMode="numeric" autoComplete="postal-code" defaultValue={defaults.cep} required pattern="\d{5}-?\d{3}"
            placeholder="00000-000" className="h-10" onChange={(e) => lookupCep(e.target.value)} />
          {cepMsg && <p className="text-sm text-muted-foreground">{cepMsg}</p>}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="street">Rua</Label>
          <Input id="street" name="street" autoComplete="address-line1" defaultValue={defaults.street} required className="h-10" />
        </div>
        <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="number">Número</Label>
            <Input id="number" name="number" inputMode="numeric" defaultValue={defaults.number} required className="h-10" />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="complement">Complemento</Label>
            <Input id="complement" name="complement" autoComplete="address-line2" defaultValue={defaults.complement} className="h-10" />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="district">Bairro</Label>
          <Input id="district" name="district" defaultValue={defaults.district} required className="h-10" />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="city">Cidade</Label>
            <Input id="city" name="city" autoComplete="address-level2" defaultValue={defaults.city} required className="h-10" />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="state">UF</Label>
            <Input id="state" name="state" autoComplete="address-level1" defaultValue={defaults.state} required maxLength={2} pattern="[A-Za-z]{2}" className="h-10 uppercase" />
          </div>
        </div>
      </div>

      {/* 2. Saúde */}
      <div ref={(el) => { stepRefs.current[1] = el; }} hidden={step !== 1} className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Responda com sinceridade. Qualquer SIM pede um atestado médico liberando o vôlei. Só a comissão técnica vê.
        </p>
        {SCREENING_QUESTIONS.map((q, i) => (
          <Choice key={i} name={`q${i + 1}`} question={`${i + 1}. ${q}`} value={answers[`q${i + 1}`] ?? ""}
            onChange={(v) => setAnswers((a) => ({ ...a, [`q${i + 1}`]: v }))} />
        ))}
        <Choice name="gravidez" question={PREGNANCY_QUESTION} required={false} value={answers.gravidez ?? ""}
          onChange={(v) => setAnswers((a) => ({ ...a, gravidez: v }))} />

        {anyYes && (
          <div className="flex flex-col gap-3 rounded-2xl border border-gold/40 bg-gold/10 p-3.5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="details">Conte qual é a condição, o remédio ou a alergia</Label>
              <Textarea id="details" name="details" required minLength={3} maxLength={2000} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="atestado">Atestado médico (foto ou PDF)</Label>
              <label htmlFor="atestado" className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-field border border-dashed border-input text-sm font-bold">
                <FileArrowUp className="size-5" /> Escolher arquivo ou tirar foto
              </label>
              <input id="atestado" name="atestado" type="file" accept="image/*,application/pdf" className="sr-only" onChange={onFile} />
              {fileMsg && <p className="text-sm text-muted-foreground">{fileMsg}</p>}
              <p className="text-xs text-muted-foreground">Não tem agora? Pode enviar depois pela sua área. Até lá, você não faz os testes físicos.</p>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="doctor_name">Médico(a)</Label>
                <Input id="doctor_name" name="doctor_name" className="h-10" />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="doctor_crm">CRM</Label>
                <Input id="doctor_crm" name="doctor_crm" className="h-10" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="issued_on">Data do atestado</Label>
              <Input id="issued_on" name="issued_on" type="date" className="h-10 w-full min-w-0 appearance-none text-left" />
            </div>
          </div>
        )}
      </div>

      {/* 3. Termos */}
      <div ref={(el) => { stepRefs.current[2] = el; }} hidden={step !== 2} className="flex flex-col gap-3">
        {TERMS.map((t) => (
          <section key={t.kind} className="rounded-2xl border border-border bg-card px-3.5 py-3">
            <h3 className="font-sans text-sm font-bold tracking-normal">{t.title}</h3>
            <div className="mt-2 flex flex-col gap-1.5 text-sm text-muted-foreground">
              {t.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="mt-3">
              {t.required ? (
                <label className="flex items-start gap-2.5 text-sm font-semibold">
                  <input type="checkbox" name={`term_${t.kind}`} required className="mt-0.5 size-5 shrink-0 accent-[var(--gold)]" />
                  Li e concordo
                </label>
              ) : (
                <Choice name={`term_${t.kind}`} question="Sua escolha" options={[["sim", "Concordo"], ["nao", "Não concordo"]]} />
              )}
            </div>
          </section>
        ))}

        {minor ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5">
            <p className="text-sm font-bold">Atleta menor de 18: quem aceita é o responsável legal</p>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="guardian_name">Nome do responsável</Label>
              <Input id="guardian_name" name="guardian_name" required className="h-10" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="guardian_cpf">CPF</Label>
                <Input id="guardian_cpf" name="guardian_cpf" inputMode="numeric" required value={guardianCpf}
                  onChange={(e) => setGuardianCpf(formatCpfInput(e.target.value))} className="h-10" />
              </div>
              <div className="flex min-w-0 flex-col gap-1.5">
                <Label htmlFor="guardian_relationship">Parentesco</Label>
                <Input id="guardian_relationship" name="guardian_relationship" required placeholder="mãe, pai..." className="h-10" />
              </div>
            </div>
            <label className="flex items-start gap-2.5 text-sm">
              <input type="checkbox" name="declaration" required className="mt-0.5 size-5 shrink-0" />
              {GUARDIAN_DECLARATION}
            </label>
          </div>
        ) : (
          <label className="flex items-start gap-2.5 rounded-2xl border border-border bg-card p-3.5 text-sm">
            <input type="checkbox" name="declaration" required className="mt-0.5 size-5 shrink-0" />
            {ADULT_DECLARATION}
          </label>
        )}

        <section id="assinatura" className="flex scroll-mt-4 flex-col gap-2 rounded-2xl border border-border bg-card p-3.5">
          <h3 className="font-sans text-sm font-bold tracking-normal">{minor ? "Assinatura do responsável" : "Sua assinatura"}</h3>
          <p className="text-sm text-muted-foreground">
            {minor ? "Quem assina é o responsável legal. Assine com o dedo no quadro abaixo." : "Assine com o dedo no quadro abaixo."}
          </p>
          <SignaturePad name="signature" label="Assine com o dedo" onChange={(v) => { setSigned(v); if (v) setSignMsg(null); }} />
          {signMsg && <p role="alert" className="text-sm font-semibold text-destructive">{signMsg}</p>}
          <p className="text-xs text-muted-foreground">Data e hora ficam registradas junto com a versão do termo.</p>
        </section>
      </div>

      {state.error && (
        <p role="alert" className="rounded-xl bg-destructive/15 px-3.5 py-2.5 text-sm font-semibold text-destructive">{state.error}</p>
      )}

      <div className="flex gap-2">
        {step > 0 && (
          <Button type="button" variant="outline" size="lg" className="h-10 px-4" onClick={() => setStep((s) => s - 1)}>
            <CaretLeft className="size-5" /> Voltar
          </Button>
        )}
        {/* keys diferentes: sem elas o React reaproveita o botão "Continuar" e o mesmo toque vira envio */}
        {step < STEPS.length - 1 ? (
          <Button key="continuar" type="button" variant="gold" size="lg" className="h-10 min-w-0 flex-1" onClick={next}>
            Continuar <CaretRight className="size-5" />
          </Button>
        ) : (
          <Button key="enviar" type="submit" variant="gold" size="lg" className="h-10 min-w-0 flex-1" disabled={isPending}>
            {isPending ? "Enviando..." : "Enviar ficha"}
          </Button>
        )}
      </div>
    </form>
  );
}
