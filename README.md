# 🚗 부품쟁이 타자연습 (CAR PARTS TYPING)

3D 자동차 모형에서 빛나는 부품의 이름을 치는 타자연습 사이트입니다. 빌드 과정 없이 정적 파일만으로 동작합니다.

- **랭킹 도전**: 무작위 20문제, 점수(타수 × 정확도)를 Supabase 전체 랭킹에 저장 (닉네임별 최고 기록, 서버 연결 실패 시 이 브라우저에 저장)
- **학습 모드**: 선택한 분류의 부품을 전부 순서대로
- **블라인드 모드**: 이름을 숨기고 빛나는 부품과 설명만 보고 맞히기 (`Tab` 힌트)
- **문장 연습**: 부품 이름 대신 부품 설명 문장을 타이핑 (랭킹 도전 10문제, 블라인드 모드 불가)
- 한글/English, 분류별(엔진·흡배기·연료·냉각·전기·구동계·제동·현가·조향) 선택
- 대기 화면에서 차를 돌려 보고 부품에 마우스를 올리면 이름 표시

## 실행

ES 모듈을 쓰므로 파일을 직접 열지 말고 로컬 서버로 실행하세요.

```bash
python3 -m http.server 8000   # http://localhost:8000
```

## 배포 (Vercel)

```bash
npx vercel --prod
```

## 구조

- `parts.js` — 부품 데이터 `{ id, ko, en, cat, desc }`
- `model.js` — Three.js로 만든 차 모형. `add("<id>", geometry, 위치)`로 부품 메시를 등록
- `app.js` — 타자 게임 로직, 랭킹, 효과음
- `vendor/` — three.js r170
- `fonts/` — 나눔스퀘어라운드 (L·R·B·EB)

부품을 추가하려면 `parts.js`에 항목을 넣고, 같은 `id`로 `model.js`에 메시를 추가하면 됩니다.

## 전체 랭킹 (Supabase)

`app.js`의 `SB_URL`·`SB_HEADERS`에 Supabase 프로젝트 주소와 publishable(anon) 키가 들어 있습니다.
DB에는 `public.scores` 테이블(board, name, score, cpm, acc, created_at)이 있고,
RLS 정책으로 누구나 **읽기·추가만** 할 수 있습니다(수정·삭제 불가). 기록 삭제는 Supabase 대시보드의 Table Editor에서 하세요.
