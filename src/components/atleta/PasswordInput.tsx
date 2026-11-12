"use client";

import { useState } from "react";
import { Eye, EyeSlash } from "@phosphor-icons/react/dist/ssr";
import { cn } from "cn";
import { Input } from "@/components/ui/input";

/** Campo de senha com botão de mostrar/esconder: no celular, errar uma letra escondida é comum. */
export function PasswordInput({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className={cn("pr-14", className)} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Esconder senha" : "Mostrar senha"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-14 items-center justify-center rounded-r-full text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeSlash className="size-6" /> : <Eye className="size-6" />}
      </button>
    </div>
  );
}
