"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { signIn } from "@/_lib/auth-client";
import { type LoginInput, loginSchema } from "@/_schemas/auth";

export function useLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requested = searchParams.get("redirect") ?? "/";
  // Só caminhos internos: "//site" ou "https://site" levariam para fora
  const redirectTo = /^\/(?![\/\\])/.test(requested) ? requested : "/";
  const [pending, setPending] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(values: LoginInput) {
    setPending(true);
    await signIn.email(
      { email: values.email, password: values.password },
      {
        onSuccess: () => {
          toast.success("Bem-vindo de volta!");
          router.push(redirectTo);
          router.refresh();
        },
        onError: ({ error }) => {
          toast.error(error.message);
        },
      },
    );
    setPending(false);
  }

  return {
    register,
    handleSubmit,
    errors,
    pending,
    redirectTo,
    onSubmit,
  };
}
