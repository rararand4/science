import React, { useState, useCallback, useEffect } from "react";
import { ElementInput } from "../components/ElementInput";
import { IonizationInfo } from "../components/IonizationInfo";
import { Element } from "../types/Element";
import { createElement, findElementBySymbol } from "../utils/elementUtils";
import { ChevronLeft, Atom, BookOpen } from "lucide-react";
import { summarizeElement } from "../utils/elementSummaries";
import {
  getNotesForElement,
  getAllNotes,
  saveNote as saveNoteUtil,
  deleteNote as deleteNoteUtil,
  replaceAllNotes,
  Note,
} from "../utils/notes";
import { saveNoteToServer, deleteNoteFromServer } from "../utils/syncNotes";
import { mergeServerAndLocal } from "../utils/mergeNotes";
import { generateOpenAISummary } from "../utils/openai";

interface LearnPageProps {
  onBack: () => void;
  user?: any | null;
  openAuth?: (mode: "login" | "signup" | "account") => void;
  signOut?: () => Promise<void>;
}

export function LearnPage({ onBack, user, openAuth, signOut }: LearnPageProps) {
  const [currentElement, setCurrentElement] = useState<Element | null>(null);
  const [error, setError] = useState("");
  const [generatedSummary, setGeneratedSummary] = useState<any | null>(null);
  const [noteContent, setNoteContent] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showSavedNotes, setShowSavedNotes] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loadingAuth, setLoadingAuth] = useState(false);
  const [requireEmailVerify, setRequireEmailVerify] = useState(false);
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);
  const [openAIProcessing, setOpenAIProcessing] = useState(false);

  const handleElementSelect = useCallback(
    (atomicNumber: number, symbol: string) => {
      setError("");
      let element: Element | null = null;

      if (symbol) {
        element = findElementBySymbol(symbol);
        if (!element) {
          setError(`원소기호 "${symbol}"를 찾을 수 없습니다.`);
          return;
        }
      } else if (atomicNumber > 0) {
        element = createElement(atomicNumber);
        if (!element) {
          setError(`원자번호 ${atomicNumber}는 지원되지 않습니다.`);
          return;
        }
      }

      if (element) setCurrentElement(element);
    },
    []
  );

  useEffect(() => {
    // always show local notes for the current (or anonymous) user immediately
    setNotes(getAllNotes(user?.id));

    // when app-level user becomes available, attempt merge with server
    if (user) {
      const confirmed = Boolean(user.email_confirmed_at || user.confirmed_at);
      if (!requireEmailVerify || confirmed) {
        (async () => {
          setSyncError(null);
          setSyncing(true);
          try {
            const merged = await mergeServerAndLocal(user.id);
            if (merged && Array.isArray(merged)) setNotes(merged as Note[]);
          } catch (e: any) {
            console.warn("mergeServerAndLocal failed", e);
            setSyncError(String(e?.message || e));
          } finally {
            setSyncing(false);
          }
        })();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useEffect(() => {
    if (currentElement) {
      const s = summarizeElement(currentElement);
      setGeneratedSummary(s);
      setNoteContent(s.suggestedNote);
      setNoteTitle(s.title);
    } else {
      setGeneratedSummary(null);
      setNoteContent("");
      setNoteTitle("");
    }
  }, [currentElement]);

  const saveNote = () => {
    if (!currentElement) return;
    const newNote = saveNoteUtil(
      {
        elementSymbol: currentElement.symbol,
        title: noteTitle || `${currentElement.name} 메모`,
        content: noteContent,
      },
      user?.id
    );
    setNotes((prev) => [newNote, ...prev]);
    // if logged in, also save to server
    const confirmed = Boolean(user?.email_confirmed_at || user?.confirmed_at);
    if (user?.id && (!requireEmailVerify || confirmed)) {
      void saveNoteToServer(newNote, user.id)
        .then((serverRow) => {
          // replace local note with server-returned row if needed
          const updated = [
            serverRow,
            ...getAllNotes(user?.id).filter((n) => n.id !== serverRow.id),
          ];
          replaceAllNotes(updated, user?.id);
          setNotes(updated);
        })
        .catch((e: any) => {
          console.warn("saveNoteToServer failed", e);
          setSyncError(String(e?.message || e));
        });
    }
  };

  const deleteNote = (id: string) => {
    deleteNoteUtil(id, user?.id);
    setNotes(getAllNotes(user?.id));
    if (user?.id) {
      void deleteNoteFromServer(id, user.id).catch((e: any) => {
        console.warn("deleteNoteFromServer failed", e);
        setSyncError(String(e?.message || e));
      });
    }
  };

  const regenWithOpenAI = async () => {
    if (!currentElement) return;
    setOpenAIProcessing(true);
    try {
      const out = await generateOpenAISummary(currentElement);
      setGeneratedSummary(out);
      setNoteContent(out.suggestedNote || out.shortSummary || "");
      setNoteTitle(out.title || `${currentElement.name} 요약`);
    } catch (e: any) {
      alert("OpenAI 요약 실패: " + (e.message || e));
    } finally {
      setOpenAIProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-green-900 to-emerald-900 text-white">
      {/* Header */}
      <div className="bg-black/30 backdrop-blur-lg border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onBack}
                className="p-2 hover:bg-white/10 rounded-lg transition-all"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-500 rounded-lg">
                  <BookOpen className="h-6 w-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold">원소 학습</h1>
                  <p className="text-sm text-gray-300">
                    원소의 특성을 배우고 나만의 노트를 작성하세요
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <aside className="lg:col-span-1">
            <div className="space-y-4">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
                {user ? (
                  <div className="text-sm">
                    <div className="font-medium">{user.email}</div>
                    <div className="mt-2 flex gap-2">
                      <button
                        onClick={() => signOut && signOut()}
                        className="px-3 py-2 bg-gray-100 rounded"
                      >
                        로그아웃
                      </button>
                      <button
                        onClick={() => openAuth && openAuth("account")}
                        className="px-3 py-2 bg-white border rounded"
                      >
                        계정
                      </button>
                    </div>

                    {/* Sync status */}
                    <div className="mt-3">
                      {syncing ? (
                        <div className="text-xs text-gray-600">
                          노트 동기화 중…
                        </div>
                      ) : syncError ? (
                        <div className="text-xs text-red-600 space-y-2">
                          <div>동기화 오류: {syncError}</div>
                          <div className="flex gap-2 mt-1">
                            <button
                              onClick={() => {
                                setSyncError(null);
                                setSyncing(true);
                                void mergeServerAndLocal(user.id)
                                  .then((merged) => {
                                    if (merged && Array.isArray(merged))
                                      setNotes(merged as Note[]);
                                  })
                                  .catch((e: any) =>
                                    setSyncError(String(e?.message || e))
                                  )
                                  .finally(() => setSyncing(false));
                              }}
                              className="px-2 py-1 bg-white border rounded text-sm"
                            >
                              재시도
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-sm font-medium mb-2">
                      로그인 / 회원가입
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => openAuth && openAuth("login")}
                        className="px-3 py-2 bg-blue-600 text-white rounded"
                      >
                        로그인
                      </button>
                      <button
                        onClick={() => openAuth && openAuth("signup")}
                        className="px-3 py-2 bg-green-600 text-white rounded"
                      >
                        회원가입
                      </button>
                    </div>

                    <div className="flex items-center gap-2 mt-3">
                      <input
                        id="requireVerify"
                        type="checkbox"
                        checked={requireEmailVerify}
                        onChange={(e) =>
                          setRequireEmailVerify(e.target.checked)
                        }
                      />
                      <label
                        htmlFor="requireVerify"
                        className="text-sm text-gray-600"
                      >
                        노트 동기화 전에 이메일 확인 필요 (선택)
                      </label>
                    </div>

                    <div className="text-xs text-gray-500 mt-2">
                      로그인하면 노트가 서버에 동기화됩니다. 계정이 있으면
                      로그인 또는 회원가입을 눌러주세요.
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                <h2 className="text-lg font-bold mb-4">원소 선택</h2>
                <ElementInput onElementSelect={handleElementSelect} />
                <div className="mt-4">
                  <button
                    onClick={() => setShowSavedNotes(true)}
                    className="px-3 py-2 bg-gray-100 rounded"
                  >
                    저장된 노트 보기
                  </button>
                </div>
                {error && (
                  <div className="mt-4 text-sm text-red-600">{error}</div>
                )}
              </div>
            </div>
          </aside>

          <main className="lg:col-span-2 space-y-6">
            {currentElement ? (
              <>
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <IonizationInfo element={currentElement} />
                </div>

                {generatedSummary && (
                  <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                    <h3 className="text-lg font-bold mb-2">자동 요약</h3>
                    <p className="text-gray-700 mb-3">
                      {generatedSummary.shortSummary}
                    </p>
                    <div className="text-sm text-gray-600 mb-3">
                      <ul className="list-disc pl-5">
                        {generatedSummary.features.map(
                          (f: string, i: number) => (
                            <li key={i}>{f}</li>
                          )
                        )}
                      </ul>
                    </div>

                    <div className="mt-4">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        메모 제목
                      </label>
                      <input
                        value={noteTitle}
                        onChange={(e) => setNoteTitle(e.target.value)}
                        className="w-full mb-3 p-2 border rounded"
                      />

                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        메모 내용
                      </label>
                      <textarea
                        value={noteContent}
                        onChange={(e) => setNoteContent(e.target.value)}
                        rows={6}
                        className="w-full p-3 border rounded"
                      />

                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={saveNote}
                          className="px-4 py-2 bg-blue-600 text-white rounded"
                        >
                          노트 저장
                        </button>
                        <button
                          onClick={() => {
                            setNoteContent(generatedSummary.suggestedNote);
                            setNoteTitle(generatedSummary.title);
                          }}
                          className="px-4 py-2 bg-gray-100 rounded"
                        >
                          요약 불러오기
                        </button>
                        <button
                          onClick={regenWithOpenAI}
                          disabled={openAIProcessing}
                          className="px-4 py-2 bg-emerald-600 text-white rounded"
                        >
                          {openAIProcessing ? "생성 중..." : "OpenAI로 재생성"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <h3 className="text-lg font-bold mb-3">저장된 노트</h3>
                  {notes.length === 0 ? (
                    <p className="text-gray-600">저장된 노트가 없습니다.</p>
                  ) : (
                    <div className="space-y-3">
                      {notes.map((n) => (
                        <div key={n.id} className="border p-3 rounded">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="font-semibold">{n.title}</div>
                              <div className="text-xs text-gray-500">
                                {n.elementSymbol} ·{" "}
                                {new Date(n.createdAt).toLocaleString()}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setNoteTitle(n.title);
                                  setNoteContent(n.content);
                                }}
                                className="text-sm px-2 py-1 bg-gray-100 rounded"
                              >
                                열기
                              </button>
                              <button
                                onClick={() => {
                                  if (
                                    confirm(
                                      "이 노트를 삭제하시겠습니까? 삭제하면 복구할 수 없습니다."
                                    )
                                  ) {
                                    deleteNote(n.id);
                                  }
                                }}
                                className="text-sm px-2 py-1 bg-red-100 text-red-700 rounded"
                              >
                                삭제
                              </button>
                            </div>
                          </div>
                          <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                            {n.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-12 text-center">
                <p className="text-gray-600">
                  왼쪽에서 원소를 선택하면 학습 내용(이온화 정보, 루이스 점식
                  등)이 표시됩니다.
                </p>
              </div>
            )}
          </main>
        </div>
        {/* Saved notes modal */}
        {showSavedNotes && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-24">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setShowSavedNotes(false)}
            />
            <div className="relative w-full max-w-3xl mx-4 bg-white rounded-xl shadow-lg border p-6 overflow-auto max-h-[80vh]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold">저장된 노트</h2>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowSavedNotes(false)}
                    className="px-3 py-1 bg-gray-100 rounded"
                  >
                    닫기
                  </button>
                </div>
              </div>

              {notes.length === 0 ? (
                <p className="text-gray-600">저장된 노트가 없습니다.</p>
              ) : (
                <div className="space-y-3">
                  {notes.map((n) => (
                    <div key={n.id} className="border p-3 rounded">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-semibold">{n.title}</div>
                          <div className="text-xs text-gray-500">
                            {n.elementSymbol} ·{" "}
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setNoteTitle(n.title);
                              setNoteContent(n.content);
                              setShowSavedNotes(false);
                            }}
                            className="text-sm px-2 py-1 bg-gray-100 rounded"
                          >
                            열기
                          </button>
                          <button
                            onClick={() => {
                              if (
                                confirm(
                                  "이 노트를 삭제하시겠습니까? 삭제하면 복구할 수 없습니다."
                                )
                              ) {
                                deleteNote(n.id);
                              }
                            }}
                            className="text-sm px-2 py-1 bg-red-100 text-red-700 rounded"
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                      <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap">
                        {n.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Saved notes modal markup is rendered inside the same file via conditional rendering above
