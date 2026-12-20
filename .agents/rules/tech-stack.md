---
trigger: always_on
---

# 기술 스택 및 연동 규칙 (Tech Stack & Integration Rules)

본 문서는 **Next.js (App Router) + Supabase + Tailwind CSS v4 + TypeScript** 기반 쇼핑몰 대시보드 프로젝트의 기술 스택 명세와 연동 시 지켜야 할 아키텍처 및 보안 규칙을 정의합니다.

---

## 1. 기술 스택 명세 (Tech Stack Overview)

| 분류 | 기술 / 라이브러리 | 버전 / 비고 |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) | `16.x` (React 19, Server Components 기본) |
| **Language** | TypeScript | `5.x` (Strict Mode 활성화) |
| **Backend & DB** | Supabase | PostgreSQL, Auth, Storage, Realtime |
| **SDK** | `@supabase/supabase-js`, `@supabase/ssr` | SSR 전용 패키지 사용 필수 |
| **Styling** | Tailwind CSS v4 | `@tailwindcss/postcss` 기반 최신 모듈 시스템 |
| **Architecture** | Clean Architecture | Domain / Application / Infrastructure / Presentation 계층 분리 |

---

## 2. Supabase 클라이언트 구조 및 분리 원칙

Next.js App Router에서는 실행 컨텍스트(서버 컴포넌트, 서버 액션, 미들웨어, 브라우저)에 따라 쿠키 처리 방식이 다릅니다.  
따라서 Supabase 클라이언트는 반드시 **`@supabase/ssr`**을 사용하여 목적에 맞게 인스턴스를 분리해야 합니다.

### 2.1 디렉토리 위치 (Infrastructure Layer)
모든 Supabase 설정 및 클라이언트 생성 코드는 `src/infrastructure/supabase/` 내에 위치시킵니다.

```text
src/infrastructure/supabase/
├── database.types.ts     # Supabase CLI로 자동 생성된 DB 타입
├── server.ts             # Server Components / Server Actions용 클라이언트 생성 함수
├── client.ts             # Client Components 브라우저 전용 클라이언트
├── middleware.ts         # 세션 갱신용 미들웨어 헬퍼
└── admin.ts              # Service Role Key 전용 관리자 클라이언트 (Server Only)
```

### 2.2 컨텍스트별 클라이언트 생성 규칙

#### (1) Server Component (Read-Only Cookie)
* Server Component는 HTTP 헤더/쿠키를 읽기만 할 수 있고 수정할 수 없습니다.

```typescript
// src/infrastructure/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { Database } from './database.types';

export async function createClient() {
  const cookieStore = await cookies(); // Next.js 15+ 에서는 비동기(await) 필수

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component 렌더링 중에는 쿠키 수정 불가하므로 무시
          }
        },
      },
    }
  );
}
```

#### (2) Client Component (Browser Client)
* 싱글톤 브라우저 클라이언트를 생성하여 클라이언트 컴포넌트 내에서 호출합니다.

```typescript
// src/infrastructure/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';
import { Database } from './database.types';

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

#### (3) Service Role Admin Client (Server Only)
* RLS를 우회해야 하는 배치/관리자 작업 전용 클라이언트는 반드시 `server-only`를 임포트하여 클라이언트 번들 유출을 원천 차단합니다.

```typescript
// src/infrastructure/supabase/admin.ts
import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { Database } from './database.types';

