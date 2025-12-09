// 퀴즈 생성 유틸리티
import { extendedElements, ExtendedElement } from "./extendedElementData";

export interface QuizQuestion {
  id: number;
  type: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  question: string;
  options: string[];
  correctAnswer: number;
  element: ExtendedElement;
  explanation?: string;
}

// 원자번호 1~20까지의 원소만 사용
const quizElements = extendedElements.filter(
  (e) => e.atomicNumber >= 1 && e.atomicNumber <= 20
);

// 배열 랜덤 셔플
function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 랜덤 원소 선택
function getRandomElement(): ExtendedElement {
  return quizElements[Math.floor(Math.random() * quizElements.length)];
}

// 보어 모형 전자 배치 계산
function getElectronConfiguration(atomicNumber: number): string {
  const shells = [2, 8, 8, 2]; // 최대 전자 수
  const config: number[] = [];
  let remaining = atomicNumber;

  for (const maxElectrons of shells) {
    if (remaining <= 0) break;
    const electrons = Math.min(remaining, maxElectrons);
    config.push(electrons);
    remaining -= electrons;
  }

  return config.join(",");
}

// 최외각 전자 수 계산
function getValenceElectrons(atomicNumber: number): number {
  const config = getElectronConfiguration(atomicNumber).split(",").map(Number);
  return config[config.length - 1];
}

// 카테고리 한글 이름
function getCategoryName(category: string): string {
  const names: { [key: string]: string } = {
    "alkali-metal": "알칼리 금속",
    "alkaline-earth-metal": "알칼리 토금속",
    "transition-metal": "전이 금속",
    "post-transition-metal": "전이후 금속",
    metalloid: "준금속",
    nonmetal: "비금속",
    halogen: "할로젠",
    "noble-gas": "비활성 기체",
  };
  return names[category] || category;
}

// 유형 1: 이온 형성 문제
function generateType1Question(element: ExtendedElement): QuizQuestion {
  const options = ["양이온", "음이온", "비활성 기체", "중성(이온화 잘 안됨)"];
  let correctAnswer = 0;

  if (element.category === "noble-gas") {
    correctAnswer = 2;
  } else if (
    element.category === "alkali-metal" ||
    element.category === "alkaline-earth-metal" ||
    element.category === "transition-metal"
  ) {
    correctAnswer = 0;
  } else if (
    element.category === "halogen" ||
    (element.category === "nonmetal" && element.atomicNumber !== 1)
  ) {
    correctAnswer = 1;
  } else {
    correctAnswer = 3;
  }

  return {
    id: 1,
    type: 1,
    question: `${element.name}(${element.symbol})은(는) 어떤 이온을 형성하나요?`,
    options: shuffle(options),
    correctAnswer: options.indexOf(options[correctAnswer]),
    element,
    explanation: `${element.name}은(는) ${getCategoryName(
      element.category
    )}으로, ${options[correctAnswer]}을(를) 형성합니다.`,
  };
}

// 유형 2: 보어 모형 전자배치 문제
function generateType2Question(element: ExtendedElement): QuizQuestion {
  const correctConfig = getElectronConfiguration(element.atomicNumber);
  const options = [correctConfig];

  // 잘못된 배치 생성
  const configParts = correctConfig.split(",").map(Number);

  // 변형 1: 마지막 껍질 +1
  const wrong1 = [...configParts];
  wrong1[wrong1.length - 1] = Math.min(8, wrong1[wrong1.length - 1] + 1);
  options.push(wrong1.join(","));

  // 변형 2: 마지막 껍질 -1
  if (configParts[configParts.length - 1] > 1) {
    const wrong2 = [...configParts];
    wrong2[wrong2.length - 1] -= 1;
    options.push(wrong2.join(","));
  } else {
    options.push("2,8,7");
  }

  // 변형 3: 다른 원소 배치
  const otherElement =
    quizElements[Math.floor(Math.random() * quizElements.length)];
  options.push(getElectronConfiguration(otherElement.atomicNumber));

  const shuffledOptions = shuffle(options);

  return {
    id: 2,
    type: 2,
    question: `${element.name}(${element.symbol})의 보어 모형 전자배치 (각 껍질의 전자 수)는?`,
    options: shuffledOptions,
    correctAnswer: shuffledOptions.indexOf(correctConfig),
    element,
    explanation: `${element.name}의 원자번호는 ${element.atomicNumber}이므로, 전자배치는 ${correctConfig}입니다.`,
  };
}

