"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ReceiptInput } from "@/components/admin/ReceiptInput";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteExpenseAction, saveExpenseAction } from "@/app/admin/(protected)/gastos/actions";
import { cn } from "cn";

export type ExpenseFormData = {
  id: string;
  description: string;
  place: string | null;
  amount: number;
  spent_on: string;
  category: string;
  payment_method: string | null;
  notes: string | null;
  hasReceipt: boolean;
};

type Props = {
  /** com `expense` o diálogo edita; sem, lança um gasto novo */
  expense?: ExpenseFormData;
  /** link do comprovante que já existe (só na edição) */
  receiptHref?: string | null;
  categories: [string, string][];
  methods: [string, string][];
  places: string[];
  descriptions: string[];
  today: string;
  /** o que o toque abre (botão grande ou a linha da lista) */
  children: ReactNode;
  triggerClassName?: string;
  triggerLabel?: string;
};

const amountToText = (n: number) => n.toFixed(2).replace(".", ",");

function Chips({ label, options, value, onChange, optional }: { label: string; options: [string, string][]; value: string; onChange: (v: string) => void; optional?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">
        {label} {optional && <span className="font-normal text-muted-foreground">(opcional)</span>}
      </span>
      <div className="flex flex-wrap gap-2">
        {options.map(([k, l]) => {
          const on = value === k;
          return (
            <button
              key={k}
              type="button"
              aria-pressed={on}
              // tocar de novo no que já está marcado desmarca (só nos opcionais)
              onClick={() => onChange(on && optional ? "" : k)}
              className={cn(
                "flex h-10 items-center rounded-full px-4 text-sm font-semibold transition-[background-color,color] duration-150",
                on ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70"
              )}
            >
              {l.split(" (")[0]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Formulário em si. Recebe `key` do pai: trocar a chave limpa tudo e gera um novo código anti-duplicidade. */
function ExpenseForm({ expense, receiptHref, categories, methods, places, descriptions, today, onDone }: Omit<Props, "children" | "triggerClassName" | "triggerLabel"> & { onDone: (closeDialog: boolean) => void }) {
  const router = useRouter();
  const [requestId] = useState(() => crypto.randomUUID());
  const [category, setCategory] = useState(expense?.category ?? "outros");
  const [method, setMethod] = useState(expense?.payment_method ?? "");
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const listId = `gasto-${expense?.id ?? "novo"}`;

  function submit(form: HTMLFormElement) {
    setError(null);
    const fd = new FormData(form);
    startTransition(async () => {
      let result;
      try {
        result = await saveExpenseAction(fd);
      } catch {
        setError("Não deu pra salvar agora. Confira a internet e tente de novo.");
        return;
      }
      if (!result.ok) {
        setError(result.error ?? "Não deu pra salvar agora.");
        return;
      }
      if (result.duplicate) toast.info("Esse gasto já tinha sido salvo.");
      else toast.success(expense ? "Gasto atualizado!" : "Gasto lançado!");
      router.refresh();
      onDone(!!expense);
    });
  }

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!isPending && !busy) submit(e.currentTarget);
      }}
    >
      {expense && <input type="hidden" name="id" value={expense.id} />}
      <input type="hidden" name="client_request_id" value={requestId} />
      <input type="hidden" name="category" value={category} />
      <input type="hidden" name="payment_method" value={method} />
      {removeReceipt && <input type="hidden" name="remove_receipt" value="1" />}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${listId}-desc`}>O que foi comprado</Label>
        <Input id={`${listId}-desc`} name="description" list={`${listId}-descs`} defaultValue={expense?.description} maxLength={200} required autoComplete="off" placeholder="Ex: 6 bolas de vôlei" />
        <datalist id={`${listId}-descs`}>{descriptions.map((d) => <option key={d} value={d} />)}</datalist>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${listId}-place`}>Onde <span className="font-normal text-muted-foreground">(loja)</span></Label>
        <Input id={`${listId}-place`} name="place" list={`${listId}-places`} defaultValue={expense?.place ?? ""} maxLength={120} autoComplete="off" placeholder="Ex: Casa do Esporte" />
        <datalist id={`${listId}-places`}>{places.map((p) => <option key={p} value={p} />)}</datalist>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${listId}-valor`}>Valor (R$)</Label>
          <Input id={`${listId}-valor`} name="amount" inputMode="decimal" defaultValue={expense ? amountToText(expense.amount) : ""} required autoComplete="off" placeholder="0,00" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${listId}-dia`}>Dia</Label>
          <Input id={`${listId}-dia`} name="spent_on" type="date" defaultValue={expense?.spent_on ?? today} required className="appearance-none text-left" />
        </div>
      </div>

      <Chips label="Categoria" options={categories} value={category} onChange={(v) => setCategory(v || "outros")} />
      <Chips label="Forma de pagamento" options={methods} value={method} onChange={setMethod} optional />

      <div className="flex flex-col gap-2">
        <ReceiptInput onBusy={setBusy} current={removeReceipt ? null : receiptHref} />
        {expense?.hasReceipt && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-5" checked={removeReceipt} onChange={(e) => setRemoveReceipt(e.target.checked)} />
            Tirar o comprovante que já está salvo
          </label>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${listId}-obs`}>Observação <span className="font-normal text-muted-foreground">(opcional)</span></Label>
        <Textarea id={`${listId}-obs`} name="notes" defaultValue={expense?.notes ?? ""} maxLength={1000} className="min-h-16" />
      </div>

      {error && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">{error}</p>}

      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" disabled={isPending || busy}>
          {isPending ? "Salvando..." : busy ? "Preparando a foto..." : expense ? "Salvar" : "Lançar gasto"}
        </Button>
        {expense && (
          <ConfirmButton
            variant="destructive"
            title="Apagar este gasto?"
            description="O lançamento e o comprovante dele serão apagados. Isso não dá pra desfazer."
            confirmLabel="Apagar"
            successMessage="Gasto apagado."
            onConfirm={async () => {
              await deleteExpenseAction(expense.id);
              router.refresh();
              onDone(true);
            }}
          >
            Apagar gasto
          </ConfirmButton>
        )}
      </div>
    </form>
  );
}

/** Lança um gasto novo ou, com `expense`, edita um que já existe. */
export function ExpenseDialog({ children, triggerClassName, triggerLabel, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const editing = !!props.expense;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={triggerClassName} aria-label={triggerLabel}>{children}</button>
      </DialogTrigger>
      {/* rolagem própria: com o teclado do celular aberto o fim do formulário continua alcançável */}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar gasto" : "Lançar gasto"}</DialogTitle>
          <DialogDescription className="sr-only">{editing ? "Mude os dados do gasto ou apague o lançamento." : "Preencha o que foi comprado, onde e quanto custou."}</DialogDescription>
        </DialogHeader>
        <ExpenseForm
          key={round}
          {...props}
          onDone={(close) => {
            // novo: limpa e deixa pronto para o próximo; edição: fecha
            if (close) setOpen(false);
            else setRound((r) => r + 1);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
