/* ===================================================
   🐥 삐약이 포트폴리오 메인 스크립트 (중앙 STATE 관리 패턴)
   - 핵심 아키텍처: 사용자 이벤트 → 상태 변경(set*State) → 화면 업데이트(render*)
   - 규칙 준수: const/let 사용(var 금지), addEventListener 사용, 인라인 스타일 금지
   - 포함 기능: 다크모드(localStorage), 모바일 햄버거 메뉴, 스크롤 UI/애니메이션,
                GitHub API 비동기 연동(4가지 상태 + filter/map), 폼 실시간 검증
   =================================================== */

// ---------------------------------------------------
// 1. 설정 상수 및 DOM 요소 선택 (querySelector, querySelectorAll)
// ---------------------------------------------------
// ⚠️ 본인의 실제 GitHub 아이디로 변경해 주세요!
const GITHUB_USERNAME = 'seohihi';
const SCROLL_HEADER_THRESHOLD = 60;
const SCROLL_TOP_BTN_THRESHOLD = 300;
const OBSERVER_THRESHOLD = 0.2;

const themeToggleBtn = document.querySelector('#theme-toggle');
const hamburgerBtn = document.querySelector('#hamburger-btn');
const navMenu = document.querySelector('#nav-menu');
const navLinks = document.querySelectorAll('.nav-link');
const header = document.querySelector('#header');
const scrollTopBtn = document.querySelector('#scroll-top-btn');

// Projects 관련 DOM
const projectFiltersContainer = document.querySelector('#project-filters');
const projectsContainer = document.querySelector('#projects-container');

// Contact 폼 관련 DOM
const contactForm = document.querySelector('#contact-form');
const nameInput = document.querySelector('#user-name');
const emailInput = document.querySelector('#user-email');
const messageInput = document.querySelector('#user-message');
const nameError = document.querySelector('#name-error');
const emailError = document.querySelector('#email-error');
const messageError = document.querySelector('#message-error');
const formSuccess = document.querySelector('#form-success');

// ---------------------------------------------------
// 2. 중앙 상태(STATE) 객체 (Single Source of Truth)
//    - 화면을 결정하는 모든 동적 데이터를 하나의 객체로 집중 관리
// ---------------------------------------------------
const state = {
  // (1) 테마 상태: 'light' | 'dark'
  theme: localStorage.getItem('theme') || 'light',

  // (2) UI 인터랙션 상태
  ui: {
    isMenuOpen: false,
    isHeaderScrolled: false,
    isScrollTopVisible: false,
  },

  // (3) GitHub API 프로젝트 & 필터 상태
  projects: {
    status: 'loading',       // 'loading' | 'success' | 'error' | 'empty'
    repos: [],               // API로 불러온 원본 저장소 배열
    selectedLanguage: 'ALL', // 현재 선택된 언어 필터
    errorMessage: '',        // 에러 발생 시 사용자에게 보여줄 문구
  },

  // (4) Contact 폼 입력값, 에러 메시지, 제출 성공 상태
  form: {
    values: {
      name: '',
      email: '',
      message: '',
    },
    errors: {
      name: '',
      email: '',
      message: '',
    },
    isSubmitted: false,
  },
};

let successTimerId = null;

// ---------------------------------------------------
// 3. 상태 변경 함수 (State Updaters)
//    - 상태를 변경할 때 반드시 이 함수를 거쳐 변경 → 즉시 렌더링 실행
// ---------------------------------------------------
const setThemeState = (nextTheme) => {
  state.theme = nextTheme;
  localStorage.setItem('theme', state.theme);
  renderTheme();
};

const setUiState = (partialUi) => {
  state.ui = { ...state.ui, ...partialUi };
  renderUi();
};

const setProjectsState = (partialProjects) => {
  state.projects = { ...state.projects, ...partialProjects };
  renderProjects();
};

const setFormState = (partialForm) => {
  state.form = {
    ...state.form,
    ...partialForm,
    values: partialForm.values
      ? { ...state.form.values, ...partialForm.values }
      : state.form.values,
    errors: partialForm.errors
      ? { ...state.form.errors, ...partialForm.errors }
      : state.form.errors,
  };
  renderForm();
};

