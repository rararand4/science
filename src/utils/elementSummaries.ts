import { Element } from "../types/Element";

export function summarizeElement(element: Element) {
  // A deterministic, human-friendly summary that reads like an AI-generated note.
  const ionizationPhrase = (() => {
    switch (element.ionType) {
      case "cation":
        return `${element.symbol}는 주로 양이온을 형성합니다 (주된 전하: ${
          element.commonIonCharge > 0
            ? `+${element.commonIonCharge}`
            : element.commonIonCharge
        }).`;
      case "anion":
        return `${element.symbol}는 주로 음이온을 형성합니다 (주된 전하: ${element.commonIonCharge}).`;
      case "noble":
        return `${element.symbol}는 비활성 기체로 대체로 이온화되지 않습니다.`;
      default:
        return `${element.symbol}는 일반적으로 이온을 형성하지 않거나 다양한 산화 상태를 가질 수 있습니다.`;
    }
  })();

  const valence = element.electronConfig[element.electronConfig.length - 1];

  const features = [
    `원자번호: ${element.atomicNumber}`,
    `전자배치(껍질별): ${element.electronConfig.join(", ")}`,
    `원자가 전자 수: ${valence}`,
    `주기: ${element.period}주기, 족: ${element.group}족`,
    ionizationPhrase,
  ];

  const shortSummary = `${element.name} (${element.symbol}) — ${ionizationPhrase} ${element.name}은 ${element.group}족에 속하며 ${element.period}주기입니다.`;

  return {
    title: `${element.name} (${element.symbol}) 요약`,
    shortSummary,
    features,
    suggestedNote: `요약: ${shortSummary}\n\n특징:\n- ${features.join(
      "\n- "
    )}\n\n내 메모: `,
  };
}
