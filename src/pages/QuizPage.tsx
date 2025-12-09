import React, { useState, useEffect } from "react";
import {
  ChevronLeft,
  Trophy,
  Brain,
  CheckCircle,
  Clock,
  Award,
  Play,
  RotateCcw,
} from "lucide-react";
import {
  generatePracticeQuiz,
  generateMockExam,
  QuizQuestion,
} from "../utils/quizGenerator";
import { supabase } from "../utils/supabase";

interface QuizPageProps {
  onBack: () => void;
}

type QuizMode = "menu" | "practice" | "mock-exam" | "result";

export function QuizPage({ onBack }: QuizPageProps) {
  const [mode, setMode] = useState<QuizMode>("menu");
  const [quizType, setQuizType] = useState<"practice" | "mock-exam">(
    "practice"
  ); // 퀴즈 유형 저장
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(330); // 5분 30초 (330초)
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [user, setUser] = useState<any | null>(null);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isTimerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsTimerActive(false);
            handleSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerActive, timeLeft]);

  const loadUser = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data?.user || null);
  };

  const startPractice = () => {
    const quiz = generatePracticeQuiz();
    setQuestions(quiz);
    setSelectedAnswers(new Array(quiz.length).fill(-1));
    setCurrentQuestionIndex(0);
    setShowResult(false);
    setQuizType("practice");
    setMode("practice");
    setIsTimerActive(false);
  };

  const startMockExam = () => {
    const quiz = generateMockExam();
    setQuestions(quiz);
    setSelectedAnswers(new Array(quiz.length).fill(-1));
    setCurrentQuestionIndex(0);
    setShowResult(false);
    setTimeLeft(330);
    setQuizType("mock-exam");
    setMode("mock-exam");
    setIsTimerActive(true);
  };

  const handleSelectAnswer = (answerIndex: number) => {
    const newAnswers = [...selectedAnswers];
    newAnswers[currentQuestionIndex] = answerIndex;
    setSelectedAnswers(newAnswers);
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const handleSubmit = () => {
    setIsTimerActive(false);
    setShowResult(true);
    setMode("result");

    // 점수 저장
    const score = calculateScore();
    saveScore(score);
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q, i) => {
      if (selectedAnswers[i] === q.correctAnswer) {
        correct++;
      }
    });
    return correct;
  };

  const saveScore = async (score: number) => {
    if (!user) return;

    try {
      const { error } = await supabase.from("quiz_scores").insert({
        user_id: user.id,
        score: score,
        total_questions: questions.length,
        quiz_type: quizType,
      });

      if (error) {
        console.error("Error saving score:", error);
      }
    } catch (err) {
      console.error("Error saving score:", err);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const currentQuestion = questions[currentQuestionIndex];
  const score = calculateScore();

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-amber-600 to-yellow-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/20 rounded-lg transition-all text-white"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                  <Trophy className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">이온화 퀴즈</h1>
                  <p className="text-sm text-amber-100">
                    원소의 이온화에 대한 지식을 테스트하세요
                  </p>
                </div>
              </div>
            </div>
            {mode === "mock-exam" && isTimerActive && (
              <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-lg">
                <Clock className="h-5 w-5 text-white" />
                <span className="text-xl font-bold text-white">
                  {formatTime(timeLeft)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        {mode === "menu" && (
          <div className="space-y-6">
            {/* Mode Selection */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Practice Mode */}
              <div className="bg-white rounded-2xl shadow-lg border-2 border-amber-200 overflow-hidden hover:shadow-xl transition-all transform hover:scale-105">
                <div className="bg-gradient-to-br from-amber-500 to-yellow-500 p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Brain className="h-8 w-8 text-white" />
                    <h2 className="text-2xl font-bold text-white">
                      기본 학습 모드
                    </h2>
                  </div>
                  <p className="text-amber-50">10문제로 구성된 연습 퀴즈</p>
                </div>
                <div className="p-6 space-y-4">
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-amber-600" />총
                      10문제
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-amber-600" />
                      시간 제한 없음
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-amber-600" />
                      8가지 문제 유형
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-amber-600" />
                      원자번호 1~20 (H~Ca)
                    </li>
                  </ul>
                  <button
                    onClick={startPractice}
                    className="w-full bg-gradient-to-r from-amber-600 to-yellow-600 text-white py-3 rounded-lg font-semibold hover:from-amber-700 hover:to-yellow-700 transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Play className="h-5 w-5" />
                    시작하기
                  </button>
                </div>
              </div>

              {/* Mock Exam Mode */}
              <div className="bg-white rounded-2xl shadow-lg border-2 border-orange-200 overflow-hidden hover:shadow-xl transition-all transform hover:scale-105">
                <div className="bg-gradient-to-br from-orange-500 to-amber-600 p-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Award className="h-8 w-8 text-white" />
                    <h2 className="text-2xl font-bold text-white">
                      모의고사 모드
                    </h2>
                  </div>
                  <p className="text-orange-50">32문제, 5분 30초 제한 시험</p>
                </div>
                <div className="p-6 space-y-4">
                  <ul className="space-y-2 text-gray-700">
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-orange-600" />총
                      32문제
                    </li>
                    <li className="flex items-center gap-2">
                      <Clock className="h-5 w-5 text-orange-600" />
                      5분 30초 제한 시간
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-orange-600" />
                      8가지 문제 유형
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle className="h-5 w-5 text-orange-600" />
                      원자번호 1~20 (H~Ca)
                    </li>
                  </ul>
                  <button
                    onClick={startMockExam}
                    className="w-full bg-gradient-to-r from-orange-600 to-amber-600 text-white py-3 rounded-lg font-semibold hover:from-orange-700 hover:to-amber-700 transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Play className="h-5 w-5" />
                    시작하기
                  </button>
                </div>
              </div>
            </div>

            {/* Info Section */}
            <div className="bg-gradient-to-br from-amber-100 to-yellow-100 rounded-2xl p-6 border-2 border-amber-300">
              <h3 className="text-xl font-bold text-amber-900 mb-4 flex items-center gap-2">
                <Trophy className="h-6 w-6" />
                퀴즈 안내
              </h3>
              <div className="grid md:grid-cols-2 gap-4 text-amber-900">
                <div>
                  <h4 className="font-semibold mb-2">문제 유형 (총 8가지)</h4>
                  <ul className="space-y-1 text-sm">
                    <li>• 이온 형성 문제</li>
                    <li>• 보어 모형 전자배치</li>
                    <li>• 원자번호 문제</li>
                    <li>• 원소 분류 문제</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">추가 유형</h4>
                  <ul className="space-y-1 text-sm">
                    <li>• 학생 진위 판단</li>
                    <li>• 복수 선택 (ㄱ,ㄴ,ㄷ)</li>
                    <li>• 주기와 족 문제</li>
                    <li>• 최외각 전자 수</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {(mode === "practice" || mode === "mock-exam") && !showResult && (
          <div className="space-y-6">
            {/* Progress */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-amber-200">
              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-semibold text-amber-900">
                  문제 {currentQuestionIndex + 1} / {questions.length}
                </span>
                <span className="text-sm text-amber-700">
                  유형 {currentQuestion?.type}
                </span>
              </div>
              <div className="w-full bg-amber-100 rounded-full h-3 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-amber-500 to-yellow-500 h-full transition-all duration-300"
                  style={{
                    width: `${
                      ((currentQuestionIndex + 1) / questions.length) * 100
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Question */}
            <div className="bg-white rounded-xl shadow-lg p-8 border-2 border-amber-200">
              <div className="mb-6">
                <h3 className="text-2xl font-bold text-amber-900 mb-4 whitespace-pre-line">
                  {currentQuestion?.question}
                </h3>
                <div className="inline-flex items-center gap-2 bg-amber-100 px-4 py-2 rounded-lg">
                  <span className="text-sm font-medium text-amber-800">
                    원소: {currentQuestion?.element.name} (
                    {currentQuestion?.element.symbol})
                  </span>
                </div>
              </div>

              {/* Options */}
              <div className="space-y-3">
                {currentQuestion?.options.map((option, index) => (
                  <button
                    key={index}
                    onClick={() => handleSelectAnswer(index)}
                    className={`w-full p-4 rounded-lg border-2 text-left transition-all transform hover:scale-[1.02] ${
                      selectedAnswers[currentQuestionIndex] === index
                        ? "border-amber-500 bg-gradient-to-r from-amber-50 to-yellow-50 shadow-md"
                        : "border-amber-200 bg-white hover:border-amber-300 hover:bg-amber-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                          selectedAnswers[currentQuestionIndex] === index
                            ? "border-amber-500 bg-amber-500"
                            : "border-amber-300"
                        }`}
                      >
                        {selectedAnswers[currentQuestionIndex] === index && (
                          <CheckCircle className="h-4 w-4 text-white" />
                        )}
                      </div>
                      <span className="text-gray-800 font-medium">
                        {option}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button
                onClick={handlePrev}
                disabled={currentQuestionIndex === 0}
                className="px-6 py-3 bg-white border-2 border-amber-300 text-amber-700 rounded-lg font-semibold hover:bg-amber-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                이전
              </button>
              <div className="flex gap-3">
                {currentQuestionIndex === questions.length - 1 ? (
                  <button
                    onClick={handleSubmit}
                    className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all shadow-md flex items-center gap-2"
                  >
                    <Trophy className="h-5 w-5" />
                    제출하기
                  </button>
                ) : (
                  <button
                    onClick={handleNext}
                    className="px-6 py-3 bg-gradient-to-r from-amber-600 to-yellow-600 text-white rounded-lg font-semibold hover:from-amber-700 hover:to-yellow-700 transition-all shadow-md"
                  >
                    다음
                  </button>
                )}
              </div>
            </div>

            {/* Question Navigation */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-amber-200">
              <h4 className="text-lg font-semibold text-amber-900 mb-4">
                문제 목록
              </h4>
              <div className="grid grid-cols-8 gap-2">
                {questions.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentQuestionIndex(index)}
                    className={`aspect-square rounded-lg font-semibold transition-all ${
                      index === currentQuestionIndex
                        ? "bg-gradient-to-br from-amber-500 to-yellow-500 text-white shadow-md"
                        : selectedAnswers[index] !== -1
                        ? "bg-amber-100 text-amber-800 border-2 border-amber-300"
                        : "bg-gray-100 text-gray-600 border-2 border-gray-300 hover:bg-amber-50"
                    }`}
                  >
                    {index + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {mode === "result" && (
          <div className="space-y-6">
            {/* Score Card */}
            <div className="bg-gradient-to-br from-amber-500 to-yellow-600 rounded-2xl shadow-xl p-8 text-white text-center">
              <Award className="h-20 w-20 mx-auto mb-4" />
              <h2 className="text-4xl font-bold mb-2">퀴즈 완료!</h2>
              <p className="text-xl mb-6 text-amber-50">
                {quizType === "mock-exam" ? "모의고사" : "기본 학습"} 결과
              </p>
              <div className="bg-white/20 backdrop-blur-sm rounded-xl p-6 inline-block">
                <div className="text-6xl font-bold mb-2">
                  {score} / {questions.length}
                </div>
                <div className="text-2xl">
                  {Math.round((score / questions.length) * 100)}점
                </div>
              </div>
            </div>

            {/* Answer Review */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-amber-200">
              <h3 className="text-2xl font-bold text-amber-900 mb-6">
                정답 확인
              </h3>
              <div className="space-y-4">
                {questions.map((q, index) => {
                  const isCorrect = selectedAnswers[index] === q.correctAnswer;
                  return (
                    <div
                      key={index}
                      className={`p-4 rounded-lg border-2 ${
                        isCorrect
                          ? "border-green-300 bg-green-50"
                          : "border-red-300 bg-red-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                            isCorrect
                              ? "bg-green-500 text-white"
                              : "bg-red-500 text-white"
                          }`}
                        >
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800 mb-2 whitespace-pre-line">
                            {q.question}
                          </p>
                          <div className="space-y-1 text-sm">
                            <p
                              className={
                                isCorrect ? "text-green-700" : "text-red-700"
                              }
                            >
                              내 답:{" "}
                              {selectedAnswers[index] !== -1
                                ? q.options[selectedAnswers[index]]
                                : "선택 안 함"}
                            </p>
                            {!isCorrect && (
                              <p className="text-green-700">
                                정답: {q.options[q.correctAnswer]}
                              </p>
                            )}
                            {q.explanation && (
                              <p className="text-gray-600 mt-2">
                                💡 {q.explanation}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button
                onClick={() => setMode("menu")}
                className="flex-1 py-3 bg-white border-2 border-amber-300 text-amber-700 rounded-lg font-semibold hover:bg-amber-50 transition-all"
              >
                메뉴로 돌아가기
              </button>
              <button
                onClick={
                  quizType === "mock-exam" ? startMockExam : startPractice
                }
                className="flex-1 py-3 bg-gradient-to-r from-amber-600 to-yellow-600 text-white rounded-lg font-semibold hover:from-amber-700 hover:to-yellow-700 transition-all flex items-center justify-center gap-2 shadow-md"
              >
                <RotateCcw className="h-5 w-5" />
                다시 도전하기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
