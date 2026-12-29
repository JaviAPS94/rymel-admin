import { useLocation } from 'wouter';
import { IconAlertTriangle, IconArrowRight, IconBuildingWarehouse } from '@tabler/icons-react';
import { Button as UIButton, Notice, SectionCard } from '@rymel/ui';
import { SIESA_FIXED_VALUE_GROUPS, apiDefaultOf, missingSiesaCodes } from '@/utils/siesaCodes';
import type { ProductTypeAdminItem } from '@/types/typeSubtype.types';

/**
 * Valores fijos de Siesa del tipo, por plano: los usan General y Parámetros al
 * matricular cualquier producto de este tipo. Un opcional vacío lo pone la API
 * (change `siesa-fixed-values`). El código de descripción técnica va con los
 * campos de su plano.
 */
export const SiesaCodesCard = ({ type }: { type: ProductTypeAdminItem }) => {
  const [, navigate] = useLocation();
  const missing = missingSiesaCodes(type);

  return (
    <SectionCard
      icon={<IconBuildingWarehouse />}
      title="Valores fijos"
      description="Lo que va igual en todos los productos del tipo"
      actions={
        <UIButton
          variant="secondary"
          icon={<IconArrowRight className="h-[18px] w-[18px]" />}
          onClick={() => navigate(`/types/${type.id}/siesa-fixed-values`)}
          aria-label="Configurar valores fijos de Siesa"
        >
          Configurar
        </UIButton>
      }
    >
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-2">
        {SIESA_FIXED_VALUE_GROUPS.map((group) => (
          <section key={group.plan} aria-label={`Plano ${group.label}`} className="space-y-3">
            <h3 className="m-0 text-xs font-bold tracking-wide text-gray-500 uppercase">
              Plano {group.label}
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
    </SectionCard>
  );
};
