---
description: TDD로 기능 구현하는 가이드와 프롬프트 명세
---

# TDD (테스트 주도 개발) 실천 가이드 및 프롬프트 명세 (tdd.md)

본 문서는 본 프로젝트(**Next.js App Router + Clean Architecture + Supabase**)에서 TDD를 체계적으로 실천하기 위한 핵심 원칙, 단계별 실행 지침, 3단계 테스트 피라미드 구성, 그리고 **AI 에이전트에게 TDD 구현을 지시할 때 사용하는 표준 프롬프트**를 정의합니다.

---

## 1. TDD 핵심 원칙 및 3단계 사이클 (Red-Green-Refactor)

모든 기능 구현은 반드시 아래의 **Red ➔ Green ➔ Refactor** 사이클을 엄격하게 순차 실행해야 합니다.

```mermaid
flowchart LR
    A["🔴 1. RED<br/>실패하는 테스트 작성"] --> B["🟢 2. GREEN<br/>최소 코드로 테스트 통과"]
    B --> C["🔵 3. REFACTOR<br/>설계 개선 및 중복 제거"]
    C --> D{"모든 테스트 재실행<br/>(100% 통과 확인)"}
    D -- 통과 --> E["🎉 완료 (커버리지 80%+ 검증)"]
    D -- 실패 --> F["🔍 실패 원인 심층 분석 및 수정"]
    F --> D
```

### Phase 1: 🔴 Red (실패하는 테스트 작성)
* 구현 코드를 작성하기 전에 기능 명세를 바탕으로 **반드시 실패하는 테스트 코드를 먼저 작성**합니다.
* 테스트를 실행하여 기대한 사유(구현 미비, 예외 미발생 등)로 정확히 실패하는지 확인합니다.
* *규칙*: 구현 코드가 없는 상태이므로 컴파일 에러 또는 assertion 실패가 정상입니다.

### Phase 2: 🟢 Green (테스트를 통과시키는 최소 코드 작성)
* 작성된 테스트를 통과시킬 수 있는 **가장 단순하고 직접적인 최소한의 코드**를 작성합니다.
* 과도한 엔지니어링이나 추가 기능 구현을 금지하고, 오직 테스트 통과만을 목표로 합니다.
* 테스트를 재실행하여 성공(Pass)함을 확인합니다.

### Phase 3: 🔵 Refactor (리팩토링 및 품질 개선)
* 테스트가 초록색(Pass)인 상태를 유지하면서 코드를 정돈합니다.
  - 클린 아키텍처 규칙 준수 (계층 분리, 의존성 역전)
  - 중복 코드 제거, 명확한 변수/함수명 네이밍, 조기 반환(Early Return) 적용
* **필수 검증**: 리팩토링 후 모든 테스트를 다시 실행하여 기존 동작이 깨지지 않았는지(No Regression) 확인합니다.

---

## 2. 3계층 테스트 피라미드 요구사항

본 프로젝트는 단위(Unit), 통합(Integration), E2E(End-to-End) 테스트를 모두 구축해야 합니다.

| 구분 | 대상 영역 | 도구 (권장) | 검증 목표 |
| :--- | :--- | :--- | :--- |
| **Unit Test** (단위) | • Domain Entities (`src/domain/entities`)<br>• UseCases 비즈니스 계산<br>• 순수 UI 컴포넌트 & 유틸리티 | Vitest, React Testing Library | 도메인 로직, 엣지 케이스, 단일 컴포넌트 렌더링 검증 |
| **Integration Test** (통합) | • Application UseCase + Mock Repository<br>• Server Actions 및 데이터 변이 플로우<br>• 커스텀 훅 + 복합 UI 연동 | Vitest, MSW, Testing Library | 계층 간 데이터 흐름, 비동기 호출 및 상태 변경 검증 |
| **E2E Test** (종단간) | • 실제 브라우저 환경 사용자 시나리오<br>• 9개 대시보드 화면 주요 워크플로우 | Playwright | 상품 등록 ➔ 목록 확인, 주문 상태 변경, 설정 저장 등 실제 사용자 경험 보장 |

---

## 3. 커버리지 80% 이상 유지 규칙 (Coverage >= 80%)

* 코드베이스 전반의 테스트 커버리지는 항상 **80% 이상**을 유지해야 합니다.
* 대상 메트릭: **Statements(구문), Branches(분기), Functions(함수), Lines(라인)** 모두 80% 이상 충족.
* 예외적으로 외부 프레임워크 설정 파일(`next.config.ts`, `postcss.config.mjs`) 등은 제외 가능.

