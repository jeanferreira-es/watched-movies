import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Chip from '../../components/Chip';
import EmptyState from '../../components/EmptyState';
import ErrorState from '../../components/ErrorState';
import MediaGrid from '../../components/MediaGrid';
import type { RootStackScreenProps } from '../../navigation/types';
import { imageUrl } from '../../services/api';
import { usePerson } from '../../services/queries';
import { spacing, useAppTheme } from '../../theme';
import type { MediaSummary } from '../../types/tmdb';
import { type CreditGroup, creditSubtitle, DEPARTMENT_PT, type FilmographyItem, filmography, formatLifespan } from '../../utils/people';

const GROUPS: { key: CreditGroup; label: string }[] = [
  { key: 'acting', label: 'Atuação' },
  { key: 'directing', label: 'Direção' },
  { key: 'writing', label: 'Roteiro' },
];

type Kind = 'all' | 'movie' | 'tv';
const KINDS: { key: Kind; label: string }[] = [
  { key: 'all', label: 'Tudo' },
  { key: 'movie', label: 'Filmes' },
  { key: 'tv', label: 'Séries' },
];

const BIO_PREVIEW = 280;

/** Pessoa (elenco ou equipe): foto, biografia e tudo de que participou, atuando, dirigindo ou escrevendo. */
export default function PersonScreen({ route, navigation }: RootStackScreenProps<'Person'>) {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const query = usePerson(route.params.id);
  const person = query.data;

  const [chosenGroup, setChosenGroup] = useState<CreditGroup | null>(null);
  const [kind, setKind] = useState<Kind>('all');
  const [bioExpanded, setBioExpanded] = useState(false);

  useEffect(() => {
    if (person && !route.params.name) navigation.setOptions({ title: person.name });
  }, [person, route.params.name, navigation]);

  const groups = useMemo(() => filmography(person), [person]);
  const available = GROUPS.filter((group) => groups[group.key].length > 0);

  // Sem escolha do usuário: diretores abrem em "Direção", o resto no primeiro grupo com títulos.
  const preferred: CreditGroup =
    person?.known_for_department === 'Directing' && groups.directing.length ? 'directing' : (available[0]?.key ?? 'acting');
  const group = chosenGroup && groups[chosenGroup].length ? chosenGroup : preferred;

  const inGroup = groups[group];
  const hasBothKinds = inGroup.some((item) => item.media_type === 'movie') && inGroup.some((item) => item.media_type === 'tv');
  const items = hasBothKinds && kind !== 'all' ? inGroup.filter((item) => item.media_type === kind) : inGroup;

  const photo = imageUrl(person?.profile_path, 'w342');
  const lifespan = formatLifespan(person?.birthday, person?.deathday);
  const department = person?.known_for_department ? DEPARTMENT_PT[person.known_for_department] : null;
  const bio = person?.biography?.trim() ?? '';
  const longBio = bio.length > BIO_PREVIEW;

  const header = person ? (
    <View style={styles.header}>
      <View style={styles.identity}>
        <View style={[styles.photo, { backgroundColor: theme.surfaceAlt }]}>
          {photo ? (
            <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          ) : (
            <MaterialCommunityIcons name="account" size={48} color={theme.textSubtle} />
          )}
        </View>
        <View style={styles.identityText}>
          <Text style={[styles.name, { color: theme.text }]} accessibilityRole="header">
            {person.name}
          </Text>
          {!!department && <Text style={[styles.department, { color: theme.primary }]}>{department}</Text>}
          {!!lifespan && <Text style={[styles.meta, { color: theme.textMuted }]}>{lifespan}</Text>}
          {!!person.place_of_birth && (
            <Text style={[styles.meta, { color: theme.textMuted }]} numberOfLines={2}>
              {person.place_of_birth}
            </Text>
          )}
        </View>
      </View>

      {!!bio && (
        <View style={styles.bio}>
          <Text style={[styles.bioText, { color: theme.textMuted }]} numberOfLines={bioExpanded ? undefined : 5}>
            {bio}
          </Text>
          {longBio && (
            <Pressable onPress={() => setBioExpanded((value) => !value)} hitSlop={8} accessibilityRole="button">
              <Text style={[styles.more, { color: theme.primary }]}>{bioExpanded ? 'Ler menos' : 'Ler mais'}</Text>
            </Pressable>
          )}
        </View>
      )}

      {available.length > 1 && (
        <View style={styles.chips}>
          {available.map((option) => (
            <Chip
              key={option.key}
              label={`${option.label} (${groups[option.key].length})`}
              selected={group === option.key}
              onPress={() => {
                setChosenGroup(option.key);
                setKind('all');
              }}
            />
          ))}
        </View>
      )}

      {hasBothKinds && (
        <View style={styles.chips}>
          {KINDS.map((option) => (
            <Chip key={option.key} label={option.label} selected={kind === option.key} onPress={() => setKind(option.key)} />
          ))}
        </View>
      )}

      {items.length > 0 && (
        <Text style={[styles.count, { color: theme.textMuted }]}>
          {items.length === 1 ? '1 título' : `${items.length} títulos`} · mais recentes primeiro
        </Text>
      )}
    </View>
  ) : null;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <MediaGrid
        items={items as MediaSummary[]}
        subtitleFor={(item) => creditSubtitle(item as FilmographyItem)}
        bottomInset={insets.bottom + spacing.xl}
        header={header}
        loading={query.isPending}
        empty={
          query.isError ? (
            <ErrorState error={query.error} onRetry={() => query.refetch()} />
          ) : (
            <EmptyState icon="movie-open-outline" title="Nenhum título encontrado" />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  photo: {
    width: 104,
    height: 104,
    borderRadius: 52,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  department: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  meta: {
    fontSize: 13,
  },
  bio: {
    gap: spacing.xs,
  },
  bioText: {
    fontSize: 15,
    lineHeight: 22,
  },
  more: {
    fontSize: 14,
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  count: {
    fontSize: 13,
    fontWeight: '600',
  },
});
