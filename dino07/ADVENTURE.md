# dino07 / v18 九九の全段を試聴し、不要な声や発音を23本修正

v7 戦闘 / v8 図鑑・相棒 / v9 探索と宿敵 / v10 特訓・旧セーブ / v11 覚醒とボス / v12 図鑑の全長比較（実在の恐竜を2種発見すると利用可能）。 v13 相棒・メダル。v14 化石1個で博物館の6分割パズルが開放。途中経過と最少手数はjournalに保存。 v15 ホームの夜明けの谷・ティラノを刷新。図鑑から次の冒険での主役を指定。戦闘スキルとXPは相棒。 v16 覚醒BGMと図鑑8種の鳴き声（想像）。 v17 ステージ17と18のボスに第2形態用の外見と攻撃を追加。 v18 全81問を試聴し、下記の23本を既存音声から編集。出題・正解の計162本のデコード確認を追加。rhythm.py は初回の一括加工用。編集済みファイルには再実行しない。実機での長時間テストは未実施。

audio/voice/a_2x1.ogg
audio/voice/a_2x3.ogg
audio/voice/a_2x5.ogg
audio/voice/a_2x9.ogg
audio/voice/a_3x7.ogg
audio/voice/a_5x5.ogg
audio/voice/a_5x6.ogg
audio/voice/a_5x9.ogg
audio/voice/a_7x7.ogg
audio/voice/a_7x9.ogg
audio/voice/a_9x2.ogg
audio/voice/a_9x4.ogg
audio/voice/q_1x5.ogg
audio/voice/q_2x1.ogg
audio/voice/q_4x3.ogg
audio/voice/q_4x8.ogg
audio/voice/q_5x8.ogg
audio/voice/q_6x9.ogg
audio/voice/q_7x1.ogg
audio/voice/q_8x7.ogg
audio/voice/q_8x9.ogg
audio/voice/q_9x2.ogg
audio/voice/q_9x6.ogg

再開時は main の game.js、adventure.js、adventure.css とこの記録を確認。既存の保存キーを維持。dino07 で Python Playwright と Chromium を使い python smoke.py を実行。テストは新規ブラウザで行う。


## v19
ホームの「主役をえらぶ」から肉食恐竜を選択。hunters.js と hunters.css、assets/motion/hunter-*.webp で実装。主役も相棒も経験値を取得。同じ場合は1回分。旧セーブで条件外の主役はティラノへ戻す。Chromium で交代と再開を確認。

## v20
マップの海辺の怪獣は1〜3の段の6問。本編と別にメダルを保存。ガルネラは図鑑と相棒の対象。主役には選択不可。Chromium で攻撃、クリア、登録、選択、名前とIDの一致を確認。

## v21
化石3、9、18個で黒晶コンプソ、黒晶ラプトル、黒晶スピノを付与。旧セーブも起動時に判定。博物館から選択可能。次は360度の立体展示、戦闘の背景。

## v22
博物館の全身骨格・頭骨・大腿骨・歯を立体化。復元イメージ。ドラッグ、回転、拡大、縮小、自動回転。次は3D背景とギガノト。

## v23
恐竜は2Dのまま、移動する立体岩と影を追加。ステージ6クリアでギガノトサウルス、化石12個で黒晶ギガノト、18個で黒晶スピノと黒晶ティラノを解放。既存のセーブにも自動付与。Chromiumで全13種の主役、報酬、模型の回転、引き継ぎと背景の描画をテスト。実機の長時間動作は未確認。
