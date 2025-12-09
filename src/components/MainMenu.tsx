import React, { useEffect, useState } from "react";
import {
  Atom,
  Microscope,
  BookOpen,
  CheckCircle,
  BarChart3,
  Trophy,
  Keyboard,
  User,
  LogOut,
  Settings,
  Users,
  HelpCircle,
  Menu,
} from "lucide-react";
import { supabase } from "../utils/supabase";
import { SocialSidebar } from "./SocialSidebar";

interface MenuOption {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  gradient: string;
}

interface MainMenuProps {
  onSelectOption: (optionId: string) => void;
}

interface Profile {
  display_name: string;
  username: string;
  avatar_url: string;
  bio: string;
}

export function MainMenu({ onSelectOption }: MainMenuProps) {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSocialSidebar, setShowSocialSidebar] = useState(false);
  const profileMenuRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadUser();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event: any, session: any) => {
        if (event === "SIGNED_IN") {
          loadUser();
        } else if (event === "SIGNED_OUT") {
          setUser(null);
          setProfile(null);
        }
      }
    );

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    };

    if (showProfileMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showProfileMenu]);

  const loadUser = async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (userData?.user) {
      setUser(userData.user);

      // Load profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userData.user.id)
        .single();

      if (profileData) {
        setProfile(profileData);
      }
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setShowProfileMenu(false);
  };

  const menuOptions: MenuOption[] = [
    {
      id: "simulator",
      icon: <Microscope className="h-8 w-8" />,
      title: "원소 이온화 시뮬레이터",
      description: "원소를 선택하고 인터랙티브하게 이온화 과정을 체험해보세요",
      color: "from-blue-600 to-cyan-600",
      gradient: "from-blue-50 to-cyan-50",
    },
    {
      id: "periodic",
      icon: <BarChart3 className="h-8 w-8" />,
      title: "주기율표 탐색",
      description: "주기율표에서 원소를 선택하고 자세한 정보를 살펴보세요",
      color: "from-purple-600 to-pink-600",
      gradient: "from-purple-50 to-pink-50",
    },
    {
      id: "learn",
      icon: <BookOpen className="h-8 w-8" />,
      title: "이온화 학습 가이드",
      description: "이온화에 대한 개념과 원리를 상세히 학습해보세요",
      color: "from-green-600 to-emerald-600",
      gradient: "from-green-50 to-emerald-50",
    },
    {
      id: "quiz",
      icon: <Trophy className="h-8 w-8" />,
      title: "이온화 퀴즈",
      description:
        "8가지 유형의 문제로 이온화 지식을 테스트하고 점수를 받아보세요",
      color: "from-amber-600 to-yellow-600",
      gradient: "from-amber-50 to-yellow-50",
    },
    {
      id: "qna",
      icon: <HelpCircle className="h-8 w-8" />,
      title: "Q&A",
      description: "모르는 문제를 질문하고 다른 사용자의 답변을 받아보세요",
      color: "from-teal-600 to-cyan-600",
      gradient: "from-teal-50 to-cyan-50",
    },
    {
      id: "element-games",
      icon: <Keyboard className="h-8 w-8" />,
      title: "원소 게임",
      description: "타이핑, 짝 맞추기, 카드 매칭 게임으로 원소를 학습하세요",
      color: "from-purple-600 to-pink-600",
      gradient: "from-purple-50 to-pink-50",
    },
    {
      id: "leaderboard",
      icon: <Trophy className="h-8 w-8" />,
      title: "글로벌 랭킹",
      description: "전 세계 사용자들과 점수를 비교하고 순위를 확인해보세요",
      color: "from-red-600 to-rose-600",
      gradient: "from-red-50 to-rose-50",
    },
    {
      id: "community",
      icon: <Users className="h-8 w-8" />,
      title: "커뮤니티",
      description:
        "학습 노트와 문제 풀이를 공유하고 다른 사용자들과 소통하세요",
      color: "from-indigo-600 to-violet-600",
      gradient: "from-indigo-50 to-violet-50",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-cyan-900">
      {/* Social Sidebar */}
      <SocialSidebar
        isOpen={showSocialSidebar}
        onClose={() => setShowSocialSidebar(false)}
        user={user}
      />

      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-blue-500 opacity-10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-cyan-500 opacity-10 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10">
        <header className="backdrop-blur-lg border-b border-white/10 relative z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Social Button - Top Left */}
            <div className="absolute top-6 left-8 z-[10000]">
              {user && (
                <button
                  onClick={() => setShowSocialSidebar(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 text-white border border-white/20 hover:bg-white/20 transition-all shadow-lg"
                >
                  <Menu className="h-5 w-5" />
                  <span className="font-medium">소셜</span>
                </button>
              )}
            </div>

            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="flex items-center justify-center w-14 h-14 bg-gradient-to-r from-blue-400 to-cyan-400 rounded-xl shadow-lg">
                <Atom className="h-8 w-8 text-white" />
              </div>
            </div>
            <div className="absolute top-6 right-8 flex items-center space-x-3 z-[10000]">
              {user ? (
                <div className="relative" ref={profileMenuRef}>
                  <button
                    onClick={() => setShowProfileMenu(!showProfileMenu)}
                    className="flex items-center gap-3 px-4 py-2 rounded-lg bg-white/10 text-white border border-white/20 hover:bg-white/20 transition-all"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 flex items-center justify-center text-white font-bold text-sm">
                      {profile?.avatar_url ? (
                        <img
                          src={profile.avatar_url}
                          alt="Avatar"
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        profile?.display_name?.charAt(0).toUpperCase() || (
                          <User className="h-4 w-4" />
                        )
                      )}
                    </div>
                    <span className="font-medium">
                      {profile?.display_name ||
                        user.email?.split("@")[0] ||
                        "사용자"}
                    </span>
                  </button>

                  {showProfileMenu && (
                    <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-[9999]">
                      {/* Profile Header */}
                      <div className="bg-gradient-to-r from-purple-500 to-pink-500 p-4 text-white">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center font-bold">
                            {profile?.avatar_url ? (
                              <img
                                src={profile.avatar_url}
                                alt="Avatar"
                                className="w-full h-full rounded-full object-cover"
                              />
                            ) : (
                              profile?.display_name
                                ?.charAt(0)
                                .toUpperCase() || <User className="h-6 w-6" />
                            )}
                          </div>
                          <div>
                            <div className="font-bold">
                              {profile?.display_name || "사용자"}
                            </div>
                            <div className="text-xs text-white/80">
                              @{profile?.username || user.email?.split("@")[0]}
                            </div>
                          </div>
                        </div>
                        {profile?.bio && (
                          <p className="mt-2 text-sm text-white/90 line-clamp-2">
                            {profile.bio}
                          </p>
                        )}
                      </div>

                      {/* Menu Items */}
                      <div className="py-2">
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            onSelectOption("profile");
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-3 text-gray-700"
                        >
                          <User className="h-4 w-4" />
                          프로필 편집
                        </button>
                        <button
                          onClick={() => {
                            setShowProfileMenu(false);
                            onSelectOption("account");
                          }}
                          className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-3 text-gray-700"
                        >
                          <Settings className="h-4 w-4" />
                          계정 설정
                        </button>
                        <div className="border-t border-gray-200 my-2"></div>
                        <button
                          onClick={handleLogout}
                          className="w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-3 text-red-600"
                        >
                          <LogOut className="h-4 w-4" />
                          로그아웃
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <button
                    onClick={() => onSelectOption("login")}
                    className="px-3 py-2 rounded-md bg-white/10 text-white border border-white/20 hover:bg-white/20"
                  >
                    로그인
                  </button>
                  <button
                    onClick={() => onSelectOption("signup")}
                    className="px-3 py-2 rounded-md bg-white text-blue-700 font-semibold hover:opacity-90"
                  >
                    회원가입
                  </button>
                </>
              )}
            </div>
            <h1 className="text-5xl font-black text-white text-center mb-2">
              원소 이온화
            </h1>
            <p className="text-center text-blue-100 text-lg max-w-2xl mx-auto">
              화학의 신비한 세계를 탐험하세요. 원소의 이온화 과정을
              인터랙티브하게 학습해보세요.
            </p>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8">
            {menuOptions.map((option) => (
              <button
                key={option.id}
                onClick={() => onSelectOption(option.id)}
                className="group relative overflow-hidden rounded-2xl transition-all duration-300 hover:scale-105 hover:shadow-2xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-400"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-r ${option.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}
                ></div>

                <div className="relative bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60 p-8 h-full flex flex-col">
                  <div
                    className={`w-16 h-16 rounded-xl bg-gradient-to-r ${option.color} flex items-center justify-center text-white mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}
                  >
                    {option.icon}
                  </div>

                  <h3 className="text-2xl font-bold text-gray-900 mb-3 text-left">
                    {option.title}
                  </h3>

                  <p className="text-gray-600 text-left flex-grow text-base leading-relaxed mb-6">
                    {option.description}
                  </p>

                  <div
                    className={`inline-flex items-center gap-2 text-sm font-semibold bg-gradient-to-r ${option.color} bg-clip-text text-transparent`}
                  >
                    시작하기
                    <span className="text-lg">→</span>
                  </div>

                  <div
                    className={`absolute inset-0 bg-gradient-to-r ${option.color} opacity-0 group-hover:opacity-5 transition-opacity duration-300 rounded-2xl`}
                  ></div>
                </div>
              </button>
            ))}
          </div>
        </main>

        <footer className="backdrop-blur-lg border-t border-white/10 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="text-center">
              <p className="text-blue-100 text-sm">
                이 시뮬레이션은 자연에서 일어나는 실제 이온화 패턴을 기반으로
                제작되었습니다.
              </p>
              <p className="text-blue-200 text-xs mt-3">
                TypeScript + React로 구현된 교육용 화학 시뮬레이션
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
