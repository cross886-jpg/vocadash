/**
 * tests/test_lazy_language_pack_loading.js
 * 첫 로딩 8MB 개선(선택 언어 팩 1종만 로드) 회귀 검증
 * 1. index.html 이 data_es.js / data_en.js 를 동시에 정적 로드하지 않는다
 * 2. 언어 전환용 동적 로더(js/data/courseDataLoader.js)가 연결되어 있다
 * 3. 서비스워커 프리캐시에 4MB급 언어 팩이 포함되지 않는다
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'service-worker.js'), 'utf8');
const loaderPath = path.join(root, 'js/data/courseDataLoader.js');

assert(fs.existsSync(loaderPath), 'js/data/courseDataLoader.js 가 있어야 합니다');
const loader = fs.readFileSync(loaderPath, 'utf8');

// 1. 정적 이중 로드 금지
const staticEs = /<script[^>]+src="[^"]*js\/data\/data_es\.js/.test(indexHtml);
const staticEn = /<script[^>]+src="[^"]*js\/data\/data_en\.js/.test(indexHtml);
assert.strictEqual(staticEs, false, 'index.html 이 data_es.js 를 정적으로 로드하면 안 됩니다');
assert.strictEqual(staticEn, false, 'index.html 이 data_en.js 를 정적으로 로드하면 안 됩니다');

// 2. 선택 언어 부트스트랩 + 동적 로더 연결
assert(indexHtml.includes('js/data/data_\' + lang + \'.js'), 'index.html 에 선택 언어 팩 부트스트랩이 필요합니다');
assert(indexHtml.includes('js/data/courseDataLoader.js'), 'index.html 이 courseDataLoader.js 를 로드해야 합니다');
assert(/document\.write\('<script[^>]*data_/.test(indexHtml), '부트스트랩은 파서 블로킹 방식(document.write)으로 1종만 로드해야 합니다');

// 3. 로더 API 계약
['ensureCourseData', 'isCourseDataLoaded', 'getCourseData'].forEach(fn => {
  assert(loader.includes(`root.${fn}`), `courseDataLoader 가 ${fn} 을 노출해야 합니다`);
});
assert(loader.includes('data_es.js') && loader.includes('data_en.js'), '로더가 두 언어 팩 경로를 알고 있어야 합니다');

// 4. 서비스워커 프리캐시에서 대용량 언어 팩 제외
const precacheBlock = sw.slice(sw.indexOf('PRECACHE_URLS'), sw.indexOf('];', sw.indexOf('PRECACHE_URLS')));
assert(!precacheBlock.includes('data_es.js'), 'SW 프리캐시에 data_es.js 가 포함되면 안 됩니다');
assert(!precacheBlock.includes('data_en.js'), 'SW 프리캐시에 data_en.js 가 포함되면 안 됩니다');

console.log('✅ [Lazy Language Pack Test Passed] 선택 언어 1종 로드 · 동적 전환 로더 · SW 프리캐시 정리 확인');
