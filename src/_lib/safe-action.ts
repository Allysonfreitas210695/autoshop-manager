import { headers } from "next/headers";
import {
  createSafeActionClient,
  DEFAULT_SERVER_ERROR_MESSAGE,
} from "next-safe-action";

import { getShopScope } from "@/_data-access/shop-scope";
import { auth } from "@/_lib/auth";
import { isStaff } from "@/_lib/roles";

export class ActionError extends Error {}

export const actionClient = createSafeActionClient({
  handleServerError(error) {
    if (error instanceof ActionError) {
      return error.message;
    }

    console.error("Action error:", error);
    return DEFAULT_SERVER_ERROR_MESSAGE;
  },
});

export const authActionClient = actionClient.use(async ({ next }) => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new ActionError("Não autenticado.");
  }

  // O cadastro é aberto e cria contas "customer": só a equipe opera o sistema.
  if (!isStaff(session.user.role)) {
    throw new ActionError("Não autorizado.");
  }

  return next({
    ctx: {
      shopId: await getShopScope(),
      user: session.user,
      session: session.session,
    },
  });
});

export const adminActionClient = authActionClient.use(async ({ next, ctx }) => {
  if (ctx.user.role !== "admin") {
    throw new ActionError("Só o administrador pode fazer isso.");
  }
  return next({ ctx });
});
