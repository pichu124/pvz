# Hợp đồng giữa các phần

Nguồn số liệu duy nhất: `js/data/*.js`. Không chép số cân bằng vào nơi khác. ES module thuần, không thư viện, không build.
Chữ hiện cho người chơi: tiếng Việt có dấu, ngắn, thân thiện, xưng hô trung tính, không emoji.

## 1. Tọa độ

Engine tính bằng ô. Cột `c` trải từ `x = c` đến `c + 1`, tâm `c + 0.5`. Hàng `row` nguyên 0..4. Quái ra ở `x = 9.7`, nhà ở `x <= 0`.
Quái chạm cây khi `-0.2 <= enemy.x - (col + 0.5) <= 0.62`.

## 2. Engine: `js/engine/battle.js` (thuần, không DOM, không Date, không Math.random)

```js
createBattle(cfg) -> state
// cfg = { mode: 'campaign'|'hard'|'endless'|'challenge'|'daily', def, garden, loadout: [plantId], meta: { plants: {id: cấp}, home: {id: cấp} }, seed }
// def là phần tử của LEVELS / CHALLENGES hoặc ENDLESS. garden: id, lấy từ def.garden nếu có.
step(state, dt) -> events[]          // dt tối đa 1/20 giây; người gọi dùng bước 1/60
place(state, slotIndex, row, col)    -> { ok, reason?, events }
upgrade(state, plantUid, branch?)    -> { ok, reason?, events }   // lên cấp 3 phải truyền 'a' | 'b'
sell(state, plantUid)                -> { ok, refund, events }
pickSun(state, sunUid)               -> { ok, events }
pickCard(state, cardId)              -> { ok, events }
rerollCards(state)                   -> { ok, reason?, events }
callWave(state)                      -> { ok, bonus, events }      // gọi đợt sớm, thưởng nắng = floor(giây còn lại); không ok: 'het' | 'som' (đợt vừa ra) | 'con' (còn quái của đợt trước)
ram(state, row) / canRam(state)       -> { ok, reason:'huc', events }     // chiêu Húc: thanh `rage` đầy (1) thì cho một con trâu lao sạch một hàng, không tốn trâu giữ nhà
canCallWave(state)                   -> boolean                      // nút Gọi sớm sáng hay mờ
// tra cứu cho giao diện
canPlace(state, slotIndex, row, col) -> { ok, reason }             // reason: 'nang'|'hoi'|'day'|'nuoc'|'chan'|'hang'|'het'
upgradeInfo(state, plantUid)         -> null | { level, next: [{ branch: null|'a'|'b', name, desc, cost, afford, now: {chỉ số}, after: {chỉ số} }] , sell }
effective(state, plant)              -> bảng stats sau mọi nâng cấp
result(state)                        -> { won, stars, coins, waves, kills, plantsLost, buffaloUsed, time }
```

`state` phải là JSON thuần (chép bằng `JSON.parse(JSON.stringify(state))` rồi chạy tiếp cho kết quả y hệt; dùng để lưu trận dở). RNG nằm trong `state.rng`.

