# Watched Movies

App para descobrir e acompanhar filmes e séries, com dados do [TMDB](https://www.themoviedb.org/).

**Stack:** Expo SDK 58 · React 19 · React Native 0.88 (New Architecture) · React Navigation 7 · Redux Toolkit · expo-image

## Rodando

```bash
npm install
cp .env.example .env   # preencha EXPO_PUBLIC_TMDB_API_KEY
npx expo start
```

As pastas `ios/` e `android/` não são versionadas: são geradas pelo Expo (`npx expo prebuild`, `npx expo run:ios|android` ou EAS Build).

## Estrutura

```
src/
  components/   UI reutilizável (cards, header, busca, estados vazios…)
  hooks/        useMediaList (paginação/busca), useDebouncedValue
  pages/        telas (Home, Filmes/Séries via BrowseScreen, Detalhes, Indicados, Configurações)
  services/     cliente da API do TMDB
  store/        Redux Toolkit (preferência de tema persistida)
  theme/        paleta clara/escura e tokens de espaçamento
  utils/        formatação de datas, duração, créditos
```

---

Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
