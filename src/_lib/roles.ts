/** Só a equipe da oficina acessa o painel e as ações internas. */
export function isStaff(role: string | null | undefined): boolean {
  return role === "admin" || role === "mechanic";
}
