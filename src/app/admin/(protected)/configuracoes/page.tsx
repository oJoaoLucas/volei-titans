import { getSettings } from "@/lib/data/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { PushSettings } from "@/components/admin/PushSettings";

export default async function ConfiguracoesPage() {
  const settings = await getSettings();

  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-5xl md:text-6xl">Configurações</h1>
      <PushSettings />
      <SettingsForm settings={settings} />
    </div>
  );
}
