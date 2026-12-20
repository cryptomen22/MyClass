import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

// Build separately so the downloadable demo never includes Firebase or
// depends on an HTTP server for its scripts, styles or illustrations.
const { output } = await build({ mode: "portable", build: { write: false } });
const files = Object.fromEntries(
  output.map((asset) => ["/" + asset.fileName, asset.source ?? asset.code]),
);
let html = files["/index.html"]
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/g,
    (_, url) =>
      '<script type="module">' +
      files[url].replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
    (_, url) => "<style>" + files[url] + "</style>",
  );
for (const name of ["school.svg", "book.svg"]) {
  const bytes = await readFile("public/" + name);
  html = html.replaceAll(
    "/" + name,
    "data:image/svg+xml;base64," + bytes.toString("base64"),
  );
}
assert.equal(output.filter((x) => x.type === "chunk").length, 1);
assert.ok(
  !html.includes("firebaseapp.com") &&
    !html.includes("/assets/") &&
    !html.includes("AIza"),
);
await mkdir("portable", { recursive: true });
await writeFile("portable/My-Class-Demo.html", html);
