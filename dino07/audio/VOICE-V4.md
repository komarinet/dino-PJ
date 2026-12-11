# 九九バトルII Qwen3-TTS ボイス

出題81本と正解81本。ゲーム用はOgg Vorbis、24 kHz、モノラルです。
`dist/audio/voice/` に素材一覧どおりのファイル名で収録しています。
`preview/` のMP3では出題と正解が交互に流れます。

Qwen3-TTS 12Hz 0.6B CustomVoiceの日本語話者Ono_Annaで、外部通信を遮断したCPU環境から生成しました。公式モデルのライセンスはApache-2.0です。モデルリビジョンは `85e237c12c027371202489a0ec509ded67b5e4b5` です。
読みは添付CSVに従い、Qwenへの入力をカタカナに揃えました。
音声の前後の余白と音量を整え、全OGGのデコード、形式、ピーク、長さ、キュー名を検査しました。

[Qwen3-TTS 0.6B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice)
