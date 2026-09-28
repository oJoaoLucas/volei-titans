import { getSettings } from "@/lib/data/settings";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function ConfiguracoesPage() {
  const settings = await getSettings();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-5xl md:text-6xl">Configurações</h1>
      <SettingsForm settings={settings} />
    </div>
  );
}
