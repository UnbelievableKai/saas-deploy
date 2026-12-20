# 프로젝트 아키텍처 (Clean Architecture)

본 프로젝트는 Next.js App Router 환경에 맞춘 프론트엔드 클린 아키텍처(Clean Architecture)를 지향합니다.
핵심 목표는 **비즈니스 로직을 UI 프레임워크와 외부 인프라(API, DB 등)로부터 완벽히 분리**하여 유지보수성과 테스트 용이성을 극대화하는 것입니다.

## 1. 폴더 구조

프로젝트는 라우팅을 담당하는 루트 `app/`과 핵심 로직을 담은 `src/` 내부의 4개 계층으로 분리하여 관리합니다.

```text
260815_shop_dashboard/
├── app/                      # Next.js App Router (프레임워크 계층, Controller 역할)
└── src/
    ├── domain/               # 도메인 계층 (Entities, Repositories Interfaces)
    ├── application/          # 애플리케이션 계층 (Use Cases)
    ├── infrastructure/       # 인프라스트럭처 계층 (API 구현체, 외부 연동)
    └── presentation/         # 프레젠테이션 계층 (React UI, Hooks, Store)
```

## 2. 계층별 역할 및 규칙

### 2.1 Domain Layer (`src/domain/`)
* **역할**: 애플리케이션의 핵심 비즈니스 규칙과 데이터 구조 정의.
* **구성**: 
  * `entities/`: 도메인 객체의 타입(TypeScript Interface/Type) 정의.
  * `repositories/`: 데이터 접근을 위한 인터페이스(IXXXRepository) 정의.
* **의존성 규칙**: **어떤 외부 계층(React, Next.js, Axios 등)에도 의존해서는 안 됩니다.** 오직 순수 TypeScript로만 작성됩니다.

### 2.2 Application Layer (`src/application/`)
* **역할**: 애플리케이션의 유스케이스(비즈니스 흐름) 구현.
* **구성**:
  * `usecases/`: 특정 기능 단위의 로직 클래스 또는 함수.
* **의존성 규칙**: Domain 계층에만 의존해야 합니다. 외부 API나 DB의 실제 구현체를 알지 못하며, Domain의 Repository 인터페이스에만 의존해야 합니다(의존성 역전 원칙 - DIP).

### 2.3 Infrastructure Layer (`src/infrastructure/`)
* **역할**: 외부 시스템(서버 API, 브라우저 로컬 스토리지, 서드파티 라이브러리)과의 통신 담당.
* **구성**:
  * `http/`: Axios, Fetch 등의 HTTP 클라이언트 설정 및 인터셉터.
  * `repositories/`: Domain 계층에 정의된 Repository 인터페이스를 **실제로 구현**하는 모듈. 외부 API 통신 결과를 Domain Entity 형태로 변환(Mapping)하여 반환합니다.
* **의존성 규칙**: Domain 및 Application 계층을 참조하여 구현체를 완성합니다.

### 2.4 Presentation Layer (`src/presentation/`)
* **역할**: 사용자에게 UI를 제공하고 상호작용 및 뷰 상태를 관리하는 계층.
* **구성**:
  * `components/`: 재사용 가능한 순수 React 컴포넌트.
  * `features/`: 도메인 기능별로 묶인 복합 컴포넌트 뷰 (ex: ProductCard, OrderList).
  * `hooks/`: UseCase를 호출하고 UI 상태를 관리하는 커스텀 훅.
  * `store/`: 클라이언트 전역 상태 관리 로직 (Zustand 등).
* **의존성 규칙**: Application(UseCase)과 Domain(Entity) 계층에 의존할 수 있습니다. Infrastructure의 실제 구현체를 직접 임포트해서는 안 됩니다.

### 2.5 Framework Layer (`app/`)
* **역할**: Next.js의 라우팅 시스템이자 의존성 주입(Dependency Injection) 컨테이너 역할.
* **규칙**:
  * `page.tsx`는 요청을 받아 처리하고 컴포넌트를 연결하는 Controller 역할을 수행합니다.
  * Infrastructure 구현체를 생성하고 Application UseCase에 주입하여, 최종 결과를 Presentation 컴포넌트에 넘겨줍니다.
  * 복잡한 데이터 변환 로직이나 API 호출 코드를 `page.tsx`나 컴포넌트 내부에 직접 작성하는 것을 엄격히 금지합니다.

## 3. 데이터 흐름 (Data Flow) 규칙

1. **User Action**: 사용자가 UI(`presentation/components`)에서 이벤트를 발생시킵니다.
2. **Hook/Controller**: `presentation/hooks` 또는 `app/page.tsx`가 이벤트를 받아 `application/usecases`를 호출합니다.
3. **Use Case**: UseCase는 주입받은 `domain/repositories` 인터페이스를 통해 데이터를 요청합니다.
4. **Infrastructure**: `infrastructure/repositories` 구현체가 외부 통신을 수행하고, DTO(응답 데이터)를 `domain/entities`로 매핑하여 반환합니다.
5. **Update UI**: 반환된 도메인 모델을 바탕으로 상태가 업데이트되고 컴포넌트가 다시 렌더링됩니다.

> **최상위 원칙 (The Dependency Rule)**: 소스 코드 의존성은 반드시 안쪽(고수준 정책, Domain)을 향해야 합니다. (Presentation / Infrastructure → Application → Domain)
