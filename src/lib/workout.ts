// 画面に依存しない記録ロジック。node --test でそのままテストできる。

export const PARTS = ['胸', '背中', '脚', '肩', '腕', '腹'] as const;
export type Part = (typeof PARTS)[number];

export type Exercise = {
  id: string;
  name: string;
  part: Part;
  /** 「+」「−」1回で動く重量(kg) */
  step: number;
  /** 削除された種目。履歴に名前を出すため、データは残す */
  hidden?: boolean;
};

export type LoggedSet = {
  id: string;
  exerciseId: string;
  weight: number;
  reps: number;
  /** 記録時刻(epoch ms) */
  at: number;
};

export type WorkoutData = { version: 1; exercises: Exercise[]; sets: LoggedSet[] };
export type SetValues = { weight: number; reps: number };
export type HistoryDay = {
  day: string;
  exercises: { exercise: Exercise; sets: LoggedSet[] }[];
};

const RECENT_MS = 60 * 24 * 60 * 60 * 1000;
export const STEPS = [1, 2, 2.5, 5];

const preset = (id: string, name: string, part: Part, step = 2.5): Exercise => ({ id, name, part, step });

export function initialData(): WorkoutData {
  return {
    version: 1,
    exercises: [
      preset('bench-press', 'ベンチプレス', '胸'),
      preset('squat', 'スクワット', '脚'),
      preset('deadlift', 'デッドリフト', '背中'),
      preset('lat-pulldown', 'ラットプルダウン', '背中'),
      preset('shoulder-press', 'ショルダープレス', '肩'),
      preset('dumbbell-press', 'ダンベルプレス', '胸', 1),
      preset('leg-press', 'レッグプレス', '脚', 5),
      preset('dumbbell-curl', 'ダンベルカール', '腕', 1),
      preset('chest-press', 'チェストプレス', '胸'),
      preset('seated-row', 'シーテッドロー', '背中'),
      preset('pull-up', '懸垂', '背中'),
      preset('leg-extension', 'レッグエクステンション', '脚'),
      preset('leg-curl', 'レッグカール', '脚'),
      preset('side-raise', 'サイドレイズ', '肩', 1),
      preset('triceps-pushdown', 'トライセプスプレスダウン', '腕'),
      preset('push-up', '腕立て伏せ', '胸'),
      preset('crunch', 'クランチ', '腹'),
      preset('leg-raise', 'レッグレイズ', '腹'),
    ],
    sets: [],
  };
}

const BODYWEIGHT_IDS = new Set(['pull-up', 'push-up', 'crunch', 'leg-raise']);

/** 端末のローカル日付 YYYY-MM-DD */
export function dayKey(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function setsOn(data: WorkoutData, exerciseId: string, day: string): LoggedSet[] {
  return data.sets
    .filter((s) => s.exerciseId === exerciseId && dayKey(s.at) === day)
    .sort((a, b) => a.at - b.at);
}

/** 今日より前で、最後にその種目をした日のセット */
export function previousSession(data: WorkoutData, exerciseId: string, now: number): LoggedSet[] {
  const today = dayKey(now);
  let latest = '';
  for (const s of data.sets) {
    const day = dayKey(s.at);
    if (s.exerciseId === exerciseId && day < today && day > latest) latest = day;
  }
  return latest ? setsOn(data, exerciseId, latest) : [];
}

/**
 * 次のセットの初期値。前回の同じ順番のセットに合わせる。
 * ただし今日の重量が前回と違うなら、今日の直前のセットを引き継ぐ。
 */
export function suggestNext(data: WorkoutData, exerciseId: string, now: number): SetValues {
  const today = setsOn(data, exerciseId, dayKey(now));
  const previous = previousSession(data, exerciseId, now);
  const last = today.at(-1);
  const planned = previous[today.length];

  if (!last) {
    if (planned) return { weight: planned.weight, reps: planned.reps };
    return { weight: BODYWEIGHT_IDS.has(exerciseId) ? 0 : 20, reps: 10 };
  }
  const followsPrevious = previous[today.length - 1]?.weight === last.weight;
  const source = planned && followsPrevious ? planned : last;
  return { weight: source.weight, reps: source.reps };
}

/** 直近60日でよくやった日数の多い順。同数なら最近やった順、未実施は登録順 */
export function rankExercises(data: WorkoutData, now: number): Exercise[] {
  const days = new Map<string, Set<string>>();
  const lastAt = new Map<string, number>();
  for (const s of data.sets) {
    lastAt.set(s.exerciseId, Math.max(lastAt.get(s.exerciseId) ?? 0, s.at));
    if (now - s.at > RECENT_MS) continue;
    const set = days.get(s.exerciseId) ?? new Set<string>();
    set.add(dayKey(s.at));
    days.set(s.exerciseId, set);
  }
  const count = (e: Exercise) => days.get(e.id)?.size ?? 0;
  const last = (e: Exercise) => lastAt.get(e.id) ?? 0;
  return data.exercises
    .filter((e) => !e.hidden)
    .sort((a, b) => count(b) - count(a) || last(b) - last(a));
}

/** 新しい日から順に、種目ごとにまとめる */
export function history(data: WorkoutData): HistoryDay[] {
  const exercises = new Map(data.exercises.map((e) => [e.id, e]));
  const days = new Map<string, Map<string, LoggedSet[]>>();
  for (const s of [...data.sets].sort((a, b) => a.at - b.at)) {
    const day = dayKey(s.at);
    const groups = days.get(day) ?? new Map<string, LoggedSet[]>();
    groups.set(s.exerciseId, [...(groups.get(s.exerciseId) ?? []), s]);
    days.set(day, groups);
  }
  return [...days.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([day, groups]) => ({
      day,
      exercises: [...groups.entries()].flatMap(([id, sets]) => {
        const exercise = exercises.get(id);
        return exercise ? [{ exercise, sets }] : [];
      }),
    }));
}

export function clampWeight(n: number): number {
  return Math.round(Math.min(999, Math.max(0, n)) * 100) / 100;
}

export function clampReps(n: number): number {
  return Math.round(Math.min(999, Math.max(1, n)));
}

/** 手入力の文字を数値にする。全角数字とカンマ小数も受け付け、読めなければ null */
export function parseNumber(text: string): number | null {
  const normalized = text.normalize('NFKC').trim().replace(',', '.');
  return /^(\d+\.?\d*|\.\d+)$/.test(normalized) ? Number(normalized) : null;
}

export function formatWeight(weight: number): string {
  return weight === 0 ? '自重' : `${weight}kg`;
}

export function formatDay(day: string, now: number): string {
  if (day === dayKey(now)) return '今日';
  const [y, m, d] = day.split('-').map(Number);
  const weekday = '日月火水木金土'[new Date(y, m - 1, d).getDay()];
  const year = y === new Date(now).getFullYear() ? '' : `${y}年`;
  return `${year}${m}月${d}日(${weekday})`;
}

/** 保存データを読む。形が違えば例外にし、呼び出し側が元データを退避する */
export function parseData(json: string): WorkoutData {
  const data = JSON.parse(json);
  if (data?.version !== 1 || !Array.isArray(data.exercises) || !Array.isArray(data.sets)) {
    throw new Error('保存データの形式が正しくありません');
  }
  return data;
}
