function field(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function crc16(payload: string): string {
  let crc = 0xffff;
  for (const char of payload) {
    crc ^= char.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const ascii = (value: string, max: number) =>
  value
    .normalize("NFD")
    .replace(/[^\x20-\x7E]/g, "")
    .slice(0, max)
    .trim();

/** Código "copia e cola" (BR Code estático). Só a chave no QR não é lida pelos bancos. */
export function buildPixCode(params: {
  key: string;
  amount: number;
  name: string;
  city: string;
}): string {
  // CPF e CNPJ vão só com números; e-mail, telefone e chave aleatória, como estão
  const key = /^[\d./-]+$/.test(params.key)
    ? params.key.replace(/\D/g, "")
    : params.key.trim();
  const payload =
    field("00", "01") +
    field("26", field("00", "br.gov.bcb.pix") + field("01", key)) +
    field("52", "0000") +
    field("53", "986") +
    (params.amount > 0 ? field("54", params.amount.toFixed(2)) : "") +
    field("58", "BR") +
    field("59", ascii(params.name, 25) || "OFICINA") +
    field("60", ascii(params.city, 15) || "BRASIL") +
    field("62", field("05", "***")) +
    "6304";
  return payload + crc16(payload);
}
