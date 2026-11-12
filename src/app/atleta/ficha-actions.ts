"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAthleteSession } from "@/lib/auth/athlete-session";
import { logAction } from "@/lib/data/audit";
import { addCertificate, getFichaStatus, saveFicha, type CertificateStatus } from "@/lib/data/ficha-completa";
import { readDocument, readSignature, removeDocuments, uploadDocument, uploadSignature } from "@/lib/storage/documents";
import { SCREENING_QUESTIONS, TERMS, type ConsentKind } from "@/lib/terms-v2";
import { calculateAge, isValidCpf, todayInSaoPaulo } from "@/lib/utils/format";

export type FichaFormState = { error: string | null };

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

async function requestMeta() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || null;
  return { ip, userAgent: h.get("user-agent")?.slice(0, 300) ?? null };
}

function readDoctor(fd: FormData) {
  const issued = str(fd, "issued_on");
  return {
    doctorName: str(fd, "doctor_name") || null,
    doctorCrm: str(fd, "doctor_crm") || null,
    issuedOn: /^\d{4}-\d{2}-\d{2}$/.test(issued) ? issued : null,
  };
}

/** Grava a ficha completa (dados, triagem de saúde, atestado opcional e aceites). */
export async function submitFichaAction(_prev: FichaFormState, fd: FormData): Promise<FichaFormState> {
  const { athlete, mustChange } = await requireAthleteSession();
  if (mustChange) redirect("/atleta/nova-senha");

  // 1) dados
  const cep = str(fd, "cep").replace(/\D/g, "");
  const address = {
    rg: str(fd, "rg"),
    address_cep: cep,
    address_street: str(fd, "street"),
    address_number: str(fd, "number"),
    address_complement: str(fd, "complement") || null,
    address_district: str(fd, "district"),
    address_city: str(fd, "city"),
    address_state: str(fd, "state").toUpperCase(),
  };
  if (address.rg.length < 4) return { error: "Informe o RG." };
  if (cep.length !== 8) return { error: "Informe o CEP com 8 números." };
  if (!address.address_street || !address.address_number || !address.address_district || !address.address_city || !/^[A-Z]{2}$/.test(address.address_state)) {
    return { error: "Complete o endereço: rua, número, bairro, cidade e UF." };
  }

  // 2) triagem
  const answers: Record<string, boolean | null> = {};
  for (let i = 1; i <= SCREENING_QUESTIONS.length; i++) {
    const v = str(fd, `q${i}`);
    if (v !== "sim" && v !== "nao") return { error: `Responda a pergunta ${i} da triagem de saúde.` };
    answers[`q${i}`] = v === "sim";
  }
  const preg = str(fd, "gravidez");
  answers.gravidez = preg === "sim" ? true : preg === "nao" ? false : null;
  const anyYes = Object.values(answers).some((v) => v === true);
  const details = str(fd, "details").slice(0, 2000) || null;
  if (anyYes && (!details || details.length < 3)) return { error: "Você marcou SIM na triagem: conte qual é a condição, o remédio ou a alergia." };

  const doc = anyYes ? await readDocument(fd, "atestado") : null;
  if (doc && "error" in doc) return { error: doc.error };
  const certificateStatus: CertificateStatus = !anyYes ? "nao_exigido" : doc ? "entregue" : "pendente";

  // 3) termos
  const accepted: Partial<Record<ConsentKind, boolean>> = {};
  for (const t of TERMS) {
    if (t.required) {
      if (fd.get(`term_${t.kind}`) !== "on") return { error: `Para concluir, aceite: ${t.title}.` };
      accepted[t.kind] = true;
    } else {
      const v = str(fd, `term_${t.kind}`);
      if (v !== "sim" && v !== "nao") return { error: `Escolha Concordo ou Não concordo em: ${t.title}.` };
      accepted[t.kind] = v === "sim";
    }
  }

  const minor = calculateAge(athlete.birth_date) < 18;
  let signer: { name: string; cpf: string; relationship: string | null; isGuardian: boolean };
  if (minor) {
    const gCpf = str(fd, "guardian_cpf").replace(/\D/g, "");
    const gName = str(fd, "guardian_name");
    const rel = str(fd, "guardian_relationship");
    if (gName.length < 3 || !isValidCpf(gCpf) || rel.length < 2) return { error: "Atleta menor de idade: o responsável precisa informar nome, CPF e parentesco." };
    if (fd.get("declaration") !== "on") return { error: "O responsável precisa confirmar a declaração." };
    signer = { name: gName, cpf: gCpf, relationship: rel, isGuardian: true };
  } else {
    if (fd.get("declaration") !== "on") return { error: "Confirme que você é maior de 18 anos." };
    signer = { name: athlete.full_name, cpf: athlete.cpf, relationship: null, isGuardian: false };
  }

  // 4) assinatura no dedo: obrigatória. Sobe antes de gravar a ficha, para falha de envio não deixar ficha pela metade.
  const sig = readSignature(fd, "signature");
  if (!sig) return { error: minor ? "Falta a assinatura do responsável. Assine no quadro com o dedo." : "Falta a sua assinatura. Assine no quadro com o dedo." };
  if ("error" in sig) return { error: sig.error };
  let signaturePath: string;
  try {
    signaturePath = await uploadSignature(athlete.id, sig.bytes);
  } catch (e) {
    console.error("[ficha] falha ao enviar a assinatura:", e);
    return { error: "Não consegui guardar a assinatura agora. Nada foi salvo; tente enviar de novo." };
  }

  const today = todayInSaoPaulo();
  let screeningId: string;
  try {
    screeningId = await saveFicha({
    athleteId: athlete.id,
    athlete: address,
    answers,
    anyYes,
    details,
    certificateStatus,
    signer,
    accepted,
    meta: await requestMeta(),
    today,
    signaturePath,
  });
  } catch (e) {
    await removeDocuments([signaturePath]);
    throw e;
  }

  if (doc && !("error" in doc)) {
    const path = await uploadDocument(athlete.id, doc);
    try {
      await addCertificate({ athleteId: athlete.id, screeningId, storagePath: path, ...readDoctor(fd), uploadedBy: "atleta" });
    } catch (e) {
      await removeDocuments([path]);
      throw e;
    }
  }

  await logAction({ actorName: `atleta: ${athlete.full_name.split(" ")[0]}`, action: "atleta_preencheu_ficha", entity: "athletes", entityId: athlete.id });
  revalidatePath("/atleta");
  revalidatePath(`/admin/atletas/${athlete.id}`);
  redirect("/atleta?ficha=ok");
}

/** Envio do atestado depois (quando a ficha ficou com atestado pendente). */
export async function uploadCertificateAction(_prev: FichaFormState, fd: FormData): Promise<FichaFormState> {
  const { athlete, mustChange } = await requireAthleteSession();
  if (mustChange) redirect("/atleta/nova-senha");
  const doc = await readDocument(fd, "atestado");
  if (!doc) return { error: "Escolha a foto ou o PDF do atestado." };
  if ("error" in doc) return { error: doc.error };

  const status = await getFichaStatus(athlete, todayInSaoPaulo());
  const path = await uploadDocument(athlete.id, doc);
  try {
    await addCertificate({ athleteId: athlete.id, screeningId: status.screening?.id ?? null, storagePath: path, ...readDoctor(fd), uploadedBy: "atleta" });
  } catch (e) {
    await removeDocuments([path]);
    throw e;
  }
  await logAction({ actorName: `atleta: ${athlete.full_name.split(" ")[0]}`, action: "atleta_enviou_atestado", entity: "athletes", entityId: athlete.id });
  revalidatePath("/atleta");
  revalidatePath(`/admin/atletas/${athlete.id}`);
  redirect("/atleta?atestado=ok");
}
