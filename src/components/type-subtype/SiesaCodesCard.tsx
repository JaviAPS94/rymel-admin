import { useState } from 'react';
import { IconAlertTriangle, IconBuildingWarehouse, IconEdit } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { SIESA_CODE_FIELDS, missingSiesaCodes } from '@/utils/siesaCodes';
import type { ProductTypeAdminItem } from '@/types/typeSubtype.types';
import { SiesaCodesFormModal } from './SiesaCodesFormModal';

/**
 * Códigos de Siesa del tipo: los usa el plano General al matricular en Siesa
 * cualquier producto de este tipo desde un diseño.
 */
export const SiesaCodesCard = ({ type }: { type: ProductTypeAdminItem }) => {
  const [editing, setEditing] = useState(false);
  const missing = missingSiesaCodes(type);

  return (
    <SectionCard
      icon={<IconBuildingWarehouse />}
      title="Siesa"
      description="Códigos para matricular en Siesa los productos de este tipo"
      actions={
        <UIButton
          variant="secondary"
          icon={<IconEdit className="h-[18px] w-[18px]" />}
          onClick={() => setEditing(true)}
          aria-label="Editar códigos de Siesa"
        >
          Editar
        </UIButton>
      }
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        {SIESA_CODE_FIELDS.map((field) => (
          <div key={field.key} className="contents">
            <dt className="text-gray-600">{field.label}</dt>
            <dd className="font-mono text-gray-900" data-testid={`siesa-${field.key}`}>
              {type[field.key] ?? <span className="font-sans text-gray-400">Sin asignar</span>}
            </dd>
          </div>
        ))}
      </dl>
      {missing.length > 0 && (
        <div className="mt-3">
          <Notice tone="warning" icon={<IconAlertTriangle className="h-[18px] w-[18px]" />}>
            Sin estos códigos no se puede matricular en Siesa. Falta: {missing.join(', ')}.
          </Notice>
        </div>
      )}
      {editing && <SiesaCodesFormModal type={type} onClose={() => setEditing(false)} />}
    </SectionCard>
  );
};