export const supabaseAdmin = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // 절대 NEXT_PUBLIC_ 접두사 금지!
  { auth: { autoRefreshToken: false, persistSession: false } }
);
```

### 2.3 마이그레이션 (Migrations)
- supabase/mgrations 폴더에 위치
- 마이그레이션을 수정하거나 삭제하거나 새로 생성할 때는 항상 사용자의 허가 받기.

---

## 3. 인증(Auth) 및 세션 관리 규칙

### 3.1 세션 검증은 항상 `auth.getUser()` 사용
> [!IMPORTANT]
> `supabase.auth.getSession()`은 로컬 쿠키에 저장된 JWT를 파싱만 하므로 위조될 위험이 있습니다.  
> 서버 컴포넌트, 서버 액션, API 라우트에서 인증 상태를 검증할 때는 **반드시 Supabase Auth 서버와 직접 통신하여 토큰을 검증하는 `supabase.auth.getUser()`**를 호출해야 합니다.

### 3.2 미들웨어(`middleware.ts`) 세션 자동 갱신
* 만료된 인증 토큰을 자동으로 갱신하고 Server Component에 전달하기 위해 루트 `middleware.ts`에서 Supabase 세션 갱신 로직을 필수 실행합니다.

---

## 4. 데이터베이스 및 타입(TypeScript) 규칙

### 4.1 자동 생성 DB 타입 준수
* 수동으로 DB 스키마 인터페이스를 만들지 않고, Supabase CLI를 통해 `database.types.ts`를 자동 생성하여 사용합니다.
  ```bash
  npx supabase gen types typescript --project-id <your-project-id> > src/infrastructure/supabase/database.types.ts
  ```
* Supabase 클라이언트를 초기화할 때 제네릭으로 `<Database>`를 지정하여 쿼리 단계에서 타입 안전성을 확보합니다.

### 4.2 도메인 엔티티(Entity) 매핑 (Clean Architecture)
* **원칙**: Supabase 테이블의 Row 구조(DTO)를 그대로 Presentation이나 Domain 계층에 노출시키지 않습니다.
* **규칙**: `src/infrastructure/repositories/`에서 Supabase 쿼리 결과를 `src/domain/entities/`의 순수 도메인 객체로 변환(Mapper)하여 반환합니다.

```typescript
// src/infrastructure/repositories/SupabaseProductRepository.ts
import { IProductRepository } from '@/domain/repositories/IProductRepository';
import { Product } from '@/domain/entities/Product';
import { createClient } from '@/infrastructure/supabase/server';

export class SupabaseProductRepository implements IProductRepository {
  async getById(id: string): Promise<Product | null> {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) return null;

    // Supabase Row DTO -> Domain Entity 변환
    return {
      id: data.id,
      name: data.name,
      price: data.price,
      stock: data.stock_quantity,
      createdAt: new Date(data.created_at),
    };
  }
}
```

---

## 5. 보안 및 데이터 보호 규칙

### 5.1 RLS (Row Level Security) 필수 활성화
* Supabase의 모든 공용 테이블은 **RLS가 반드시 활성화(`ENABLE ROW LEVEL SECURITY`)**되어 있어야 합니다.
* 적절한 RLS 정책(Policy) 없이 테이블에 Anon Key로 접근할 수 있게 방치해서는 안 됩니다.

### 5.2 환경 변수 네이밍 및 노출 제어
* **클라이언트 공개 가능**:
  - `NEXT_PUBLIC_SUPABASE_URL`: Supabase 프로젝트 엔드포인트 URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: 브라우저 및 RLS 적용 통신용 익명 키
* **서버 전용 비밀 키 (절대 노출 금지)**:
  - `SUPABASE_SERVICE_ROLE_KEY`: RLS 우회 권한을 갖는 최고 관리자 키. 절대 `NEXT_PUBLIC_` 접두사를 붙이지 않으며 브라우저 컴포넌트에서 import 금지.

```env
# .env.example
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-do-not-expose
```

---

## 6. 스타일링 및 UI 규칙 (Tailwind CSS v4)

* **Tailwind v4 설정**: `@theme` 블록을 활용하여 브랜드 컬러 및 다크 모드 토큰을 중앙 관리합니다.
* **모던 UI 규칙**:
  - 하드코딩된 임의의 hex 컬러 대신 semantic 클래스명(`bg-background`, `text-foreground`, `border-border` 등)을 사용합니다.
  - 대시보드 특성에 맞는 데이터 테이블, 차트, 카드 뷰에 일관된 레이아웃 간격(spacing)과 라운딩(radius)을 적용합니다.

---

## 요약 체크리스트 (Supabase & Stack Checklist)

- [ ] Supabase 클라이언트 코드가 `src/infrastructure/supabase/`에 위치하는가?
- [ ] Server Component에서는 `server.ts`, 브라우저에서는 `client.ts`의 클라이언트를 사용하는가?
- [ ] `cookies()` 호출 시 Next.js 15+ 규격에 맞게 `await`를 처리했는가?
- [ ] 인증 세션 검증 시 보안이 취약한 `getSession()` 대신 `getUser()`를 사용했는가?
- [ ] Supabase 쿼리 결과를 Domain Entity로 매핑하여 반환하고 있는가?
- [ ] `SUPABASE_SERVICE_ROLE_KEY`가 클라이언트 컴포넌트에 노출되지 않도록 `server-only`로 보호했는가?
- [ ] 데이터베이스의 모든 테이블에 RLS가 활성화되어 있는가?
