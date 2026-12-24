"use client";

import { useRouter } from "next/navigation";

import { Button } from "@/_components/ui/button";
import { signOut } from "@/_lib/auth-client";

export function SignOutButton() {
  const router = useRouter();

  return (
    <Button
      variant="outline"
      className="h-11 w-full"
      onClick={async () => {
        await signOut();
        router.push("/login");
        router.refresh();
      }}
    >
      Sair
    </Button>
  );
}
