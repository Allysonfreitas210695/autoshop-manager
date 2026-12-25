import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Precision Auto",
    short_name: "Precision",
    description: "Gestão da oficina: ordens de serviço, estoque e financeiro.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#051424",
    theme_color: "#051424",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Nova ordem de serviço", url: "/orders/new" },
      { name: "Agenda", url: "/appointments" },
    ],
  };
}
