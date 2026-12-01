"use client";

import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldDescription } from "@/components/ui/field";

export function Heading({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-1.5 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

export function Done({
  icon: Icon,
  title,
  text,
  href,
  cta,
}: {
  icon: typeof MailCheck;
  title: string;
  text: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="flex flex-col items-center gap-4 text-center" role="status">
      <Icon className="size-10 text-primary" aria-hidden="true" />
      <Heading title={title} text={text} />
      <Button asChild variant="outline" className="w-full">
        <Link href={href}>{cta}</Link>
      </Button>
    </div>
  );
}

export const BackToLogin = () => (
  <FieldDescription className="text-center">
    Lembrou a senha? <Link href="/auth/login">Entrar</Link>
  </FieldDescription>
);
