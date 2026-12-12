import { act, cleanup } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { mountApp, takePrerenderedCopy } from "./mount";

afterEach(() => {
  cleanup();
  document.body.innerHTML = "";
});

const rootWith = (html: string): HTMLElement => {
  const root = document.createElement("div");
  root.innerHTML = html;
  document.body.append(root);
  return root;
};

it("keeps only the visitor's prerendered copy", () => {
  const root = rootWith(
    '<div data-prerender="en-light">a</div><div data-prerender="en-dark">b</div><div data-prerender="pl-dark">c</div>',
  );

  const copy = takePrerenderedCopy(root, "en-dark");

  expect(copy?.textContent).toBe("b");
  expect(root.children).toHaveLength(1);
});

it("leaves the copies alone when none matches", () => {
  const root = rootWith('<div data-prerender="en-light">a</div>');
  expect(takePrerenderedCopy(root, "pl-dark")).toBeNull();
  expect(root.children).toHaveLength(1);
});

it("takes over the prerendered text in place instead of drawing it again", async () => {
  const app = <p>Hello</p>;
  const root = rootWith(`<div data-prerender="en-dark">${renderToString(app)}</div>`);
  const paragraph = root.querySelector("p");
  const consoleError = vi.spyOn(console, "error");

  await act(async () => mountApp(root, "en-dark", app));

  expect(root.querySelector("p")).toBe(paragraph);
  expect(consoleError).not.toHaveBeenCalled();
  // Later language or theme switches must not hide the page via the copy-picking CSS.
  const wrapper = root.firstElementChild as HTMLElement;
  expect(wrapper).not.toHaveAttribute("data-prerender");
  expect(wrapper.style.display).toBe("contents");
});

it("renders from scratch without a prerendered copy", async () => {
  const root = rootWith("");
  await act(async () => mountApp(root, "en-dark", <p>Hello</p>));
  expect(root.textContent).toBe("Hello");
});