// 유형 3: 원자번호 문제
function generateType3Question(element: ExtendedElement): QuizQuestion {
  const correct = element.atomicNumber;
  const options = [
    correct.toString(),
    (correct - 1).toString(),
    (correct + 1).toString(),
    (correct + 2).toString(),
  ].filter((n) => parseInt(n) > 0 && parseInt(n) <= 20);

  const shuffledOptions = shuffle(options);

  return {
    id: 3,
    type: 3,
    question: `${element.name}(${element.symbol})의 원자번호는?`,
    options: shuffledOptions,
    correctAnswer: shuffledOptions.indexOf(correct.toString()),
    element,
    explanation: `${element.name}의 원자번호는 ${correct}입니다.`,
  };
}

// 유형 4: 원소 분류 문제
function generateType4Question(element: ExtendedElement): QuizQuestion {
  const allCategories = [
    "알칼리 금속",
    "알칼리 토금속",
    "전이 금속",
    "비금속",
    "할로젠",
    "비활성 기체",
    "준금속",
  ];

  const correctCategory = getCategoryName(element.category);
  const options = [correctCategory];

  // 다른 카테고리 추가
  const otherCategories = allCategories.filter((c) => c !== correctCategory);
  while (options.length < 4) {
    const random =
      otherCategories[Math.floor(Math.random() * otherCategories.length)];
    if (!options.includes(random)) {
      options.push(random);
    }
  }

  const shuffledOptions = shuffle(options);

  return {
    id: 4,
    type: 4,
    question: `${element.name}(${element.symbol})은(는) 어떤 종류의 원소인가요?`,
    options: shuffledOptions,
    correctAnswer: shuffledOptions.indexOf(correctCategory),
    element,
    explanation: `${element.name}은(는) ${correctCategory}입니다.`,
  };
}

// 유형 5: 학생 진위 판단 문제
function generateType5Question(element: ExtendedElement): QuizQuestion {
  const students = ["철수", "영희", "민수"];
  const statements: string[] = [];
  let wrongStudentIndex = Math.floor(Math.random() * 3);

  // 3개의 진술 생성 (2개는 참, 1개는 거짓)
  const allStatements = [
    { text: `원자번호는 ${element.atomicNumber}이다`, correct: true },
    { text: `원자번호는 ${element.atomicNumber + 1}이다`, correct: false },
    { text: `${getCategoryName(element.category)}에 속한다`, correct: true },
    { text: `${element.period}주기 원소이다`, correct: true },
    { text: `${element.period + 1}주기 원소이다`, correct: false },
    { text: `${element.group}족에 속한다`, correct: true },
    {
      text: `전자배치는 ${getElectronConfiguration(element.atomicNumber)}이다`,
      correct: true,
    },
  ];

  // 2개의 참 진술 선택
  const trueStatements = allStatements.filter((s) => s.correct);
  const selectedTrue = shuffle(trueStatements).slice(0, 2);

  // 1개의 거짓 진술 선택
  const falseStatements = allStatements.filter((s) => !s.correct);
  const selectedFalse = shuffle(falseStatements)[0];

  // 진술 배치
  for (let i = 0; i < 3; i++) {
    if (i === wrongStudentIndex) {
      statements.push(`${students[i]}: ${selectedFalse.text}`);
    } else {
      statements.push(
        `${students[i]}: ${
          selectedTrue[
            statements.filter((s) => !s.includes(selectedFalse.text)).length
          ]?.text || selectedTrue[0].text
        }`
      );
    }
  }

  return {
    id: 5,
    type: 5,
    question: `${element.name}(${
      element.symbol
    })에 대한 다음 학생들의 설명 중 틀린 것을 말한 학생은?\n\n${statements.join(
      "\n"
    )}`,
    options: students,
    correctAnswer: wrongStudentIndex,
    element,
    explanation: `${students[wrongStudentIndex]}의 설명이 틀렸습니다.`,
  };
}

