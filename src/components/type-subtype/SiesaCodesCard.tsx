import { useState } from 'react';
import { IconAlertTriangle, IconBuildingWarehouse, IconEdit } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { SIESA_CODE_GROUPS, apiDefaultOf, missingSiesaCodes } from '@/utils/siesaCodes';
import type { ProductTypeAdminItem } from '@/types/typeSubtype.types';
import { SiesaCodesFormModal } from './SiesaCodesFormModal';

/**
 * Códigos y valores fijos de Siesa del tipo, por plano: los usan General,
 * Parámetros y Descripciones técnicas al matricular cualquier producto de este
 * tipo. Un opcional vacío lo pone la API (change `siesa-fixed-values`).
 */
export const SiesaCodesCard = ({ type }: { type: ProductTypeAdminItem }) => {
  const [editing, setEditing] = useState(false);
  const missing = missingSiesaCodes(type);

  return (
    <SectionCard
      icon={<IconBuildingWarehouse />}
      title="Siesa"
      description="Códigos y valores fijos que se envían en los planos de este tipo"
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
      <div className="grid gap-6 lg:grid-cols-3">
        {SIESA_CODE_GROUPS.map((group) => (
          <section key={group.plan} aria-label={`Plano ${group.label}`} className="space-y-3">
            <h3 className="m-0 text-xs font-bold tracking-wide text-gray-500 uppercase">
              {group.label}
            </h3>
            <dl className="m-0 space-y-2 text-sm">
              {group.fields.map((field) => (
                <div key={field.key} className="flex items-baseline justify-between gap-4">
                  <dt className="whitespace-nowrap text-gray-600">{field.label}</dt>
                  <dd className="m-0 text-right" data-testid={`siesa-${field.key}`}>
                    {type[field.key] ? (
                      <span className="font-mono text-gray-900">{type[field.key]}</span>
                    ) : field.apiDefault ? (
                      <span className="text-gray-500">
                        Lo pone la API: {apiDefaultOf(field, type)}
                      </span>
                    ) : (
                      <span className="text-amber-700">Sin asignar</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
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