// ---------------------------------------------------
// 4. 유틸리티 함수
// ---------------------------------------------------
const escapeHtml = (text = '') =>
  String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validateField = (fieldName, value) => {
  const trimmed = value.trim();

  if (fieldName === 'name') {
    return trimmed === '' ? '이름을 입력해 주세요.' : '';
  }

  if (fieldName === 'email') {
    if (trimmed === '') return '이메일을 입력해 주세요.';
    if (!validateEmail(trimmed)) return '올바른 이메일 형식을 입력해 주세요.';
    return '';
  }

  if (fieldName === 'message') {
    return trimmed === '' ? '메시지 내용을 입력해 주세요.' : '';
  }

  return '';
};

// ---------------------------------------------------
// 5. 화면 렌더링 함수 (Render Functions)
//    - 오직 state의 값만 읽어서 DOM을 업데이트
// ---------------------------------------------------

// 5-1. 테마 렌더링 (state.theme → DOM)
const renderTheme = () => {
  const isDark = state.theme === 'dark';

  if (isDark) {
    document.documentElement.setAttribute('data-theme', 'dark');
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    themeToggleBtn.setAttribute('aria-label', '라이트 모드로 전환');
  } else {
    document.documentElement.removeAttribute('data-theme');
    themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    themeToggleBtn.setAttribute('aria-label', '다크 모드로 전환');
  }
};

// 5-2. UI 인터랙션 렌더링 (state.ui → DOM)
const renderUi = () => {
  const { isMenuOpen, isHeaderScrolled, isScrollTopVisible } = state.ui;

  // 모바일 햄버거 메뉴 토글 (classList.toggle 활용)
  navMenu.classList.toggle('active', isMenuOpen);
  hamburgerBtn.setAttribute('aria-expanded', String(isMenuOpen));

  // 60px 이상 스크롤 시 헤더 스타일 변경 (classList.add / remove 활용)
  if (isHeaderScrolled) {
    header.classList.add('scrolled');
  } else {
    header.classList.remove('scrolled');
  }

  // 300px 이상 스크롤 시 맨 위로 버튼 표시
  if (isScrollTopVisible) {
    scrollTopBtn.classList.add('show');
  } else {
    scrollTopBtn.classList.remove('show');
  }
};

// 5-3. 프로젝트 언어 필터 버튼 렌더링 (state.projects → DOM)
const renderProjectFilters = () => {
  const { status, repos, selectedLanguage } = state.projects;

  if (status !== 'success' || repos.length === 0) {
    projectFiltersContainer.innerHTML = '';
    return;
  }

  // 저장소 목록에서 중복 없는 언어 목록 추출
  const languages = ['ALL', ...new Set(repos.map((repo) => repo.language || '기타'))];

  // map 메서드 & 템플릿 리터럴로 필터 버튼 생성
  projectFiltersContainer.innerHTML = languages
    .map((lang) => {
      const label = lang === 'ALL' ? '전체' : escapeHtml(lang);
      const activeClass = selectedLanguage === lang ? 'active' : '';
      return `
        <button
          type="button"
          class="filter-btn ${activeClass}"
          data-language="${escapeHtml(lang)}"
          aria-pressed="${selectedLanguage === lang}"
        >
          ${label}
        </button>
      `;
    })
    .join('');
};

