# Vercel 환경 변수 설정 가이드

## 📋 설정해야 할 환경 변수

### 1. VITE_SUPABASE_URL

```
your-supabase-url-here
```

- **Environment**: Production, Preview, Development 모두 체크 ✅
- **설명**: Supabase 프로젝트 URL
- **찾는 방법**: Supabase Dashboard → Project Settings → API → Project URL

### 2. VITE_SUPABASE_ANON_KEY

```
your-supabase-anon-key-here
```

- **Environment**: Production, Preview, Development 모두 체크 ✅
- **설명**: Supabase Anonymous Key (공개 가능, RLS로 보호됨)
- **찾는 방법**: Supabase Dashboard → Project Settings → API → anon public

### 3. OPENAI_API_KEY

```
your-openai-api-key-here
```

- **Environment**: Production, Preview, Development 모두 체크 ✅
- **설명**: OpenAI API Key (서버 전용, VITE\_ 접두사 없음!)
- ⚠️ **중요**: `VITE_`를 붙이지 마세요! 서버에서만 사용됩니다.
- **찾는 방법**: https://platform.openai.com/api-keys

---

## 🔧 Vercel Dashboard에서 설정하는 방법

### 방법 1: 웹 인터페이스 (권장)

1. **Vercel 대시보드 접속**

   - https://vercel.com 로그인
   - 프로젝트 선택 (ionization)

2. **Settings → Environment Variables**

   - 상단 메뉴바에서 **Settings** 클릭
   - 왼쪽 사이드바에서 **Environment Variables** 클릭

3. **첫 번째 변수 추가**

   - **Name**: `VITE_SUPABASE_URL`
   - **Value**: `your-supabase-url-here`
   - **Environment**: Production ✅, Preview ✅, Development ✅ (3개 모두 체크)
   - **Save** 클릭

4. **두 번째 변수 추가**

   - **Name**: `VITE_SUPABASE_ANON_KEY`
   - **Value**: `your-supabase-anon-key-here`
   - **Environment**: Production ✅, Preview ✅, Development ✅
   - **Save** 클릭

5. **세 번째 변수 추가**

   - **Name**: `OPENAI_API_KEY` (⚠️ VITE\_ 없음!)
   - **Value**: `your-openai-api-key-here`
   - **Environment**: Production ✅, Preview ✅, Development ✅
   - **Save** 클릭

6. **재배포**
   - Deployments 탭으로 이동
   - 최신 배포 선택
   - 우측 상단 "..." 메뉴 → **Redeploy** 클릭
   - 또는 코드를 푸시하면 자동으로 재배포됩니다

---

## 📱 Supabase 설정 (Google 로그인용)

### 1. Supabase Dashboard 접속

- https://supabase.com/dashboard
- 프로젝트 선택

### 2. URL Configuration

- **Authentication** → **URL Configuration** 이동
- **Site URL**: `https://your-app.vercel.app` (배포된 URL로 변경)
- **Redirect URLs** 추가:
  ```
  https://your-app.vercel.app/**
  http://localhost:5173/**
  http://localhost:5174/**
  http://localhost:5175/**
  http://localhost:5176/**
  http://localhost:5177/**
  http://localhost:5178/**
  ```

### 3. Google Provider 활성화

- **Authentication** → **Providers** 이동
- **Google** 찾아서 활성화
- Google Cloud Console에서 OAuth Client 생성 필요:
  1. https://console.cloud.google.com
  2. APIs & Services → Credentials
  3. Create OAuth 2.0 Client ID
  4. Authorized redirect URIs에 추가:
     ```
     https://jqcaarewxdxtputsoqnf.supabase.co/auth/v1/callback
     ```
  5. Client ID와 Client Secret을 Supabase에 입력

---

## ✅ 확인 사항

환경 변수 설정 후 확인:

1. ✅ Vercel 환경 변수에 3개 모두 추가됨
2. ✅ `OPENAI_API_KEY`에 `VITE_` 접두사 없음
3. ✅ 모든 환경 (Production, Preview, Development)에 체크됨
4. ✅ Supabase Redirect URLs 설정됨
5. ✅ Google OAuth Client 생성 및 연결됨
6. ✅ 재배포 완료

---

## 🐛 트러블슈팅

### "Supabase 환경 변수가 설정되지 않았습니다"

→ Vercel 환경 변수에 `VITE_SUPABASE_URL`과 `VITE_SUPABASE_ANON_KEY` 추가

### "signInWithOAuth is not a function"

→ `VITE_` 접두사가 있는지 확인, 재배포 필요

### "This key might expose sensitive information"

→ `OPENAI_API_KEY`에서 `VITE_` 접두사 제거

### OpenAI API 호출 실패

→ Vercel 환경 변수에 `OPENAI_API_KEY` (VITE\_ 없이) 추가
→ `/api/openai.ts` 파일이 존재하는지 확인

---

## 📝 참고

- `.env` 파일은 로컬 개발용입니다
- Vercel 배포 시에는 Vercel 환경 변수를 사용합니다
- `.env` 파일은 절대 Git에 커밋하지 마세요 (이미 .gitignore에 포함됨)
