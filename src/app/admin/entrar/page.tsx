import { Logo } from "@/components/brand/Logo";
import { LoginForm } from "@/components/admin/LoginForm";
import { Card, CardContent } from "@/components/ui/card";

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-header px-4 py-10">
      <Logo size={112} />
      <Card className="w-full max-w-sm">
        <CardContent className="flex flex-col gap-6 pt-2">
          <div className="text-center">
            <h1 className="text-xl">Área da comissão</h1>
            <p className="text-muted-foreground">Digite a senha para entrar</p>
          </div>
          <LoginForm />
        </CardContent>
      </Card>
    </div>
  );
}
