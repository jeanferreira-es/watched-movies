import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { type ReactElement, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  type HostInstance,
  type LayoutChangeEvent,
  PanResponder,
  Platform,
  ScrollView,
  type ScrollViewInstance,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import { useAppTheme } from '../theme';

const EDGE = 72; // distância da borda que começa a rolar a lista sozinha
const MAX_SPEED = 14; // px por quadro

const haptic = () => {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
};

interface DragState {
  key: string;
  from: number;
  to: number;
  keys: string[];
  tops: number[];
  heights: number[];
  startScroll: number;
  dy: number;
  pageY: number;
}

interface Props<T> {
  data: T[];
  keyExtractor: (item: T) => string;
  /** `handle` é a alça de arrastar: coloque-a na linha onde quiser. */
  renderItem: (info: { item: T; index: number; handle: ReactElement; active: boolean }) => ReactElement;
  /** Nova ordem (chaves de `keyExtractor`) depois de soltar o item. */
  onReorder: (keys: string[]) => void;
  /** Nome do item para leitores de tela (ex.: título do filme). */
  labelFor: (item: T) => string;
  header?: ReactNode;
  footer?: ReactNode;
  empty?: ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

/** Lista que o usuário reorganiza segurando e arrastando a alça (≡) de cada linha. */
export default function ReorderableList<T>({
  data,
  keyExtractor,
  renderItem,
  onReorder,
  labelFor,
  header,
  footer,
  empty,
  contentContainerStyle,
}: Props<T>) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewportRef = useRef<HostInstance>(null);
  const heights = useRef(new Map<string, number>());
  const [shifts] = useState(() => new Map<string, Animated.Value>());
  const [dragY] = useState(() => new Animated.Value(0));
  const scroll = useRef({ y: 0, content: 0, viewport: 0, top: 0 });
  const drag = useRef<DragState | null>(null);
  const frame = useRef<number | null>(null);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const keys = data.map(keyExtractor);
  const keysId = keys.join('|');

  const shiftFor = (key: string) => {
    let value = shifts.get(key);
    if (!value) {
      value = new Animated.Value(0);
      shifts.set(key, value);
    }
    return value;
  };

  // A nova ordem chegou: as linhas já estão no lugar certo, então zera os deslocamentos antes de pintar.
  useLayoutEffect(() => {
    shifts.forEach((value) => value.setValue(0));
    dragY.setValue(0);
  }, [keysId, dragY, shifts]);

  /** Desloca as outras linhas para abrir espaço onde o item vai cair. */
  const moveTo = (state: DragState, to: number) => {
    if (to === state.to) return;
    state.to = to;
    haptic();
    const size = state.heights[state.from];
    state.keys.forEach((key, index) => {
      if (index === state.from) return;
      let offset = 0;
      if (index > state.from && index <= to) offset = -size;
      else if (index < state.from && index >= to) offset = size;
      Animated.timing(shiftFor(key), { toValue: offset, duration: 160, useNativeDriver: true }).start();
    });
  };

  const update = () => {
    const state = drag.current;
    if (!state) return;
    const offset = state.dy + scroll.current.y - state.startScroll;
    dragY.setValue(offset);
    const center = state.tops[state.from] + state.heights[state.from] / 2 + offset;
    let to = state.from;
    while (to < state.keys.length - 1 && center > state.tops[to + 1] + state.heights[to + 1] / 2) to++;
    while (to > 0 && center < state.tops[to - 1] + state.heights[to - 1] / 2) to--;
    moveTo(state, to);
  };

  // Rola a lista enquanto o dedo está perto do topo ou do fim.
  const autoScroll = () => {
    const state = drag.current;
    if (!state) return;
    const { top, viewport, content, y } = scroll.current;
    const fromTop = state.pageY - top;
    let speed = 0;
    if (fromTop < EDGE) speed = -MAX_SPEED * (1 - Math.max(fromTop, 0) / EDGE);
    else if (fromTop > viewport - EDGE) speed = MAX_SPEED * (1 - Math.max(viewport - fromTop, 0) / EDGE);
    const next = Math.max(0, Math.min(content - viewport, y + speed));
    if (speed && next !== y) {
      scroll.current.y = next;
      scrollRef.current?.scrollTo({ y: next, animated: false });
      update();
    }
    frame.current = requestAnimationFrame(autoScroll);
  };

  const start = (key: string, pageY: number) => {
    const index = keys.indexOf(key);
    if (index < 0 || drag.current) return;
    const sizes = keys.map((item) => heights.current.get(item) ?? 0);
    const tops: number[] = [];
    sizes.reduce((sum, size, i) => ((tops[i] = sum), sum + size), 0);
    drag.current = { key, from: index, to: index, keys, tops, heights: sizes, startScroll: scroll.current.y, dy: 0, pageY };
    dragY.setValue(0);
    setActiveKey(key);
    haptic();
    viewportRef.current?.measureInWindow((_x, y, _w, height) => {
      scroll.current.top = y;
      scroll.current.viewport = height;
    });
    frame.current = requestAnimationFrame(autoScroll);
  };

  const move = (dy: number, pageY: number) => {
    if (!drag.current) return;
    drag.current.dy = dy;
    drag.current.pageY = pageY;
    update();
  };

  const end = () => {
    const state = drag.current;
    if (frame.current != null) cancelAnimationFrame(frame.current);
    frame.current = null;
    drag.current = null;
    setActiveKey(null);
    if (!state) return;
    if (state.to === state.from) {
      Animated.spring(dragY, { toValue: 0, useNativeDriver: true, speed: 30, bounciness: 0 }).start();
      return;
    }
    const next = [...state.keys];
    next.splice(state.to, 0, ...next.splice(state.from, 1));
    onReorder(next);
  };

  /** Mover uma posição pelos gestos de acessibilidade (deslizar para cima/baixo na alça). */
  const step = (key: string, delta: number) => {
    const from = keys.indexOf(key);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= keys.length) return;
    const next = [...keys];
    next.splice(to, 0, ...next.splice(from, 1));
    onReorder(next);
  };

  return (
    <View ref={viewportRef} style={styles.container} onLayout={(event) => (scroll.current.viewport = event.nativeEvent.layout.height)}>
      <ScrollView
        ref={scrollRef}
        scrollEnabled={!activeKey}
        scrollEventThrottle={16}
        onScroll={(event) => {
          if (!drag.current) scroll.current.y = event.nativeEvent.contentOffset.y;
        }}
        onContentSizeChange={(_w, height) => (scroll.current.content = height)}
        contentContainerStyle={contentContainerStyle}
      >
        {header}
        {data.length === 0 && empty}
        {data.map((item, index) => {
          const key = keys[index];
          const active = key === activeKey;
          return (
            <Animated.View
              key={key}
              onLayout={(event: LayoutChangeEvent) => heights.current.set(key, event.nativeEvent.layout.height)}
              style={[
                active && styles.active,
                { transform: [{ translateY: active ? dragY : shiftFor(key) }, { scale: active ? 1.02 : 1 }] },
              ]}
            >
              {renderItem({
                item,
                index,
                active,
                handle: (
                  <DragHandle
                    label={labelFor(item)}
                    onStart={(pageY) => start(key, pageY)}
                    onMove={move}
                    onEnd={end}
                    onStep={(delta) => step(key, delta)}
                  />
                ),
              })}
            </Animated.View>
          );
        })}
        {footer}
      </ScrollView>
    </View>
  );
}

