import React, { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { supabase, SUPABASE_CONFIGURED } from "../utils/supabase";

interface Props {
  onBack: () => void;
}

export function LoginPage({ onBack }: Props) {
  const [idOrEmail, setIdOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const resolveEmailIfUsername = async (value: string) => {
    if (value.includes("@")) return value;
    if (!SUPABASE_CONFIGURED) return null;
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("email")
        .eq("username", value)
        .limit(1)
        .single();
      if (error) return null;
      return data?.email ?? null;
    } catch (e) {
      console.warn("resolveEmailIfUsername failed", e);
      return null;
    }
  };

  const handleLogin = async () => {
    if (!idOrEmail || !password) {
      alert("아이디(또는 이메일)와 비밀번호를 입력하세요.");
      return;
    }
    setLoading(true);
    try {
      let email = idOrEmail;
      if (!idOrEmail.includes("@")) {
        const resolved = await resolveEmailIfUsername(idOrEmail);
        if (!resolved) {
          setLoading(false);
          alert(
            "해당 아이디의 이메일을 찾을 수 없습니다. 이메일로 로그인해 주세요."
          );
          return;
        }
        email = resolved;
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      const user = data?.user ?? null;
      const require2fa = (user?.user_metadata?.require_2fa ??
        user?.user_metadata?.require2fa) as boolean | undefined;
      if (require2fa) {
        try {
          await supabase.auth.signInWithOtp({ email });
        } catch (e) {
          console.warn("failed to send 2FA magic link", e);
        }
        await supabase.auth.signOut();
        alert(
          "2차 인증이 설정된 계정입니다. 이메일로 전송된 링크를 통해 추가 확인을 완료해야 로그인이 완료됩니다."
        );
        onBack();
        return;
      }
      onBack();
    } catch (e: any) {
      alert("로그인 실패: " + (e.message || e));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (error) throw error;
    } catch (e: any) {
      alert("Google 로그인 실패: " + (e.message || e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen no-overflow-x"
      style={{ background: "var(--bg-gradient)" }}
    >
      <div className="app-container px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={onBack} className="p-3 hover:bg-white/10 rounded-lg">
            <ChevronLeft className="h-6 w-6 text-white" />
          </button>
          <h1 className="text-3xl font-extrabold text-white">로그인</h1>
        </div>
        <div className="card max-w-2xl mx-auto border border-white/10 p-8">
          <div className="space-y-6">
            <label className="block text-sm font-medium text-brand-navy">
              아이디 또는 이메일
            </label>
            <input
              value={idOrEmail}
              onChange={(e) => setIdOrEmail(e.target.value)}
              className="w-full p-3 border rounded-lg bg-white/90"
            />
            <label className="block text-sm font-medium text-brand-navy">
              비밀번호
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border rounded-lg bg-white/90"
            />
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mt-6">
              <button
                onClick={handleLogin}
                disabled={loading}
                className="btn btn-primary w-full sm:w-auto"
              >
                {loading ? "요청중..." : "로그인"}
              </button>
              <button
                onClick={onBack}
                className="btn btn-ghost w-full sm:w-auto"
              >
                취소
              </button>
              <button
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="btn btn-dark w-full sm:w-auto flex items-center justify-center gap-3"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M22.5 12.24c0-.66-.06-1.29-.17-1.9H12v3.6h5.9c-.25 1.36-1 2.52-2.12 3.3v2.74h3.43c2.01-1.85 3.19-4.58 3.19-7.74z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.88 0 5.3-.96 7.07-2.6l-3.43-2.74c-.95.64-2.17 1.02-3.64 1.02-2.8 0-5.17-1.89-6.02-4.44H2.3v2.78C4.07 20.92 7.78 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.98 14.28A7.003 7.003 0 015.6 12c0-.93.17-1.82.48-2.63V6.6H2.3A11 11 0 001 12c0 1.77.36 3.45 1 4.96l3-2.68z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.5c1.57 0 2.98.54 4.09 1.6l3.06-3.06C17.28 2.15 14.88 1 12 1 7.78 1 4.07 3.08 2.3 6.6l3.78 2.77C6.83 7.39 9.2 5.5 12 5.5z"
                    fill="#EA4335"
                  />
                </svg>
                Google로 로그인
              </button>
            </div>
            <p className="text-sm text-brand-navy/80 mt-4">
              아이디로 로그인하려면 서버에 <code>profiles</code> 테이블이 있어야
              합니다.
              <br />
              (프로필 테이블이 없으면 이메일로 로그인하세요.)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
