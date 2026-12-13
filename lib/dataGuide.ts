// ② 데이터 단계: 주제에 맞는 데이터 사이트와 찾는 순서
// match: 주제 은행의 "추천 데이터" 글에 이 낱말이 있으면 이 사이트를 보여 준다
// topicWords: 학생이 직접 적은 주제·질문에 이 낱말이 있으면 이 사이트를 추천한다
import type { Topic } from './types';

export type Source = { id: string; name: string; url: string; match: string[]; topicWords: string[]; steps: string[] };

export const SOURCES: Source[] = [
  { id: 'kma', name: '기상자료개방포털', url: 'https://data.kma.go.kr', match: ['기상', '날씨'], topicWords: ['날씨', '기온', '강수', '비 ', '비가', '눈', '더위', '열대야', '폭염', '기후', '습도', '바람'],
    steps: ['위 메뉴 [데이터] → [기상관측] → [지상] → [종관기상관측(ASOS)]', '지점(우리 지역)과 기간을 고르고 [조회]', '[CSV] 버튼으로 내려받기 (로그인 필요할 수 있음)'] },
  { id: 'air', name: '에어코리아', url: 'https://www.airkorea.or.kr', match: ['에어코리아', '대기오염'], topicWords: ['미세먼지', '대기', '공기', '황사', '오존'],
    steps: ['[통계정보] → [최종확정 측정자료 조회]', '지역·측정소·기간 선택', '엑셀로 내려받기'] },
  { id: 'kosis', name: 'KOSIS 국가통계포털', url: 'https://kosis.kr', match: ['KOSIS', '통계', '조사', '인구'], topicWords: ['인구', '출생', '출산', '실업', '물가', '가구', '청소년', '비만', '사교육', '독서', '소득', '고령', '결혼'],
    steps: ['맨 위 검색창에 아래 검색어 입력', '알맞은 통계표를 열고 [조회설정]에서 기간·지역 고르기', '[다운로드] → 엑셀 또는 CSV'] },
  { id: 'datago', name: '공공데이터포털', url: 'https://www.data.go.kr', match: ['공공데이터포털', '공공데이터', '상가정보', '충전소', '응급', '반려동물', '건강검진', '산불', '카드'], topicWords: ['버스', '충전소', '반려', '상가', '카페', '편의점', '병원', '응급', '주차', 'CCTV', '학원', '산불'],
    steps: ['검색창에 아래 검색어 입력', '[파일데이터] 탭에서 CSV 파일 고르기 (API보다 쉬워요)', '[다운로드] (회원가입 없이 되는 것이 많아요)'] },
  { id: 'seoul', name: '서울 열린데이터광장', url: 'https://data.seoul.go.kr', match: ['서울', '따릉이', '지하철'], topicWords: ['따릉이', '자전거', '지하철', '서울'],
    steps: ['검색창에 아래 검색어 입력', '데이터를 열고 [Sheet] 또는 [File] 탭', 'CSV 내려받기 (파일이 크면 한 달 치만)'] },
  { id: 'taas', name: 'TAAS 교통사고분석시스템', url: 'https://taas.koroad.or.kr', match: ['TAAS'], topicWords: ['교통사고', '사고', '교차로', '횡단보도'],
    steps: ['[사고분석] → [지역별 통계] 또는 [사고다발지역]', '시도·시군구·연도 고르기', '엑셀로 내려받기'] },
  { id: 'tour', name: '한국관광 데이터랩', url: 'https://datalab.visitkorea.or.kr', match: ['관광'], topicWords: ['관광', '여행', '방문객', '외국인'],
    steps: ['[관광 통계] 또는 [지역별 관광 현황] 메뉴', '지역·기간 고르기', '엑셀 다운로드'] },
  { id: 'neis', name: 'NEIS 교육정보 개방 포털', url: 'https://open.neis.go.kr', match: ['NEIS', '급식'], topicWords: ['급식', '학사일정', '시간표'],
    steps: ['[데이터셋] → [급식식단정보]', '시도교육청·학교 이름·기간 입력 후 [조회]', '[파일 다운로드] 또는 표 복사'] },
  { id: 'molit', name: '국토교통 통계누리', url: 'https://stat.molit.go.kr', match: ['국토교통 통계누리', '자동차 등록'], topicWords: ['자동차', '전기차', '등록'],
    steps: ['검색창에 아래 검색어 입력', '통계표에서 기간·지역 고르기', '엑셀 다운로드'] },
  { id: 'rt', name: '국토교통부 실거래가 공개시스템', url: 'https://rt.molit.go.kr', match: ['실거래가'], topicWords: ['아파트', '집값', '부동산', '전세', '월세'],
    steps: ['[조건별 자료제공] 메뉴', '아파트(매매)·기간·지역 고르기', '[CSV 다운] (한 번에 1년씩)'] },
  { id: 'lib', name: '도서관 정보나루', url: 'https://www.data4library.kr', match: ['도서관 정보나루'], topicWords: ['책', '도서', '독서', '대출'],
    steps: ['[인기대출도서] 메뉴', '기간·연령(청소년)·지역 고르기', '엑셀 다운로드'] },
  { id: 'kobis', name: '영화관입장권통합전산망 KOBIS', url: 'https://www.kobis.or.kr', match: ['KOBIS', '영화진흥위원회'], topicWords: ['영화', '관객', '박스오피스'],
    steps: ['[통계정보] → [박스오피스] 또는 [역대 박스오피스]', '기간 고르기', '엑셀 다운로드'] },
  { id: 'ecos', name: '한국은행 경제통계시스템 ECOS', url: 'https://ecos.bok.or.kr', match: ['ECOS', '한국은행'], topicWords: ['금리', '환율', '경제성장', 'GDP'],
    steps: ['[간편 검색]에 아래 검색어 입력', '기간 고르고 [조회]', '엑셀 다운로드'] },
  { id: 'hira', name: '건강보험심사평가원 보건의료빅데이터개방시스템', url: 'https://opendata.hira.or.kr', match: ['건강보험심사평가원', '심사평가원'], topicWords: ['병원', '진료', '질병', '의료'],
    steps: ['[의료통계정보] 또는 [병원·약국 찾기 데이터]', '질병·지역·기간 고르기', '엑셀 다운로드'] },
  { id: 'kamis', name: 'KAMIS 농산물유통정보', url: 'https://www.kamis.or.kr', match: ['KAMIS'], topicWords: ['배추', '농산물', '채소', '과일', '쌀'],
    steps: ['[가격정보] → [기간별 가격]', '품목·기간 고르기', '엑셀 다운로드'] },
  { id: 'price', name: '한국소비자원 참가격', url: 'https://www.price.go.kr', match: ['참가격', '소비자원'], topicWords: ['가격', '물가', '마트', '시장'],
    steps: ['[생필품 가격 비교] 메뉴', '품목과 판매점 종류 고르기', '표를 복사해 시트에 붙여 넣기'] },
  { id: 'food', name: '식품영양성분 데이터베이스', url: 'https://various.foodsafetykorea.go.kr/nutrient/', match: ['식품영양성분', '식품의약품안전처'], topicWords: ['영양', '칼로리', '열량', '식품'],
    steps: ['식품 이름으로 검색하거나 전체 자료 받기', '필요한 성분 열만 남기기', '엑셀 다운로드'] },
  { id: 'recycle', name: '자원순환정보시스템 (폐기물 통계)', url: 'https://www.recycling-info.or.kr', match: ['폐기물'], topicWords: ['재활용', '쓰레기', '폐기물'],
    steps: ['[통계정보] → [전국 폐기물 발생 및 처리 현황]', '연도 고르기', '엑셀 다운로드'] },
  { id: 'sports', name: 'KBO·K리그 공식 기록', url: 'https://www.koreabaseball.com', match: ['KBO', 'K리그'], topicWords: ['야구', '축구', '스포츠', '선수', '경기'],
    steps: ['[기록실] 메뉴 (K리그는 data.kleague.com)', '시즌·팀 고르기', '표를 드래그해 복사 → 구글 시트에 붙여 넣기'] },
  { id: 'kaggle', name: 'Kaggle (연습용 데이터셋)', url: 'https://www.kaggle.com/datasets', match: ['Kaggle', 'MNIST', 'UCI', 'Iris', '데이터셋'], topicWords: ['AI', '분류', '예측', '머신러닝', '모델'],
    steps: ['검색창에 아래 검색어(영어) 입력', '내려받은 사람이 많은 데이터셋 고르기', '[Download] (구글 계정 로그인 필요). 영어 열 이름은 제미나이에게 뜻을 물어보세요'] },
  { id: 'aihub', name: 'AI Hub', url: 'https://aihub.or.kr', match: ['한국어 감성', '감성 데이터셋', '리뷰 데이터셋'], topicWords: ['감성', '감정', '리뷰', '문장'],
    steps: ['검색창에 아래 검색어 입력', '데이터 소개에서 크기·형식 확인', '내려받기는 가입·승인이 필요해 하루 걸릴 수 있어요. 급하면 Kaggle에서 같은 검색'] },
  { id: 'tm', name: 'Teachable Machine', url: 'https://teachablemachine.withgoogle.com', match: ['Teachable Machine'], topicWords: ['이미지', '사진', '소리', '자세'],
    steps: ['[시작하기] → 이미지 또는 오디오 프로젝트', '분류마다 사진·소리를 20개 이상 직접 모으기 (사람 얼굴·목소리 제외)', '[모델 학습시키기]'] },
  { id: 'orange', name: 'Orange 데이터 마이닝', url: 'https://orangedatamining.com', match: ['Orange'], topicWords: [],
    steps: ['프로그램 설치', '[File] 위젯으로 CSV 불러오기', '분류 위젯을 연결해 결과 비교'] },
  { id: 'survey', name: '구글 설문지 (직접 수집)', url: 'https://forms.google.com', match: ['설문', '직접', '구글 설문'], topicWords: ['우리 반', '우리 학교', '설문', '학생들'],
    steps: ['이름·학번을 묻지 않는 익명 설문 만들기', '숫자로 답하는 문항(1~5점, 시간 등)을 넣기', '[응답] → [스프레드시트에 연결]하면 데이터가 표로 정리돼요'] },
];

export function sourcesForTopic(topic: Topic | undefined, text: string): Source[] {
  const out: Source[] = [];
  const add = (s: Source) => !out.includes(s) && out.push(s);
  if (topic) for (const s of SOURCES) if (s.match.some((m) => topic.dataSources.includes(m))) add(s);
  const t = ' ' + text + ' ';
  for (const s of SOURCES) if (s.topicWords.some((w) => t.includes(w))) add(s);
  if (!out.length) {
    add(SOURCES.find((s) => s.id === 'datago')!);
    add(SOURCES.find((s) => s.id === 'kosis')!);
  }
  return out.slice(0, 4);
}

// 직접 적은 주제에서 검색어 뽑기: 조사·흔한 말을 빼고 앞의 낱말 2~3개
export function guessSearchWords(title: string): string {
  const stop = ['우리', '나의', '분석', '관계', '비교', '변화', '영향', '패턴', '요인', '예측', '만들기', '프로젝트', '탐구', '현황'];
  return title
    .replace(/[^가-힣A-Za-z0-9 ]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/(과|와|의|을|를|이|가|은|는|에서|으로|로)$/, ''))
    .filter((w) => w.length >= 2 && !stop.includes(w))
    .slice(0, 3)
    .join(' ');
}