// 5-4. 프로젝트 섹션 렌더링 (state.projects → DOM)
const renderProjects = () => {
  const { status, repos, selectedLanguage, errorMessage } = state.projects;

  renderProjectFilters();

  // 1) 로딩 상태
  if (status === 'loading') {
    projectsContainer.innerHTML = `
      <div class="loading-state">
        <i class="fa-solid fa-spinner fa-spin loading-spinner"></i>
        <p>병아리가 저장소 모이를 물어오는 중입니다...</p>
      </div>
    `;
    return;
  }

  // 2) 에러 상태
  if (status === 'error') {
    projectsContainer.innerHTML = `
      <div class="error-state">
        <i class="fa-solid fa-circle-exclamation error-icon"></i>
        <p>${escapeHtml(errorMessage)}</p>
        <button id="retry-btn" type="button" class="retry-btn">다시 시도 🐥</button>
      </div>
    `;
    return;
  }

  // 3) 빈 상태 (저장소 자체가 0개)
  if (status === 'empty') {
    projectsContainer.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-egg empty-icon"></i>
        <p>표시할 프로젝트가 없습니다. 둥지가 비어있어요!</p>
      </div>
    `;
    return;
  }

  // 4) 성공 상태: filter로 선택된 언어만 추려내고, map으로 카드 HTML 생성
  const filteredRepos =
    selectedLanguage === 'ALL'
      ? repos
      : repos.filter((repo) => (repo.language || '기타') === selectedLanguage);

  if (filteredRepos.length === 0) {
    projectsContainer.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-egg empty-icon"></i>
        <p>표시할 프로젝트가 없습니다.</p>
      </div>
    `;
    return;
  }

  const cardsTemplate = filteredRepos
    .map((repo) => {
      // 구조분해 할당 (Destructuring)
      const { name, description, html_url, stargazers_count, language } = repo;

      return `
        <article class="project-card">
          <div>
            <h3 class="project-title">${escapeHtml(name)}</h3>
            <p class="project-desc">${escapeHtml(description || '설명이 등록되어 있지 않은 프로젝트입니다.')}</p>
          </div>
          <div class="project-meta">
            <span><i class="fa-solid fa-code"></i> ${escapeHtml(language || '기타')}</span>
            <span><i class="fa-solid fa-star"></i> ${stargazers_count}</span>
            <a href="${escapeHtml(html_url)}" target="_blank" rel="noopener noreferrer" class="project-link">
              구경가기 &rarr;
            </a>
          </div>
        </article>
      `;
    })
    .join('');

  projectsContainer.innerHTML = cardsTemplate;
};

// 5-5. Contact 폼 렌더링 (state.form → DOM)
const renderForm = () => {
  const { errors, isSubmitted } = state.form;

  // textContent로 에러 메시지 출력
  nameError.textContent = errors.name;
  emailError.textContent = errors.email;
  messageError.textContent = errors.message;

  // 에러 유무에 따라 입력 필드 테두리 강조
  nameInput.classList.toggle('input-error', Boolean(errors.name));
  emailInput.classList.toggle('input-error', Boolean(errors.email));
  messageInput.classList.toggle('input-error', Boolean(errors.message));

  // 제출 성공 메시지 표시/숨김
  formSuccess.classList.toggle('hidden', !isSubmitted);
};

