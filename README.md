# プログラミング英単語帳

スマホ向けの自分用単語帳です。600語を1語ずつ表示し、「覚えた」「覚えてない」に振り分けます。
ビルドは不要で、`index.html` を開けばそのまま動きます。

## GitHub Pages での公開

1. GitHub で新しいリポジトリを作る（無料プランでは Public にする）
2. このフォルダの中身をすべて、リポジトリの一番上の階層に置いて push する
3. リポジトリの Settings → Pages を開き、Source を「Deploy from a branch」、Branch を「main」「/(root)」にして保存する
4. 数分後、`https://ユーザー名.github.io/リポジトリ名/` で開ける

自分のサーバーに置く場合も、中身をそのままアップロードします。オフライン機能には HTTPS が必要です。

## スマホのホーム画面に追加

- iPhone: Safari で開き、共有 → 「ホーム画面に追加」
- Android: Chrome で開き、メニュー → 「ホーム画面に追加」

iPhone では、Safari とホーム画面のアプリで記録が別々になります。先に追加してから学習を始めてください。

## ファイル

| ファイル | 内容 |
|---|---|
| `words.js` | 単語データ。解説や例文を直すときはここを編集 |
| `app.js` | 動作 |
| `style.css` | 見た目。色は先頭の `:root` で変更 |
| `sw.js` | オフライン対応 |

公開後に更新した内容は、次の次に開いたときに反映されることがあります。

PC のキー操作: スペースで意味を表示、← 覚えてない、→ 覚えた、Backspace で1つ戻る

## 出典とライセンス

- 単語・品詞・意味: [プログラミング必須英単語600+](https://progeigo.org/learning/essential-words-600-plus/)（© 2021 Globalization Design Institute）、[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。ベーシック300とアドバンスト300をカード形式に改変
- 解説・例文・訳: AI が作成（元サイトの解説ではありません）
- `words.js` 全体は CC BY-NC-SA 4.0 で提供します。営利目的では使えません
- フォント: Atkinson Hyperlegible（SIL Open Font License、`fonts/LICENSE.txt`）
