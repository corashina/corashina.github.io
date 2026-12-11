import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";

afterEach(cleanup);

describe("App routes", () => {
  it.each(["/", "/works", "/contact"])("renders the one page at %s", async (path) => {
    render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
    expect(await screen.findByRole("heading", { level: 1, name: "Tomasz Zielinski" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "About me" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Work" })).toBeInTheDocument();
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });

  it("opens a project's popup at /works/<project>", async () => {
    render(<MemoryRouter initialEntries={["/works/holiday"]}><App /></MemoryRouter>);
    const dialog = await screen.findByRole("dialog", { hidden: true });
    expect(within(dialog).getByRole("heading", { level: 3, name: "Holiday", hidden: true })).toBeInTheDocument();
  });

  it.each(["/missing", "/works/missing-project"])("renders 404 with one main landmark at %s", async (path) => {
    render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>);
    expect(await screen.findByRole("heading", { level: 1, name: "404" })).toBeInTheDocument();
    expect(screen.getAllByRole("main")).toHaveLength(1);
  });
});