```js
state = {
  v: 1, mode, defId, def, garden, time, status: 'play'|'won'|'lost', rows: [..hàng dùng được], cols: 12,
  sun, lives,                      // lives: số lần còn chịu được quái lọt vào nhà (0 = lọt là thua)
  slots: [{ id, cost, cd, cdMax, uid? }],           // thẻ hạt giống; băng chuyền (belt) thì slots thay đổi liên tục
  plants: [{ uid, id, row, col, level, branch, hp, maxHp, atkT, atkAnim, stunT, age, flash, haste, mix }],
  enemies: [{ uid, id, row, x, hp, maxHp, shield, maxShield, shell, maxShell, st, stT, stDur, slow, slowT, stunT, burn, burnT, vuln, vulnT, flash, air, boss, face }],
  shots: [{ uid, kind: 'shot'|'lance'|'lob'|'spit', art: plantId|'boxit', row, x, x0, x1, t, dur, branch, level, mix }],  // lob: x chạy x0->x1, vẽ cung theo t/dur
  suns: [{ uid, x, row, amount, age, ttl, from: 'sky'|'plant' }],
  puddles: [{ uid, row, x, r, ttl }],
  warns: [{ kind: 'swoop'|'charge', row, col?, t, dur }],   // báo trước đòn của trùm
  buffalo: [{ row, st: 'ready'|'run'|'gone'|'none', x, backT }],
  rage: 0..1, ram: null | { row, x, hit: [uid], n },   // thanh húc, con trâu đang húc (n: số quái đã hạ)
  weather: null | { kind: 'mua'|'gio'|'sam', t, dur, dir, next, bolts: [{ row, col, t, dur }] },
  wave: { index, total, timer, gap, left, flagNext, bossAlive },   // index: đợt hiện tại đếm từ 1, 0 là chưa bắt đầu; total null khi vô tận
  cards: { owned: {id: n}, offer: null | [id, id, id], rerolls },
  stats: { kills, plantsLost, buffaloUsed, sunSpent, sunEarned, coins, upgrades, bosses, calls, bestRam, used: [plantId], mixes: [id] },
}
```

- `enemy.st`: `walk eat jump charge spit cast stunned fly`; tiến độ động tác `k = stT / stDur`.
- `plant.atkAnim`: 0 khi nghỉ, chạy từ 0 lên 1 trong 0,35 giây khi đánh.
- Khi `cards.offer` khác null hoặc `status` khác `play` thì `step` trả `[]` và không đổi gì.

### Luật

- **Nắng:** nắng trời theo `GARDEN.skyEvery/skyAmount`; nắng tồn tại 10 giây; `gui` tự nhặt sau `autoSun` giây.
- **Thứ tự sửa chỉ số:** stats gốc → `l2` → nhánh → ghép cây → vườn ươm (`PLANT_META`) → thẻ → hào quang (haste chia `every` và `sunEvery` cho `1 + haste`, dmgAura nhân `dmg`). Hào quang cùng loại lấy cái mạnh nhất, không cộng. Lên cấp thì hồi đầy máu.
- **Bắn:** cây `shot/lance/lob/spray` chỉ đánh khi có quái hợp lệ trong tầm phía trước (x lớn hơn cây trừ 0,3) và `x <= 9.3`. Đạn `shot` trúng quái đầu tiên chạm phải; `lance` xuyên hết, mỗi con một lần; `lob` ngắm quái đất gần nhà nhất (hoặc nhiều máu nhất nếu `targetStrongest`), đón đầu theo tốc độ; `spray` trúng mọi quái trong tầm mỗi nhịp. `lanes: 1` là thêm hàng trên và hàng dưới.
- **Quái bay** (`air`) không dính `trap`, không bị `lob` ngắm hay nổ trúng (trừ khi `lobbable`), không ăn cây.
- **Giáp:** `shield` chỉ đỡ `shot`, `lance`, `spray`; `shell` đỡ mọi đòn. Sát thương lên giáp nhân `armorMul`; phần thừa không tràn qua máu.
- **Trạng thái:** chậm lấy mức mạnh nhất, ảnh hưởng cả đi lẫn cắn; trùm chịu chậm một nửa và choáng một phần ba thời gian; `vuln` nhân sát thương nhận vào.
- **Trâu:** quái tới `BUFFALO.triggerX` thì trâu hàng đó chạy, giết mọi quái chạm phải (trùm mất `bossDmg`). Quái tới `loseX` thì trừ `lives`, hết thì thua; con lọt vào biến mất, riêng trùm còn `lives` thì bị đẩy lùi 3 ô chứ không biến mất.
- **Gọi sớm:** nhiều nhất hai đợt chồng nhau, để không ai gọi dồn cả màn rồi nhờ trâu dọn. Mỗi quái mang `w` là đợt của nó; vô tận tính một đợt là qua khi đợt đó sạch quái.
- **Húc:** hạ quái thường cộng vào `rage` theo phần giá của nó trong ngân sách đợt đã thả nó, nên dọn sạch một đợt luôn được `RAM.perWave`; trùm được `RAM.boss`. Quái do cú húc hạ không cộng. Trùm trúng húc mất `RAM.bossDmg`. Màn `noBuffalo` không có. Sự kiện `ram{row,x}` `ramReady`.
- **Thời tiết** (`js/data/weather.js`, `js/engine/weather.js`): màn ghi `weather: [[đợt, loại]]`, hoặc `weatherFrom` + `weatherEvery` (vô tận, Mùa Bão). Đợt bắt đầu là trời đổi. Mưa hồi máu cây và ngưng nắng trời; gió làm đạn thẳng bay quá `drift` ô dạt sang hàng bên (`shot.blown`) và quái bay chậm lại; sét báo trước rồi đánh cả quái lẫn cây. Sự kiện `weather{kind,on}` `boltWarn` `bolt{row,x}`.
- **Đợt:** engine tự xếp theo `budget/growth/flags/pool/from`, tất định theo seed. Đợt kế bắt đầu khi hết `gap` giây, hoặc sớm hơn khi sân sạch (chờ thêm 3 giây). Đợt đầu bắt đầu sau 14 giây (màn 1-1 là 18). Quái một đợt ra rải trong 60% `gap`, không dồn hết vào một hàng. Trùm ra cùng đợt cuối (hoặc theo `rules.bosses`). Thắng khi hết đợt và sân sạch.
- **Thẻ:** đưa ra đúng lúc đợt kế chuẩn bị bắt đầu nếu đợt vừa xong nằm trong `cardsAfter` (vô tận: mỗi `cardEvery` đợt). 3 thẻ khác nhau theo trọng số độ hiếm, bỏ thẻ đã đủ `max`, bỏ thẻ chỉ dành cho cây không mang theo.
- **Sao, xu:** xem `docs/superpowers/specs/2026-12-25-giu-vuon-design.md`. `coins` = xu từ quái × hệ số, cộng `reward` khi thắng (thưởng lần đầu và sao do phần tiến trình tính).

