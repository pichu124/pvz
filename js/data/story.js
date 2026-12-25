// Cốt truyện: mỗi khu vườn ba bức, hiện một lần trước màn đầu của vườn; đoạn kết hiện sau khi thắng màn cuối.
// who: [loại hình, id, x% (tâm), cao %, { up: nhấc khỏi đất %, flip, s: dáng }]. loại: plant, enemy, item, pet.
export const STORY = [
  { id: 'vuon', at: '1-1', name: 'Mảnh vườn còn xanh', panels: [
    { scene: 'vuon', text: 'Năm ấy hạn dài. Cả vùng khô nẻ, riêng vườn nhà bà còn xanh nhờ lu nắng để dành.', who: [['plant', 'sen', 30, 52], ['item', 'sun', 72, 34, { up: 54 }], ['pet', 'ga', 72, 38]] },
    { scene: 'vuon', text: 'Mùi lá non bay đi khắp nơi. Sâu, kiến, chuột đói bụng rủ nhau kéo tới.', who: [['enemy', 'chuot', 76, 48, { up: 14 }], ['enemy', 'kien', 48, 44], ['enemy', 'sau', 20, 54]] },
    { scene: 'vuon', text: 'Vua Sâu chống gậy tuyên bố: "Vườn này của trẫm!" Cây cối nghe vậy liền đứng cả dậy.', who: [['enemy', 'vuasau', 70, 88], ['plant', 'ot', 20, 50]] },
  ] },
  { id: 'ruong', at: '2-1', name: 'Ai giữ con nước', panels: [
    { scene: 'ruong', text: 'Vua Sâu thua trận, thú thật: "Trẫm cũng đói. Cua Chúa giữ hết nước, ruộng chết khô rồi!"', who: [['enemy', 'vuasau', 66, 80], ['plant', 'saurieng', 20, 48]] },
    { scene: 'ruong', text: 'Dưới ruộng, Cua Chúa đắp bờ kín mít, sai ốc với cào cào đi đòi thóc từng nhà.', who: [['enemy', 'cuachua', 34, 88], ['enemy', 'oc', 80, 44]] },
    { scene: 'ruong', text: 'Trâu lội xuống trước, sen theo sau. Phá bờ, lấy lại con nước thôi!', who: [['enemy', 'trau', 62, 62, { flip: true }], ['plant', 'sen', 20, 46]] },
  ] },
  { id: 'dem', at: '3-1', name: 'Kẻ trộm lúc nửa đêm', panels: [
    { scene: 'dem', text: 'Nước đã về. Vậy mà sáng nào thức dậy, hạt giống trong thúng cũng vơi đi một ít.', who: [['item', 'seedbag', 34, 50], ['pet', 'cho', 72, 46, { flip: true }]] },
    { scene: 'dem', text: 'Thì ra Quạ Chúa ngự trên ngọn cau, đêm đêm sai đàn quạ xuống tha hạt.', who: [['enemy', 'quachua', 40, 80, { up: 14 }], ['enemy', 'qua', 82, 36, { up: 52, s: 'fly' }]] },
    { scene: 'dem', text: 'Bạc hà thổi tan mây che trăng, tre vót sẵn giáo. Đêm nay cả vườn thức canh.', who: [['plant', 'bacha', 30, 52], ['plant', 'tre', 72, 56]] },
  ] },
  { id: 'rung', at: '4-1', name: 'Lối vào rừng sương', panels: [
    { scene: 'rung', text: 'Tổ quạ trống trơn. Quạ Chúa đem hạt đi cống hết cho Heo Tinh ở trong rừng sương.', who: [['enemy', 'quachua', 60, 78, { up: 10 }], ['plant', 'ot', 18, 44]] },
    { scene: 'rung', text: 'Heo Tinh ủi trốc cả gốc cây. Thú rừng mất chỗ ở nên mới phải kéo xuống phá vườn.', who: [['enemy', 'heotinh', 56, 90], ['enemy', 'heo', 14, 38, { flip: true }]] },
    { scene: 'rung', text: 'Vào rừng thôi! Đòi hạt về, rồi trồng lại cho rừng.', who: [['plant', 'mit', 26, 54], ['plant', 'chanh', 56, 46], ['pet', 'meo', 84, 38]] },
  ] },
  { id: 'cho', at: '5-1', name: 'Phiên chợ của Sấu Chúa', panels: [
    { scene: 'cho', text: 'Heo Tinh mếu máo: "Tui có ăn hạt nào đâu! Tui chở ra chợ nổi bán cho Sấu Chúa hết rồi."', who: [['enemy', 'heotinh', 64, 82], ['plant', 'saurieng', 18, 44]] },
    { scene: 'cho', text: 'Sấu Chúa gom sạch hạt giống cả vùng, đợi hết mùa mới đem ra bán giá cắt cổ.', who: [['enemy', 'sauchua', 58, 90], ['item', 'seedbag', 14, 34]] },
    { scene: 'cho', text: 'Xuống ghe! Chuyến này đòi hạt giống về cho cả làng.', who: [['plant', 'dua', 26, 56], ['plant', 'khom', 56, 50], ['plant', 'thanhlong', 84, 48]] },
  ] },
  { id: 'het', after: '5-5', name: 'Mùa mới', panels: [
    { scene: 'cho', text: 'Sấu Chúa thua, mở kho trả hạt. Ghe nào về bến cũng chở đầy giống mới.', who: [['enemy', 'sauchua', 66, 78], ['item', 'seedbag', 20, 42]] },
    { scene: 'rung', text: 'Rừng xanh trở lại. Thú rừng có chỗ ở, chẳng ai còn phải đi phá vườn vì đói nữa.', who: [['enemy', 'heo', 26, 48], ['enemy', 'buom', 56, 34, { up: 48 }], ['enemy', 'ech', 82, 40]] },
    { scene: 'vuon', text: 'Thỉnh thoảng Vua Sâu vẫn ghé, xin ít lá già. Nên vườn thì vẫn cần người giữ.', who: [['enemy', 'vuasau', 72, 78], ['plant', 'sen', 18, 44], ['pet', 'cho', 42, 34]] },
  ] },
];
export const STORY_BY_ID = Object.fromEntries(STORY.map((s) => [s.id, s]));

/** Truyện phải chiếu trước khi vào một màn hình, không có thì null. Người đã qua màn đó rồi thì không bắt xem lại. */
export function storyBefore(save, name, params = {}) {
  const fresh = (name === 'loadout' || name === 'battle') && params.mode === 'campaign' && !params.resume;
  const s = fresh && STORY.find((x) => x.at === params.id);
  return s && !save.story.includes(s.id) && !save.levels[s.at] ? s.id : null;
}
/** Đoạn kết: lần đầu rời màn kết quả sau khi đã thắng màn cuối. */
export const storyAfter = (save) => STORY.find((s) => s.after && save.levels[s.after] && !save.story.includes(s.id))?.id || null;
export const storyOpen = (save, s) => save.story.includes(s.id) || !!save.levels[s.at || s.after];
