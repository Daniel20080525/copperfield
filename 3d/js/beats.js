// 3D 版的劇情節點：每個節點 = 2D 劇本的一段（from~to），在某張 3D 地圖的某個地點觸發
// map：地圖 id；at：地點名稱（地圖裡定義）；npc：要走過去對話的人；cast：同場景其他人物
// obj：目標提示；auto：一進地圖就自動播放；time：day/dusk/night；weather：clear/rain/storm/fog/snow
const B = (ch, from, to, map, at, obj, o = {}) => ({ ch, from, to, map, at, obj, ...o });
export const BEATS = [
  // 第一章 我出生了
  B(0, 0, 5, "rookery", "gate", "回到烏鴉巢——大衛出生的家", { auto: true, time: "dusk", hero: "david" }),
  B(0, 5, 34, "rookery", "parlour", "進屋，到客廳的壁爐旁", { npc: "clara", cast: [], time: "dusk", hero: "david", note: "回憶：母親獨自坐在爐火旁的那個下午" }),
  B(0, 34, 48, "rookery", "garden", "到花園去，找佩格蒂和母親", { npc: "peggotty", cast: ["clara"], time: "day" , need: "q_croc", needHint: "佩格蒂想聽你念故事——先去廚房的架子上拿那本「鱷魚書」。" }),
  // 第二章 雅茅斯的船屋
  B(1, 0, 13, "rookery", "garden", "母親從教堂回來了——去花園門口看看", { npc: "clara", cast: ["murdstone", "peggotty"], time: "day" }),
  B(1, 13, 15, "yarmouth", "cart", "跟著佩格蒂，坐巴吉斯的馬車到雅茅斯", { auto: true, time: "day" }),
  B(1, 15, 34, "yarmouth", "boathouse", "找到海灘上那艘倒扣的船——佩格蒂先生的家", { npc: "danpeg", cast: ["peggotty", "ham", "emily_child", "gummidge"], time: "day" }),
  B(1, 34, 45, "yarmouth", "pier", "去海邊的木堤找小艾蜜莉", { npc: "emily_child", time: "day" , need: "q_shell", needHint: "小艾蜜莉在木堤上等你。她最喜歡貝殼了——先去海灘撿一個最漂亮的。" }),
  B(1, 45, 49, "yarmouth", "cart", "兩個禮拜過去了，該坐馬車回家了", { npc: "peggotty", time: "dusk" }),
  B(1, 49, 55, "rookery", "gate", "回到烏鴉巢，敲敲大門", { npc: "peggotty", time: "dusk" }),
  B(1, 55, 62, "rookery", "parlour", "進客廳見母親", { npc: "clara", cast: ["murdstone"], time: "dusk" }),
  // 第三章 鐵一般的家規
  B(2, 0, 37, "rookery", "parlour", "到客廳上課——謨士東姊弟在等你", { npc: "murdstone", cast: ["jane", "clara", "peggotty"], time: "day", weather: "rain" }),
  B(2, 37, 55, "salem", "gate", "坐巴吉斯的馬車到薩倫學校", { npc: "barkis", cast: ["mell"], time: "day" }),
  B(2, 55, 74, "salem", "classroom", "走進教室，去見克里克爾校長", { npc: "creakle", cast: ["traddles", "steerforth", "mell"], time: "day" , need: "q_placard", needHint: "謨士東先生交代過，你必須背著那塊牌子才能進教室。去操場把它找來。" }),
  B(2, 74, 90, "salem", "classroom", "上課時間到了，回教室坐好", { npc: "mell", cast: ["steerforth", "creakle", "traddles"], time: "day" }),
  B(2, 90, 97, "rookery", "parlour", "放假回家——母親在客廳哼著歌", { npc: "clara", time: "day" }),
  B(2, 97, 103, "salem", "office", "生日那天，校長太太找你去她的客廳", { time: "day", weather: "fog" }),
  B(2, 103, 108, "rookery", "churchyard", "回到烏鴉巢的墓園", { npc: "peggotty", time: "dusk", weather: "fog" }),
  // 第四章 倫敦的酒行
  B(3, 0, 6, "rookery", "parlour", "謨士東先生在客廳等你", { npc: "murdstone", time: "day" }),
  B(3, 6, 17, "warehouse", "bottling", "到酒行的洗瓶間上工", { time: "day" }),
  B(3, 17, 41, "londonst", "micawber", "去米考伯先生家", { npc: "micawber", cast: ["mrsmicawber"], time: "dusk" }),
  B(3, 41, 46, "warehouse", "wharf", "米考伯一家走了……回到河邊的酒行", { time: "night" }),
  // 第五章 逃往多佛
  B(4, 0, 5, "londonst", "coach", "拖著木箱，去找人幫忙送到驛站", { npc: "boy", time: "night" }),
  B(4, 5, 15, "road", "end", "沿著通往多佛的大路一直走", { time: "day" , need: "q_coins", needHint: "身上一毛錢都沒有，是走不到多佛的。先去路邊的舊衣店，把外套賣掉換點錢。" }),
  B(4, 15, 27, "dover", "gate", "找到懸崖上那棟整潔的小屋", { npc: "betsey", time: "day" }),
  B(4, 27, 57, "dover", "parlour", "進屋，迪克先生和姨婆在客廳", { npc: "dick", cast: ["betsey"], time: "day" }),
  // 第六章 坎特伯雷的新生活
  B(5, 0, 2, "canterbury", "street", "來到坎特伯雷", { auto: true, time: "day", hero: "david_teen" }),
  B(5, 2, 19, "canterbury", "wickfield", "去威克菲爾先生家", { npc: "wickfield", cast: ["uriah", "agnes_child"], time: "day", hero: "david_teen" }),
  B(5, 19, 30, "canterbury", "school", "去斯特朗博士的學校", { npc: "strong", cast: ["annie"], time: "day", hero: "david_teen" }),
  B(5, 30, 38, "canterbury", "office", "去事務所看看烏利亞在做什麼", { npc: "uriah", time: "night", hero: "david_teen" }),
  B(5, 38, 46, "canterbury", "heep", "到烏利亞家喝茶", { npc: "mrsheep", cast: ["uriah"], time: "dusk", hero: "david_teen" }),
  B(5, 46, 65, "canterbury", "wickfield", "回威克菲爾家吃晚餐", { npc: "agnes_child", cast: ["wickfield"], time: "night", hero: "david_teen" }),
  // 第七章 重逢與初戀
  B(6, 0, 11, "londonst", "inn", "在倫敦的旅館裡……那個人好像是斯提福茲？", { npc: "steerforth", time: "dusk", hero: "david" }),
  B(6, 11, 24, "highgate", "parlour", "到斯提福茲家拜訪", { npc: "mrssteerforth", cast: ["rosa", "steerforth", "littimer"], time: "day", hero: "david" }),
  B(6, 24, 34, "yarmouth", "boathouse", "夜裡和斯提福茲一起走進船屋", { npc: "danpeg", cast: ["ham", "emily", "gummidge", "steerforth"], time: "night", hero: "david" }),
  B(6, 34, 40, "yarmouth", "beach", "到海邊找斯提福茲", { npc: "steerforth", time: "dusk", hero: "david" }),
  B(6, 40, 47, "canterbury", "wickfield", "去找艾妮絲", { npc: "agnes", cast: ["uriah"], time: "day", hero: "david" }),
  B(6, 47, 63, "spenlow", "garden", "到斯本洛先生家的花園", { npc: "dora", cast: ["spenlow"], time: "day", hero: "david" , need: "q_bouquet", needHint: "第一次見到朵拉，總不能空著手——先去花圃摘一束花。" }),
  // 第八章 風暴前夕
  B(7, 0, 6, "yarmouth", "barkis", "趕去巴吉斯先生家", { npc: "danpeg", cast: ["peggotty"], time: "dusk", hero: "david", weather: "fog" }),
  B(7, 6, 23, "yarmouth", "boathouse", "葬禮後，大家在船屋裡等艾蜜莉", { npc: "ham", cast: ["danpeg", "peggotty", "gummidge"], time: "night", hero: "david", weather: "rain" }),
  B(7, 23, 33, "highgate", "parlour", "陪丹尼爾・佩格蒂去見斯提福茲太太", { npc: "mrssteerforth", cast: ["rosa", "danpeg"], time: "day", hero: "david" }),
  B(7, 33, 39, "yarmouth", "beach", "在雅茅斯，去找瑪莎", { npc: "martha", time: "dusk", hero: "david" }),
  B(7, 39, 50, "londonst", "rooms", "回到倫敦的住處——姨婆坐在你的行李上？", { npc: "betsey", cast: ["traddles", "dick"], time: "day", hero: "david" , need: "q_shorthand", needHint: "回住處之前，先去街上的書攤看看——那本速記課本，你想了很久。" }),
  B(7, 50, 60, "spenlow", "gazebo", "到花園的涼亭找朵拉", { npc: "dora", time: "day", hero: "david" }),
  // 第九章 孩子妻
  B(8, 0, 22, "davidhome", "parlour", "回到你和朵拉的家", { npc: "dora", cast: ["aunts"], time: "day", hero: "david" , need: "q_letter", needHint: "朵拉的兩位姑姑要來了。先到書房，把你寫好的那封信拿上。" }),
  B(8, 22, 34, "canterbury", "school", "斯特朗博士家起了風波", { npc: "strong", cast: ["annie"], time: "dusk", hero: "david" }),
  B(8, 34, 38, "davidhome", "study", "在家裡四處看看", { time: "day", hero: "david" }),
  B(8, 38, 52, "davidhome", "parlour", "艾妮絲來家裡作客了", { npc: "agnes", cast: ["dora"], time: "dusk", hero: "david" }),
  // 第十章 揭穿烏利亞
  B(9, 0, 4, "londonst", "rooms", "米考伯先生寄來一封奇怪的信", { time: "day", hero: "david" }),
  B(9, 4, 32, "canterbury", "office", "到威克菲爾與希普事務所", { npc: "uriah", cast: ["micawber", "betsey", "traddles", "mrsheep"], time: "day", hero: "david" , need: "q_ledger", needHint: "米考伯先生在信裡說：證據藏在希普家的茶桌上。先把它拿到手！" }),
  B(9, 32, 41, "canterbury", "wickfield", "去威克菲爾家", { npc: "betsey", cast: ["micawber", "agnes", "wickfield"], time: "dusk", hero: "david" }),
  // 第十一章 暴風雨
  B(10, 0, 20, "londonst", "alley", "跟著瑪莎走進倫敦的暗巷", { npc: "martha", cast: ["danpeg"], time: "night", hero: "david", weather: "fog" }),
  B(10, 20, 36, "davidhome", "parlour", "回家陪朵拉", { npc: "dora", time: "dusk", hero: "david", weather: "rain" }),
  B(10, 36, 62, "yarmouth", "beach", "帶著信趕到雅茅斯找漢姆", { npc: "ham", time: "night", hero: "david", weather: "storm" , need: "q_rope", needHint: "暴風雨太大了！先去曬魚架旁邊找一捆繩子，也許救得了人。" }),
  B(10, 62, 71, "highgate", "parlour", "把消息帶去給斯提福茲太太", { npc: "mrssteerforth", cast: ["rosa"], time: "dusk", hero: "david", weather: "rain" }),
  B(10, 71, 84, "dock", "ship", "到碼頭為移民船送行", { npc: "danpeg", cast: ["micawber", "mrsmicawber", "emily", "peggotty"], time: "day", hero: "david" }),
  // 第十二章 回到艾妮絲身邊
  B(11, 0, 8, "swiss", "valley", "在瑞士的山谷裡漫步", { auto: false, time: "dusk", hero: "david", weather: "snow" }),
  B(11, 8, 13, "dover", "gate", "回到英國——先去多佛看姨婆", { npc: "betsey", cast: ["dick"], time: "day", hero: "david" }),
  B(11, 13, 24, "canterbury", "wickfield", "去坎特伯雷找艾妮絲", { npc: "agnes", time: "dusk", hero: "david" }),
  B(11, 24, 34, "davidhome", "garden", "多年以後……走到花園", { npc: "danpeg", cast: ["agnes", "betsey"], time: "day", hero: "david" }),
  B(11, 34, 42, "londonst", "prison", "收到一封邀請函，去參觀模範監獄", { npc: "creakle", cast: ["uriah"], time: "day", hero: "david" }),
  B(11, 42, 49, "davidhome", "study", "夜深了，回到書房", { npc: "agnes", time: "night", hero: "david" }),
];
// 依章節決定大衛的年齡外觀
export function heroFor(beat) {
  if (beat.hero) return beat.hero;
  return beat.ch <= 4 ? "david_child" : beat.ch <= 5 ? "david_teen" : "david";
}
export const MAP_NAMES = {
  rookery: "布倫德斯通・烏鴉巢", yarmouth: "雅茅斯海岸", salem: "薩倫學校", warehouse: "倫敦・泰晤士河畔酒行",
  londonst: "倫敦街頭", road: "通往多佛的大路", dover: "多佛・貝西姨婆的家", canterbury: "坎特伯雷",
  highgate: "海格特・斯提福茲家", spenlow: "諾伍德・斯本洛家", davidhome: "海格特・大衛的家", dock: "格雷夫森德碼頭", swiss: "瑞士山谷",
};
