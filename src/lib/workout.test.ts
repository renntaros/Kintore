import assert from 'node:assert/strict';
import { test } from 'node:test';

import * as w from './workout.ts';

const at = (day: number, hour = 18, minute = 0) => new Date(2026, 5, day, hour, minute).getTime();
let n = 0;
const set = (exerciseId: string, weight: number, reps: number, time: number): w.LoggedSet => ({
  id: String(n++), exerciseId, weight, reps, at: time,
});
const withSets = (...sets: w.LoggedSet[]): w.WorkoutData => ({ ...w.initialData(), sets });

test('初めての種目は20kg×10回、自重種目は0kgから始まる', () => {
  assert.deepEqual(w.suggestNext(withSets(), 'bench-press', at(10)), { weight: 20, reps: 10 });
  assert.deepEqual(w.suggestNext(withSets(), 'pull-up', at(10)), { weight: 0, reps: 10 });
});

test('前回の同じ順番のセットを初期値にする', () => {
  const past = [set('bench-press', 60, 10, at(8, 18, 0)), set('bench-press', 60, 8, at(8, 18, 5))];
  assert.deepEqual(w.suggestNext(withSets(...past), 'bench-press', at(10)), { weight: 60, reps: 10 });
  const today = set('bench-press', 60, 10, at(10, 18, 0));
  assert.deepEqual(w.suggestNext(withSets(...past, today), 'bench-press', at(10, 18, 5)), { weight: 60, reps: 8 });
});

test('今日の重量を変えたら、次も今日の値を引き継ぐ', () => {
  const data = withSets(
    set('bench-press', 60, 10, at(8, 18, 0)), set('bench-press', 60, 8, at(8, 18, 5)),
    set('bench-press', 65, 6, at(10)),
  );
  assert.deepEqual(w.suggestNext(data, 'bench-press', at(10, 18, 5)), { weight: 65, reps: 6 });
});

test('前回よりセット数が増えたら、今日の直前のセットを引き継ぐ', () => {
  const data = withSets(set('squat', 80, 5, at(8)), set('squat', 80, 4, at(10)));
  assert.deepEqual(w.suggestNext(data, 'squat', at(10, 19)), { weight: 80, reps: 4 });
});

test('前回は直近の1日だけを指し、他の種目や今日を含まない', () => {
  const data = withSets(
    set('squat', 70, 5, at(5)), set('squat', 80, 5, at(8)),
    set('bench-press', 60, 5, at(9)), set('squat', 90, 5, at(10)),
  );
  assert.deepEqual(w.previousSession(data, 'squat', at(10, 20)).map((s) => s.weight), [80]);
});

test('よくやる種目が上に来て、セット数の多さには左右されない', () => {
  const data = withSets(
    set('crunch', 0, 10, at(9, 18, 0)), set('crunch', 0, 10, at(9, 18, 1)), set('crunch', 0, 10, at(9, 18, 2)),
    set('leg-curl', 30, 10, at(3)), set('leg-curl', 30, 10, at(6)),
  );
  assert.deepEqual(w.rankExercises(data, at(10)).slice(0, 3).map((e) => e.id), ['leg-curl', 'crunch', 'bench-press']);
});

test('削除した種目は一覧から消えるが履歴には残る', () => {
  const data = withSets(set('squat', 80, 5, at(8)));
  data.exercises = data.exercises.map((e) => (e.id === 'squat' ? { ...e, hidden: true } : e));
  assert.ok(!w.rankExercises(data, at(10)).some((e) => e.id === 'squat'));
  assert.equal(w.history(data)[0].exercises[0].exercise.name, 'スクワット');
});

test('履歴は新しい日が先、種目はやった順', () => {
  const data = withSets(
    set('squat', 80, 5, at(8)), set('crunch', 0, 10, at(10, 18, 0)),
    set('bench-press', 60, 5, at(10, 18, 5)), set('crunch', 0, 12, at(10, 18, 9)),
  );
  const days = w.history(data);
  assert.deepEqual(days.map((d) => d.day), ['2026-06-10', '2026-06-08']);
  assert.deepEqual(days[0].exercises.map((g) => [g.exercise.id, g.sets.length]), [['crunch', 2], ['bench-press', 1]]);
});

test('数値の入力と丸め', () => {
  assert.equal(w.parseNumber('62.5'), 62.5);
  assert.equal(w.parseNumber('62,5'), 62.5);
  assert.equal(w.parseNumber('60'), 60);
  for (const bad of ['', '.', '-5', '1e3', 'abc', '1.2.3']) assert.equal(w.parseNumber(bad), null);
  assert.equal(w.clampWeight(-2.5), 0);
  assert.equal(w.clampWeight(0.1 + 0.2), 0.3);
  assert.equal(w.clampReps(0), 1);
});

test('日付表示', () => {
  assert.equal(w.formatDay('2026-06-10', at(10)), '今日');
  assert.equal(w.formatDay('2026-06-08', at(10)), '6月8日(月)');
  assert.equal(w.formatDay('2025-12-31', at(10)), '2025年12月31日(水)');
});

test('保存データは往復でき、壊れたデータは例外になる', () => {
  const data = withSets(set('squat', 80, 5, at(8)));
  assert.deepEqual(w.parseData(JSON.stringify(data)), data);
  for (const bad of ['{', 'null', '{"version":2,"exercises":[],"sets":[]}', '{"version":1}']) {
    assert.throws(() => w.parseData(bad));
  }
});
