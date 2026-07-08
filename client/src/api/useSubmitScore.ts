import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postScore } from "./scores";

// Mutação = escrita na API (aqui, POST /scores).
// Ao dar certo, invalidamos o cache do "ranking" pra ele buscar de novo
// e já mostrar o score recém-salvo.
export function useSubmitScore() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postScore,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ranking"] });
    },
  });
}
