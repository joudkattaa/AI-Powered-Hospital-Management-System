import fs from 'node:fs';
import ts from 'typescript';
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
  entry.isDirectory() ? walk(`${dir}/${entry.name}`) : /\.(tsx?|jsx?)$/.test(entry.name) ? [`${dir}/${entry.name}`] : []);
let errors = 0;
for (const file of ['app', 'lib', 'components', 'context', 'hooks'].flatMap(walk)) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  for (const diagnostic of source.parseDiagnostics) {
    errors++;
    console.error(`${file}: ${ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')}`);
  }
}
console.log(`Syntax diagnostics: ${errors}`);
process.exitCode = errors ? 1 : 0;
