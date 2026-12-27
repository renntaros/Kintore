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

## TestFlight と App Store

Apple Developer Program(有料)と Expo のアカウントが必要です。Mac がなくてもクラウドでビルドできます。

```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

- `init` は `app.json` に Expo のプロジェクトIDを書き込むので、その変更はコミットする
- ビルド後は App Store Connect に自動で送られ、処理が終わると TestFlight で使える
- `ios.bundleIdentifier` は、一度アップロードすると同じアプリでは変更できない
- 公開するときは、App Store Connect で説明文、スクリーンショット、プライバシーポリシーのURLを登録し、審査に出す
