import { useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'wouter';
import { IconBuildingWarehouse } from '@tabler/icons-react';
import {
  Button as UIButton,
  Card,
  EmptyState,
  Field,
  HeaderChip,
  Input,
  Notice,
  Page,
  PageHeader,
  SelectionBar,
} from '@rymel/ui';
import { typeSectionHref } from '@/utils/typeSections';
import { Layout } from '@components/Layout';
import { useProductTypes, useUpdateProductType } from '@hooks/useTypeSubtypes';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import { plural } from '@/utils/listing';
import {
  SIESA_FIXED_VALUE_FIELDS,
  SIESA_FIXED_VALUE_GROUPS,
  apiDefaultOf,
  missingSiesaCodes,
  siesaCodeError,
  type SiesaCodeKey,
} from '@/utils/siesaCodes';
import type { ProductTypeAdminItem, SiesaCodes } from '@/types/typeSubtype.types';

type Values = Partial<Record<SiesaCodeKey, string>>;

const valuesOf = (type: ProductTypeAdminItem): Values =>
  Object.fromEntries(SIESA_FIXED_VALUE_FIELDS.map((field) => [field.key, type[field.key] ?? '']));

const fieldErrorsOf = (error: unknown): Values => {
  const errors = (error as { response?: { data?: { errors?: Record<string, string[]> } } })
    ?.response?.data?.errors;
  if (!errors) return {};
  return Object.fromEntries(
    SIESA_FIXED_VALUE_FIELDS.filter((field) => errors[field.key]?.length).map((field) => [
      field.key,
      errors[field.key].join(' '),
    ]),
  );
};

/**
 * Valores fijos de Siesa de un tipo (change `siesa-fixed-values`): los de los
 * planos General y Parámetros, iguales para todos los productos del tipo. Un
 * opcional vacío lo pone la API.
 */
export const SiesaFixedValuesPage = () => {
  const { id } = useParams<{ id: string }>();
  const typeId = Number(id);
  const [, navigate] = useLocation();
  const typesQuery = useProductTypes();
  const update = useUpdateProductType();
  const type = typesQuery.data?.find((candidate) => candidate.id === typeId);
  // null = sin tocar: se muestra lo que tiene el tipo.
  const [values, setValues] = useState<Values | null>(null);
  const [savedOverride, setSaved] = useState<Values | null>(null);
  const [serverErrors, setServerErrors] = useState<Values>({});
  const [formError, setFormError] = useState<string | null>(null);
  const backHref = typeSectionHref(typeId, 'siesa');

  const saved = useMemo(
    () => savedOverride ?? (type ? valuesOf(type) : {}),
    [savedOverride, type],
  );
  const current = values ?? saved;
  const changed = SIESA_FIXED_VALUE_FIELDS.filter(
    (field) => (current[field.key] ?? '').trim() !== (saved[field.key] ?? '').trim(),
  );
  const isDirty = changed.length > 0;
  const localErrors = Object.fromEntries(
    SIESA_FIXED_VALUE_FIELDS.map((field) => [field.key, siesaCodeError(field.key, current[field.key] ?? '')]),
  ) as Values;
  const hasLocalErrors = Object.values(localErrors).some(Boolean);
  const missing = missingSiesaCodes(
    Object.fromEntries(
      SIESA_FIXED_VALUE_FIELDS.map((field) => [field.key, (current[field.key] ?? '').trim() || null]),
    ) as unknown as SiesaCodes,
  );

  useEffect(() => {
    const handler = (event: BeforeUnloadEvent) => {
      if (!isDirty) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [isDirty]);

  const edit = (key: SiesaCodeKey, value: string) => {
    setValues((previous) => ({ ...(previous ?? saved), [key]: value }));
    setServerErrors((previous) => ({ ...previous, [key]: undefined }));
    setFormError(null);
  };

  const save = () => {
    setServerErrors({});
    setFormError(null);
    if (hasLocalErrors) return;
    // Vacío = sin valor: el back lo guarda como NULL y la API pone el suyo.
    const data = Object.fromEntries(
      SIESA_FIXED_VALUE_FIELDS.map((field) => [field.key, (current[field.key] ?? '').trim() || null]),
    ) as Partial<SiesaCodes>;
    update.mutate(
      { id: typeId, data },
      {
        onSuccess: () => {
          const next = Object.fromEntries(
            Object.entries(data).map(([key, value]) => [key, value ?? '']),
          ) as Values;
          setValues(next);
          setSaved(next);
        },
        onError: (error: unknown) => {
          const byField = fieldErrorsOf(error);
          if (Object.keys(byField).length > 0) setServerErrors(byField);
          else setFormError(apiErrorMessage(error, 'No se pudieron guardar los valores fijos'));
        },
      },
    );
  };

  const discard = () => {
    setValues(saved);
    setServerErrors({});
    setFormError(null);
  };

  const back = () => {
    if (isDirty && !window.confirm('Hay cambios sin guardar. ¿Salir sin guardarlos?')) return;
    navigate(backHref);
  };

  if (typesQuery.isLoading) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Tipos y subtipos', href: '/types' }} title="Cargando valores…" />
        <Page>
          <div className="h-40 animate-pulse rounded-[20px] border border-gray-200 bg-white" />
        </Page>
      </Layout>
    );
  }
  if (!type) {
    return (
      <Layout bare>
        <PageHeader back={{ label: 'Tipos y subtipos', href: '/types' }} title="No se encontró el tipo" />
        <Page>
          <EmptyState tone="error" title={`No existe el tipo ${id}`} />
        </Page>
      </Layout>
    );
  }

  return (
    <Layout bare>
      <PageHeader
        back={{ label: type.name, onClick: back }}
        icon={<IconBuildingWarehouse className="h-6 w-6" />}
        eyebrow="Valores fijos de Siesa"
        title={type.name}
        description="Lo que va igual en los planos General y Parámetros de todos los productos de este tipo. Escríbelos tal como existen en Siesa; un opcional vacío lo pone la API."
        meta={isDirty ? <HeaderChip>Cambios sin guardar</HeaderChip> : undefined}
      />

      <Page className="space-y-5">
        {formError && <Notice tone="danger">{formError}</Notice>}
        {missing.length > 0 && (
          <Notice tone="warning" title="Faltan obligatorios">
            Sin estos valores no se puede matricular en Siesa: {missing.join(', ')}.
          </Notice>
        )}

        {/* La sombra que flota sobre la banda índigo va en cada tarjeta, no en la grilla. */}
        <div className="grid gap-5 shadow-none! lg:grid-cols-2 [&>section]:h-full [&>section]:border-transparent [&>section]:shadow-[var(--rm-shadow-float)]">
          {SIESA_FIXED_VALUE_GROUPS.map((group) => (
            <Card
              key={group.plan}
              as="section"
              className="space-y-4"
              aria-label={`Plano ${group.label}`}
            >
              <div>
                <h2 className="text-base font-semibold text-gray-900">Plano {group.label}</h2>
                <p className="text-sm text-gray-600">
                  {plural(group.fields.length, 'valor', 'valores')} ·{' '}
                  {group.fields.filter((field) => field.required).length} obligatorios
                </p>
              </div>
              {group.fields.map((field) => (
                <Field
                  key={field.key}
                  label={field.required ? field.label : `${field.label} (opcional)`}
                  hint={field.hint}
                  error={serverErrors[field.key] ?? localErrors[field.key]}
                >
                  <Input
                    mono
                    value={current[field.key] ?? ''}
                    placeholder={
                      field.apiDefault ? `Vacío: ${apiDefaultOf(field, current)}` : field.placeholder
                    }
                    aria-label={field.label}
                    invalid={!!(serverErrors[field.key] ?? localErrors[field.key])}
                    onChange={(event) => edit(field.key, event.target.value)}
                  />
                </Field>
              ))}
            </Card>
          ))}
        </div>

        {isDirty && (
          <SelectionBar
            count={changed.length}
            label={changed.length === 1 ? 'cambio sin guardar' : 'cambios sin guardar'}
            hint={changed.map((field) => field.label).join(', ')}
            actions={
              <>
                <UIButton variant="outlineLight" disabled={update.isPending} onClick={discard}>
                  Descartar
                </UIButton>
                <UIButton
                  variant="accent"
                  loading={update.isPending}
                  disabled={hasLocalErrors}
                  onClick={save}
                >
                  Guardar cambios
                </UIButton>
              </>
            }
          />
        )}
      </Page>
    </Layout>
  );
};
