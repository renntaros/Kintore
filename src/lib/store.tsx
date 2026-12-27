import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { initialData, parseData, type Exercise, type SetValues, type WorkoutData } from './workout';

const KEY = 'workout-data';

type Store = {
  /** 読み込みが終わるまで null */
  data: WorkoutData | null;
  error: string | null;
  addSet: (exerciseId: string, values: SetValues) => WorkoutData;
  removeSet: (id: string) => void;
  saveExercise: (exercise: Omit<Exercise, 'id'> & { id?: string }) => string;
  hideExercise: (id: string) => void;
};

const StoreContext = createContext<Store | null>(null);
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkoutData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<WorkoutData | null>(null);
  const writes = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    const load = async () => {
      // 読み出し自体に失敗したときは空データで始めない。上書きすると記録が消えるため。
      const json = await AsyncStorage.getItem(KEY);
      if (json === null) return initialData();
      try {
        return parseData(json);
      } catch {
        await AsyncStorage.setItem(`${KEY}-broken-${Date.now()}`, json);
        if (active) setError('以前の記録を読み込めませんでした。元のデータは端末内に残してあります。');
        return initialData();
      }
    };
    load().then(
      (loaded) => {
        if (!active) return;
        current.current = loaded;
        setData(loaded);
      },
      () => active && setError('記録を読み込めませんでした。アプリを再起動してください。'),
    );
    return () => {
      active = false;
    };
  }, []);

  const update = useCallback((change: (data: WorkoutData) => WorkoutData) => {
    if (!current.current) throw new Error('読み込み前に記録を変更しようとしました');
    const next = change(current.current);
    current.current = next;
    setData(next);
    // 順番に書き込み、古い内容が後から上書きしないようにする
    writes.current = writes.current
      .then(() => AsyncStorage.setItem(KEY, JSON.stringify(next)))
      .then(
        () => setError(null),
        () => setError('保存できませんでした。端末の空き容量を確認してください。'),
      );
    return next;
  }, []);

  const store = useMemo<Store>(
    () => ({
      data,
      error,
      addSet: (exerciseId, values) =>
        update((d) => ({ ...d, sets: [...d.sets, { id: newId(), exerciseId, ...values, at: Date.now() }] })),
      removeSet: (id) => {
        update((d) => ({ ...d, sets: d.sets.filter((s) => s.id !== id) }));
      },
      saveExercise: ({ id, ...rest }) => {
        const exercise = { ...rest, id: id ?? newId() };
        update((d) => ({
          ...d,
          exercises: id ? d.exercises.map((e) => (e.id === id ? exercise : e)) : [...d.exercises, exercise],
        }));
        return exercise.id;
      },
      hideExercise: (id) => {
        update((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === id ? { ...e, hidden: true } : e)) }));
      },
    }),
    [data, error, update],
  );

  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStore(): Store {
  const store = use(StoreContext);
  if (!store) throw new Error('StoreProvider の外で useStore が呼ばれました');
  return store;
}
