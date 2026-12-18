import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";

const staticDirectory = join(import.meta.dirname, "..", "static");

it("serves real PDF files from static/", async () => {
  const pdfs = (await readdir(staticDirectory)).filter((name) =>
    name.endsWith(".pdf"),
  );
  expect(pdfs.length).toBeGreaterThan(0);

  for (const name of pdfs) {
    const header = (await readFile(join(staticDirectory, name)))
      .subarray(0, 5)
      .toString("latin1");
    expect(header, name).toBe("%PDF-");
  }
});
