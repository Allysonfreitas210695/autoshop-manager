export const metadata = { title: "Entrar" };

import { Suspense } from "react";

import { LoginForm } from "./_components/LoginForm";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm
        googleEnabled={Boolean(
          process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
        )}
      />
    </Suspense>
  );
}
