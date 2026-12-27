# セットログ(仮称)

セットの合間に、手を止めずに記録できることを最優先にした筋トレ記録アプリです。Expo(React Native)製。

- 種目をその場で選ぶ。よくやる種目ほど上に出る
- 重量と回数は前回の値が入った状態で始まり、同じなら1タップで記録
- 違うときは「+」「−」(長押しで連続)か、数字をタップして直接入力
- 記録は端末内だけに保存。ログインも通信もなし

記録が遅くなる機能は入れない方針です。

## 開発

```bash
npm install
npm start          # 開発サーバー
npm test           # 記録ロジックのテスト
npm run typecheck
```

- `src/lib/workout.ts` 記録ロジック(初期値の決め方、並び順、履歴)
- `src/lib/store.tsx` 端末への保存
- `src/app/` 画面

## App Store への提出

Apple Developer Program(有料)と Expo のアカウントが必要です。Mac がなくてもクラウドでビルドできます。

1. `app.json` の `name` を正式名称に変え、`ios.bundleIdentifier` を追加する(例: `com.自分のドメイン.setlog`。公開後は変更不可)
2. `npx eas-cli@latest build --platform ios --profile production`
3. `npx eas-cli@latest submit --platform ios`
4. App Store Connect で説明文、スクリーンショット、プライバシーポリシーのURLを登録し、審査に出す
