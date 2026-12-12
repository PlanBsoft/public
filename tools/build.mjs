// 게임별 정책 페이지 만들기: dungeonandpuzzle/terms.html · privacy.html · odds.html
//   node tools/build.mjs [게임 저장소 경로 = ../DungeonAndPuzzle]
// 약관 · 개인정보 처리방침 글 = src/dungeonandpuzzle/legal.json (내용을 바꾸면 EFFECTIVE 시행일도 바꿀 것).
// 확률 = 게임 저장소의 economy.json (summon) · server/src/gen/tables.json (영웅 별 · 속성) · 영웅 이름 (admin_names · Loc data_en/ja).
// 한 파일에 한·영·일을 다 넣고 ?lang= (없으면 기기 언어, 그 밖은 영어) 로 하나만 보여 줌.

import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GAME_REPO = path.resolve(process.argv[2] ?? path.join(ROOT, "..", "DungeonAndPuzzle"));
const OUT = path.join(ROOT, "dungeonandpuzzle");
const LANGS = ["ko", "en", "ja"];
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
    home: { ko: "홈", en: "Home", ja: "ホーム" },
    terms: { ko: L.OTHER_DOC.ko.terms, en: L.OTHER_DOC.en.terms, ja: L.OTHER_DOC.ja.terms },
    privacy: { ko: L.OTHER_DOC.ko.privacy, en: L.OTHER_DOC.en.privacy, ja: L.OTHER_DOC.ja.privacy },
    odds: { ko: "확률 정보", en: "Odds", ja: "提供割合" },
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
  var n = (navigator.language || "en").slice(0, 2);
  var l = T[q] ? q : (T[n] ? n : "en");
  document.documentElement.lang = l;
  document.documentElement.dataset.l = l;
  document.title = T[l];
})();
</script>
<link rel="stylesheet" href="../css/doc.css">
</head>
<body>
<div class="wrap">
  <header>
    <a class="brand" href="../"><img src="../img/planbsoft_symbol.png" alt=""><img class="wm" src="../img/wordmark.png" alt="PlanBsoft"></a>
    <select class="lang" aria-label="Language">
      <option value="ko">한국어</option><option value="en">English</option><option value="ja">日本語</option>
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
    const locEn = read(path.join(GAME_REPO, "Assets/Resources/Loc/data_en.json"));
    const locJa = read(path.join(GAME_REPO, "Assets/Resources/Loc/data_ja.json"));
    const S = econ.summon;
    const exclusive = new Set((econ.dungeon?.list ?? []).map(d => d.hero));
    const ELEM = [2, 3, 5, 1, 4];      // BlockType (Blue Green Purple Red Yellow) → elem 번호 (Items.Elem)
    const ELEM_NAME = { 1: ["불", "Fire", "火"], 2: ["얼음", "Ice", "氷"], 3: ["자연", "Nature", "自然"], 4: ["빛", "Light", "光"], 5: ["어둠", "Dark", "闇"] };

    const heroes = Object.entries(chars).map(([k, c]) => ({ kind: Number(k), star: c.star, elem: ELEM[c.type] }))
        .filter(h => exclusive.has(h.kind) === false)
        .sort((a, b) => b.star - a.star || a.elem - b.elem || a.kind - b.kind);
    const name = (h, l) => l === "ko" ? nameKo[h.kind] : (l === "en" ? locEn : locJa)[`character.dicCharacter.${h.kind}.name`];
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
const n = odds();
console.log(`dungeonandpuzzle/terms.html · privacy.html · odds.html (영웅 ${n}명)`);
