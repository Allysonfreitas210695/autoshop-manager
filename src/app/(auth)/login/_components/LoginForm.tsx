"use client";

import Link from "next/link";

import { GoogleButton } from "@/_components/shared/google-button";
import { Button } from "@/_components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/_components/ui/card";
import { Input } from "@/_components/ui/input";
import { Label } from "@/_components/ui/label";
import { PasswordInput } from "@/_components/ui/password-input";
import { useLoginForm } from "@/_hooks/use-login-form";

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const { register, handleSubmit, errors, pending, redirectTo, onSubmit } =
    useLoginForm();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-headline-md">Entrar</CardTitle>
        <CardDescription>Acesse o painel da oficina.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {googleEnabled && (
          <>
            <GoogleButton redirectTo={redirectTo} />
            <div className="flex items-center gap-3">
              <span className="bg-outline-variant h-px flex-1" />
              <span className="text-label-sm text-on-surface-variant font-mono">
                OU
              </span>
              <span className="bg-outline-variant h-px flex-1" />
            </div>
          </>
        )}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-label-md font-mono">
              E-mail
            </Label>
            <Input id="email" type="email" {...register("email")} />
            {errors.email ? (
              <p className="text-label-sm text-destructive">
                {errors.email.message}
              </p>
            ) : null}
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password" className="text-label-md font-mono">
                Senha
              </Label>
              <Link
                href="/forgot-password"
                className="text-label-sm text-secondary hover:underline"
              >
                Esqueci a senha
              </Link>
            </div>
            <PasswordInput id="password" {...register("password")} />
            {errors.password ? (
              <p className="text-label-sm text-destructive">
                {errors.password.message}
              </p>
            ) : null}
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Entrando..." : "Entrar"}
          </Button>
        </form>
        <p className="text-body-md text-on-surface-variant text-center">
          Não tem conta?{" "}
          <Link href="/register" className="text-secondary hover:underline">
            Cadastre-se
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
