// Roda no servidor do EAS antes do build (hook eas-build-pre-install).
// Falha cedo se o app fosse sair sem chave do TMDB, em vez de gerar um APK que não carrega nada.
const fs = require('fs');
const path = require('path');

const NAMES = ['EXPO_PUBLIC_TMDB_ACCESS_TOKEN', 'EXPO_PUBLIC_TMDB_API_KEY'];

function fromDotEnv() {
  const file = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(
    fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
      .filter(Boolean)
      .map(([, key, value]) => [key, value.replace(/^['"]|['"]$/g, '')]),
  );
}

const dotEnv = fromDotEnv();
const found = NAMES.find((name) => process.env[name] || dotEnv[name]);

if (!found) {
  console.error(
    `\n✖ Nenhuma chave do TMDB encontrada (${NAMES.join(' ou ')}).\n` +
      '  Crie a variável no EAS (eas env:create) ou garanta que o .env vá para o build (.easignore).\n',
  );
  process.exit(1);
}
console.log(`✔ Chave do TMDB encontrada (${found}).`);
