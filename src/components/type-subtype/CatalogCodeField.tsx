import { IconLock, IconWand } from '@tabler/icons-react';
import { Field, Input, Notice } from '@rymel/ui';
import { CATALOG_CODE_MAX } from '@/utils/catalogCode';

interface CatalogCodeFieldProps {
  code: string;
  isManual: boolean;
  onChange: (value: string) => void;
  onResuggest: () => void;
  suggestion: string;
  /** Mensaje a mostrar (local o del 409 del back). */
  error?: string;
  /** Solo lectura: N elementos llevan el código en su referencia SAP. */
  lockedBy?: number;
}

export const CatalogCodeField = ({
  code,
  isManual,
  onChange,
  onResuggest,
  suggestion,
  error,
  lockedBy,
}: CatalogCodeFieldProps) => {
  if (lockedBy) {
    return (
      <div className="space-y-2">
        <Field label="Código">
          <Input value={code} readOnly aria-readonly="true" className="font-mono" />
        </Field>
        <Notice tone="info" icon={<IconLock className="h-[18px] w-[18px]" />}>
          {lockedBy === 1
            ? '1 elemento ya lleva este código en su referencia SAP'
            : `${lockedBy} elementos ya llevan este código en su referencia SAP`}
          ; no se puede cambiar.
        </Notice>
      </div>
    );
  }

  const canResuggest = isManual && suggestion !== '' && suggestion !== code;
  return (
    <div className="space-y-1">
      <Field
        label="Código"
        error={error}
        hint={
          isManual
            ? 'Escrito a mano. Va en la referencia SAP: letras A–Z y dígitos, sin guiones.'
            : 'Sugerido a partir del nombre; puedes cambiarlo.'
        }
      >
        <Input
          value={code}
          maxLength={CATALOG_CODE_MAX}
          onChange={(event) => onChange(event.target.value)}
          className="font-mono"
          placeholder="Ej: PRAF"
        />
      </Field>
      {canResuggest && (
        <button
          type="button"
          onClick={onResuggest}
          className="inline-flex items-center gap-1 text-sm font-medium text-rymel-blue hover:underline"
        >
          <IconWand className="h-4 w-4" />
          Volver a sugerir ({suggestion})
        </button>
      )}
    </div>
  );
};
