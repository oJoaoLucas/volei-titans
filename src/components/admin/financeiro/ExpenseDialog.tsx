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
    <div className="flex flex-col gap-1">
      <span className="text-sm font-semibold">
        {label} {optional && <span className="font-normal text-muted-foreground">(opcional)</span>}
      </span>
      <div className="flex flex-wrap gap-1.5">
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
                "flex h-8 items-center rounded-full px-3 text-sm font-semibold transition-[background-color,color] duration-150",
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
      className="flex flex-col gap-3"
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

      {/* linha 1: o que e onde (lado a lado no computador) */}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${listId}-desc`} className="text-sm">O que foi comprado</Label>
          <Input id={`${listId}-desc`} name="description" list={`${listId}-descs`} defaultValue={expense?.description} maxLength={200} required autoComplete="off" placeholder="Ex: 6 bolas de vôlei" className="sm:h-9 sm:text-sm" />
          <datalist id={`${listId}-descs`}>{descriptions.map((d) => <option key={d} value={d} />)}</datalist>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${listId}-place`} className="text-sm">Onde <span className="font-normal text-muted-foreground">(loja)</span></Label>
          <Input id={`${listId}-place`} name="place" list={`${listId}-places`} defaultValue={expense?.place ?? ""} maxLength={120} autoComplete="off" placeholder="Ex: Casa do Esporte" className="sm:h-9 sm:text-sm" />
          <datalist id={`${listId}-places`}>{places.map((p) => <option key={p} value={p} />)}</datalist>
        </div>
      </div>

      {/* linha 2: valor, dia e comprovante */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${listId}-valor`} className="text-sm">Valor (R$)</Label>
          <Input id={`${listId}-valor`} name="amount" inputMode="decimal" defaultValue={expense ? amountToText(expense.amount) : ""} required autoComplete="off" placeholder="0,00" className="sm:h-9 sm:text-sm" />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${listId}-dia`} className="text-sm">Dia</Label>
          <Input id={`${listId}-dia`} name="spent_on" type="date" defaultValue={expense?.spent_on ?? today} required className="appearance-none text-left sm:h-9 sm:text-sm" />
        </div>
        <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
          <ReceiptInput compact onBusy={setBusy} current={removeReceipt ? null : receiptHref} />
          {expense?.hasReceipt && (
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" className="size-4" checked={removeReceipt} onChange={(e) => setRemoveReceipt(e.target.checked)} />
              Tirar o comprovante salvo
            </label>
          )}
        </div>
      </div>

      <Chips label="Categoria" options={categories} value={category} onChange={(v) => setCategory(v || "outros")} />
      <Chips label="Forma de pagamento" options={methods} value={method} onChange={setMethod} optional />

      {/* última linha: observação e o botão (lado a lado no computador) */}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="flex flex-col gap-1">
          <Label htmlFor={`${listId}-obs`} className="text-sm">Observação <span className="font-normal text-muted-foreground">(opcional)</span></Label>
          <Textarea id={`${listId}-obs`} name="notes" rows={1} defaultValue={expense?.notes ?? ""} maxLength={1000} className="min-h-10 sm:min-h-9 sm:py-1.5 sm:text-sm" />
        </div>
        <Button type="submit" disabled={isPending || busy} className="h-10 sm:h-9 sm:px-6">
          {isPending ? "Salvando..." : busy ? "Preparando a foto..." : expense ? "Salvar" : "Lançar gasto"}
        </Button>
      </div>

      {error && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 font-semibold text-destructive">{error}</p>}

      {expense && (
        <div className="flex justify-end">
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
        </div>
      )}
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
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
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
