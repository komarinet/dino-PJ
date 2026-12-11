# ティラノの谷 II｜九九バトル超進化　音響素材

BGM 15曲（ループ13・非ループ2）、効果音19種、九九音声162本（出題81・正解81）。すべてOgg Vorbis。BGMはステレオ、効果音と九九音声はモノラルです。

## 納品先の構造

`dist/audio/bgm/`、`dist/audio/se/`、`dist/audio/voice/` は添付一覧と同じキュー名です。`dist/audio/manifest.json` の各配列に実際の配置ファイルの拡張子なしIDを記録しています。素材の採用前に既存サイトのファイルを差し替える必要はありません。

`asset-list.csv` は指定台詞、再生尺、形式、ループのサンプル範囲、ファイル容量、SHA-256の一覧です。曲ごとの生成条件と検査結果は `reports/` にあります。`preview/` に九九の段ごとの連続試聴と代表曲があります。効果音の連続試聴は添付CSVと同じ並びです。

## 現行ボイス（2026/12/12）

九九音声162本はQwen3-TTS版へ差し替え済みです。[現行ボイスの生成・利用条件](VOICE-V4.md)。以下のKokoro情報は旧版の記録です。

## 生成と確認

BGMはStable Audio 3.0 Small Music、効果音はSmall SFXで制作しました。九九音声はKokoro-82Mの同じ日本語話者 `jf_alpha` を使い、台詞は添付CSVとMDの一致を確認し、カタカナで読みを指定してネット接続を遮断した環境で生成しました。162本で発音辞書の読みと指定文を照合しました。全音源を復号して左右チャンネル数、非無音、クリッピング、尺を機械検査しました。BGMループのサンプル範囲とVorbisタグも照合しています。話し方や地域差の人による聞き取り、スマホ実機やサイトでの再生は未確認です。

## 利用条件

Powered by Stability AI

Stable Audio 3.0はStability AI Community LicenseとGemmaの条件を同梱しています。販売用ゲームに使う場合は、該当する商用利用条件を確認してください。公式案内では所定の売上条件を満たす利用者の商用モデル利用には登録が必要です。Kokoroの公式モデルはApache-2.0です。今回はすべてローカルで生成し、従量課金APIを利用していません。

[Stable Audio条件](https://stability.ai/license) · [Kokoro公式モデル](https://huggingface.co/hexgrad/Kokoro-82M)
