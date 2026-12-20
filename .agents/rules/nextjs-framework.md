# Next.js 프레임워크 개발 규칙 (Next.js Framework Rules)

본 문서는 **Next.js (App Router, React 19+)** 환경에서 유지보수성, 가독성, 성능을 극대화하기 위해 준수해야 하는 프레임워크 코딩 규칙을 정의합니다. 본 프로젝트의 클린 아키텍처 규칙(`architecture.md`)과 함께 적용됩니다.

---

## 1. 핵심 철학 (Core Principles)

1. **Server-First Mindset**: 서버 컴포넌트(RSC)를 기본으로 생각하고, 브라우저 인터랙션이 필요한 최소한의 영역에만 클라이언트 컴포넌트를 사용합니다.
2. **단일 책임과 간결성 (Single Responsibility & Clarity)**: 하나의 파일/컴포넌트는 한 가지 역할에 집중하며, 누구나 의도를 쉽게 파악할 수 있는 선언적 코드를 작성합니다.
3. **적극적인 분할 및 모듈화 (Modular Decomposition)**: 파일이 비대해지기 전에 로직, UI, 타입, 상수를 분리하여 응집도를 높이고 복잡도를 낮춥니다.

---

## 2. 컴포넌트 렌더링 규칙

### 2.1 Server Component 우선 (Default to Server Components)
* **원칙**: 모든 컴포넌트는 기본적으로 **Server Component**로 작성합니다.
* **클라이언트 컴포넌트 선언 기준**: 다음의 경우에만 파일 최상단에 `'use client'`를 명시합니다.
  - `useState`, `useEffect`, `useReducer`, `useRef` 등 React 훅 사용 시
  - `onClick`, `onChange`, `onSubmit` 등 브라우저 이벤트 리스너 등록 시
  - `window`, `localStorage`, `document` 등 브라우저 전용 API 접근 시
  - 커스텀 클라이언트 훅(`useRouter`, `usePathname`, `useSearchParams` 등) 사용 시

### 2.2 Client Component는 트리의 최하단(Leaf)으로 격리
* 페이지 전체나 상위 레이아웃에 `'use client'`를 붙이지 마십시오.
* 상호작용이 필요한 최소 단위(버튼, 입력 필드, 토글 모달 등)만 별도 컴포넌트로 분리하여 `'use client'`를 선언합니다.

```tsx
// ❌ Don't: 페이지 전체를 클라이언트 컴포넌트로 만들어 서버 렌더링 이점 상실
'use client';

export default function ProductDetailPage({ product }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <button onClick={() => setIsOpen(true)}>구매 문의</button>
      {isOpen && <InquiryModal onClose={() => setIsOpen(false)} />}
    </div>
  );
}

// ✅ Do: 인터랙션이 필요한 모달/버튼만 클라이언트 컴포넌트로 분리
// ProductDetailPage.tsx (Server Component)
import { InquiryButton } from '@/presentation/features/products/InquiryButton'; // 'use client'

export default function ProductDetailPage({ product }) {
  return (
    <div>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <InquiryButton productId={product.id} />
    </div>
  );
}
```

### 2.3 Composition(합성) 패턴을 통한 Server Component 주입
* Client Component 내부에서 Server Component를 렌더링해야 할 경우, 직접 import하지 않고 `children` 또는 `props(Slot)`로 전달합니다.

```tsx
// ✅ Do: Server Component를 Client Component의 children으로 전달
// ClientWrapper.tsx ('use client')
export function ClientWrapper({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState('light');
  return <div className={theme}>{children}</div>;
}

// Page.tsx (Server Component)
export default function Page() {
  return (
    <ClientWrapper>
      <ServerRenderedContent /> {/* 서버 컴포넌트 유지 */}
    </ClientWrapper>
  );
}
```

---

## 3. 코드 작성 및 가독성 규칙

### 3.1 간결하고 선언적인 코드 (Declarative & Clean)
* **Early Return (조기 반환)**: 조건문 중첩을 피하고 예외/로딩/에러 조건을 파일 상단에서 먼저 반환합니다.
* **명시적인 Props 및 인터페이스 정의**: 모든 컴포넌트의 Props는 명확한 TypeScript 인터페이스 또는 타입으로 선언합니다.
* **불필요한 `useEffect` 제거**: 상태 변경에 따른 계산은 렌더링 시점에 직접 파생(Derived State)하거나 순수 함수로 처리합니다.

```tsx
// ❌ Don't: 깊은 중첩 및 파생 상태를 위한 useEffect 남용
function UserProfile({ user, isLoading, error }: UserProfileProps) {
  const [fullName, setFullName] = useState('');

  useEffect(() => {
    if (user) {
      setFullName(`${user.firstName} ${user.lastName}`);
    }
  }, [user]);

  if (!isLoading) {
    if (!error) {
      if (user) {
        return <div>{fullName}</div>;
      }
    }
  }
  return <Spinner />;
}

// ✅ Do: Early Return과 파생 변수 활용
function UserProfile({ user, isLoading, error }: UserProfileProps) {
  if (isLoading) return <Spinner />;
  if (error || !user) return <ErrorMessage message="사용자 정보를 불러올 수 없습니다." />;

  const fullName = `${user.firstName} ${user.lastName}`;

  return <div>{fullName}</div>;
}
```

---

## 4. 파일 크기 제한 및 분할 규칙

### 4.1 분할 임계치 기준 (File Size Threshold)
* **라인 수 기준**: 단일 파일이 **150~200 라인**을 초과하면 분할을 검토합니다.
* **복잡도 기준**: 한 컴포넌트 내에 다음 중 2개 이상이 혼재되어 있다면 즉시 분리합니다.
  1. 비즈니스 상태 계산 및 이벤트 핸들링 로직
  2. 50라인 이상의 반복되거나 독립적인 하위 JSX 마크업
  3. 로컬 폼 상태 및 검증 로직
  4. 다수의 인라인 스타일/복잡한 조건부 클래스 조합

