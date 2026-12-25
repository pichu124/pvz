// Ghép cây: hai cây hợp nhau đứng sát cạnh (trên, dưới, trái, phải) thì cùng có chiêu mới.
// to: { cây: { mul, add, set, max } }. max: lấy số lớn hơn, để nhánh nâng cấp mạnh hơn thì vẫn giữ nguyên.
// Không đụng vào máu tối đa: cây bên cạnh mất đi thì chiêu tắt ngay, máu không được nhảy theo.
// cast*: chiêu tự tung mỗi castEvery giây vào con quái gần nhà nhất trong castLanes hàng quanh cây,
//        gây castMul lần sát thương của cây trong bán kính castR, kèm hiệu ứng castFx.

export const COMBO_COINS = 30; // thưởng khi tìm ra lần đầu

export const COMBOS = [
  { id: 'dan-no-lua', pair: ['ot', 'gung'], name: 'Đạn Nổ Lửa', desc: 'Đạn Ớt nổ lan và đốt cháy quái.',
    to: { ot: { max: { splash: 0.8, splashMul: 0.45, burn: 10, burnTime: 3 } } } },
  { id: 'mua-axit', pair: ['bacha', 'chanh'], name: 'Mưa Axit Lạnh', desc: 'Cứ 8 giây trút một trận mưa chua buốt: phá giáp, làm chậm, quái dễ đau hơn.',
    to: { bacha: { set: { castEvery: 8, castKind: 'mua', castR: 1.5, castMul: 2, castLanes: 1, castFx: { armorMul: 3, slow: 0.5, slowTime: 3, vuln: 0.25, vulnTime: 3 } } } } },
  { id: 'soc-nhiet', pair: ['ot', 'bacha'], name: 'Sốc Nhiệt', desc: 'Nóng gặp lạnh: quái trúng đạn của hai cây chịu đau thêm 20%.',
    to: { ot: { max: { vuln: 0.2, vulnTime: 2 } }, bacha: { max: { vuln: 0.2, vulnTime: 2 } } } },
  { id: 'che-dua', pair: ['sen', 'dua'], name: 'Chè Hạt Sen', desc: 'Sen cho thêm 25% nắng, Dừa ném nhanh hơn.',
    to: { sen: { mul: { sunAmount: 1.25 } }, dua: { mul: { every: 0.85 } } } },
  { id: 'suong-som', pair: ['sen', 'bacha'], name: 'Sương Sớm', desc: 'Sen tỏa sương, quái đi gần chậm 30%.',
    to: { sen: { max: { slowAura: 0.3, auraRadius: 1.6 } } } },
  { id: 'hang-rao-gai', pair: ['saurieng', 'macco'], name: 'Hàng Rào Gai', desc: 'Gai Sầu Riêng đau gấp đôi, Mắc Cỡ chích đau thêm 25%.',
    to: { saurieng: { mul: { reflect: 2 } }, macco: { mul: { dmg: 1.25 } } } },
  { id: 'chong-tre', pair: ['saurieng', 'tre'], name: 'Chông Tre', desc: 'Lao tre phá giáp gấp rưỡi, Sầu Riêng tự lành 20 máu mỗi giây.',
    to: { tre: { max: { armorMul: 1.5 } }, saurieng: { max: { regen: 20 } } } },
  { id: 'lao-lua', pair: ['ot', 'tre'], name: 'Lao Lửa', desc: 'Lao tre bén lửa, đốt cháy mọi quái nó xuyên qua.',
    to: { tre: { max: { burn: 14, burnTime: 3 } } } },
  { id: 'lao-bang', pair: ['bacha', 'tre'], name: 'Lao Băng', desc: 'Lao tre làm chậm cả hàng, cứ 4 cây lao thì 1 cây đóng băng.',
    to: { tre: { max: { slow: 0.3, slowTime: 2, freezeTime: 0.9 }, set: { freezeEvery: 4 } } } },
  { id: 'muoi-ot', pair: ['ot', 'chanh'], name: 'Muối Ớt Chanh', desc: 'Nước chanh cay xè, đốt cháy quái trúng phải.',
    to: { chanh: { max: { burn: 10, burnTime: 2 } } } },
  { id: 'tra-gung', pair: ['chanh', 'gung'], name: 'Trà Gừng Chanh', desc: 'Hơi trà ấm hồi 12 máu mỗi giây cho cây quanh Gừng.',
    to: { gung: { max: { healAura: 12 } } } },
  { id: 'tham-axit', pair: ['chanh', 'macco'], name: 'Thảm Gai Chua', desc: 'Mắc Cỡ phá giáp gấp đôi, quái giẫm lên dễ đau hơn 25%.',
    to: { macco: { max: { armorMul: 2, vuln: 0.25, vulnTime: 2 } } } },
  { id: 'mit-nuong', pair: ['ot', 'mit'], name: 'Mít Nướng', desc: 'Múi mít nổ rộng hơn và đốt cháy.',
    to: { mit: { max: { splash: 1.35, burn: 14, burnTime: 3 } } } },
  { id: 'thap-cam', pair: ['dua', 'mit'], name: 'Thập Cẩm', desc: 'Múi mít làm choáng nhẹ, trái dừa vỡ lan ra xung quanh.',
    to: { mit: { max: { stun: 0.5 } }, dua: { max: { splash: 0.9, splashMul: 0.35 } } } },
  { id: 'keo-dua', pair: ['dua', 'gung'], name: 'Kẹo Dừa Dẻo', desc: 'Chỗ trái dừa rơi dính như kẹo, quái đi qua chậm 45%.',
    to: { dua: { max: { splash: 1, splashMul: 0.25 }, set: { sapTime: 3.5, sapSlow: 0.45 } } } },
  { id: 'mua-mang', pair: ['mit', 'tre'], name: 'Mưa Măng', desc: 'Cứ 9 giây măng nhọn đâm lên dưới chân quái, gây choáng.',
    to: { tre: { set: { castEvery: 9, castKind: 'mang', castR: 1.2, castMul: 1.5, castLanes: 1, castFx: { stun: 0.8 } } } } },
  { id: 'khom-muoi', pair: ['ot', 'khom'], name: 'Khóm Chấm Muối Ớt', desc: 'Trái khóm dính muối ớt, quái trúng cả hai lượt đều bốc cháy.',
    to: { khom: { max: { burn: 16, burnTime: 3 } } } },
  { id: 'rong-bang', pair: ['bacha', 'thanhlong'], name: 'Rồng Băng', desc: 'Hơi rồng lẫn hơi lạnh: quái trong tầm lửa chậm 45%.',
    to: { thanhlong: { max: { slow: 0.45, slowTime: 1.5 } } } },
  { id: 'dia-trai-cay', pair: ['khom', 'thanhlong'], name: 'Dĩa Trái Cây', desc: 'Khóm và Thanh Long cùng đánh nhanh hơn 25%.',
    to: { khom: { mul: { every: 0.8 } }, thanhlong: { mul: { every: 0.8 } } } },
];

export const COMBO = Object.fromEntries(COMBOS.map((c) => [c.id, c]));
const PAIR = new Map(COMBOS.flatMap((c) => [[c.pair.join('+'), c], [[...c.pair].reverse().join('+'), c]]));
/** Cặp cây (thứ tự nào cũng được) có ghép được không: trả về cách ghép hoặc undefined. */
export const comboOf = (a, b) => PAIR.get(`${a}+${b}`);