interface HandleProps {
  label: string;
  onStart: (pageY: number) => void;
  onMove: (dy: number, pageY: number) => void;
  onEnd: () => void;
  onStep: (delta: number) => void;
}

function DragHandle({ label, onStart, onMove, onEnd, onStep }: HandleProps) {
  const theme = useAppTheme();
  // Os callbacks mudam a cada render; o PanResponder é criado uma vez e lê sempre os atuais.
  const handlers = useRef({ onStart, onMove, onEnd });
  useLayoutEffect(() => {
    handlers.current = { onStart, onMove, onEnd };
  });

  // O ref só é lido dentro dos callbacks do gesto, nunca durante o render.
  // eslint-disable-next-line react-hooks/refs
  const [responder] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: (event) => handlers.current.onStart(event.nativeEvent.pageY),
      onPanResponderMove: (event, gesture) => handlers.current.onMove(gesture.dy, event.nativeEvent.pageY),
      onPanResponderRelease: () => handlers.current.onEnd(),
      onPanResponderTerminate: () => handlers.current.onEnd(),
    }),
  );

  return (
    <View
      {...responder.panHandlers}
      style={styles.handle}
      hitSlop={8}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`Mover ${label}`}
      accessibilityHint="Arraste para mudar a posição"
      accessibilityActions={[
        { name: 'decrement', label: 'Mover para baixo' },
        { name: 'increment', label: 'Mover para cima' },
      ]}
      onAccessibilityAction={(event) => onStep(event.nativeEvent.actionName === 'increment' ? -1 : 1)}
    >
      <MaterialCommunityIcons name="drag-horizontal-variant" size={24} color={theme.textMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  active: {
    zIndex: 10,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  handle: {
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
});
