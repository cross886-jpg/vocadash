/**
 * tests/test_english_data_clean.js
 * 영어 마스터 런타임 데이터(js/data/data_en.js) 잔여 오류 회귀 검증
 * 1. 167개 유닛 / 4,998개 단어 무결성
 * 2. 사전 조각문으로 끊긴 예문(‘(.’, ‘(15.’ 등) 0건
 * 3. 인명·성씨 단어의 사전 뜻 잔여 오류(joey=임시, jack=수컷 …) 0건
 */
const assert = require('assert');
const data_en = require('../js/data/data_en.js');

assert(data_en && data_en.units, 'courseData_en.units must exist');
assert.strictEqual(data_en.units.length, 167, `Expected 167 units, got ${data_en.units.length}`);

const words = data_en.units.flatMap(u => u.words || []);
assert.strictEqual(words.length, 4998, `Expected 4998 words, got ${words.length}`);

// 1. 끊긴 예문 / 괄호 불균형 / 빈 예문 검사
const BROKEN_EXAMPLE = /[()\[\]]\s*\.?$|\.[()]|\(\d+\.$/;
const broken = [];
const noPunct = [];
const empty = [];
words.forEach(w => {
  const en = (w.example_en || '').trim();
  const ko = (w.example_ko || '').trim();
  if (!en || !ko) empty.push(`${w.rank}:${w.word}`);
  if (BROKEN_EXAMPLE.test(en)) broken.push(`${w.rank}:${w.word} = ${en}`);
  if (en && !/[.!?"'’”]$/.test(en)) noPunct.push(`${w.rank}:${w.word} = ${en}`);
});
assert.deepStrictEqual(broken, [], `끊긴 예문이 남아 있습니다: ${JSON.stringify(broken.slice(0, 10))}`);
assert.deepStrictEqual(empty, [], `예문/해석 누락: ${JSON.stringify(empty.slice(0, 10))}`);
assert.deepStrictEqual(noPunct, [], `마침표 없는 예문: ${JSON.stringify(noPunct.slice(0, 10))}`);

// 2. 인명·성씨 단어 뜻 검증 (기존 사전 뜻이 남아 있으면 실패)
const NAME_WORDS = {
  joey: '새끼 캥거루', jack: '잭', michael: '마이클', george: '조지', david: '데이비드',
  peter: '피터', paul: '폴', ben: '벤', mike: '마이크', nancy: '낸시', tina: '티나',
  daniel: '대니얼', jenny: '제니', anna: '안나', smith: '스미스', johnson: '존슨',
  wilson: '윌슨', miller: '밀러', 'andrew': '앤드루'
};
Object.entries(NAME_WORDS).forEach(([word, expected]) => {
  const entry = words.find(w => w.word === word);
  assert(entry, `'${word}' 단어가 데이터에 없습니다`);
  assert(
    (entry.meaning || '').includes(expected),
    `'${word}' 뜻이 '${entry.meaning}' 입니다 (기대: ${expected} 포함)`
  );
});

// 3. 인명/성씨 항목의 한국어 해석에 영문 이름이 남아 있지 않은지
const latinNameLeft = words
  .filter(w => /\((인명|성씨)\)/.test(w.meaning || ''))
  .filter(w => new RegExp(`(?<![A-Za-z])${w.word}(?![A-Za-z])`, 'i').test(w.example_ko || ''))
  .map(w => `${w.rank}:${w.word}`);
assert.deepStrictEqual(latinNameLeft, [], `한국어 해석에 영문 이름이 남아 있습니다: ${JSON.stringify(latinNameLeft.slice(0, 10))}`);

// 4. 소문자로 시작하는 조각 예문 0건 (사전 조각문 잔여 방지)
const lowerStart = words
  .filter(w => /^[a-z]/.test((w.example_en || '').trim()))
  .map(w => `${w.rank}:${w.word} = ${w.example_en}`);
assert.deepStrictEqual(lowerStart, [], `소문자로 시작하는 예문이 남아 있습니다: ${JSON.stringify(lowerStart.slice(0, 10))}`);

// 5. 아포스트로피가 빠진 축약형 0건 (didnt, dont, Its ...)
const NO_APOSTROPHE = /\b(didnt|dont|doesnt|isnt|cant|wont|couldnt|wouldnt|shouldnt|wasnt|werent|havent|hasnt|hadnt|mustnt|arent|aint|theres|theyre|youre|weve|theyve|youve|shes|hes|thats|whats|Im|Ive)\b/;
const contractionLeft = words
  .filter(w => NO_APOSTROPHE.test(w.example_en || ''))
  .map(w => `${w.rank}:${w.word} = ${w.example_en}`);
assert.deepStrictEqual(contractionLeft, [], `아포스트로피가 빠진 축약형이 남아 있습니다: ${JSON.stringify(contractionLeft.slice(0, 10))}`);

// 6. 사전식 뜻 오매핑 잔여 0건 (표제어와 어긋난 뜻)
const BAD_MEANINGS = {
  said: ['전기하다'], saw: ['톱'], outside: ['뒤집어서'], finally: ['궁극'], daddy: ['최연장자'],
  lucky: ['소경'], phone: ['단음'], came: ['납으로'], thought: ['도출'], sir: ['각위']
};
const wrongMeaning = [];
Object.entries(BAD_MEANINGS).forEach(([word, badList]) => {
  if (!badList.length) return;
  words.filter(w => w.word === word).forEach(w => {
    const meaning = (w.meaning || '').trim();
    badList.forEach(bad => {
      if (meaning === bad) wrongMeaning.push(`${w.rank}:${w.word} = ${meaning}`);
    });
  });
});
assert.deepStrictEqual(wrongMeaning, [], `사전식 뜻 오매핑이 남아 있습니다: ${JSON.stringify(wrongMeaning)}`);

// 7. 예문 최소 길이 (2단어 이상) — 한 단어짜리 조각 방지
const tooShort = words
  .filter(w => (w.example_en || '').trim().split(/\s+/).filter(Boolean).length < 2)
  .map(w => `${w.rank}:${w.word} = ${w.example_en}`);
assert.deepStrictEqual(tooShort, [], `한 단어짜리 예문이 남아 있습니다: ${JSON.stringify(tooShort.slice(0, 10))}`);

console.log(`✅ [English Data Clean Test Passed] ${words.length} words, ${data_en.units.length} units, 0 broken examples, 0 fragment examples, 0 name/meaning leftovers.`);