```typescript
// vitest.config.ts (커버리지 설정 예시)
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80,
      },
      exclude: ['node_modules/**', '.next/**', 'dist/**', '**/*.d.ts'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

---

## 4. 실패한 테스트 분석 및 자가 수정 프로토콜 (Self-Correction Protocol)

테스트 실행 중 실패(Failed)가 발생했을 때는 임의로 넘어가거나 테스트를 주석 처리하지 않고, 다음 4단계 프로토콜을 반드시 수행합니다.

1. **실패 원인 범주 분류**:
   - `Assertion Error`: 기대 결과값과 실제 반환값의 불일치
   - `Async/Timing Issue`: Promise 미처리, 타이머 또는 렌더링 완료 대기 누락
   - `Mocking Error`: Repository나 외부 API(Supabase) Mock 미정의 또는 파라미터 불일치
   - `Environment Error`: 환경 변수(`NEXT_PUBLIC_*`) 또는 DOM 엘리먼트 부재
2. **원인 분석 리포트 작성**:
   - 어떤 테스트 파일의 어떤 케이스가 실패했는지 명시
   - 실패를 유발한 코드 라인과 에러 스택 트레이스 명시
   - "테스트 명세가 잘못되었는가?" vs "구현 코드에 버그가 있는가?" 명확히 판별
3. **코드 수정 및 재실행**:
   - 버그를 수정한 후 해당 테스트 케이스 단독 실행 및 전체 테스트 스위트 일괄 재실행
4. **회귀 검증(Regression Check)**:
   - 수정 사항이 다른 기존 테스트를 깨뜨리지 않았는지 전체 확인.

---

## 5. AI 에이전트 실행용 TDD 표준 마스터 프롬프트

> 💡 **사용 방법**: 아래 프롬프트 블록을 복사하여 새로운 기능 개발, 버그 수정, 컴포넌트 제작 시 AI 에이전트에게 전달하면 TDD 규칙에 따라 엄격하게 구현을 진행합니다.

```markdown
### 🎯 [TDD Implementation Directive]

당신은 엄격한 TDD(Test-Driven Development) 원칙을 준수하는 시니어 소프트웨어 엔지니어입니다.
요청된 기능을 구현할 때 다음 규칙을 철저히 지켜서 작업해 주세요.

#### 1. Red-Green-Refactor 사이클 준수
1. **Red Phase**:
   - 기능 구현 코드를 작성하기 전에, 실패하는 테스트(단위/통합 테스트)를 먼저 작성하세요.
   - 테스트를 실행하여 기대한 사유로 실패하는 것을 확인하고, 실패 로그를 명시하세요.
2. **Green Phase**:
   - 테스트를 통과시킬 수 있는 최소한의 코드를 작성하세요.
   - 테스트를 실행하여 모든 테스트가 통과(Green)함을 확인하세요.
3. **Refactor Phase**:
   - 테스트 통과를 보장한 상태에서 클린 아키텍처 원칙에 맞게 리팩토링하세요.
   - 가독성을 개선하고 중복을 제거하며, 리팩토링 후에도 테스트가 모두 통과하는지 재검증하세요.

#### 2. 테스트 피라미드 구성 (3종 테스트 작성)
- **Unit Test**: 도메인 엔티티의 비즈니스 유효성 검사 및 독립 컴포넌트 렌더링 테스트 작성.
- **Integration Test**: Application UseCase 흐름 및 UI-훅-데이터 연동 통합 테스트 작성.
- **E2E Test**: Playwright 등을 활용하여 실제 사용자 흐름(Happy Path 및 주요 에러 Path)을 검증하는 E2E 테스트 작성.

#### 3. 실패 테스트 분석 및 복구 프로토콜
- 구현 중 통과하지 못한 테스트가 발생하면:
  1) 실패한 테스트명 및 에러 메시지 제시
  2) 원인에 대한 심층 분석 (구현 누락, 비동기 처리 오류, 모킹 오류 등)
  3) 수정 코드 제시 후 재실행 결과 보고
- 모든 테스트가 100% 통과할 때까지 작업을 완료로 처리하지 마세요.

#### 4. 테스트 커버리지 80% 이상 유지
- Statements, Branches, Functions, Lines 커버리지가 모두 80% 이상을 만족하는지 커버리지 리포트를 확인하고 보고하세요.
```

---

## 6. 체크리스트 (TDD Execution Checklist)

- [ ] 구현 코드 작성 전 실패하는 테스트(Red)를 먼저 작성하고 실행했는가?
- [ ] 테스트를 통과시키는 최소한의 구현(Green)을 완료했는가?
- [ ] 테스트 통과를 유지하며 코드 리팩토링(Refactor)을 수행했는가?
- [ ] 리팩토링 후 모든 테스트를 재실행하여 100% Pass를 확인했는가?
- [ ] 단위 테스트, 통합 테스트, E2E 테스트가 골고루 작성되었는가?
- [ ] 실패한 테스트가 발생했을 때 상세 원인 분석 후 수정했는가?
- [ ] 전체 코드 커버리지가 80% 이상 충족되었는가?