- **Ghép cây** (`js/data/combos.js`, `js/engine/combos.js`): hai cây hợp nhau sát cạnh thì cùng mang `p.mix = 'id,id'`; bảng chỉ số đọc thêm `to[cây]` của từng cách ghép. Cặp vừa thành phát `combo`. Chỉ số `cast*` là chiêu tự tung, phát `cast`. Không cách ghép nào đổi máu tối đa. Tìm ra lần đầu: `findCombo(save, id)` ghi `save.combos` và thưởng `COMBO_COINS`.
- **`def.rules`** (thử thách và phiên chợ): `noSky` `ban` `slots` `belt` `cardEveryWave` `noBuffalo` `bosses`; hệ số nhân: `budgetMul` ngân sách, `speedMul` tốc độ quái, `hpMul` máu quái thường, `skyMul` nhịp nắng trời, `costMul` giá hạt, `cdMul` thời gian hồi hạt, `plantHp` và `plantDmg` máu và sát thương của cây.

### Sự kiện (mọi sự kiện có `t`, thường kèm `row`, `x`)

`combo{id,uid,uid2} cast{kind,plant,uid,r} place upgrade sell shoot{plant,uid} hit{dmg,art,crit} block{} armorBreak{uid,id} splash{r,art} spray{plant,uid,range,rows} trap{uid} freeze{uid} burn{uid} heal{uid} bite{uid} plantHit{uid} plantDie{id,col} revive{uid} die{id,uid,boss} jump{uid} charge{uid} spit{uid} bossSkill{id,kind} molt{uid} boom{r} sunSpawn{uid,from} sunPick{uid,amount} sunGone{uid} coin{n} waveStart{index,flag,boss} cardOffer{} cardPick{id} buffalo{} breach{} win{} lose{}`

## 3. Nhân vật: `docs/ART.md`

