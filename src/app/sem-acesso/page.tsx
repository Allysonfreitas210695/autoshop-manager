import { redirect } from "next/navigation";

import { getShop } from "@/_data-access/shops";
import { isStaff } from "@/_lib/roles";
import { getSession } from "@/_lib/session";

import { SignOutButton } from "./_components/SignOutButton";

export const metadata = { title: "Acesso restrito" };

export default async function NoAccessPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (isStaff(session.user.role)) redirect("/");

  const shop = await getShop();

  return (
    <main className="bg-surface flex min-h-dvh items-center justify-center p-4">
      <div className="bg-surface-container border-outline-variant w-full max-w-md space-y-4 rounded-2xl border p-6">
        <h1 className="text-headline-md text-on-surface">
          Este painel é só para a equipe
        </h1>
        <p className="text-body-md text-on-surface-variant">
          Sua conta ({session.user.email}) é de cliente. Para acompanhar um
          serviço, abra o link de rastreamento enviado pela oficina. Se você
          trabalha aqui, peça a liberação ao administrador.
        </p>
        {shop?.phone && (
          <p className="text-body-md text-on-surface">
            {shop.name}: {shop.phone}
          </p>
        )}
        <SignOutButton />
      </div>
    </main>
  );
}
