import { readdir, readFile, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const root = resolve("frontend");

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else files.push(path);
  }
  return files;
}

const files = await walk(root);
const htmlFiles = files.filter((path) => path.endsWith(".html"));
const errors = [];

for (const htmlPath of htmlFiles) {
  const html = await readFile(htmlPath, "utf8");

  if (html.includes("\\n")) {
    errors.push(`${htmlPath}: contiene un \\n literal`);
  }

  if (/\sstyle=["']/.test(html)) {
    errors.push(`${htmlPath}: contiene estilos inline; muévelos a styles/`);
  }

  for (const script of html.matchAll(/<script\b([^>]*)>/g)) {
    if (!/\bsrc=["'][^"']+["']/.test(script[1])) {
      errors.push(`${htmlPath}: contiene JavaScript inline; muévelo a scripts/`);
    }
  }

  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
  if (duplicateIds.length) {
    errors.push(`${htmlPath}: id duplicado (${[...new Set(duplicateIds)].join(", ")})`);
  }

  const localReferences = [...html.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((value) => !/^(?:https?:|data:|mailto:|tel:|#)/.test(value));

  for (const reference of localReferences) {
    const target = resolve(dirname(htmlPath), reference.split(/[?#]/, 1)[0]);
    try {
      if (!(await stat(target)).isFile()) errors.push(`${htmlPath}: referencia inválida ${reference}`);
    } catch {
      errors.push(`${htmlPath}: no existe ${reference}`);
    }
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Frontend validado: ${htmlFiles.length} HTML sin referencias locales rotas.`);
