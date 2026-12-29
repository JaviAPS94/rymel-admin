/**
 * Conjuntos de campos del elemento: la lista (crear, duplicar, borrar) y el
 * editor (campos, validaciones, errores del servidor, vista previa).
 */

/** @vitest-environment jsdom */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { FIELD_SETS, REAL_FIELDS, TRAFO_FIELDS } from "./elementField.fixtures";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  duplicate: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@services/elementFieldService", () => ({ elementFieldService: mocks }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@components/Layout", () => ({
  Layout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

import { FieldSetListPage } from "./FieldSetListPage";
import { FieldSetEditorPage } from "./FieldSetEditorPage";

const renderAt = (path: string) => {
  const location = memoryLocation({ path, record: true });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Router hook={location.hook}>
        <Route path="/fields">
          <FieldSetListPage />
        </Route>
        <Route path="/fields/:id">
          <FieldSetEditorPage />
        </Route>
      </Router>
    </QueryClientProvider>,
  );
  return location.history;
};

const badRequest = (problems: { path: string; message: string }[]) => ({
  response: { status: 400, data: { message: "Hay campos con problemas", problems } },
});
const conflict = (message: string) => ({ response: { status: 409, data: { message } } });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.list.mockResolvedValue(FIELD_SETS);
  mocks.get.mockResolvedValue(TRAFO_FIELDS);
});

