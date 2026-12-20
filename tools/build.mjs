// 게임별 정책 페이지 만들기: dungeonandpuzzle/terms.html · privacy.html · delete.html · odds.html
//   node tools/build.mjs [게임 저장소 경로 = ../DungeonAndPuzzle]
// 약관 · 개인정보 처리방침 글 = src/dungeonandpuzzle/legal.json (내용을 바꾸면 EFFECTIVE 시행일도 바꿀 것).
// 확률 = 게임 저장소의 economy.json (summon) · server/src/gen/tables.json (영웅 별 · 속성) · 영웅 이름 (admin_names · Loc data_{언어}).
// 한 파일에 한·영·일·번체를 다 넣고 ?lang= (없으면 기기 언어, 그 밖은 영어) 로 하나만 보여 줌.
// 기기 언어: zh-TW · zh-HK · zh-MO · zh-Hant = 번체 · 그 밖 zh = 간체 (2026-12-14, 앱과 같게).

import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GAME_REPO = path.resolve(process.argv[2] ?? path.join(ROOT, "..", "DungeonAndPuzzle"));
const OUT = path.join(ROOT, "dungeonandpuzzle");
// 2026-12-14: css 가 바뀌면 주소도 바뀌게 (브라우저가 예전 css 를 10분 들고 있어 새 언어가 안 보였음)
const CSS_V = crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, "css/doc.css"))).digest("hex").slice(0, 8);
const LANGS = ["ko", "en", "ja", "zh-TW", "zh-CN", "es"];
const LANG_NAME = { ko: "한국어", en: "English", ja: "日本語", "zh-TW": "繁體中文", "zh-CN": "简体中文", es: "Español" };
// 확률 기준일: 확률 페이지 내용 (날짜 뺀 것) 의 해시가 src/dungeonandpuzzle/odds-stamp.json 과 다르면 오늘 (한국 날짜) 로 바꾸고 저장.
const STAMP = path.join(ROOT, "src/dungeonandpuzzle/odds-stamp.json");
const DATE_MARK = "@@DATE@@";
const todayKst = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

const read = p => JSON.parse(fs.readFileSync(p, "utf8"));
// 괄호 부분은 줄을 나누지 않음 (한국어 keep-all 에서 "(" 만 윗줄에 남는 것 막기)
const nowrapParen = s => s.replace(/([(（][^)）]*[)）])/g, '<span class="nw">$1</span>');
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const L = read(path.join(ROOT, "src/dungeonandpuzzle/legal.json"));
const GAME = L.GAME;

// ---------- 공통 틀 ----------
const UI = {
    home: { ko: "홈", en: "Home", ja: "ホーム", "zh-TW": "首頁", "zh-CN": "首页", es: "Inicio" },
    terms: Object.fromEntries(LANGS.map(l => [l, L.OTHER_DOC[l].terms])),
    privacy: Object.fromEntries(LANGS.map(l => [l, L.OTHER_DOC[l].privacy])),
    odds: { ko: "확률 정보", en: "Odds", ja: "提供割合", "zh-TW": "機率資訊", "zh-CN": "概率信息", es: "Probabilidades" },
};

function page(file, titles, blocks) {
    const links = ["odds", "terms", "privacy"].filter(k => k !== file);
    const body = LANGS.map(l => `<div data-lang="${l}">
<nav class="docs">${links.map(k => `<a href="${k}?lang=${l}">${esc(UI[k][l])}</a>`).join("")}</nav>
${blocks[l]}
</div>`).join("\n");
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(titles.en)} · ${esc(GAME.en)}</title>
<link rel="icon" href="../img/planbsoft_symbol.png">
<script>
(function () {
  var T = ${JSON.stringify(Object.fromEntries(LANGS.map(l => [l, `${titles[l]} · ${GAME[l]}`])))};
  var q = new URLSearchParams(location.search).get("lang");
  var nl = navigator.language || "en";
  var n = /^zh-(TW|HK|MO|Hant)/i.test(nl) ? "zh-TW" : /^zh/i.test(nl) ? "zh-CN" : nl.slice(0, 2);
  var l = T[q] ? q : (T[n] ? n : "en");
  document.documentElement.lang = l;
  document.documentElement.dataset.l = l;
  document.title = T[l];
})();
</script>
<link rel="stylesheet" href="../css/doc.css?v=${CSS_V}">
</head>
<body>
<div class="wrap">
  <header>
    <a class="brand" href="../"><img src="../img/planbsoft_symbol.png" alt=""><img class="wm" src="../img/wordmark.png" alt="PlanBsoft"></a>
    <select class="lang" aria-label="Language">
      ${LANGS.map(l => `<option value="${l}">${LANG_NAME[l]}</option>`).join("")}
    </select>
  </header>
