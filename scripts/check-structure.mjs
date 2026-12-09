import {readdir, readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];
const ignored = new Set(['.git', '.qa', '.local-asr', 'node_modules', 'dist', 'release', 'build', 'xcuserdata', '__pycache__', '.gradle', '.cxx']);
async function filesIn(dir) {
  const files = [];
  for (const entry of await readdir(path.join(root, dir), {withFileTypes: true})) {
    if (ignored.has(entry.name)) continue;
    const file = path.posix.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await filesIn(file));
    else if (entry.isFile()) files.push(file);
  }
  return files;
}
async function exists(file) {
  try { return await stat(file); } catch (error) { if (error.code === 'ENOENT') return false; throw error; }
}
const files = await filesIn('');
const navigation = await readFile(path.join(root, 'src/README.md'), 'utf8');
const modules = (await readdir(path.join(root, 'src'), {withFileTypes:true})).filter(e => e.isDirectory()).map(e => e.name);
for (const module of modules) {
  if (!await exists(path.join(root, 'src', module, 'README.md'))) failures.push(`src/${module}: missing README.md`);
  if (!navigation.includes(`(${module}/README.md)`)) failures.push(`src/README.md: missing navigation to ${module}`);
}
for (const file of files.filter(f => f.startsWith('src/'))) {
  if (file.split('/').length === 2 && file !== 'src/README.md') failures.push(`${file}: place shared source in a responsibility module`);
  if (!file.endsWith('.ts')) continue;
  const text = await readFile(path.join(root, file), 'utf8');
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  function inspect(node) {
    let specifier;
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) specifier = node.moduleSpecifier;
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) specifier = node.arguments[0];
    if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) specifier = node.argument.literal;
    if (specifier && ts.isStringLiteralLike(specifier) && specifier.text.startsWith('.')) {
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier.text));
      if (resolved.startsWith('desktop/') || resolved.startsWith('ios/') || resolved.startsWith('android/') || resolved.startsWith('mobile/')) failures.push(`${file}: shared source imports platform ${specifier.text}`);
      if (file.startsWith('src/core/') && !resolved.startsWith('src/core/')) failures.push(`${file}: core imports outside core: ${specifier.text}`);
    }
    ts.forEachChild(node, inspect);
  }
  inspect(source);
}
const migration = JSON.parse(await readFile(path.join(root, 'docs/architecture/path-migration.json'), 'utf8'));
for (const [oldFile, newFile] of Object.entries(migration.moves)) {
  if (await exists(path.join(root, oldFile))) failures.push(`${oldFile}: retired source path exists again`);
  if (!await exists(path.join(root, newFile))) failures.push(`${newFile}: migration destination missing; update the path map when moving again`);
}
let links = 0;
for (const file of files.filter(f => f.endsWith('.md'))) {
  const text = (await readFile(path.join(root, file), 'utf8')).replace(/```[^\n]*\n[\s\S]*?```/g, '');
  for (const match of text.matchAll(/!?\[[^\]\n]*\]\((<[^>]+>|[^\s)]+)(?:\s+"[^"]*")?\)/g)) {
    const target = match[1].replace(/^<|>$/g, '');
    if (/^(?:[a-z][a-z\d+.-]*:|#|\/\/)/i.test(target)) continue;
    const relative = decodeURIComponent(target.split(/[?#]/)[0]);
    if (!relative) continue;
    links++;
    const resolved = path.resolve(root, path.dirname(file), relative);
    if (!resolved.startsWith(root + path.sep) || !await exists(resolved)) failures.push(`${file}: broken local link ${target}`);
  }
}
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else console.log(`PASS: ${modules.length} documented source modules, ${Object.keys(migration.moves).length} migrated paths, ${links} local Markdown links, core/platform import boundaries.`);