- `js/art/plants/<id>.js`, `js/art/enemies/<id>.js` (gồm trùm và `trau`), mỗi file `export default` một nhân vật.
- `js/art/items.js`: `export const ITEMS = [ ... ]` cùng định dạng, id: `shot-ot shot-ot-a shot-ot-b shot-bacha shot-bacha-a lance-tre lance-tre-a lob-mit lob-mit-b lob-dua lob-dua-a spit-boxit sun coin seedbag sap` (khung 60 × 60, tâm 30, 30; `lance-*` khung 120 × 40, tâm 60, 20, mũi hướng sang phải).
- `js/art/index.js`: `PLANT_ART`, `ENEMY_ART`, `ITEM_ART` là bảng tra theo id.

## 4. Vẽ sân

```js
// js/data/field.js: ROWS = 5, COLS = 12 là cỡ sân cho mọi phần; LONG = { hp, bossHp } nhân thêm vào máu quái theo đợt.
// js/render/layout.js
makeLayout(w, h, dpr) -> { w, h, dpr, portrait, x0, y0, cellW, cellH, unit, horizon, px(x), py(row), cell(px, py) -> {row, col}|null }
// w, h là px CSS của canvas. px(x): tọa độ ngang của x ô. py(row): đường chân đất của hàng. unit: px CSS trên một đơn vị khung nhân vật.
// Khổ dọc: ô được cao hơn rộng, nhân vật được tràn ngang nhẹ sang ô bên.

// js/render/scenery.js
paintGround(g, layout, gardenId, def)            // tĩnh, bảng gọi một lần rồi lưu ảnh
paintAmbient(g, layout, gardenId, t, layer, calm) // layer 'back' (dưới nhân vật) | 'front' (mưa, đom đóm, sương che từ cột fogFrom); calm = giảm chuyển động
paintTitle(g, w, h, t, bank, calm, decor)             // tranh bìa trang chủ, dùng nhân vật trong bank
TITLE_SPRITES                                    // id cần nạp cho tranh bìa

// js/render/board.js
createBoard(canvas) -> {
  layout, async prepare({ garden, def, plants: [id], enemies: [id] }), resize(w, h, dpr),
  draw(state, events, dt, ui),     // ui = { slot: chỉ số thẻ đang chọn|null, hover: {row,col}|null, shovel: bool, focus: plantUid|null, calm: bool, known: [id cách ghép đã biết] }
  sunAt(px, py, state) -> uid|null, plantAt(px, py, state) -> uid|null,
  sunFly(px, py, amount)           // nắng bay về đồng hồ nắng, tọa độ canvas
}
```

## 5. Tiến trình: `js/meta.js` (thuần) và `js/save.js`

```js
newSave() -> { v: 1, coins, levels: {id: số sao}, hard: {id: số sao Vườn Dữ}, plants: {id: cấp}, bought: [id], home: {id: cấp}, endless: { best, kills }, challenges: {id: true}, daily: { day, streak, days, went, won, score, stars, top }, combos: [id], badges: [id], tally: { kills, bosses }, seen: { enemies: [id], tips: [id] }, loadout: [id], settings: { music, sfx, calm, speed } }
unlocked(save) -> [plantId]       plantState(save, id) -> 'open' | { need: 'level', level } | { need: 'coins', coins, ready }
slotCount(save)                   levelOpen(save, id)      challengeOpen(save, id)      endlessOpen(save)
buyPlant(save, id) / upPlant(save, id) / upHome(save, id) -> { ok, reason?, save }
applyResult(save, { mode, id, result }) -> { save, gained: { coins, stars, plants: [id], first: bool, record: bool, badges: [id] } }
award(save, battle?) -> { save, got: [id] }   // trao huy hiệu vừa đủ điều kiện; app.update tự gọi khi không ở trong trận
load() / store(save) / exportCode(save) / importCode(text)   // save.js; localStorage bọc try/catch, mã lỗi thì trả null
```

