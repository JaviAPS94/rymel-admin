/** @vitest-environment jsdom */

import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { Link, Router } from "wouter";
import { memoryLocation } from "wouter/memory-location";
import { Navbar, RymelUIProvider } from "@rymel/ui";
import { buildSections, SECTIONS } from "./navSections";
import appSource from "../App.tsx?raw";

const labels = (location: string, isAdmin: boolean) =>
  Object.fromEntries(
    buildSections(location, isAdmin).map((section) => [
      section.label,
      section.items?.map((item) => item.label) ?? [],
    ]),
  );

describe("secciones de la barra", () => {
  it("un ADMIN ve las tres secciones del cliente, en su orden, y Administración", () => {
    expect(labels("/dashboard", true)).toEqual({
      Dashboard: [],
      "Especificaciones técnicas": ["Tipos y subtipos", "Campos del elemento"],
      Diseño: ["Plantillas", "Fórmulas", "Reglas de código", "Diseños"],
      "Listas de materiales": ["Listados de materiales", "Semielaborados", "Fantasmas"],
      Administración: ["Usuarios"],
    });
    expect(buildSections("/dashboard", true).map((s) => s.label)).toEqual([
      "Dashboard",
      "Especificaciones técnicas",
      "Diseño",
      "Listas de materiales",
      "Administración",
    ]);
  });

  it("sin rol ADMIN solo quedan Listados de materiales, Fantasmas y Usuarios; las secciones vacías no se ven", () => {
    expect(labels("/dashboard", false)).toEqual({
      Dashboard: [],
      "Listas de materiales": ["Listados de materiales", "Fantasmas"],
      Administración: ["Usuarios"],
    });
  });

  it("las pantallas de un subtipo encienden Especificaciones técnicas", () => {
    const sections = buildSections("/types/1002/subtypes/1002/accessories", true);
    expect(sections.find((s) => s.label === "Especificaciones técnicas")!.active).toBe(true);
    expect(sections.filter((s) => s.active)).toHaveLength(1);
  });

  it("un diseño enciende Diseño", () => {
    const sections = buildSections("/designs/7", true);
    expect(sections.filter((s) => s.active).map((s) => s.label)).toEqual(["Diseño"]);
  });

  it("no ofrece Recursos ni Configuración", () => {
    const hrefs = buildSections("/", true).flatMap((section) => [
      section.href,
      ...(section.items?.map((item) => item.href) ?? []),
    ]);
    expect(hrefs).not.toContain("/resources");
    expect(hrefs).not.toContain("/settings");
  });

  it("todo destino de la barra tiene su ruta en App.tsx", () => {
    const routes = new Set([...appSource.matchAll(/<Route path="([^"]+)"/g)].map((m) => m[1]));
    const hrefs = SECTIONS.flatMap((section) => [
      ...(section.href ? [section.href] : []),
      ...(section.items?.map((item) => item.href) ?? []),
    ]);
    expect(hrefs.filter((href) => !routes.has(href))).toEqual([]);
  });

  it("una pantalla de detalle enciende su menú y su destino", () => {
    const sections = buildSections("/bom/12", true);
    const bom = sections.find((section) => section.label === "Listas de materiales")!;
    expect(bom.active).toBe(true);
    expect(bom.items!.find((item) => item.label === "Listados de materiales")!.active).toBe(true);
    expect(sections.find((section) => section.label === "Administración")!.active).toBe(false);
  });

  it("un prefijo parecido no enciende otra sección (/bomb no es /bom)", () => {
    const bom = buildSections("/bomb", true).find((s) => s.label === "Listas de materiales")!;
    expect(bom.active).toBe(false);
  });
});

describe("menú móvil", () => {
  it("navega al destino elegido y se cierra", () => {
    const location = memoryLocation({ path: "/dashboard", record: true });
    render(
      <Router hook={location.hook}>
        <RymelUIProvider linkComponent={({ href, ...props }) => <Link href={href} {...props} />}>
          <Navbar
            brand={{ name: "Rymel Admin" }}
            sections={buildSections("/dashboard", true)}
            user={{ name: "admin", email: "admin@rymel.com" }}
          />
        </RymelUIProvider>
      </Router>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Abrir menú" }));
    const close = screen.getByRole("button", { name: "Cerrar menú" });
    const mobileMenu = close.closest("div.fixed") as HTMLElement;
    fireEvent.click(within(mobileMenu).getByRole("link", { name: "Fantasmas" }));

    expect(location.history.at(-1)).toBe("/phantom-items");
    expect(screen.queryByRole("button", { name: "Cerrar menú" })).toBeNull();
  });
});
