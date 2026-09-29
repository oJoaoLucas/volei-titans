import { formatCurrency } from "./format";
import { phoneToWhatsappDigits } from "./format";

function buildWhatsappLink(phone: string, message: string): string {
  const digits = phoneToWhatsappDigits(phone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function whatsappChamarInscricao(phone: string, firstName: string): string {
  const message = `Olá, ${firstName}! Aqui é da comissão do Titans Araras 🏐. Vimos sua inscrição e queremos conversar com você. Pode nos chamar por aqui?`;
  return buildWhatsappLink(phone, message);
}

export function whatsappExperimental(phone: string, firstName: string): string {
  const message = `Olá, ${firstName}! Aqui é da equipe do Titans Araras 🏐. Recebemos seu pedido de aula experimental. Vamos combinar o dia e a turma?`;
  return buildWhatsappLink(phone, message);
}

export function whatsappCobranca(params: {
  phone: string;
  firstName: string;
  monthLabel: string;
  amount: number;
}): string {
  const { phone, firstName, monthLabel, amount } = params;
  const message = `Olá, ${firstName}! Passando para lembrar da mensalidade do Titans Araras de ${monthLabel}, no valor de ${formatCurrency(
    amount
  )}. Qualquer dúvida é só chamar. Obrigado! 🏐`;
  return buildWhatsappLink(phone, message);
}

export function whatsappRecibo(params: {
  phone: string;
  firstName: string;
  monthLabel: string;
  amount: number;
}): string {
  const { phone, firstName, monthLabel, amount } = params;
  const message = `Olá, ${firstName}! Confirmando o pagamento da mensalidade do Titans Araras de ${monthLabel}, no valor de ${formatCurrency(
    amount
  )}. Obrigado! 🏐`;
  return buildWhatsappLink(phone, message);
}

export function whatsappFaltas(phone: string, firstName: string): string {
  const message = `Olá, ${firstName}! Notamos que você faltou aos últimos treinos do Titans Araras. Está tudo bem? Sentimos sua falta na quadra! 🏐`;
  return buildWhatsappLink(phone, message);
}

export function whatsappAniversario(phone: string, firstName: string): string {
  const message = `Parabéns, ${firstName}! 🎉🏐 A galera do Titans Araras deseja um feliz aniversário pra você!`;
  return buildWhatsappLink(phone, message);
}
