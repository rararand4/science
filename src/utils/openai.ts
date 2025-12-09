import { Element } from "../types/Element";

// 기본 요약 정보 생성 함수
function getDefaultSummary(element: Element) {
  return {
    title: `${element.name} (${element.symbol})`,
    shortSummary: `${element.name}은(는) 주기율표의 ${element.period}주기, ${element.group}족에 위치한 원소입니다. 원자번호 ${element.atomicNumber}번이며, ${element.ionType} 이온을 형성합니다.`,
    features: [
      `원자번호: ${element.atomicNumber}`,
      `주기: ${element.period}주기`,
      `족: ${element.group}족`,
      `이온 형태: ${element.ionType}`,
      `전자 배치: ${element.electronConfig.join(", ")}`,
    ],
    suggestedNote: `${element.name}에 대한 추가 정보를 직접 작성해보세요!`,
  };
}

// OpenAI API 없이 기본 정보만 사용 (비용 절약)
// OpenAI를 다시 활성화하려면 아래 주석을 읽어보세요
export async function generateOpenAISummary(element: Element) {
  console.log('OpenAI 비활성화됨 - 기본 정보 사용');
  return getDefaultSummary(element);
}

// OpenAI 활성화 방법:
// 1. Vercel Dashboard에서 OPENAI_API_KEY 환경 변수 설정
// 2. 이 파일의 generateOpenAISummary 함수를 백업 파일의 코드로 교체
// 3. OpenAI 계정에 결제 정보와 크레딧이 있는지 확인