### 4.2 파일 분할 4단계 전략
1. **로직 분리 (`use[Feature].ts`)**: 복잡한 상태/핸들러는 커스텀 훅으로 추출하여 뷰와 로직을 분리합니다.
2. **하위 UI 분리 (`[SubComponent].tsx`)**: 특정 카드, 행(Row), 모달, 툴바 등 독립 가능한 UI 블록을 별도 파일로 분리합니다.
3. **타입 분리 (`types.ts`)**: 컴포넌트 내부에서만 쓰이지 않는 데이터 구조 및 공통 인터페이스는 타입 전용 파일로 이동합니다.
4. **상수 분리 (`constants.ts`)**: 설정값, 정적 메뉴 목록, 검증 정규식, 옵션 목록 등은 상수로 분리합니다.

```text
# 권장 기능 디렉토리 구조 (예: 주문 내역 목록)
features/orders/
├── OrderList.tsx           # 메인 뷰 컴포넌트 (100줄 이내 유지)
├── OrderListItem.tsx       # 하위 컴포넌트
├── OrderListSkeleton.tsx   # 로딩 스켈레톤
├── useOrderFilter.ts       # 필터링/정렬 로직 커스텀 훅
├── orders.types.ts         # 로컬 전용 UI 타입
└── orders.constants.ts     # 주문 상태 뱃지 매핑 등 상수
```

---

## 5. 최신 Next.js (15/16+) & React 19 권장 규칙

### 5.1 비동기 Request API 필수 `await` 처리
> [!IMPORTANT]
> 최신 Next.js에서는 `params`, `searchParams`, `cookies()`, `headers()`가 **비동기(Promise)**로 변경되었습니다. 반드시 `await`를 사용해야 합니다.

```tsx
// ✅ Do: Next.js 15+ 규격에 맞게 await 처리
interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function Page({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = await searchParams;
  // ...
}
```

### 5.2 Server Actions 및 React 19 폼 처리
* 데이터 변이(Mutation)는 가급적 Server Actions(`'use server'`)를 활용합니다.
* React 19 표준 훅인 `useActionState`, `useFormStatus`, `useOptimistic`을 사용하여 폼 상태와 낙관적 업데이트를 간결하게 처리합니다.
* Server Action 내부에서는 클라이언트 입력을 신뢰하지 말고 반드시 검증(Zod 등)을 수행합니다.

### 5.3 스트리밍(Streaming)과 선언적 에러 처리
* 느린 네트워크 또는 긴 데이터 페칭으로 인한 화면 깜빡임을 방지하기 위해 `loading.tsx` 및 React `<Suspense>`를 적극 활용합니다.
* 에러 처리는 try-catch로 UI를 도배하지 않고 `error.tsx` (반드시 `'use client'` 선언 필요)를 두어 격리합니다.

```text
app/orders/
├── page.tsx          # 메인 페이지 (Server Component)
├── loading.tsx       # Suspense 자동 래핑 스켈레톤
└── error.tsx         # 주문 페이지 전용 에러 바운더리 ('use client')
```

### 5.4 빌트인 최적화 컴포넌트 준수
* **이미지**: HTML `<img>` 태그 대신 반드시 `next/image` (`<Image />`)를 사용하여 레이아웃 시프트(CLS)를 방지하고 자동 WebP 변환/지연 로딩을 적용합니다.
* **내비게이션**: 일반 `<a>` 태그 대신 `next/link` (`<Link />`)를 사용하여 클라이언트 프리페칭(Prefetching)을 활성화합니다.
* **폰트**: `next/font`를 통해 빌드 타임 로컬 호스팅 및 깜빡임 없는(FOUT 방지) 폰트 로딩을 유지합니다.

### 5.5 시크릿 및 민감 정보 보호
* 서버 전용 로직/키가 클라이언트 번들에 포함되지 않도록 `import 'server-only'`를 적극 활용합니다.
* 브라우저에 노출되어도 무방한 공개 키/URL에만 `NEXT_PUBLIC_` 접두사를 부여합니다.

---

## 6. 클린 아키텍처와의 연계 준수 사항

1. **`app/` 디렉토리는 Controller 역할에 한정**:
   - `page.tsx`는 요청 파라미터를 읽어 Application Layer의 UseCase를 실행하고, 그 결과를 Presentation Layer 컴포넌트에 주입하는 역할만 수행합니다.
   - `page.tsx` 내에 직접적인 외부 API Fetch 로직이나 비즈니스 연산 로직을 작성하지 마십시오.
2. **Presentation 컴포넌트의 독립성**:
   - `src/presentation/` 내부의 UI 컴포넌트는 재사용 가능해야 하며, 인프라스트럭처의 구체 구현체(예: Axios 인스턴스, DB 클라이언트)를 직접 참조하지 않습니다.

---

## 요약 체크리스트 (Quick Checklist)

- [ ] 새 컴포넌트 작성 시 Server Component로 작성 가능한지 먼저 확인했는가?
- [ ] `'use client'`가 필요한 컴포넌트를 최하단으로 격리했는가?
- [ ] 단일 파일이 150~200줄을 초과하여 분할이 필요한지 점검했는가?
- [ ] 조기 반환(Early Return)을 활용해 조건문 중첩을 제거했는가?
- [ ] `params`, `searchParams`, `cookies()` 접근 시 `await`를 적용했는가?
- [ ] `<img>` 대신 `<Image>`, `<a>` 대신 `<Link>`를 사용했는가?
- [ ] `page.tsx`에 비즈니스 로직 대신 UseCase 주입 구조를 유지했는가?
