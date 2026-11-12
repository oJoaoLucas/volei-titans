import { getSettings } from "@/lib/data/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { PushSettings } from "@/components/admin/PushSettings";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";
import { getSession } from "@/lib/auth/session";
import { seesMoney, seesTeam } from "@/lib/auth/roles";

export default async function ConfiguracoesPage() {
  const settings = await getSettings();
  const role = (await getSession())?.role ?? "comissao";

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 min-[1000px]:mx-0">
      <PageHeader title="Configurações" description="Avisos no celular e os valores padrão do time." />
      {seesTeam(role) && (
        <Panel title="Avisos no celular">
          <PushSettings />
        </Panel>
      )}
      {seesMoney(role) && <SettingsForm settings={settings} />}
    </div>
  );
}
