import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { GALLERY_TAGS, type GalleryTag } from "@/lib/types";

const COOKIE_NAME = "titans_session";

// Endereços do domínio próprio. Cada subdomínio abre só a sua parte do sistema; o domínio raiz
// (voleititansararas.com.br) é o site público: landing em "/" e galeria em "/galeria".
const ROOT_DOMAIN = "voleititansararas.com.br";
const SIGNUP_HOST = `inscricao.${ROOT_DOMAIN}`;
const PANEL_HOST = `painel.${ROOT_DOMAIN}`;

async function hasValidSession(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return false;
  const secret = process.env.SESSION_SECRET;
  if (!secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret));
    return true;
  } catch {
    return false;
  }
}

/**
 * 1) Roteamento por endereço: `inscricao.` mostra a ficha na raiz e manda /admin para o painel;
 *    `painel.` abre direto o painel e manda /inscricao para a ficha. Em qualquer outro endereço
 *    (localhost, *.vercel.app) tudo continua acessível como antes.
 * 2) Checagem otimista de sessão para tudo em /admin/**. Cada server action também valida a
 *    sessão de novo no servidor (ver requireSession em src/lib/auth/session.ts): o proxy só evita
 *    renderizar a tela pra quem não está logado, ele não é a única barreira de segurança.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // a Vercel manda o endereço original em x-forwarded-host; o "host" fica como reserva
  const rawHost = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const host = rawHost.split(",")[0].trim().toLowerCase().split(":")[0];

  // a galeria é do site principal; nos subdomínios ela leva pra lá
  if ((host === SIGNUP_HOST || host === PANEL_HOST) && pathname.startsWith("/galeria")) {
    return NextResponse.redirect(new URL(`${pathname}${search}`, `https://${ROOT_DOMAIN}`));
  }

  // links antigos da galeria filtrada (?f=feminino) apontam para a coleção com endereço próprio
  if (pathname === "/galeria") {
    const legacy = request.nextUrl.searchParams.get("f");
    if (legacy && GALLERY_TAGS.includes(legacy as GalleryTag)) {
      return NextResponse.redirect(new URL(`/galeria/${legacy}`, request.url), 308);
    }
  }

  if (host === SIGNUP_HOST) {
    if (pathname.startsWith("/admin")) {
      return NextResponse.redirect(new URL(`${pathname}${search}`, `https://${PANEL_HOST}`));
    }
    if (pathname === "/") {
      return NextResponse.rewrite(new URL(`/inscricao${search}`, request.url));
    }
    return NextResponse.next();
  }

  if (host === PANEL_HOST) {
    if (pathname.startsWith("/inscricao")) {
      // /inscricao vira a raiz do endereço da ficha; as telas de "recebido" seguem como estão
      const rest = pathname === "/inscricao" || pathname === "/inscricao/" ? "/" : pathname;
      return NextResponse.redirect(new URL(`${rest}${search}`, `https://${SIGNUP_HOST}`));
    }
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
  }

  if (!pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  const isLoginPage = pathname === "/admin/entrar";
  const loggedIn = await hasValidSession(request);

  if (isLoginPage) {
    if (loggedIn) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next();
  }

  if (!loggedIn) {
    const url = new URL("/admin/entrar", request.url);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // tudo, menos arquivos estáticos (o roteamento por endereço vale para qualquer página)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|robots.txt|sw.js|icons/|logo-titans.png).*)"],
};
