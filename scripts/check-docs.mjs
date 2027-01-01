// Falha se a app mudou e nem o guia nem o CLAUDE.md foram tocados. Uso: node scripts/check-docs.mjs <base>
import { execFileSync } from 'node:child_process';

const base = process.argv[2] ?? 'origin/main';
const changed = execFileSync('git', ['diff', '--name-only', `${base}...HEAD`], { encoding: 'utf8' }).split('\n');
const app = changed.filter((f) => /^(src|shared|server)\/|^Dockerfile/.test(f));
const docs = changed.filter((f) => f === 'docs/USER_GUIDE.md' || f.endsWith('CLAUDE.md'));

if (app.length > 0 && docs.length === 0) {
  console.error(`A app mudou sem documentação:\n  ${app.join('\n  ')}\n
Atualiza docs/USER_GUIDE.md (o que o jogador vê) ou CLAUDE.md (como o código funciona).
Se a mudança não altera nenhum dos dois, põe a etiqueta "sem-docs" no pull request.`);
  process.exit(1);
}
console.log('Documentação em dia.');
