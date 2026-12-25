import { z } from "zod";

const digits = (value: string) => value.replace(/\D/g, "");

/** Deixa a chave no formato que o PIX exige; null se não for uma chave válida. */
export function normalizePixKey(value: string): string | null {
  const key = value.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(key)) return key.toLowerCase();
  if (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key))
    return key.toLowerCase();
  if (/^\+55[\d\s()-]+$/.test(key)) {
    const phone = digits(key);
    return phone.length === 12 || phone.length === 13 ? `+${phone}` : null;
  }
  // Só com pontuação de CPF ou CNPJ; telefone sem +55 seria lido como CPF
  if (/^[\d./-]+$/.test(key)) {
    const document = digits(key);
    return document.length === 11 || document.length === 14 ? document : null;
  }
  return null;
}

export const shopSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da oficina."),
  cnpj: z
    .string()
    .trim()
    .refine((v) => !v || digits(v).length === 14, "O CNPJ tem 14 números."),
  pixKey: z
    .string()
    .trim()
    .refine(
      (v) => !v || normalizePixKey(v) !== null,
      "Chave inválida. Use CPF, CNPJ, e-mail, celular com +55 ou chave aleatória.",
    ),
  phone: z
    .string()
    .trim()
    .refine((v) => !v || digits(v).length >= 10, "Informe o DDD e o número."),
  address: z.string().trim(),
  city: z.string().trim(),
  hours: z.string().trim(),
});

export type ShopFormValues = z.infer<typeof shopSchema>;
