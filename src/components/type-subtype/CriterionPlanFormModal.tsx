import { useState, type FormEvent } from 'react';
import { Checkbox, Field, Input, Notice, Select } from '@rymel/ui';
import { Button } from '@components/ui/Button';
import { Modal } from '@components/ui/Modal';
import { useCreatePlan, useTypeFields, useUpdatePlan } from '@hooks/useSiesaCriteria';
import { apiErrorMessage } from '@hooks/usePhantomProcesses';
import {
  GUIDE_PLANS,
  SOURCE_LABEL,
  fieldErrorsOf,
  majorError,
  planError,
  statusOf,
} from '@/utils/siesaCriteria';
import type { CriterionPlan, CriterionSource } from '@/types/siesaCriteria.types';

/** Crear o editar un plan de criterios del tipo. */
export const CriterionPlanFormModal = ({
  typeId,
  plan,
  onClose,
}: {
  typeId: number;
  /** Ausente al crear. */
  plan?: CriterionPlan;
  onClose: () => void;
}) => {
  const create = useCreatePlan(typeId);
  const update = useUpdatePlan(typeId);
  const { data: fields = [] } = useTypeFields(typeId);
  const [code, setCode] = useState(plan?.plan ?? '');
  const [description, setDescription] = useState(plan?.description ?? '');
  const [source, setSource] = useState<CriterionSource>(plan?.source ?? 'FIXED');
  const [fixedMajor, setFixedMajor] = useState(plan?.fixedMajor ?? '');
  const [fieldKey, setFieldKey] = useState<string | null>(plan?.fieldKey ?? null);
  const [directValue, setDirectValue] = useState(plan?.directValue ?? false);
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});

  const errors: Record<string, string | undefined> = {
    plan: planError(code),
    description: description.trim() ? undefined : 'La descripción es obligatoria',
    fixedMajor: source === 'FIXED' ? majorError(fixedMajor) : undefined,
    fieldKey: source === 'ELEMENT_FIELD' && !fieldKey ? 'Elige el campo del elemento' : undefined,
  };
  const shown = (key: string) => serverErrors[key] ?? (submitted ? errors[key] : undefined);
  const sourceChanges =
    !!plan &&
    (plan.source !== source ||
      (source === 'ELEMENT_FIELD' && plan.fieldKey !== fieldKey) ||
      (source !== 'FIXED' && directValue && !plan.directValue));

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setServerErrors({});
    if (Object.values(errors).some(Boolean)) return;
    const data = {
      plan: code.trim(),
      description: description.trim(),
      source,
      fixedMajor: source === 'FIXED' ? fixedMajor.trim() : null,
      fieldKey: source === 'ELEMENT_FIELD' ? fieldKey : null,
      directValue: source !== 'FIXED' && directValue,
    };
    const options = {
      onSuccess: onClose,
      onError: (error: unknown) => {
        const byField = fieldErrorsOf(error);
        setServerErrors(
          Object.keys(byField).length
            ? byField
            : statusOf(error) === 409
              ? { plan: apiErrorMessage(error, 'El plan ya está en este tipo') }
              : { form: apiErrorMessage(error, 'No se pudo guardar el plan') },
        );
      },
    };
    if (plan) update.mutate({ planId: plan.id, data }, options);
    else create.mutate(data, options);
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={plan ? `Editar plan ${plan.plan}` : 'Nuevo plan de criterios'}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!plan && (
          <Field
            label="Plan de la guía"
            hint="Opcional: completa el código y la descripción (catálogo 9.4)"
          >
            <Select
              aria-label="Plan de la guía"
              options={GUIDE_PLANS.map((guide) => ({
                value: guide.plan,
                label: `${guide.plan} · ${guide.description}`,
              }))}
              value={GUIDE_PLANS.some((guide) => guide.plan === code) ? code : null}
              onChange={(value) => {
                const guide = GUIDE_PLANS.find((candidate) => candidate.plan === value);
                if (guide) {
                  setCode(guide.plan);
                  setDescription(guide.description);
                }
              }}
            />
          </Field>
        )}
        <Field label="Plan" error={shown('plan')} hint="Como texto, con sus ceros (01, 011)">
          <Input
            mono
            value={code}
            maxLength={3}
            onChange={(event) => setCode(event.target.value)}
          />
        </Field>
        <Field label="Descripción" error={shown('description')}>
          <Input
            value={description}
            maxLength={100}
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>
        <Field label="De dónde sale el mayor" error={shown('source')}>
          <Select
            aria-label="De dónde sale el mayor"
            searchable={false}
            clearable={false}
            options={(Object.keys(SOURCE_LABEL) as CriterionSource[]).map((value) => ({
              value,
              label: SOURCE_LABEL[value],
            }))}
            value={source}
            onChange={(value) => value && setSource(value)}
          />
        </Field>
        {source === 'FIXED' && (
          <Field
            label="Mayor"
            error={shown('fixedMajor')}
            hint="Hasta 4 caracteres, tal como existe en Siesa"
          >
            <Input
              mono
              value={fixedMajor}
              maxLength={4}
              placeholder="PM"
              onChange={(event) => setFixedMajor(event.target.value)}
            />
          </Field>
        )}
        {source === 'ELEMENT_FIELD' && (
          <Field label="Campo del elemento" error={shown('fieldKey')}>
            <Select
              aria-label="Campo del elemento"
              options={fields.map((field) => ({ value: field.key, label: field.label }))}
              value={fieldKey}
              onChange={(value) => setFieldKey(value ?? null)}
            />
          </Field>
        )}
        {source !== 'FIXED' && (
          <div className="space-y-1">
            <Checkbox
              label="Valor directo: enviar el valor tal cual, sin equivalencias"
              checked={directValue}
              onCheckedChange={setDirectValue}
            />
            <p className="text-sm text-gray-600">
              {directValue
                ? 'Para valores dinámicos (por ejemplo, el voltaje). El valor debe tener de 1 a 4 caracteres, sin espacios.'
                : 'Cada valor se convierte en el mayor con una equivalencia que se agrega en el plan.'}
            </p>
          </div>
        )}
        {sourceChanges && plan!.equivalences.length > 0 && (
          <Notice tone="warning">
            Al cambiar de dónde sale el mayor se borran sus {plan!.equivalences.length}{' '}
            equivalencias.
          </Notice>
        )}
        {serverErrors.form && <Notice tone="danger">{serverErrors.form}</Notice>}
        <div className="flex gap-3 pt-4">
          <Button type="button" variant="outline" onClick={onClose} className="flex-1">
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            className="flex-1"
            isLoading={create.isPending || update.isPending}
          >
            {plan ? 'Actualizar' : 'Agregar'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
