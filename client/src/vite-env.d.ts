/// <reference types="vite/client" />

// Tipa nossas variáveis de ambiente (prefixo VITE_ é exposto ao navegador).
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
