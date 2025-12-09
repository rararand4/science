import React, { useEffect, useState } from "react";
import { ChevronLeft, User, Camera, Save } from "lucide-react";
import { supabase } from "../utils/supabase";

interface Props {
  onBack: () => void;
}

interface Profile {
  username: string;
  display_name: string;
  bio: string;
  avatar_url: string;
}

export function ProfilePage({ onBack }: Props) {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<Profile>({
    username: "",
    display_name: "",
    bio: "",
    avatar_url: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user) {
        alert("로그인이 필요합니다.");
        onBack();
        return;
      }
      setUser(userData.user);

      // Load profile from database
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userData.user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 = not found, which is okay for new users
        console.error("프로필 로딩 오류:", error);
      }

      if (profileData) {
        setProfile({
          username: profileData.username || "",
          display_name: profileData.display_name || "",
          bio: profileData.bio || "",
          avatar_url: profileData.avatar_url || "",
        });
      } else {
        // Set default values from user metadata
        setProfile({
          username:
            userData.user.user_metadata?.username ||
            userData.user.email?.split("@")[0] ||
            "",
          display_name:
            userData.user.user_metadata?.display_name ||
            userData.user.email?.split("@")[0] ||
            "",
          bio: "",
          avatar_url: "",
        });
      }
    } catch (e: any) {
      console.error("프로필 로딩 오류:", e);
      alert("프로필을 불러오는 중 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").upsert(
        {
          user_id: user.id,
          username: profile.username,
          display_name: profile.display_name,
          bio: profile.bio,
          avatar_url: profile.avatar_url,
        },
        {
          onConflict: "user_id",
        }
      );

      if (error) throw error;

      alert("프로필이 저장되었습니다!");
      // 메인 메뉴의 프로필 정보도 업데이트되도록 페이지 새로고침
      window.location.reload();
    } catch (e: any) {
      console.error("프로필 저장 오류:", e);
      alert("프로필 저장 중 오류가 발생했습니다: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleFileUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    // 파일 크기 체크 (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert("파일 크기는 5MB 이하여야 합니다.");
      return;
    }

    // 이미지 파일인지 확인
    if (!file.type.startsWith("image/")) {
      alert("이미지 파일만 업로드할 수 있습니다.");
      return;
    }

    setUploading(true);
    try {
      // 파일명 생성 (user_id + timestamp)
      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Supabase Storage에 업로드
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // 공개 URL 가져오기
      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      if (urlData?.publicUrl) {
        setProfile({ ...profile, avatar_url: urlData.publicUrl });
        alert(
          "이미지가 업로드되었습니다! '프로필 저장' 버튼을 눌러 저장하세요."
        );
      }
    } catch (e: any) {
      console.error("업로드 오류:", e);
      if (e.message?.includes("Bucket not found")) {
        alert(
          "아바타 저장소가 설정되지 않았습니다. Supabase에서 'avatars' 버킷을 생성해주세요.\n" +
            "Storage → New Bucket → 이름: avatars, Public bucket 체크"
        );
      } else {
        alert("이미지 업로드 중 오류가 발생했습니다: " + e.message);
      }
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-8">
        <div className="max-w-2xl mx-auto">
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">프로필 로딩 중...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-800 transition-colors mb-4"
          >
            <ChevronLeft className="h-5 w-5" />
            뒤로 가기
          </button>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">프로필 관리</h1>
          <p className="text-gray-600">나의 프로필을 설정하고 관리하세요</p>
        </div>

        {/* Profile Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-6">
          {/* Avatar Section */}
          <div className="flex flex-col items-center">
            <div className="relative">
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white text-4xl font-bold shadow-lg overflow-hidden">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt="Avatar"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // 이미지 로드 실패 시 기본 아바타 표시
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  profile.display_name?.charAt(0).toUpperCase() || (
                    <User className="h-16 w-16" />
                  )
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 right-0 bg-white rounded-full p-2 shadow-lg hover:shadow-xl transition-shadow border-2 border-gray-200 disabled:opacity-50"
                title="이미지 업로드"
              >
                {uploading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-600"></div>
                ) : (
                  <Camera className="h-5 w-5 text-gray-600" />
                )}
              </button>
            </div>
            <p className="mt-4 text-sm text-gray-500 text-center">
              {uploading
                ? "업로드 중..."
                : "카메라 아이콘을 클릭하여 이미지를 업로드하거나, 아래 URL을 입력하세요"}
            </p>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            {/* Username */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                사용자명
              </label>
              <input
                type="text"
                value={profile.username}
                onChange={(e) =>
                  setProfile({ ...profile, username: e.target.value })
                }
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                placeholder="username123"
              />
              <p className="mt-1 text-xs text-gray-500">
                고유한 사용자명입니다. 영문, 숫자, 언더스코어(_)만 사용 가능
              </p>
            </div>

            {/* Display Name */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                표시 이름
              </label>
              <input
                type="text"
                value={profile.display_name}
                onChange={(e) =>
                  setProfile({ ...profile, display_name: e.target.value })
                }
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                placeholder="홍길동"
              />
              <p className="mt-1 text-xs text-gray-500">
                다른 사용자에게 표시될 이름입니다
              </p>
            </div>

            {/* Bio */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                소개
              </label>
              <textarea
                value={profile.bio}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value })
                }
                rows={4}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all resize-none"
                placeholder="자기소개를 입력하세요..."
              />
              <p className="mt-1 text-xs text-gray-500">
                {profile.bio.length} / 200자
              </p>
            </div>

            {/* Avatar URL */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                아바타 URL
              </label>
              <input
                type="url"
                value={profile.avatar_url}
                onChange={(e) =>
                  setProfile({ ...profile, avatar_url: e.target.value })
                }
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                placeholder="https://example.com/avatar.jpg"
              />
              <p className="mt-1 text-xs text-gray-500">
                프로필 이미지 URL을 입력하세요
              </p>
            </div>
          </div>

          {/* User Info */}
          <div className="pt-6 border-t border-gray-200">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              계정 정보
            </h3>
            <div className="space-y-2 text-sm text-gray-600">
              <p>
                <span className="font-medium">이메일:</span> {user?.email}
              </p>
              <p>
                <span className="font-medium">가입일:</span>{" "}
                {user?.created_at
                  ? new Date(user.created_at).toLocaleDateString("ko-KR")
                  : "알 수 없음"}
              </p>
            </div>
          </div>

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-bold hover:from-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                저장 중...
              </>
            ) : (
              <>
                <Save className="h-5 w-5" />
                프로필 저장
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