// 유형 6: 복수 선택 문제 (ㄱ,ㄴ,ㄷ)
function generateType6Question(element: ExtendedElement): QuizQuestion {
  const statements = [
    {
      label: "ㄱ",
      text: `원자번호는 ${element.atomicNumber}이다`,
      correct: true,
    },
    {
      label: "ㄴ",
      text: `${element.period}주기 ${element.group}족에 속한다`,
      correct: true,
    },
    {
      label: "ㄷ",
      text: `원자번호는 ${element.atomicNumber + 2}이다`,
      correct: false,
    },
  ];

  const correctLabels = statements.filter((s) => s.correct).map((s) => s.label);
  const correctAnswer = correctLabels.join(",");

  const options = ["ㄱ", "ㄴ", "ㄱ,ㄴ", "ㄱ,ㄷ", "ㄴ,ㄷ", "ㄱ,ㄴ,ㄷ"];

  const shuffledOptions = shuffle(options);

  return {
    id: 6,
    type: 6,
    question: `${element.name}(${
      element.symbol
    })에 대한 설명으로 옳은 것을 모두 고르시오.\n\n${statements
      .map((s) => `${s.label}. ${s.text}`)
      .join("\n")}`,
    options: shuffledOptions,
    correctAnswer: shuffledOptions.indexOf(correctAnswer),
    element,
    explanation: `정답은 ${correctAnswer}입니다.`,
  };
}

// 유형 7: 주기와 족 문제
function generateType7Question(element: ExtendedElement): QuizQuestion {
  const correct = `${element.period}주기 ${element.group}족`;
  const options = [correct];

  // 잘못된 옵션 생성
  options.push(`${element.period + 1}주기 ${element.group}족`);
  options.push(`${element.period}주기 ${element.group + 1}족`);
  options.push(`${element.period - 1}주기 ${element.group}족`);

  const shuffledOptions = shuffle(
    options.filter((o) => !o.includes("0주기") && !o.includes("0족"))
  );

  return {
    id: 7,
    type: 7,
    question: `${element.name}(${element.symbol})은(는) 주기율표 몇 주기 몇 족에 속하나요?`,
    options: shuffledOptions.slice(0, 4),
    correctAnswer: shuffledOptions.indexOf(correct),
    element,
    explanation: `${element.name}은(는) ${correct}에 속합니다.`,
  };
}

// 유형 8: 최외각 전자 수 문제
function generateType8Question(element: ExtendedElement): QuizQuestion {
  const correct = getValenceElectrons(element.atomicNumber);
  const options = [
    correct.toString(),
    (correct - 1).toString(),
    (correct + 1).toString(),
    (correct + 2).toString(),
  ].filter((n) => parseInt(n) > 0 && parseInt(n) <= 8);

  const shuffledOptions = shuffle(options);

  return {
    id: 8,
    type: 8,
    question: `${element.name}(${element.symbol})의 최외각 전자 수는?`,
    options: shuffledOptions,
    correctAnswer: shuffledOptions.indexOf(correct.toString()),
    element,
    explanation: `${element.name}의 최외각 전자 수는 ${correct}개입니다.`,
  };
}

// 퀴즈 생성 함수
export function generateQuiz(count: number, types?: number[]): QuizQuestion[] {
  const questions: QuizQuestion[] = [];
  const availableTypes = types || [1, 2, 3, 4, 5, 6, 7, 8];

  for (let i = 0; i < count; i++) {
    const element = getRandomElement();
    const type =
      availableTypes[Math.floor(Math.random() * availableTypes.length)];

    let question: QuizQuestion;
    switch (type) {
      case 1:
        question = generateType1Question(element);
        break;
      case 2:
        question = generateType2Question(element);
        break;
      case 3:
        question = generateType3Question(element);
        break;
      case 4:
        question = generateType4Question(element);
        break;
      case 5:
        question = generateType5Question(element);
        break;
      case 6:
        question = generateType6Question(element);
        break;
      case 7:
        question = generateType7Question(element);
        break;
      case 8:
        question = generateType8Question(element);
        break;
      default:
        question = generateType1Question(element);
    }

    question.id = i + 1;
    questions.push(question);
  }

  return questions;
}

// 기본 학습 모드: 10문제
export function generatePracticeQuiz(): QuizQuestion[] {
  return generateQuiz(10);
}

// 모의고사 모드: 32문제
export function generateMockExam(): QuizQuestion[] {
  return generateQuiz(32);
}
