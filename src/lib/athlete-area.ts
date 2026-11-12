/** Endereço da área do atleta (vai na mensagem do WhatsApp). */
export const ATHLETE_AREA_URL = "https://atleta.voleititansararas.com.br";

/** Mensagem com a senha provisória. Para menor de 18, vai para o responsável. */
export function accessMessage(params: { firstName: string; password: string; toGuardian: boolean }) {
  const { firstName, password, toGuardian } = params;
  const abertura = toGuardian
    ? `Oi! Aqui é da comissão do Titans. Essa é a área de ${firstName} no sistema do time, com a presença e as avaliações.`
    : `Oi, ${firstName}! Agora vc tem uma área sua no sistema do Titans, com sua presença e as suas avaliações.`;
  return [
    abertura,
    "",
    `Entra em ${ATHLETE_AREA_URL}`,
    `Use ${toGuardian ? "o CPF dele(a)" : "seu CPF"} e a senha provisória: ${password}`,
    "",
    "Ela vale por 3 dias. No primeiro acesso vc cria a sua senha.",
    "Dica: abre no navegador do celular e deixa ele salvar a senha, assim não precisa digitar de novo.",
  ].join("\n");
}