// ---------------------------------------------------
// 6. 비동기 API 요청 (async/await + try/catch)
// ---------------------------------------------------
const fetchProjects = async () => {
  // 요청 시작 → loading 상태로 전환
  setProjectsState({
    status: 'loading',
    errorMessage: '',
  });

  try {
    const response = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=9`
    );

    // 403 Rate Limit 및 HTTP 에러 분기 처리
    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('프로젝트를 불러올 수 없습니다. (API 호출 한도 초과: 잠시 후 다시 시도해 주세요.)');
      }
      throw new Error('프로젝트를 불러올 수 없습니다.');
    }

    const data = await response.json();

    if (!Array.isArray(data) || data.length === 0) {
      setProjectsState({
        status: 'empty',
        repos: [],
        selectedLanguage: 'ALL',
      });
      return;
    }

    // 성공 → success 상태로 전환
    setProjectsState({
      status: 'success',
      repos: data,
      selectedLanguage: 'ALL',
    });
  } catch (error) {
    // 실패 → error 상태로 전환
    setProjectsState({
      status: 'error',
      errorMessage: error.message || '프로젝트를 불러올 수 없습니다.',
    });
  }
};

// ---------------------------------------------------
// 7. Intersection Observer 스크롤 등장 애니메이션 (threshold: 0.2)
// ---------------------------------------------------
const setupScrollObserver = () => {
  const observerOptions = {
    root: null,
    threshold: OBSERVER_THRESHOLD,
  };

  const observerCallback = (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('show-element');
        observer.unobserve(entry.target);
      }
    });
  };

  const sectionObserver = new IntersectionObserver(observerCallback, observerOptions);
  const targetSections = document.querySelectorAll('.animate-target');
  targetSections.forEach((section) => sectionObserver.observe(section));
};

// ---------------------------------------------------
// 8. 이벤트 핸들러 등록 (click, scroll, input, submit)
//    - 이벤트는 직접 DOM을 바꾸지 않고, 상태 변경 함수(set*State)만 호출!
// ---------------------------------------------------
const bindEvents = () => {
  // (1) 다크 모드 토글 (click → setThemeState → renderTheme)
  themeToggleBtn.addEventListener('click', () => {
    const nextTheme = state.theme === 'dark' ? 'light' : 'dark';
    setThemeState(nextTheme);
  });

  // (2) 모바일 햄버거 메뉴 토글 (click → setUiState → renderUi)
  hamburgerBtn.addEventListener('click', () => {
    setUiState({ isMenuOpen: !state.ui.isMenuOpen });
  });

  // 네비게이션 링크 클릭 시 모바일 메뉴 닫기 (forEach 활용)
  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (state.ui.isMenuOpen) {
        setUiState({ isMenuOpen: false });
      }
    });
  });

  // (3) 스크롤 이벤트 (scroll → setUiState → renderUi)
  window.addEventListener('scroll', () => {
    const currentScrollY = window.scrollY;
    const isHeaderScrolled = currentScrollY > SCROLL_HEADER_THRESHOLD;
    const isScrollTopVisible = currentScrollY > SCROLL_TOP_BTN_THRESHOLD;

    // 상태가 실제로 바뀐 경우에만 업데이트하여 불필요한 렌더링 방지
    if (
      isHeaderScrolled !== state.ui.isHeaderScrolled ||
      isScrollTopVisible !== state.ui.isScrollTopVisible
    ) {
      setUiState({ isHeaderScrolled, isScrollTopVisible });
    }
  });

  // 맨 위로 가기 버튼 클릭
  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  });

  // (4) 프로젝트 언어 필터 버튼 클릭 (이벤트 위임 → setProjectsState → renderProjects)
  projectFiltersContainer.addEventListener('click', (event) => {
    const filterBtn = event.target.closest('.filter-btn');
    if (!filterBtn) return;

    const { language } = filterBtn.dataset;
    if (language && language !== state.projects.selectedLanguage) {
      setProjectsState({ selectedLanguage: language });
    }
  });

  // (5) 프로젝트 에러 시 "다시 시도" 버튼 클릭 (이벤트 위임)
  projectsContainer.addEventListener('click', (event) => {
    const retryBtn = event.target.closest('#retry-btn');
    if (retryBtn) {
      fetchProjects();
    }
  });

  // (6) Contact 폼 실시간 입력 검증 (input → setFormState → renderForm)
  const formFields = [
    { name: 'name', element: nameInput },
    { name: 'email', element: emailInput },
    { name: 'message', element: messageInput },
  ];

  formFields.forEach(({ name, element }) => {
    element.addEventListener('input', (event) => {
      const { value } = event.target;
      const errorMsg = validateField(name, value);

      setFormState({
        values: { [name]: value },
        errors: { [name]: errorMsg },
        isSubmitted: false,
      });
    });
  });

  // (7) Contact 폼 제출 검증 (submit → preventDefault → setFormState → renderForm)
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const values = {
      name: nameInput.value,
      email: emailInput.value,
      message: messageInput.value,
    };

    const errors = {
      name: validateField('name', values.name),
      email: validateField('email', values.email),
      message: validateField('message', values.message),
    };

    const hasError = Object.values(errors).some((msg) => msg !== '');

    if (hasError) {
      setFormState({ values, errors, isSubmitted: false });
      return;
    }

    // 모든 검증 통과 → 성공 상태 반영 및 폼 초기화
    contactForm.reset();
    setFormState({
      values: { name: '', email: '', message: '' },
      errors: { name: '', email: '', message: '' },
      isSubmitted: true,
    });

    if (successTimerId) clearTimeout(successTimerId);
    successTimerId = setTimeout(() => {
      setFormState({ isSubmitted: false });
    }, 4000);
  });
};

// ---------------------------------------------------
// 9. 앱 초기화
// ---------------------------------------------------
const init = () => {
  renderTheme();
  renderUi();
  renderForm();
  bindEvents();
  setupScrollObserver();
  fetchProjects();
};

init();
