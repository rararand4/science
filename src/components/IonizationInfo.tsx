import React from 'react';
import { Element } from '../types/Element';
import { Info, Zap, CircleDot } from 'lucide-react';
import { LewisDotStructure } from './LewisDotStructure';

interface IonizationInfoProps {
  element: Element;
}

export function IonizationInfo({ element }: IonizationInfoProps) {
  const getIonTypeInfo = () => {
    switch (element.ionType) {
      case 'cation':
        return {
          title: '양이온 (Cation)',
          description: `${element.name}는 ${Math.abs(element.commonIonCharge)}개의 전자를 잃어 양이온이 됩니다.`,
          color: 'blue',
          reason: `${element.group}족 원소는 최외각 전자를 잃어 안정한 전자 배치를 이루려는 경향이 있습니다.`,
        };
      case 'anion':
        return {
          title: '음이온 (Anion)',
          description: `${element.name}는 ${Math.abs(element.commonIonCharge)}개의 전자를 얻어 음이온이 됩니다.`,
          color: 'purple',
          reason: `${element.group}족 원소는 전자를 얻어 8전자 규칙을 만족하려는 경향이 있습니다.`,
        };
      case 'noble':
        return {
          title: '비활성 기체 (Noble Gas)',
          description: `${element.name}는 이미 안정한 전자 배치를 가지고 있어 이온화되지 않습니다.`,
          color: 'green',
          reason: '최외각 전자가 완전히 채워져 있어 화학적으로 매우 안정합니다.',
        };
      case 'neutral':
        return {
          title: '중성 원자',
          description: `${element.name}는 일반적으로 이온을 형성하지 않습니다.`,
          color: 'gray',
          reason: '전자를 잃거나 얻는 것보다 공유 결합을 통해 안정화되는 경향이 있습니다.',
        };
    }
  };

  const info = getIonTypeInfo();
  const ionSymbol = element.commonIonCharge !== 0
    ? `${element.symbol}${Math.abs(element.commonIonCharge) > 1 ? Math.abs(element.commonIonCharge) : ''}${element.commonIonCharge > 0 ? '+' : element.commonIonCharge < 0 ? '-' : ''}`
    : element.symbol;

  const getColorClasses = () => {
    switch (element.ionType) {
      case 'cation':
        return { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-600', textDark: 'text-blue-800', textMedium: 'text-blue-700' };
      case 'anion':
        return { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-600', textDark: 'text-purple-800', textMedium: 'text-purple-700' };
      case 'noble':
        return { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-600', textDark: 'text-green-800', textMedium: 'text-green-700' };
      default:
        return { bg: 'bg-amber-50', border: 'border-amber-200', text: 'text-amber-600', textDark: 'text-amber-800', textMedium: 'text-amber-700' };
    }
  };

  const colorClasses = getColorClasses();

  return (
    <div className="space-y-6">
      <div className={`${colorClasses.bg} ${colorClasses.border} border rounded-lg p-4`}>
        <div className="flex items-start space-x-3">
          <CircleDot className={`h-6 w-6 ${colorClasses.text} mt-0.5 flex-shrink-0`} />
          <div>
            <h3 className={`font-bold ${colorClasses.textDark} text-lg mb-2`}>{info.title}</h3>
            <p className={colorClasses.textMedium}>{info.description}</p>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-slate-50 to-blue-50 border border-slate-200 rounded-lg p-6">
        <h4 className="font-semibold text-slate-800 mb-4 text-center">루이스 전자점식 (Lewis Dot Structure)</h4>
        <div className="flex justify-center items-center">
          <LewisDotStructure element={element} />
        </div>
        <p className="text-xs text-gray-600 text-center mt-3">
          루이스 전자점식은 중성 원자의 원자가 전자만 표시합니다
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-lg p-4 border border-slate-200 shadow-sm">
          <div className="flex items-center space-x-2 mb-2">
            <Info className="h-5 w-5 text-slate-600" />
            <h4 className="font-semibold text-gray-800">기본 정보</h4>
          </div>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">원자번호:</dt>
              <dd className="font-medium">{element.atomicNumber}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">양성자:</dt>
              <dd className="font-medium">{element.protons}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">중성자:</dt>
              <dd className="font-medium">{element.neutrons}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">전자:</dt>
              <dd className="font-medium">{element.electronConfig.reduce((a, b) => a + b, 0)}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200 shadow-sm">
          <div className="flex items-center space-x-2 mb-2">
            <Zap className="h-5 w-5 text-blue-600" />
            <h4 className="font-semibold text-gray-800">이온 정보</h4>
          </div>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-gray-600">이온 기호:</dt>
              <dd className="font-medium">{ionSymbol}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">이온 전하:</dt>
              <dd className="font-medium">
                {element.commonIonCharge > 0 ? '+' : element.commonIonCharge < 0 ? '' : ''}
                {element.commonIonCharge !== 0 ? element.commonIonCharge : '0'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">주기:</dt>
              <dd className="font-medium">{element.period}주기</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-gray-600">족:</dt>
              <dd className="font-medium">{element.group}족</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className={`${colorClasses.bg} ${colorClasses.border} border rounded-lg p-4 shadow-sm`}>
        <h4 className={`font-semibold ${colorClasses.textDark} mb-2`}>이온화 이유</h4>
        <p className={`${colorClasses.textMedium} text-sm`}>{info.reason}</p>
      </div>

      <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-lg p-4 shadow-sm">
        <h4 className="font-semibold text-purple-800 mb-2">전자 배치</h4>
        <p className="text-purple-700 text-sm">
          중성 원자: {element.electronConfig.join(', ')}
        </p>
        {element.ionType === 'cation' && (
          <p className="text-purple-700 text-sm mt-1">
            이온: {element.electronConfig.slice(0, -1).join(', ') || '전자 없음'}
          </p>
        )}
        {element.ionType === 'anion' && (
          <p className="text-purple-700 text-sm mt-1">
            이온: {element.electronConfig.slice(0, -1).join(', ')}, {element.electronConfig[element.electronConfig.length - 1] + Math.abs(element.commonIonCharge)}
          </p>
        )}
      </div>
    </div>
  );
}
