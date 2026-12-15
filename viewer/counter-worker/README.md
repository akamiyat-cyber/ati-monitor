# 3F4D Site Viewer — アクセスカウンター（Cloudflare Worker + KV）

ブラウザだけで5分ほどで設定できます（チャット用Workerと同じアカウントで可）。

## 手順 1: KV（保存場所）を作る
1. [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Storage & Databases → KV（Workers KV）→ Create**
2. 名前を `f4d-viewer-counter` にして作成

## 手順 2: Worker を作る
1. **Compute (Workers) → Workers & Pages → Create → Create Worker**
2. 名前を `f4d-viewer-counter` にして **Deploy**
3. **Edit code** を開き、このフォルダの `worker.js` の中身をすべて貼り付けて **Deploy**

## 手順 3: KV を Worker につなぐ
1. Worker の **Settings → Bindings → Add → KV namespace**
2. Variable name: `COUNTER`、KV namespace: 手順1で作ったもの → **Deploy**

## 手順 4: 確認
Worker の URL（例：`https://f4d-viewer-counter.kamitake2007.workers.dev`）をブラウザで開き、
`{"ok":true,"visits":0,"unique":0,...}` と表示されれば完了です。この URL を開発者に知らせてください。

## 数え方
- 訪問数（visits）：ビューアを開いた回数（同じ端末・同じタブでの再読み込みは数えません）
- ユニーク端末数（unique）：初めて開いた端末の数（端末ごとのランダムIDで判定。ブラウザのデータを消すと別端末として数えます）
- IPアドレス・氏名など個人の情報は保存しません。
- KV の無料枠は書き込み 1,000回/日です。1日あたり約400回の訪問までは無料枠に収まります。
