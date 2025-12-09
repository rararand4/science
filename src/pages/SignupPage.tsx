import React, { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { supabase, SUPABASE_CONFIGURED } from "../utils/supabase";

interface Props {
  onBack: () => void;
}

export function SignupPage({ onBack }: Props) {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [require2fa, setRequire2fa] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (!email || !password || !username)
      return alert("모든 필드를 입력하세요.");
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp(
        { email, password },
        { emailRedirectTo: window.location.origin }
      );
      if (error) throw error;

      // try to set metadata if possible
      try {
        // if supabase returned a user we can try to update metadata
        const user = data?.user ?? null;
        if (user) {
          await supabase.auth.updateUser({
            data: { username, require_2fa: require2fa },
          });
          // attempt to insert into a `profiles` table if the project has it
          if (SUPABASE_CONFIGURED) {
            await supabase
              .from("profiles")
              .upsert([
                { user_id: user.id, email, username, require_2fa: require2fa },
              ]);
          }
        }
      } catch (e) {
        // non-fatal: profile table or metadata update may not be available yet
        console.warn("profile metadata update failed", e);
      }

      alert(
        "회원가입 요청이 접수되었습니다. 이메일을 확인해 주세요 (이메일 인증 필요). 로그인을 위해 이메일을 확인하세요."
      );
      onBack();
    } catch (e: any) {
      alert("회원가입 실패: " + (e.message || e));
    } finally {
      setLoading(false);
    }
  };

  const resendMagicLink = async () => {
    if (!email) return alert("이메일을 입력하세요.");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) throw error;
      alert(
        "매직 링크(확인/로그인용)를 이메일로 보냈습니다. 스팸함도 확인하세요."
      );
    } catch (e: any) {
      alert("링크 전송 실패: " + (e.message || e));
    } finally {
      setLoading(false);
    }
  };

  const checkVerification = async () => {
    try {
      const { data } = await supabase.auth.getUser();
      const u = data?.user ?? null;
      if (!u) return alert("사용자가 없습니다. 로그인 또는 기다려주세요.");
      const confirmed = Boolean(u.email_confirmed_at || u.confirmed_at);
      alert(
        confirmed
          ? "이메일이 확인되었습니다."
          : "이메일이 아직 확인되지 않았습니다."
      );
    } catch (e: any) {
      alert("상태 확인 실패: " + (e.message || e));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-cyan-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-4 mb-6">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg">
            <ChevronLeft className="h-6 w-6 text-gray-600" />
          </button>
          <h1 className="text-2xl font-bold">회원가입</h1>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <div className="space-y-4">
            <label className="block text-sm font-medium">이메일</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-2 border rounded"
            />

            <label className="block text-sm font-medium">
              아이디 (앞으로 로그인할 아이디)
            </label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-2 border rounded"
            />

            <label className="block text-sm font-medium">비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-2 border rounded"
            />

            <div className="flex items-center gap-2">
              <input
                id="req2fa"
                type="checkbox"
                checked={require2fa}
                onChange={(e) => setRequire2fa(e.target.checked)}
              />
              <label htmlFor="req2fa" className="text-sm">
                로그인 시 이메일 2차 인증(추가 확인)을 요구합니다
              </label>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={handleSignup}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded"
              >
                {loading ? "요청중..." : "회원가입"}
              </button>
              <button
                onClick={onBack}
                className="px-4 py-2 bg-gray-100 rounded"
              >
                취소
              </button>
              <button
                onClick={resendMagicLink}
                disabled={loading}
                className="px-3 py-2 bg-yellow-100 text-yellow-800 rounded"
              >
                메일 재전송 (매직 링크)
              </button>
              <button
                onClick={checkVerification}
                className="px-3 py-2 bg-gray-100 rounded"
              >
                인증 상태 확인
              </button>
            </div>

            <p className="text-xs text-gray-500">
              참고: 아이디는 선택적이지만, 서비스에서 아이디로 로그인하려면
              Supabase 콘솔에 profiles 테이블이 있어야 합니다. (앱은 profiles
              테이블이 있으면 자동으로 사용합니다.)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SignupPage;
