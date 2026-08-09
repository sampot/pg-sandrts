# pg-sandrts · 沙丘戰線

瀏覽器**自由佈局塔防**（沙丘軍事皮）：**大地圖＋鏡頭**，一局 **2～4 方**混戰；各方陣地**隨機分散**（非同框棋盤）。畫面 **mobile-first**，隨螢幕放大邏輯視野（非只放大像素）。可派攻擊部隊但交戰全交 AI。純前端。

- **不是**完整即時戰略微操
- **不是** [`pg-towerdef`](https://github.com/sampot/pg-towerdef) 那種固定塔位／固定路徑
- 本版＝本機座位（你＋ AI 對手），**非**連線多人

## 一鍵開

**[開玩](https://play.samkuo.me/?open=sampot/pg-sandrts&name=沙丘戰線&fresh=1)**

本地：以靜態伺服開啟本目錄（ES modules），或經 Playgrounds `?open=`。

## 玩法（v1）

1. 開戰前選 **2／3／4 方**（你＝綠洲，其餘 AI）；陣地隨機散布在 56×56 大地圖
2. 拖移／回營／偵查探索；在己方色塊建設
3. 「派兵出擊」後部隊無法操控，由 AI 交戰
4. 「託管 AI」代打本方建設與出擊
5. 設施全滅且香料不足則出局；最後存活一方勝

## 美術／音效

v1 戰場與單位為程式繪製；音效為 Web Audio 合成。後續可自 [`playgrounds/game-assets/art/rts/`](https://github.com/sampot/playgrounds/tree/main/game-assets/art/rts) 拷入精靈並署名——見 [`ATTRIBUTION.md`](./ATTRIBUTION.md)。

## License

MIT