Chợ Nổi (`js/engine/river.js`): màn có `river: [{ row, cols, swing, dir?, off? }]` và `riverEvery` (giây). `state.river = { t, boats: [{ row, cols, off, dir, swing }] } | null`. Hết `t` thì mỗi dãy ghe dời một ô trong khoảng 0..swing rồi quay lại, `plant.col` đổi theo, quái đang gặm cây trên ghe cũng bị chở; trùm đè lên thì dãy đó đứng yên. Mỗi lần dời phát `drift{row,dir,x}` (x là đầu dãy). `canPlace` trả `ghe` nếu hàng sông mà ô không có ghe. Hình trôi mượt là việc của `board.js` (`shift(row)`, `r.vc`), engine nhảy trọn ô.
Quái: `dive` (lặn, `e.under`: đạn thẳng, lao, xịt bỏ qua; ném, nổ lan, bẫy vẫn trúng), `hop` (nhảy sang hàng kề), `leech` + `full` (cắn thì hồi máu tới khi no, `e.fed`). Trùm `sauchua` có `skill.wash`: `bossSkill{kind:'wave'}`, cây trên ghe đau và ghe bị xô một ô. Cây `khom`: `stats.returns`, tới tầm thì `shot.ret = true` rồi bay về, đòn `back` không bị khiên trước chặn.

Tết (`js/data/tet.js`, `js/engine/tet.js`): `tetSeason(khóa ngày)` trả `{year,name,left,until}` hoặc null; chỉ giao diện hỏi ngày, engine không biết. `TET_LEVELS` chơi bằng mode `'challenge'`, có trong `CHALLENGE` nhưng không có trong `CHALLENGES`. Màn có `tet: { mai: [[hàng, cột]], phao: x, sky? }`, `blocked` trùng `mai`. `state.tet = { phao: [{ row, x, on }] } | null`. Bao lì xì nằm trong `state.suns` với `lixi: 'nang'|'xu'|'phao'` (`coins` nếu là xu), nhặt bằng `pickSun` như nắng. Sự kiện: `lixi{uid}` (rơi bao), `phao{r}` (nổ), `phaoHang{}` (treo dây mới), đều kèm `row,x`; mở bao ra xu thì phát `coin`, ra nắng thì `sunPick`.

Vườn Dữ (`js/data/hard.js`): `HARD_LEVELS` sinh từ `LEVELS` theo công thức, mode `'hard'`, mở sau 4-5. `campOf(save, mode)` trả danh sách màn và bảng sao; `isCamp`, `defAt` dùng chung. `rules.fierce` bật chiêu `FIERCE` của trùm (`bossSkill` kind `bind` `bubble` `steal`), `rules.bossHp` nhân máu trùm. Đo bằng `node tools/balance.mjs --only hard`.

Chuyến Đi Buôn (`js/data/run.js` số liệu, `js/run.js` luật, thuần, không DOM): `newRun(seed, cấp)` rồi đi tiếp bằng `enter` `take` `buy` `leave` `rest` `answer` `afterBattle`; mỗi hàm trả `{ok, run, ...}` hoặc `{ok: false, reason}`, không sửa tham số. `run.stage`: `duong` chọn lối, `qua` chọn món, `cho` chợ, `nghi` quán nước, `la` chuyện lạ, `tran` chờ đánh. `battleOf(run)` trả `{def, garden, loadout, meta, seed}` cho trận mode `run`; `def.charms` là bùa, `def.deck` thẻ mang sẵn, `def.rules.tired` các hàng vắng trâu; `result().gone` là các hàng mất trâu sau trận. Bản lưu giữ `save.run` (chuyến đang dở hoặc null) và `save.trip` `{runs, wins, best, tier}`; `startRun` mở chuyến, `closeRun` khép và trả xu, `applyResult` tự gọi khi trận mode `run` xong. Bỏ trận là thua chuyến; đang có trận dở mà vào trận khác thì chuyến vẫn còn, bến đó đánh lại. Cân bằng: `node tools/run.mjs <số chuyến> <cấp> <số luồng>`, máy chơi thắng khoảng 1/3 ở cấp 0.

