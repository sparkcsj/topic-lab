// PRD 부록 C: S-07 ② 데이터 단계에 예시로 보여 줄 출처와 도구
export const DATA_SOURCES: { name: string; area: string; note: string; url?: string }[] = [
  { name: '공공데이터포털', area: '전 분야', note: '회원가입 후 API 키 발급 가능', url: 'https://www.data.go.kr' },
  { name: 'KOSIS 국가통계포털', area: '인구·경제·사회·교육', note: '표를 엑셀로 내려받기 쉬움', url: 'https://kosis.kr' },
  { name: '기상자료개방포털', area: '날씨·기후', note: '지역·기간 선택 후 CSV', url: 'https://data.kma.go.kr' },
  { name: '에어코리아', area: '대기질', note: '미세먼지', url: 'https://www.airkorea.or.kr' },
  { name: '서울 열린데이터광장', area: '교통·생활', note: '따릉이, 지하철 등', url: 'https://data.seoul.go.kr' },
  { name: 'TAAS 교통사고분석시스템', area: '교통안전', note: '지역별 사고', url: 'https://taas.koroad.or.kr' },
  { name: '한국관광 데이터랩', area: '관광', note: '방문객 통계', url: 'https://datalab.visitkorea.or.kr' },
  { name: 'NEIS 교육정보 개방 포털', area: '교육', note: '급식, 학사일정', url: 'https://open.neis.go.kr' },
  { name: '국토교통 통계누리', area: '교통·주택', note: '자동차 등록, 주택 통계', url: 'https://stat.molit.go.kr' },
  { name: 'Kaggle / UCI', area: '연습용 데이터셋', note: '영어, 학습용', url: 'https://www.kaggle.com/datasets' },
  { name: 'Teachable Machine', area: '코딩 없는 AI', note: '이미지·소리·자세 분류. 사람 얼굴·목소리는 쓰지 않기', url: 'https://teachablemachine.withgoogle.com' },
  { name: 'Orange 데이터 마이닝', area: '코딩 없는 머신러닝', note: '블록 연결로 분류·군집', url: 'https://orangedatamining.com' },
  { name: '구글 시트 + Looker Studio', area: '코딩 없는 대시보드', note: '학교 계정으로 사용' },
  { name: '직접 수집 (설문·관찰)', area: '학교생활', note: '익명으로 수집, 개인정보 금지' },
];

export const METHOD_EXAMPLES: Record<'엑셀' | '기초' | '심화', { method: string; tools: string }[]> = {
  엑셀: [
    { method: '월별·지역별 평균을 피벗 테이블로 구하고 꺾은선 그래프로 비교', tools: '엑셀 또는 구글 시트' },
    { method: '두 항목의 분산형 차트를 그려 관계가 있는지 살펴보기', tools: '구글 시트' },
    { method: '이미지·소리를 모아 분류 모델을 학습시키고 정확도 확인', tools: 'Teachable Machine' },
    { method: '블록을 연결해 분류 모델을 만들고 결과 비교', tools: 'Orange 데이터 마이닝' },
  ],
  기초: [
    { method: 'pandas로 불러와 그룹별 평균을 구하고 막대그래프로 비교', tools: '구글 코랩, pandas, matplotlib' },
    { method: '두 변수의 상관계수를 구하고 산점도 그리기', tools: '구글 코랩, pandas, seaborn' },
    { method: '입력한 기록을 저장하고 그래프로 보여 주는 간단한 웹페이지', tools: 'HTML/JS 또는 Streamlit' },
  ],
  심화: [
    { method: '회귀 모델로 값을 예측하고 오차(MAE)로 평가', tools: 'scikit-learn' },
    { method: '분류 모델 2~3개를 학습시켜 정확도 비교', tools: 'scikit-learn' },
    { method: '분석 결과를 직접 조작해 볼 수 있는 대시보드 웹앱', tools: 'Streamlit, plotly' },
  ],
};
