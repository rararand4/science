import React, { useState, useEffect } from "react";
import { Analytics } from "@vercel/analytics/react";
import { MainMenu } from "./components/MainMenu";
import { SimulatorView } from "./components/SimulatorView";
import { BondingSimulatorPage } from "./pages/BondingSimulatorPage";
import { PeriodicTablePage } from "./pages/PeriodicTablePage";
import { LearnPage } from "./pages/LearnPage";
import { SignupPage } from "./pages/SignupPage";
import { LoginPage } from "./pages/LoginPage";
import { AccountPage } from "./pages/AccountPage";
import { ProfilePage } from "./pages/ProfilePage";
import { GlobalLeaderboardPage } from "./pages/GlobalLeaderboardPage";
import { CommunityPage } from "./pages/CommunityPage";
import { CreatePostPage } from "./pages/CreatePostPage";
import { PostDetailPage } from "./pages/PostDetailPage";
import { QnAPage } from "./pages/QnAPage";
import { AskQuestionPage } from "./pages/AskQuestionPage";
import { QuestionDetailPage } from "./pages/QuestionDetailPage";
import { QuizPage } from "./pages/QuizPage";
import { ElementTypingGame } from "./components/ElementTypingGame";
import { ElementGamesPage } from "./pages/ElementGamesPage";
import { supabase } from "./utils/supabase";
import { mergeServerAndLocal } from "./utils/mergeNotes";

type Page =
  | "menu"
  | "simulator"
  | "periodic"
  | "learn"
  | "signup"
  | "login"
  | "account"
  | "profile"
  | "leaderboard"
  | "typing-game"
  | "element-games"
  | "community"
  | "create-post"
  | "view-post"
  | "qna"
  | "ask-question"
  | "view-question"
  | "quiz";

function App() {
  const [currentPage, setCurrentPage] = useState<Page>("menu");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
    null
  );
  const [user, setUser] = useState<any | null>(null);

  const handleSelectOption = (optionId: string) => {
    switch (optionId) {
      case "simulator":
        setCurrentPage("simulator");
        break;
      case "periodic":
        setCurrentPage("periodic");
        break;
      case "learn":
        setCurrentPage("learn");
        break;
      case "typing-game":
        setCurrentPage("typing-game");
        break;
      case "element-games":
        setCurrentPage("element-games");
        break;
      case "leaderboard":
        setCurrentPage("leaderboard");
        break;
      case "login":
        setCurrentPage("login");
        break;
      case "signup":
        setCurrentPage("signup");
        break;
      case "account":
        setCurrentPage("account");
        break;
      case "profile":
        setCurrentPage("profile");
        break;
      case "community":
        setCurrentPage("community");
        break;
      case "qna":
        setCurrentPage("qna");
        break;
      case "quiz":
        setCurrentPage("quiz");
        break;
      default:
        setCurrentPage("menu");
    }
  };

  const handleBack = () => {
    setCurrentPage("menu");
  };

  const handleViewPost = (postId: string) => {
    setSelectedPostId(postId);
    setCurrentPage("view-post");
  };

  const handleViewQuestion = (questionId: string) => {
    setSelectedQuestionId(questionId);
    setCurrentPage("view-question");
  };

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data?.user ?? null);
      if (data?.user) {
        void mergeServerAndLocal(data.user.id).then(() => {});
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange(
      (event: any, session: any) => {
        setUser(session?.user ?? null);
        if (session?.user) {
          void mergeServerAndLocal(session.user.id).then(() => {});
        }
      }
    );

    return () => sub.subscription.unsubscribe();
  }, []);

  const openAuth = (mode: "login" | "signup" | "account") => {
    setCurrentPage(mode);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <>
      {currentPage === "menu" && (
        <MainMenu onSelectOption={handleSelectOption} />
      )}
      {currentPage === "simulator" && <SimulatorView onBack={handleBack} />}
      {currentPage === "periodic" && <PeriodicTablePage onBack={handleBack} />}
      {currentPage === "learn" && (
        <LearnPage
          onBack={handleBack}
          user={user}
          openAuth={openAuth}
          signOut={signOut}
        />
      )}

      {currentPage === "signup" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={handleBack} />
          <div className="relative w-full max-w-2xl mx-4">
            <SignupPage onBack={handleBack} />
          </div>
        </div>
      )}

      {currentPage === "login" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={handleBack} />
          <div className="relative w-full max-w-2xl mx-4">
            <LoginPage onBack={handleBack} />
          </div>
        </div>
      )}

      {currentPage === "account" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={handleBack} />
          <div className="relative w-full max-w-2xl mx-4">
            <AccountPage onBack={handleBack} />
          </div>
        </div>
      )}
      {currentPage === "profile" && <ProfilePage onBack={handleBack} />}
      {currentPage === "typing-game" && (
        <ElementTypingGame onBack={handleBack} />
      )}
      {currentPage === "element-games" && (
        <ElementGamesPage onBack={handleBack} />
      )}
      {currentPage === "leaderboard" && (
        <GlobalLeaderboardPage onBack={handleBack} />
      )}
      {currentPage === "community" && (
        <CommunityPage
          onBack={handleBack}
          onCreatePost={() => setCurrentPage("create-post")}
          onViewPost={handleViewPost}
        />
      )}
      {currentPage === "create-post" && (
        <CreatePostPage
          onBack={() => setCurrentPage("community")}
          onSuccess={() => setCurrentPage("community")}
        />
      )}
      {currentPage === "view-post" && selectedPostId && (
        <PostDetailPage
          postId={selectedPostId}
          onBack={() => setCurrentPage("community")}
        />
      )}
      {currentPage === "qna" && (
        <QnAPage
          onBack={handleBack}
          onAskQuestion={() => setCurrentPage("ask-question")}
          onViewQuestion={handleViewQuestion}
        />
      )}
      {currentPage === "ask-question" && (
        <AskQuestionPage
          onBack={() => setCurrentPage("qna")}
          onSuccess={() => setCurrentPage("qna")}
        />
      )}
      {currentPage === "view-question" && selectedQuestionId && (
        <QuestionDetailPage
          questionId={selectedQuestionId}
          onBack={() => setCurrentPage("qna")}
        />
      )}
      {currentPage === "quiz" && <QuizPage onBack={handleBack} />}
      <Analytics />
    </>
  );
}

export default App;