Thách bạn bè (`js/duel.js`, thuần): `ticketOf(state, mode, id, result)` gói trận vừa xong thành vé `{mode, id, garden, loadout, plants, home, seed, score, stars, name}`; `duelLink(vé)` ra link `#thach=<base64url>.<tổng kiểm>`, `readLink(chữ)` đọc lại, hỏng thì null. `duelBattle(vé)` trả tham số mở trận mode `duel`, đề có `def.duel` là vé. Quái mỗi đợt chỉ phụ thuộc seed và số đợt (`planWave`) nên hai người gặp cùng một trận; **đổi `planWave` hay đề màn là đổi trận của link cũ**. Điểm dùng chung công thức với phiên chợ. `main.js` đọc link lúc mở trang và khi `hashchange`, đọc xong xóa khỏi thanh địa chỉ. App Android không bắt link: người chơi dán vào ô ở cuối màn Thử thách.

Làm quái (`js/data/raid.js`, `js/engine/raid.js`): mode `'raid'`, id `quai-N`, đề có `def.raid = { sun, par, foes, plan }`. `state.raid = { done, idle, x }`, khay là quái (`slot.foe`), `place` thả quái từ cột `RAID.line` trở ra, `canPlace` thêm lý do `vach` (sai chỗ), `xong` (hàng đã phá). Một con lọt vào nhà là phá xong cả hàng; thắng khi phá hết, thua khi sân hết quái mà nắng không đủ thả con rẻ nhất. Sao tính theo nắng còn dư (`par`). Sự kiện: `release`, `loot{amount}` (ăn Sen), `breach`. Bản lưu: `save.raids[id]` là sao. Đổi vườn hay đổi chỉ số cây, quái thì chạy `node tools/raid.mjs 0 4` rồi cập nhật `sun`, `par` và bảng `SOLVE` trong `tests/raid.test.mjs`.

Tự chế màn (`js/data/maker.js` số liệu, `js/custom.js` luật, `js/link.js` gói chữ; đều thuần): mode `'custom'`, **id chính là cả màn đã gói** (`mapId`, đọc lại bằng `readMap`), nên `defAt('custom', id)` dựng được đề ở bất cứ máy nào. Link là `#man=<id>`. `normalizeMap` nắn mọi dữ liệu lạ, `paint(m, bút, hàng, cột)` tô một ô. `mapKey` là khóa không tính tên màn, tên người chế. Bản lưu: `save.maps = { mine: [id], won: [khóa] }`; chỉ gửi được khi khóa nằm trong `won`, sửa màn là đổi khóa. Trận này không tính huy hiệu, sổ quái, xu quái chỉ tính `MAKER.coinRate`. **Đổi `mapDef` hay `MAKER.levels` là đổi mọi màn đã gửi.**

Bạn đồng hành (`js/data/pets.js`, `js/engine/pets.js`, hình ở `js/art/pets/`): `createBattle({ meta: { pet: { id, lv } } })`, không có thì `state.pet` là null; làm quái luôn null. `state.pet = { id, lv, cd, act }`, `act = { t, uid, row, x, done }` khi con vật đang chạy: tới `PET_ACT.hit` thì ra tay, `PET_ACT.end` thì về tới chỗ nằm; phần vẽ suy vị trí từ đúng số đó. Sự kiện: `petGo`, `petBite`. Bản lưu: `save.pets = { own: { id: cấp }, pick }`. Vé thách mang theo con vật ở cuối mảng; link cũ thiếu ô này vẫn đọc được.

Trang phục (`js/data/wear.js`, `js/art/wear.js`): chỉ là hình, engine không biết. `save.wear = { own: [id], on: { [cây]: { dau, mat, minh } } }`. `setWorn(save.wear.on)` gọi mỗi khi bản lưu đổi; `dress(sprite)` trả bản có thêm lớp trang phục, cùng id. Cây mới hoặc dáng mới thì thêm một dòng vào `FIT`.