${body}
  <footer>© 2026 PlanBsoft</footer>
</div>
<script>
var sel = document.querySelector(".lang");
sel.value = document.documentElement.dataset.l;
sel.onchange = function () { location.search = "?lang=" + sel.value; };
</script>
</body>
</html>
`;
    fs.writeFileSync(path.join(OUT, file + ".html"), html);
}

// ---------- 약관 · 개인정보 처리방침 ----------
function legal(file, DOC) {
    const titles = {}, blocks = {};
    for (const l of LANGS) {
        const d = DOC[l];
        titles[l] = d.title;
        const secs = d.sections.map(([head, ...parts]) => `<h2>${esc(head)}</h2>` +
            parts.map(p => typeof p === "string" ? `<p>${esc(p)}</p>` : `<ul>${p.map(li => `<li>${esc(li)}</li>`).join("")}</ul>`).join("")).join("\n");
        blocks[l] = `<h1>${esc(d.title)}</h1>
<div class="meta">${esc(GAME[l])} · ${esc(L.EFFECTIVE_LABEL[l])} ${esc(L.EFFECTIVE)}</div>
<p>${esc(d.intro)}</p>
${secs}`;
    }
    page(file, titles, blocks);
}

// ---------- 확률 정보 ----------
function odds() {
    const econ = read(path.join(GAME_REPO, "Assets/Resources/Table/economy.json"));
    const chars = read(path.join(GAME_REPO, "server/src/gen/tables.json")).characters;
    const nameKo = Object.fromEntries(read(path.join(GAME_REPO, "server/src/gen/admin_names.json")).heroes.map(h => [h.kind, h.name]));
    const loc = Object.fromEntries(LANGS.filter(l => l !== "ko").map(l => [l, read(path.join(GAME_REPO, `Assets/Resources/Loc/data_${l}.json`))]));
    const S = econ.summon;
    const exclusive = new Set((econ.dungeon?.list ?? []).map(d => d.hero));
    const ELEM = [2, 3, 5, 1, 4];      // BlockType (Blue Green Purple Red Yellow) → elem 번호 (Items.Elem)
    const ELEM_NAME = { 1: ["불", "Fire", "火", "火", "火", "Fuego"], 2: ["얼음", "Ice", "氷", "冰", "冰", "Hielo"], 3: ["자연", "Nature", "自然", "自然", "自然", "Naturaleza"], 4: ["빛", "Light", "光", "光", "光", "Luz"], 5: ["어둠", "Dark", "闇", "暗", "暗", "Oscuridad"] };     // LANGS 순서

    const heroes = Object.entries(chars).map(([k, c]) => ({ kind: Number(k), star: c.star, elem: ELEM[c.type] }))
        .filter(h => exclusive.has(h.kind) === false)
        .sort((a, b) => b.star - a.star || a.elem - b.elem || a.kind - b.kind);
    const name = (h, l) => l === "ko" ? nameKo[h.kind] : loc[l][`character.dicCharacter.${h.kind}.name`];
    for (const h of heroes)
        for (const l of LANGS)
            if (!name(h, l)) throw new Error(`이름 없음 ${h.kind} ${l}`);
    const count = (star, elem) => heroes.filter(h => h.star === star && (elem == null || h.elem === elem)).length;

    const sameFree = JSON.stringify(S.free) === JSON.stringify(S.normal);
    if (!sameFree) throw new Error("일일 무료 확률이 일반과 다름: 페이지에 무료 열을 따로 넣을 것");
    const pct = v => (v * 100).toFixed(v * 100 >= 1 ? 1 : 2).replace(/\.?0+$/, "") + "%";
    const pct3 = v => v > 0 ? (v * 100).toFixed(3) + "%" : "-";
    const kinds = [["normal", S.normal], ["epic", S.epic], ["element", S.epic]];

    const T = {
        ko: {
            title: "확률 정보", updated: "기준일",
            k: { normal: "일반 소환", epic: "고급 소환", element: "속성 소환" },
            star: "등급", hero: "영웅", elem: "속성",
            how: "소환 방법",
            desc: {
                normal: `일일 무료 소환 · 일반 소환권 · 골드 소환 · 광고 무료 소환 (${S.ad_epic_chapter}장 전)`,
                epic: `보석 · 고급 소환권 · 광고 무료 소환 (${S.ad_epic_chapter}장부터, 천장에 세지 않음)`,
                element: "보석 · 오늘의 속성 영웅만 나와요 (하루에 한 속성, 5일마다 한 바퀴)",
            },
            byStar: "등급별 확률", pity: "천장 (확정 보상)",
            pityLines: [
                `고급 소환과 속성 소환은 각각 따로 셉니다.`,
                `${S.pity5}번째 소환까지 5★가 나오지 않으면 ${S.pity5}번째 소환은 5★가 확정됩니다. 5★가 나오면 다시 셉니다.`,
                `${S.pity4}번 소환하는 동안 4★ 이상이 한 번도 나오지 않으면 ${S.pity4}번째 소환은 4★ 이상이 확정됩니다. 이때 3★가 4★로 바뀌고 5★ 확률은 그대로입니다.`,
                `일반 소환과 광고 무료 소환은 천장에 세지 않습니다.`,
            ],
            byHero: "영웅별 확률",
            heroNote: [
                "같은 등급의 영웅은 모두 같은 확률로 나옵니다. 아래 값은 천장이 적용되지 않은 기본 확률입니다.",
                "속성 소환 값은 그 영웅의 속성이 오늘의 속성일 때의 확률입니다.",
                "던전 보상 전용 영웅은 소환에서 나오지 않습니다.",
                "확률은 소수점 넷째 자리에서 반올림했습니다.",
            ],
        },
        en: {
            title: "Odds", updated: "As of",
            k: { normal: "Normal Summon", epic: "Premium Summon", element: "Element Summon" },
            star: "Grade", hero: "Hero", elem: "Element",
            how: "How to summon",
            desc: {
                normal: `Daily free summon · Normal Summon Ticket · Gold summon · Free summon by ad (before Chapter ${S.ad_epic_chapter})`,
                epic: `Gems · Premium Summon Ticket · Free summon by ad (from Chapter ${S.ad_epic_chapter}, doesn't count toward pity)`,
                element: "Gems · only today's element heroes appear (one element per day, cycling every 5 days)",
            },
            byStar: "Rates by grade", pity: "Pity (guarantees)",
            pityLines: [
                `Premium Summon and Element Summon are counted separately.`,
                `If no 5★ appears in ${S.pity5} summons, the ${S.pity5}th summon is a guaranteed 5★. The count resets whenever a 5★ appears.`,
                `If no 4★ or higher appears in ${S.pity4} summons, the ${S.pity4}th summon is a guaranteed 4★ or higher. A 3★ result becomes 4★; the 5★ rate stays the same.`,
                `Normal Summon and free summons by ad don't count toward pity.`,
            ],
            byHero: "Rates by hero",
            heroNote: [
                "All heroes of the same grade have the same rate. The values below are base rates without pity.",
                "Element Summon values apply when the hero's element is today's element.",
                "Dungeon-reward-only heroes do not appear in summons.",
                "Rates are rounded to three decimal places.",
            ],
        },
        ja: {
            title: "提供割合", updated: "基準日",
            k: { normal: "通常召喚", epic: "上級召喚", element: "属性召喚" },
            star: "レア度", hero: "英雄", elem: "属性",
            how: "召喚方法",
            desc: {
                normal: `毎日の無料召喚・通常召喚券・ゴールド召喚・広告の無料召喚（${S.ad_epic_chapter}章より前）`,
                epic: `ジェム・上級召喚券・広告の無料召喚（${S.ad_epic_chapter}章から、天井カウントなし）`,
                element: "ジェム・今日の属性の英雄のみ排出（1日1属性、5日で一巡）",
            },
            byStar: "レア度別の確率", pity: "天井（確定）",
            pityLines: [
                `上級召喚と属性召喚は別々にカウントします。`,
                `${S.pity5}回目までに5★が出なかった場合、${S.pity5}回目は5★確定です。5★が出るとカウントはリセットされます。`,
                `${S.pity4}回の間に4★以上が一度も出なかった場合、${S.pity4}回目は4★以上確定です。このとき3★が4★に変わり、5★の確率は変わりません。`,
                `通常召喚と広告の無料召喚は天井にカウントされません。`,
            ],
            byHero: "英雄別の確率",
            heroNote: [
                "同じレア度の英雄はすべて同じ確率です。下の値は天井を含まない基本確率です。",
                "属性召喚の値は、その英雄の属性が今日の属性のときの確率です。",
                "ダンジョン報酬専用の英雄は召喚では出ません。",
                "確率は小数点第4位を四捨五入しています。",
            ],
        },
        "zh-TW": {
            title: "機率資訊", updated: "基準日",
            k: { normal: "普通召喚", epic: "高級召喚", element: "屬性召喚" },
            star: "等級", hero: "英雄", elem: "屬性",
            how: "召喚方式",
            desc: {
                normal: `每日免費召喚・普通召喚券・金幣召喚・看廣告免費召喚（第${S.ad_epic_chapter}章之前）`,
                epic: `寶石・高級召喚券・看廣告免費召喚（第${S.ad_epic_chapter}章起，不計入保底）`,
                element: "寶石・只出現今日屬性的英雄（每天一種屬性，每5天輪替一次）",
            },
            byStar: "各等級機率", pity: "保底（確定獲得）",
            pityLines: [
                `高級召喚與屬性召喚分開計算。`,
                `若到第${S.pity5}次召喚都沒有出現5★，第${S.pity5}次召喚必定為5★。出現5★後重新計算。`,
                `若連續${S.pity4}次召喚都沒有出現4★以上，第${S.pity4}次召喚必定為4★以上。此時3★會變為4★，5★機率不變。`,
                `普通召喚與看廣告免費召喚不計入保底。`,
            ],
            byHero: "各英雄機率",
            heroNote: [
                "同等級的英雄出現機率皆相同。以下數值為不含保底的基本機率。",
                "屬性召喚的數值為該英雄屬性是今日屬性時的機率。",
                "地城獎勵專屬英雄不會在召喚中出現。",
                "機率已四捨五入至小數點後第三位。",
            ],
        },
        "zh-CN": {
            title: "概率信息", updated: "基准日",
            k: { normal: "普通召唤", epic: "高级召唤", element: "属性召唤" },
            star: "等级", hero: "英雄", elem: "属性",
            how: "召唤方式",
            desc: {
                normal: `每日免费召唤・普通召唤券・金币召唤・看广告免费召唤（第${S.ad_epic_chapter}章之前）`,
                epic: `宝石・高级召唤券・看广告免费召唤（第${S.ad_epic_chapter}章起，不计入保底）`,
                element: "宝石・只出现今日属性的英雄（每天一种属性，每5天轮换一次）",
            },
            byStar: "各等级概率", pity: "保底（确定获得）",
            pityLines: [
                `高级召唤与属性召唤分开计算。`,
                `若到第${S.pity5}次召唤都没有出现5★，第${S.pity5}次召唤必定为5★。出现5★后重新计算。`,
                `若连续${S.pity4}次召唤都没有出现4★以上，第${S.pity4}次召唤必定为4★以上。此时3★会变为4★，5★概率不变。`,
                `普通召唤与看广告免费召唤不计入保底。`,
            ],
            byHero: "各英雄概率",
            heroNote: [
                "同等级的英雄出现概率皆相同。以下数值为不含保底的基本概率。",
                "属性召唤的数值为该英雄属性是今日属性时的概率。",
                "地下城奖励专属英雄不会在召唤中出现。",
                "概率已四舍五入至小数点后第三位。",
            ],
        },
        es: {
            title: "Probabilidades", updated: "Fecha de referencia",
            k: { normal: "Invocación normal", epic: "Invocación premium", element: "Invocación elemental" },
            star: "Rango", hero: "Héroe", elem: "Elemento",
            how: "Cómo invocar",
            desc: {
                normal: `Invocación gratis diaria · Boleto de invocación · Invocación con oro · Invocación gratis con anuncio (antes del capítulo ${S.ad_epic_chapter})`,
                epic: `Gemas · Boleto premium · Invocación gratis con anuncio (desde el capítulo ${S.ad_epic_chapter}, no cuenta para la garantía)`,
                element: "Gemas · solo aparecen héroes del elemento de hoy (un elemento por día, rota cada 5 días)",
            },
            byStar: "Probabilidades por rango", pity: "Garantía",
            pityLines: [
                `La invocación premium y la elemental se cuentan por separado.`,
                `Si no aparece un 5★ en ${S.pity5} invocaciones, la invocación n.º ${S.pity5} es un 5★ garantizado. El contador se reinicia cada vez que aparece un 5★.`,
                `Si no aparece un 4★ o superior en ${S.pity4} invocaciones, la invocación n.º ${S.pity4} es un 4★ o superior garantizado. Un resultado 3★ pasa a 4★; la probabilidad de 5★ no cambia.`,
                `La invocación normal y las invocaciones gratis con anuncio no cuentan para la garantía.`,
            ],
            byHero: "Probabilidades por héroe",
            heroNote: [
                "Todos los héroes del mismo rango tienen la misma probabilidad. Los valores de abajo son probabilidades base sin garantía.",
                "Los valores de la invocación elemental se aplican cuando el elemento del héroe es el de hoy.",
                "Los héroes exclusivos de recompensas de mazmorra no aparecen en las invocaciones.",
                "Las probabilidades se redondean a tres decimales.",
            ],
        },
    };

    const titles = {}, blocks = {};
    for (const [li, l] of LANGS.entries()) {
        const t = T[l];
        titles[l] = t.title;
        const starRows = [5, 4, 3, 2, 1].map(s => `<tr><th>${s}★</th>${kinds.map(([, r]) => `<td>${r[s - 1] > 0 ? pct(r[s - 1]) : "-"}</td>`).join("")}</tr>`).join("");
        const heroRows = heroes.map(h => {
            const n = pct3(S.normal[h.star - 1] / count(h.star));
            const e = pct3(S.epic[h.star - 1] / count(h.star));
            const el = pct3(S.epic[h.star - 1] / count(h.star, h.elem));
            return `<tr><td class="l">${esc(name(h, l))}<small>${h.star}★ · ${esc(ELEM_NAME[h.elem][li])}</small></td><td>${n}</td><td>${e}</td><td>${el}</td></tr>`;
        }).join("\n");
        blocks[l] = `<h1>${esc(t.title)}</h1>
<div class="meta">${esc(GAME[l])} · ${esc(t.updated)} ${DATE_MARK}</div>
<h2>${esc(t.how)}</h2>
<ul>${kinds.map(([k]) => `<li><b>${esc(t.k[k])}</b>: ${nowrapParen(esc(t.desc[k]))}</li>`).join("")}</ul>
<h2>${esc(t.byStar)}</h2>
<div class="tbl"><table><tr><th>${esc(t.star)}</th>${kinds.map(([k]) => `<th>${esc(t.k[k])}</th>`).join("")}</tr>${starRows}</table></div>
<h2>${esc(t.pity)}</h2>
<ul>${t.pityLines.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
<h2>${esc(t.byHero)}</h2>
<ul>${t.heroNote.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
<div class="tbl"><table class="heroes"><tr><th class="l">${esc(t.hero)}</th>${kinds.map(([k]) => `<th>${esc(t.k[k])}</th>`).join("")}</tr>
${heroRows}</table></div>`;
    }
    // 기준일
    const hash = crypto.createHash("sha256").update(JSON.stringify(blocks)).digest("hex");
    let stamp = fs.existsSync(STAMP) ? read(STAMP) : {};
    if (stamp.hash !== hash) {
        stamp = { hash, date: todayKst() };
        fs.writeFileSync(STAMP, JSON.stringify(stamp, null, 2) + "\n");
        console.log(`확률 내용이 바뀜 → 기준일 ${stamp.date}`);
    }
    for (const l of LANGS)
        blocks[l] = blocks[l].replace(DATE_MARK, stamp.date);
    page("odds", titles, blocks);
    return heroes.length;
}

fs.mkdirSync(OUT, { recursive: true });
legal("terms", L.TERMS);
legal("privacy", L.PRIVACY);
legal("delete", L.DELETE);     // 2026-12-15: 계정 삭제 요청 안내 (Play 데이터 보안 "삭제 요청 웹 URL")
const n = odds();
console.log(`dungeonandpuzzle/terms.html · privacy.html · delete.html · odds.html (영웅 ${n}명)`);
