import type { StyleProp, ViewStyle } from 'react-native';
import { apiProblem, type ApiProblem } from '../services/api';
import EmptyState from './EmptyState';
import type { IconName } from './icons';

const COPY: Record<ApiProblem, { icon: IconName; title: string; message: string }> = {
  'missing-key': {
    icon: 'key-alert-outline',
    title: 'Chave do TMDB ausente',
    message: 'Esta versão do app foi gerada sem a chave da API. Configure EXPO_PUBLIC_TMDB_API_KEY e gere o app de novo.',
  },
  'invalid-key': {
    icon: 'key-alert-outline',
    title: 'Chave do TMDB recusada',
    message: 'A chave configurada é inválida ou foi revogada. Gere uma nova em themoviedb.org.',
  },
  offline: {
    icon: 'wifi-off',
    title: 'Sem conexão',
    message: 'Não conseguimos falar com o TMDB. Verifique sua internet e tente de novo.',
  },
  server: {
    icon: 'alert-circle-outline',
    title: 'Algo deu errado',
    message: 'O TMDB não respondeu como esperado. Tente de novo em instantes.',
  },
};

interface Props {
  error: unknown;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Estado de erro que explica a causa (chave ausente/recusada, sem internet ou falha do servidor). */
export default function ErrorState({ error, onRetry, style }: Props) {
  const problem = apiProblem(error);
  const copy = COPY[problem];
  return (
    <EmptyState
      icon={copy.icon}
      title={copy.title}
      message={copy.message}
      actionLabel={problem === 'missing-key' ? undefined : 'Tentar de novo'}
      onAction={onRetry}
      style={style}
    />
  );
}
