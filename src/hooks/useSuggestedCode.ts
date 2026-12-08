import { useState } from 'react';
import { normalizeCodeInput } from '@/utils/catalogCode';

/**
 * Código sugerido mientras el usuario no lo toque. Desde que lo edita a mano,
 * la sugerencia no lo pisa, salvo que pulse «Volver a sugerir».
 * `initialCode` (al editar) cuenta como escrito a mano.
 */
export const useSuggestedCode = (initialCode: string | undefined, suggestion: string) => {
  const [manual, setManual] = useState<string | null>(initialCode ?? null);
  return {
    code: manual ?? suggestion,
    isManual: manual !== null,
    setManual: (value: string) => setManual(normalizeCodeInput(value)),
    resuggest: () => setManual(null),
  };
};
