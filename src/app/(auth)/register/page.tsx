export const metadata = { title: "Criar Conta" };

import { RegisterForm } from "./_components/RegisterForm";

export default function RegisterPage() {
  return (
    <RegisterForm
      googleEnabled={Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
      )}
    />
  );
}