describe("FieldSetListPage", () => {
  it("lista los conjuntos con sus claves y subtipos", async () => {
    renderAt("/fields");
    expect(await screen.findByText("Transformador")).toBeTruthy();
    expect(screen.getByText("Total: 2 conjuntos")).toBeTruthy();
    expect(screen.getByText("28 subtipos")).toBeTruthy();
    expect(screen.getByText("0 subtipos")).toBeTruthy();
  });

  it("no deja borrar el conjunto en uso", async () => {
    renderAt("/fields");
    await screen.findByText("Transformador");
    expect(
      (screen.getByRole("button", { name: "Borrar Transformador" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Borrar Transformador (copia)" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  it("borra el conjunto sin uso tras confirmar", async () => {
    mocks.remove.mockResolvedValue(undefined);
    renderAt("/fields");
    fireEvent.click(await screen.findByRole("button", { name: "Borrar Transformador (copia)" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Borrar" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith(3));
  });

  it("crea un conjunto y entra a su editor", async () => {
    mocks.create.mockResolvedValue({ ...TRAFO_FIELDS, id: 9, name: "Seco", fields: [] });
    const history = renderAt("/fields");
    fireEvent.click(await screen.findByRole("button", { name: "Nuevo conjunto" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByRole("textbox"), { target: { value: "Seco" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Crear" }));
    await waitFor(() => expect(history.at(-1)).toBe("/fields/9"));
    expect(mocks.create).toHaveBeenCalledWith({ name: "Seco", fields: [] });
  });

  it("al pulsar un conjunto entra a su editor", async () => {
    const history = renderAt("/fields");
    fireEvent.click(await screen.findByText("Transformador"));
    expect(history.at(-1)).toBe("/fields/2");
  });
});

describe("FieldSetEditorPage", () => {
  const panel = () => screen.getByRole("region", { name: /^Campo / });
  const fieldButton = (label: string) =>
    within(screen.getByRole("region", { name: "Campos" })).getByText(label);
  /** `Field` pone la etiqueta y la ayuda en el mismo `<label>`. */
  const inputIn = (container: HTMLElement, label: string) =>
    within(container).getByLabelText(new RegExp(`^${label}`)) as HTMLInputElement;
  const save = () => fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

  it("muestra los campos en orden y los subtipos que lo usan", async () => {
    renderAt("/fields/2");
    expect(await screen.findByDisplayValue("Transformador")).toBeTruthy();
    const list = screen.getByRole("region", { name: "Campos" });
    expect(within(list).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      expect.stringContaining("Fases"),
      expect.stringContaining("Potencia [kVA]"),
      expect.stringContaining("Voltaje Primario [V]"),
      expect.stringContaining("Voltaje secundario [V]"),
      expect.stringContaining("Conexión"),
    ]);
    expect(screen.getByText("CV · Convencional")).toBeTruthy();
  });

  it("corrige una ayuda y envía el conjunto completo", async () => {
    mocks.update.mockImplementation(async (_id: number, data: { fields: unknown[] }) => ({
      ...TRAFO_FIELDS,
      fields: data.fields,
    }));
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.click(fieldButton("Voltaje Primario [V]"));
    fireEvent.change(inputIn(panel(), "Ayuda"), {
      target: { value: "Voltaje de entrada medido en voltios" },
    });
    save();

    await waitFor(() => expect(mocks.update).toHaveBeenCalled());
    const [id, data] = mocks.update.mock.calls[0];
    expect(id).toBe(2);
    expect(data.fields).toHaveLength(5);
    expect(data.fields[2]).toEqual({
      ...REAL_FIELDS[2],
      descriptionInfo: "Voltaje de entrada medido en voltios",
    });
    // Los demás campos salen como llegaron.
    expect(data.fields[0]).toEqual(REAL_FIELDS[0]);
  });

  it("guardar va deshabilitado sin cambios", async () => {
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("lleva el error 400 del servidor al campo y atributo que señala", async () => {
    mocks.update.mockRejectedValue(
      badRequest([{ path: "fields[1].validations.range", message: "El mínimo no puede ser mayor que el máximo" }]),
    );
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    // Un cambio cualquiera para poder guardar.
    fireEvent.change(screen.getByDisplayValue("Transformador"), { target: { value: "Trafo" } });
    save();

    expect(await screen.findByText("El mínimo no puede ser mayor que el máximo")).toBeTruthy();
    expect(inputIn(panel(), "Etiqueta").value).toBe("Potencia [kVA]");
  });

  it("avisa antes de enviar si una regla local no se cumple", async () => {
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.change(inputIn(panel(), "Valor por defecto"), { target: { value: "2" } });
    save();

    expect(await screen.findByText(/no está entre los valores permitidos/)).toBeTruthy();
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("al quitar una clave la anuncia, y muestra el 409 si un formato la usa", async () => {
    mocks.update.mockRejectedValue(
      conflict("Al campo le falta «connection», que usa la referencia SAP de TRAFO"),
    );
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.click(screen.getByRole("button", { name: "Quitar Conexión" }));

    expect(screen.getByText("Claves que se quitan al guardar")).toBeTruthy();
    expect(screen.getByText("connection")).toBeTruthy();
    save();
    expect(await screen.findByText(/que usa la referencia SAP de TRAFO/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Volver a agregar" }));
    expect(screen.queryByText("Claves que se quitan al guardar")).toBeNull();
  });

  it("muestra las advertencias de plantillas después de guardar", async () => {
    mocks.update.mockResolvedValue({
      ...TRAFO_FIELDS,
      fields: REAL_FIELDS.slice(0, 4),
      warnings: [
        {
          key: "connection",
          templates: ["Trafo monofásico"],
          message: "«connection» la usan 1 plantilla(s): Trafo monofásico. Esas celdas quedarán sin dato.",
        },
      ],
    });
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.click(screen.getByRole("button", { name: "Quitar Conexión" }));
    save();
    expect(await screen.findByText(/Esas celdas quedarán sin dato/)).toBeTruthy();
  });

  it("al cambiar de tipo avisa que se quitan las validaciones", async () => {
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.click(fieldButton("Potencia [kVA]"));
    fireEvent.click(within(panel()).getByRole("combobox", { name: "Tipo" }));
    fireEvent.click(screen.getByRole("option", { name: "Texto" }));

    expect(await screen.findByText(/Se quitaron las validaciones/)).toBeTruthy();
    expect(within(panel()).getByText("Validaciones de texto")).toBeTruthy();
  });

  it("agrega un campo al final y lo abre", async () => {
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    const items = within(screen.getByRole("region", { name: "Campos" })).getAllByRole("listitem");
    expect(items).toHaveLength(6);
    expect(inputIn(panel(), "Clave").value).toBe("campo6");
  });

  it("la vista previa valida con los mensajes del cliente", async () => {
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.change(screen.getByRole("textbox", { name: "Vista previa: Fases" }), {
      target: { value: "2" },
    });
    expect(await screen.findByText("Fases debe ser uno de los siguientes valores 1,3.")).toBeTruthy();
  });

  describe("selección", () => {
    const toSelect = async () => {
      renderAt("/fields/2");
      await screen.findByDisplayValue("Transformador");
      fireEvent.click(within(panel()).getByRole("combobox", { name: "Tipo" }));
      fireEvent.click(screen.getByRole("option", { name: "Selección" }));
    };

    it("Fases pasa a selección: sus valores permitidos se vuelven opciones numéricas", async () => {
      mocks.update.mockImplementation(async (_id: number, data: { fields: unknown[] }) => ({
        ...TRAFO_FIELDS,
        fields: data.fields,
      }));
      await toSelect();
      expect(await screen.findByText(/Los valores permitidos pasaron a ser opciones/)).toBeTruthy();
      expect((within(panel()).getByRole("combobox", { name: "Tipo del valor" }) as HTMLInputElement).value).toBe(
        "Número",
      );
      fireEvent.change(within(panel()).getByLabelText("Etiqueta de 1"), { target: { value: "1 · Monofásico" } });
      fireEvent.change(within(panel()).getByLabelText("Etiqueta de 3"), { target: { value: "3 · Trifásico" } });
      expect(
        within(screen.getByRole("region", { name: "Campos" })).getByText(/Selección \(2\)/),
      ).toBeTruthy();
      save();

      await waitFor(() => expect(mocks.update).toHaveBeenCalled());
      const rest: Record<string, unknown> = { ...REAL_FIELDS[0] };
      delete rest.validations;
      expect(mocks.update.mock.calls[0][1].fields[0]).toEqual({
        ...rest,
        type: "select",
        valueType: "number",
        options: [
          { label: "1 · Monofásico", value: "1" },
          { label: "3 · Trifásico", value: "3" },
        ],
      });
    });

    it("agrega y quita opciones; una sin valor no deja guardar", async () => {
      await toSelect();
      fireEvent.click(within(panel()).getByRole("button", { name: "Agregar opción" }));
      expect(within(panel()).getAllByRole("listitem")).toHaveLength(3);
      fireEvent.change(within(panel()).getByLabelText("Etiqueta de opción 3"), { target: { value: "Bifásico" } });
      save();
      expect(await within(panel()).findByText(/El valor es obligatorio/)).toBeTruthy();
      expect(mocks.update).not.toHaveBeenCalled();
      fireEvent.click(within(panel()).getByRole("button", { name: "Quitar Bifásico" }));
      expect(within(panel()).getAllByRole("listitem")).toHaveLength(2);
    });

    it("la vista previa muestra un desplegable con las etiquetas", async () => {
      await toSelect();
      fireEvent.change(within(panel()).getByLabelText("Etiqueta de 3"), { target: { value: "3 · Trifásico" } });
      fireEvent.click(screen.getByRole("combobox", { name: "Vista previa: Fases" }));
      expect(screen.getByRole("option", { name: "3 · Trifásico" })).toBeTruthy();
    });
  });

  it("el valor por defecto se ve en la lista, con la etiqueta de la opción", async () => {
    renderAt("/fields/2");
    await screen.findByDisplayValue("Transformador");
    fireEvent.click(within(panel()).getByRole("combobox", { name: "Tipo" }));
    fireEvent.click(screen.getByRole("option", { name: "Selección" }));
    fireEvent.change(within(panel()).getByLabelText("Etiqueta de 1"), { target: { value: "1 · Monofásico" } });
    fireEvent.click(within(panel()).getByRole("combobox", { name: "Valor por defecto" }));
    fireEvent.click(screen.getByRole("option", { name: "1 · Monofásico" }));
    const list = screen.getByRole("region", { name: "Campos" });
    expect(within(list).getByText("Por defecto: 1 · Monofásico")).toBeTruthy();

    fireEvent.click(fieldButton("Potencia [kVA]"));
    fireEvent.change(inputIn(panel(), "Valor por defecto"), { target: { value: "25" } });
    expect(within(list).getByText("Por defecto: 25")).toBeTruthy();
  });

  it("un conjunto que no existe muestra el error", async () => {
    mocks.get.mockRejectedValue({ response: { status: 404 } });
    renderAt("/fields/99");
    expect(await screen.findByText("No existe el conjunto de campos 99")).toBeTruthy();
  });
});
