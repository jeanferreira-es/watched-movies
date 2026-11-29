declare namespace NodeJS {
  interface ProcessEnv {
    /** Token de leitura v4 do TMDB (preferido). */
    EXPO_PUBLIC_TMDB_ACCESS_TOKEN?: string;
    /** Chave v3 do TMDB (usada só se não houver token v4). */
    EXPO_PUBLIC_TMDB_API_KEY?: string;
  }
}
