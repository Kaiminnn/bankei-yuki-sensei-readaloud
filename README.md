# Bankei-Yuki-sensei（読み上げ）

文章を読み上げ用に分け、音声プレーヤー付きのページ（`index.html`）を作る。

## 新しい Mac で再開する

共通の手順（道具・GitHub・プロジェクトの取り出し・Doppler）は mac-setup の `docs/新しいMacの手順.md`。ここには、このプロジェクトだけのことを書く（2026-12-01 に確かめた）。

- 部品：要らない（`scripts/` は Node.js だけで動く）
- 合言葉：使わない
- 確かめる：`index.html` をブラウザで開く。台本は `node --check scripts/*.mjs` で書き方を確かめる
