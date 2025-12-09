import React, { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { supabase } from "../utils/supabase";

interface Props {
  onBack: () => void;
}

export function AccountPage({ onBack }: Props) {
  const [user, setUser] = useState<any | null>(null);
  const [require2fa, setRequire2fa] = useState(false);
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data?.user ?? null);
      setRequire2fa(
        Boolean(
          data?.user?.user_metadata?.require_2fa ??
            data?.user?.user_metadata?.require2fa
        )
      );
      setUsername(data?.user?.user_metadata?.username ?? "");
    })();
  }, []);

  const updateRequire2fa = async (val: boolean) => {
    if (!user) return alert("로그인이 필요합니다.");
    // require email to be verified to change 2FA
    const confirmed = Boolean(user.email_confirmed_at || user.confirmed_at);
    if (!confirmed)
      return alert(
        "2차 인증 설정/해제는 이메일 인증이 완료된 계정에서만 가능합니다."
      );
    setLoading(true);
    try {
      await supabase.auth.updateUser({ data: { require_2fa: val } });
      // attempt to update profiles table if exists
      try {
        await supabase
          .from("profiles")
          .upsert([{ user_id: user.id, username, require_2fa: val }]);
      } catch (e) {
        // ignore
      }
      setRequire2fa(val);
      alert("설정이 저장되었습니다.");
    } catch (e: any) {
      alert("설정 저장 실패: " + (e.message || e));
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!user?.email) return alert("로그인된 사용자 이메일이 필요합니다.");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: user.email,
      });
      if (error) throw error;
      alert(
        "매직 링크(확인/로그인용)를 이메일로 보냈습니다. 스팸함도 확인하세요."
      );
    } catch (e: any) {
      alert("전송 실패: " + (e.message || e));
    } finally {
      setLoading(false);
    }
  };

  const checkVerification = async () => {
    try {
      const { data } = await supabase.auth.getUser();
      const u = data?.user ?? null;
      if (!u) return alert("사용자가 없습니다.");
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
          <h1 className="text-2xl font-bold">계정 설정</h1>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          {user ? (
            <div className="space-y-4">
              <div>
                <div className="text-sm text-gray-500">이메일</div>
                <div className="font-medium">{user.email}</div>
              </div>

              <div>
                <div className="text-sm text-gray-500">아이디</div>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={resendVerification}
                  className="px-3 py-2 bg-yellow-100 text-yellow-800 rounded"
                >
                  메일 재전송
                </button>
                <button
                  onClick={checkVerification}
                  className="px-3 py-2 bg-gray-100 rounded"
                >
                  인증 상태 확인
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  id="acct2fa"
                  type="checkbox"
                  checked={require2fa}
                  onChange={(e) => updateRequire2fa(e.target.checked)}
                />
                <label htmlFor="acct2fa" className="text-sm">
                  로그인 시 이메일 2차 인증 요구
                </label>
              </div>

              <div className="text-sm text-gray-500">
                2차 인증은 이메일을 통한 추가 확인(매직 링크)으로 동작합니다.
                설정 또는 해제는 이메일 인증이 되어있어야 가능합니다.
              </div>
            </div>
          ) : (
            <div>로그인해야 계정 설정을 변경할 수 있습니다.</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AccountPage;
