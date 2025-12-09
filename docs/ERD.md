# ERD (Entity Relationship Diagram)

아래는 프로젝트의 핵심 엔티티(테이블)와 관계를 나타낸 Mermaid ER 다이어그램입니다.

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
        text email
    }

    PROFILES {
        uuid user_id PK
        text email
        text username
        boolean require_2fa
    }

    NOTES {
        text id PK
        uuid user_id FK
        text element_symbol
        text title
        text content
        timestamptz created_at
        timestamptz updated_at
    }

    SCORES {
        text id PK
        uuid user_id FK
        text username
        integer score
        numeric wpm
        numeric accuracy
        integer duration_ms
        text game_version
        jsonb metadata
        timestamptz created_at
    }

    AUTH_USERS ||--o{ PROFILES : "has"
    AUTH_USERS ||--o{ NOTES : "owns"
    AUTH_USERS ||--o{ SCORES : "submits"
    PROFILES ||--o{ NOTES : "may be referenced by"

```

설명:

- `AUTH_USERS`는 Supabase의 내장 인증 사용자 테이블(`auth.users`)을 의미합니다(다이어그램 상 참조만).
- `PROFILES`는 선택적 테이블로, 사용자 추가 메타데이터(아이디, 표시명 등)를 저장합니다. `username`으로 이메일을 조회하는 로직이 앱에서 사용됩니다.
- `NOTES`는 기존 노트 테이블(앱에 이미 존재)입니다.
- `SCORES`는 이번에 추가한 글로벌 리더보드용 테이블입니다.

사용 방법:

- VS Code에서 Mermaid 확장(또는 GitHub의 Markdown 렌더러)을 사용하면 `docs/ERD.md` 내 Mermaid 블록을 시각적으로 확인할 수 있습니다.
- 추가로 PNG/SVG 이미지가 필요하면 Mermaid CLI나 온라인 렌더러로 변환해 드리겠습니다.
