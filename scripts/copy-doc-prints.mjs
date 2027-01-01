// Copia os prints do telemóvel usados no guia para docs/images.
import { copyFileSync, mkdirSync } from 'node:fs';

mkdirSync('docs/images', { recursive: true });
for (const name of ['01-entrada', '02-sala', '03-escolher-chave', '04-adivinhar', '05-fim', '10-sozinho', '11-desafio', '12-opcoes', '13-corrida', '15-classificacao', '16-notas', '18-mesma-chave', '19-rever', '20-campeao', '21-estatisticas', '22-reacoes', '23-historico', '24-certezas']) {
  copyFileSync(`screenshots/telemovel/${name}.png`, `docs/images/${name}.png`);
}
console.log('docs/images atualizado');
