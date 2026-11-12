"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth/session";
import { MONEY } from "@/lib/auth/roles";
import { logAction } from "@/lib/data/audit";
import { createOtherIncome, deleteOtherIncome, FINANCE_METHODS, INCOME_CATEGORIES, updateOtherIncome } from "@/lib/data/finance";
import { readFinanceFile, removeFinanceFiles, uploadFinanceFile } from "@/lib/storage/finance";
import type { ExpenseResult } from "@/app/admin/(protected)/gastos/actions";

/** Aceita "12,50", "1.234,56", "R$ 12,50" e "12.50". */
function parseMoney(raw: string): number {
  let s = raw.replace(/R\$|\s/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  return Number(s);
}

const validDate = (v: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};

const schema = z.object({
  description: z.string().trim().min(2, "Escreva de onde veio o dinheiro.").max(200, "Descrição muito longa (máximo 200 letras)."),
  source: z.string().trim().max(120, "Nome muito longo."),
  amount: z.number({ error: "Confira o valor." }).positive("O valor precisa ser maior que zero.").max(1_000_000, "Valor alto demais, confira."),
  received_on: z.string().refine(validDate, "Escolha o dia."),
  category: z.string().refine((v) => INCOME_CATEGORIES.some(([k]) => k === v), "Escolha o tipo."),
  payment_method: z.string().refine((v) => v === "" || FINANCE_METHODS.some(([k]) => k === v), "Forma de pagamento inválida."),
  notes: z.string().trim().max(1000, "Observação muito longa (máximo 1000 letras)."),
});

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === "string" ? v : "";
};

function refresh() {
  revalidatePath("/admin/entradas");
  revalidatePath("/admin/prestacao-contas");
}

/**
 * Lança uma entrada nova ou, com `id`, edita uma que já existe. Usa o mesmo formulário dos gastos:
 * "place" é de quem veio e "spent_on" é o dia em que o dinheiro entrou.
 */
export async function saveOtherIncomeAction(formData: FormData): Promise<ExpenseResult> {
  const session = await requireSession(MONEY);
  const id = str(formData, "id");

  const parsed = schema.safeParse({
    description: str(formData, "description"),
    source: str(formData, "place"),
    amount: parseMoney(str(formData, "amount")),
    received_on: str(formData, "spent_on"),
    category: str(formData, "category") || "outros",
    payment_method: str(formData, "payment_method"),
    notes: str(formData, "notes"),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Confira os campos." };
  const d = parsed.data;
  const fields = {
    received_on: d.received_on,
    description: d.description,
    source: d.source || null,
    amount: Math.round(d.amount * 100) / 100,
    category: d.category,
    payment_method: d.payment_method || null,
    notes: d.notes || null,
  };

  const file = await readFinanceFile(formData, "comprovante");
  if (file && "error" in file) return { ok: false, error: file.error };
  const uploaded = file ? await uploadFinanceFile("entradas", file) : null;

  try {
    if (id) {
      // undefined = mantém o comprovante; null = tira; texto = troca
      const receipt = uploaded ?? (str(formData, "remove_receipt") === "1" ? null : undefined);
      await updateOtherIncome(id, fields, receipt);
      await logAction({ actorName: session.actorName, action: "editar_entrada", entity: "other_incomes", entityId: id });
    } else {
      const created = await createOtherIncome({
        ...fields,
        receipt_path: uploaded,
        created_by: session.actorName,
        client_request_id: str(formData, "client_request_id") || null,
      });
      if (!created) {
        await removeFinanceFiles([uploaded]);
        return { ok: true, duplicate: true };
      }
      await logAction({ actorName: session.actorName, action: "lancar_entrada", entity: "other_incomes" });
    }
  } catch (e) {
    await removeFinanceFiles([uploaded]);
    console.error("[entradas] falha ao salvar:", e instanceof Error ? e.message : e);
    return { ok: false, error: "Não deu pra salvar agora. Tente de novo." };
  }
  refresh();
  return { ok: true };
}

export async function deleteOtherIncomeAction(id: string) {
  const session = await requireSession(MONEY);
  await deleteOtherIncome(id);
  await logAction({ actorName: session.actorName, action: "apagar_entrada", entity: "other_incomes", entityId: id });
  refresh();
}
