// ==============================================================================
// VocaDash 언어별 코스 데이터 지연 로더 (js/data/courseDataLoader.js)
// 첫 진입 시에는 저장된 학습 언어 팩 1종만 로드하고(index.html 인라인 부트스트랩),
// 언어 전환 시점에 다른 언어 팩(data_es.js / data_en.js)을 동적으로 로드한다.
// ==============================================================================

(function (root) {
  'use strict';

  var DATA_FILES = {
    es: 'js/data/data_es.js',
    en: 'js/data/data_en.js'
  };
  var DATA_GLOBALS = {
    es: 'courseData_es',
    en: 'courseData_en'
  };
  var DATA_VERSION = '126';

  var pending = {};

  function normalizeLang(lang) {
    return (lang === 'es' || lang === 'es-ES') ? 'es' : 'en';
  }

  function getCourseData(lang) {
    var key = DATA_GLOBALS[normalizeLang(lang)];
    return root[key] || null;
  }

  function isCourseDataLoaded(lang) {
    return !!getCourseData(lang);
  }

  // 로드 완료 후 인덱스(VOCA_DATA) 동기화 — 언어 팩 교체를 즉시 반영
  function refreshVocaIndex() {
    var voca = root.VOCA_DATA;
    if (!voca) return;
    try {
      if (typeof voca.syncCurriculumUnits === 'function') voca.syncCurriculumUnits();
    } catch (err) {
      console.warn('[courseDataLoader] VOCA_DATA 동기화 예외 방어:', err);
    }
  }

  function loadScript(lang) {
    var code = normalizeLang(lang);
    if (isCourseDataLoaded(code)) return Promise.resolve(getCourseData(code));
    if (pending[code]) return pending[code];

    pending[code] = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = DATA_FILES[code] + '?v=' + DATA_VERSION;
      script.async = true;
      script.onload = function () {
        if (!isCourseDataLoaded(code)) {
          pending[code] = null;
          reject(new Error('course data global missing after load: ' + DATA_GLOBALS[code]));
          return;
        }
        // 최초 언어 팩이 영문일 때도 window.courseData 하위 호환 참조를 채워 준다.
        if (!root.courseData) root.courseData = getCourseData(code);
        refreshVocaIndex();
        resolve(getCourseData(code));
      };
      script.onerror = function () {
        pending[code] = null;
        reject(new Error('failed to load ' + script.src));
      };
      document.head.appendChild(script);
    });

    return pending[code];
  }

  root.ensureCourseData = loadScript;
  root.isCourseDataLoaded = isCourseDataLoaded;
  root.getCourseData = getCourseData;
  root.normalizeCourseLang = normalizeLang;

})(typeof window !== 'undefined' ? window : this);
