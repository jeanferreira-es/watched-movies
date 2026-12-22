# Watched Movies

App para descobrir filmes e séries e organizar o que você está vendo, com dados do [TMDB](https://www.themoviedb.org/).

**Stack:** Expo SDK 58 · React 19 · React Native 0.88 (New Architecture) · TypeScript · React Navigation 7 · Redux Toolkit · TanStack Query · FlashList · expo-image

## Funcionalidades

- **Minhas listas**: Quero assistir, Assistindo (não finalizados), Assistidos e Favoritos, salvas no aparelho
- **Pastas**: agrupe títulos como quiser (“Ver com amigos”, “Assistir com a família”…); um título só sai da pasta quando você o remove
- **Ordem manual**: arraste os títulos pela alça ≡ dentro das pastas, ou toque em “Organizar” nas listas (Quero assistir, Favoritos…)
- **Início**: em alta hoje, continuar assistindo, listas e populares
- **Filmes e Séries**: busca por nome e filtros (ordenação, gêneros, época, nota mínima) via `/discover`
- **Detalhes**: trailer, onde assistir no Brasil (JustWatch), ficha técnica, elenco e recomendações
- **Pessoas**: toque num ator, diretor ou roteirista para ver a filmografia completa (atuação, direção e roteiro; filmes e séries)
- **Acompanhar séries**: marque episódios vistos (um a um, “até aqui” ou a temporada inteira); o app mostra onde você parou, o progresso e o próximo episódio, nos Detalhes e em “Continuar assistindo”
- **Realities e documentários**: categorias nas abas Filmes e Séries e fileiras próprias na Início
- **Temporadas**: nota de cada episódio em lista e gráfico, média e melhor episódio, com modo sem spoiler (sinopses e imagens escondidas até tocar)
- **Lembretes**: notificação local na estreia do filme (data do Brasil), no próximo episódio da série ou num horário escolhido
- **Estreias em breve** na Início e filtros “Em breve” / “Próximo ano”
- Tema claro/escuro/sistema

## Rodando

```bash
npm install
cp .env.example .env   # preencha EXPO_PUBLIC_TMDB_ACCESS_TOKEN
npm start            # abre no Expo Go (tecla i = simulador iOS)
```

As pastas `ios/` e `android/` não são versionadas: são geradas pelo Expo (`npx expo prebuild`, `npx expo run:ios|android` ou EAS Build).

> O `.env` vai para o build do EAS pelo `.easignore` (o `.gitignore` o deixaria de fora e o APK sairia sem chave). Se preferir, cadastre a chave com `eas env:create`. O script `scripts/check-env.js` interrompe o build se nenhuma chave for encontrada.
>
> Variáveis `EXPO_PUBLIC_*` vão embutidas no app. Use um token só de leitura do TMDB e, se o app for público, considere um backend intermediário.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm test` | testes (Jest + Testing Library) |
| `npm run typecheck` | checagem de tipos |
| `npm run lint` | ESLint |
| `npm run build:dev` / `build:preview` / `build:prod` | builds no EAS |
| `npm run update:preview` / `update:prod` | atualização OTA via EAS Update |

### Primeira vez no EAS

```bash
npx eas-cli login
npx eas-cli init              # vincula o projeto e grava o projectId no app.json
npx eas-cli update:configure  # grava a URL do EAS Update no app.json
```

## Estrutura

```
src/
  components/   UI reutilizável (cards, grade, filtros, ações de lista…)
  constants/    metadados das listas
  navigation/   tipos das rotas
  pages/        telas
  services/     cliente do TMDB e hooks do TanStack Query
  store/        Redux Toolkit (tema e listas, persistidos no AsyncStorage)
  theme/        paleta clara/escura e espaçamentos
  types/        tipos da API do TMDB
  utils/        formatação, filtros do /discover
__tests__/      testes
```

---

Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Dados de streaming fornecidos pela JustWatch.
