// URL base da API. Em dev cai no Fastify local (server/).
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3333";

// Wrapper simples em cima do fetch, com JSON e tratamento de erro.
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });

  if (!res.ok) {
    throw new Error(`Erro na API (${res.status})`);
  }

  return (await res.json()) as T;
}