Theo mùa (`js/data/fest.js`, `js/engine/fest.js`): `SEASONS` kê mọi dịp kể cả Tết, `seasonsOn(khóa ngày)` trả những dịp đang mở. `def.fest = { den: [[row, col]], lan: true, dieu: true }`; `state.fest = { den: { row, t }, lanT, lan: { row, x, hit }, dieu: { cd, uid, t, x0, x1 } }`, null ở trận khác. Sự kiện: `den`, `lan`, `lanHit`, `dieu`, `tha`. Thêm dịp mới: thêm một mục vào `SEASONS`, màn vào `FEST_LEVELS`.

Cốt truyện (`js/data/story.js`, `js/ui/story.js`): `app.go` hỏi `storyBefore(save, màn hình, tham số)` và `storyAfter(save)`; có truyện thì chiếu màn hình `story` trước rồi đi tiếp tới `then`. `save.story` là danh sách đoạn đã xem.

Trận không tra được đề theo id (chuyến đi buôn...) thì đưa thẳng `params.def`, `params.meta`, `params.seed` vào màn hình `battle`, và `def` vào `applyResult` lẫn màn hình `result`.

Phiên chợ (`js/data/daily.js`): `dailyDef('2026-12-25')` sinh đề từ ngày trên máy người chơi, ai cũng như ai; trận dùng `DAILY.meta` thay cho Vườn ươm. `dailyState(save, ngày)` cho biết hôm nay đã đi, đã thắng, chuỗi ngày và thưởng kế tiếp. Đo độ khó: `node tools/daily.mjs`.

Huy hiệu (`js/data/badges.js`): `of` là loại đếm dần theo bản lưu, `when` xét đúng một trận vừa xong bằng `result()` (`used` cây đã trồng, `mixes` cách ghép, `upgrades`, `calls` lần gọi sớm, `bosses`, `maxed` cây cấp 3 lúc kết thúc). `decor` là đồ trang trí, vẽ ở `js/render/scenery/decor.js`. Xu huy hiệu cộng riêng, không nằm trong `gained.coins`.

Thưởng: lần thắng đầu của màn được đủ `reward`, thắng lại được 40%; mỗi sao mới thêm 20 xu. Vô tận: `coinPerWave` × số đợt qua được. Thua vẫn giữ xu nhặt từ quái.

## 6. Âm thanh: `js/audio.js`

```js
createAudio() -> { unlock(), play(events, { quiet }), ui(name), music(track|null), setLevels({ music, sfx }), suspend(), resume() }
// ui: 'tap' 'open' 'buy' 'deny' 'card' 'star' 'win' 'lose'; track: 'nha' (trang chủ) 'vuon' 'ruong' 'dem' 'rung' 'cho' 'trum'
```
Tổng hợp bằng WebAudio, không file. Gọi `unlock()` trong lần chạm đầu.

## 7. Giao diện

`index.html`, `css/style.css`, `js/main.js`, `js/ui/*.js`. Màn hình: trang chủ, bản đồ chiến dịch, chọn cây, trận đấu, kết quả, vườn ươm, thử thách, phiên chợ, sổ tay, cài đặt.

## Điện thoại nằm ngang

`turnPhone()` trong `js/main.js`: máy cảm ứng, màn hình dọc, cạnh ngắn dưới 600 px thì `#app` có class `turned`, bề ngang và cao đổi chỗ, xoay 90 độ bằng CSS. Vì vậy trong giao diện **không dùng** `clientX`, `clientY` hay `getBoundingClientRect()` trực tiếp mà gọi `pointOf(e)` và `rectOf(el)` ở `js/ui/dom.js`; trong CSS không dùng `vh`, `vw` mà dùng `var(--vh)`. `data-slim` có mặt khi bề ngang của game dưới 740 px. Vỏ Android khóa `sensorLandscape`.

Link màn tự chế đời 1 (sân 9 cột) vẫn mở được, số ô được đổi sang sân 12 cột. Link thách đời 1 bị từ chối vì điểm không so được. Trận dở lưu từ sân 9 cột mở ra chơi tiếp trên sân 12 cột.
