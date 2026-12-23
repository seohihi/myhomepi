# 🐥 삐약이 개발자의 포트폴리오 (My Portfolio)

외부 프레임워크 없이 **순수 HTML5, CSS3, Vanilla JavaScript(ES6+)**만으로 제작한 반응형 개인 포트폴리오 웹사이트입니다.  
단순 화면 구현을 넘어, 중앙 **`state` 객체 기반의 `사용자 이벤트 → 상태 변경 → 화면 업데이트`** 단방향 데이터 흐름과 비동기 API 상태 처리(로딩/성공/에러/빈 상태)를 직접 구현했습니다.

## 🌐 배포 URL
- **GitHub Pages**: https://seohihi.github.io/myhomepi/
- **GitHub Repository**: https://github.com/seohihi/myhomepi

---

## 🛠️ 사용 기술
- **HTML5**: 시맨틱 태그(`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>`), 접근성(`alt`, `label`-`id`, `aria-*`)
- **CSS3**: CSS 변수(`:root`, `[data-theme="dark"]`로 색상·폰트·간격 관리), 모바일 퍼스트 반응형(`768px`, `1024px`), Flexbox, CSS Grid(`auto-fit`, `minmax`)
- **JavaScript (ES6+)**: 중앙 `state` 객체 관리, `const`/`let`, 화살표 함수, 구조분해 할당, 템플릿 리터럴, 배열 메서드(`map`, `filter`, `forEach`), `async`/`await`, `fetch`, `try`/`catch`, `localStorage`, `IntersectionObserver`
- **외부 리소스**: Google Fonts (`Noto Sans KR`), Font Awesome 6
- **배포**: GitHub Pages

---

## 📁 폴더 구조
```text
myhomepi/
├── index.html               # 시맨틱 마크업 기반 메인 페이지
├── css/
│   └── style.css            # CSS 변수, 다크모드, 모바일 퍼스트 반응형 스타일
├── js/
│   └── main.js              # 중앙 state 객체, 상태 업데이트 및 렌더링 로직
├── images/
│   └── chick-avatar.svg     # About 섹션 병아리 프로필 일러스트
└── README.md
```

---

## ✨ 주요 기능 및 구현 기준값

### 1. 중앙 상태 관리 (`state` → `set*State` → `render*`)
- 모든 동적 상태(`theme`, `ui`, `projects`, `form`)를 `js/main.js` 상단의 단일 `state` 객체로 집중 관리합니다.
- 이벤트 리스너(`addEventListener`)는 DOM을 직접 수정하지 않고 상태 변경 함수(`setThemeState`, `setUiState`, `setProjectsState`, `setFormState`)를 호출하며, 각 렌더링 함수(`renderTheme`, `renderUi`, `renderProjects`, `renderForm`)가 `state`를 읽어 화면을 갱신합니다.

### 2. 반응형 & 인터랙션 기준값
| 항목 | 구현 기준값 | 설명 |
| --- | --- | --- |
| 반응형 브레이크포인트 | `768px` (태블릿), `1024px` (데스크톱) | 모바일 퍼스트(`min-width`) 방식으로 작성 |
| 네비게이션 스타일 변경 | 스크롤 `60px` 이상 | `.header.scrolled` 적용(배경색·테두리·그림자 변경) |
| 맨 위로 가기 버튼 | 스크롤 `300px` 이상 | `.scroll-top-btn.show` 노출, 클릭 시 상단 부드러운 스크롤 |
| 스크롤 등장 애니메이션 | `IntersectionObserver` `threshold: 0.2` | 섹션이 뷰포트에 20% 이상 진입 시 등장 애니메이션 적용 |
| 다크 모드 | `localStorage` (`theme`) | 라이트/다크 전환 및 새로고침 후 상태 유지 |
| 모바일 메뉴 | `classList.toggle('active')` | 햄버거 버튼 클릭 시 메뉴 토글, 링크 클릭 시 자동 닫힘 |

### 3. GitHub API 연동 & 언어별 필터링
- 엔드포인트: `https://api.github.com/users/seohihi/repos?sort=updated&per_page=9`
- **4가지 UI 상태 구분**: 로딩(스피너), 성공(카드 리스트), 에러(403 레이트 리밋 안내 포함 + 다시 시도 버튼), 빈 상태 안내
- **배열 메서드 활용**: `filter()`로 언어별 프로젝트 필터링, `map()`과 구조분해 할당으로 카드 UI 생성

### 4. Contact 폼 실시간 유효성 검사
- `input` 이벤트로 이름·이메일(정규식)·메시지 입력 오류를 실시간 피드백 표시/해제
- `submit` 시 `event.preventDefault()`로 새로고침 방지, 통과 시 성공 메시지 표시 및 폼 초기화

---

## 📸 스크린샷
> 배포 사이트(https://seohihi.github.io/myhomepi/)에서 데스크톱 / 모바일 / 다크모드 화면을 캡처해 `images/` 폴더에 넣으면 아래에 바로 표시됩니다.

| 데스크톱 (라이트 모드) | 모바일 (햄버거 메뉴) | 다크 모드 |
| :---: | :---: | :---: |
| ![데스크톱 화면](images/screenshot-desktop.png) | ![모바일 화면](images/screenshot-mobile.png) | ![다크모드 화면](images/screenshot-dark.png) |
