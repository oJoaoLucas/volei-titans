import { getSettings } from "@/lib/data/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { PushSettings } from "@/components/admin/PushSettings";
import { PageHeader } from "@/components/admin/PageHeader";
import { Panel } from "@/components/admin/Panel";

export default async function ConfiguracoesPage() {
  const settings = await getSettings();

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 min-[1000px]:mx-0">
      <PageHeader title="Configurações" description="Avisos no celular e os valores padrão do time." />
      <Panel title="Avisos no celular">
        <PushSettings />
      </Panel>
      <SettingsForm settings={settings} />
    </div>
  );
}
