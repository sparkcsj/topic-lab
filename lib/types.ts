// 앱 전체에서 쓰는 값과 데이터 모양 (PRD 2·4·11장)

export const FIELDS = ['공학', '자연·의약', '경영·경제', '인문·사회', '교육', '예체능'] as const;
export const OUTPUTS = ['보고서', '시각화', '웹앱', 'AI'] as const;
export const LEVELS = ['엑셀', '기초', '심화'] as const; // 엑셀 < 파이썬 기초 < 파이썬 심화
export const SUBJECTS = ['정보', '데이터과학'] as const;

export type Field = (typeof FIELDS)[number];
export type Output = (typeof OUTPUTS)[number];
export type Level = (typeof LEVELS)[number];
export type Subject = (typeof SUBJECTS)[number];
export type TopicSubject = Subject | '공통';

export const LEVEL_LABEL: Record<Level, string> = {
  엑셀: '엑셀',
  기초: '파이썬 기초',
  심화: '파이썬 심화',
};

export type Topic = {
  id: string;
  title: string;
  subject: TopicSubject;
  fields: Field[];
  outputs: Output[];
  level: Level;
  sampleQuestion: string;
  dataSources: string;
  searchWords: string; // 데이터 사이트에서 검색할 낱말
  dataColumns: string; // 필요한 항목(열) 예시
  isHidden: boolean;
};

export type Showcase = {
  id: string;
  title: string;
  subject: TopicSubject;
  fields: Field[];
  output: Output;
  summary: string;
  question: string;
  dataSource: string;
};

// 학생 정보: 수강반, 번호, 닉네임만 (이름·이메일·학번 없음)
export type Profile = {
  className: string;
  subject: Subject;
  number: number;
  nickname: string;
  consentedAt: string;
};

export type Interests = {
  fields: Field[];
  outputs: Output[];
  level: Level | null;
};

export type Status =
  | 'not_started'
  | 'drafting'
  | 'submitted'
  | 'revision_requested'
  | 'in_progress'
  | 'completed';

export const STATUS_LABEL: Record<Status, string> = {
  not_started: '미시작',
  drafting: '작성 중',
  submitted: '제출',
  revision_requested: '보완요청',
  in_progress: '제작 중',
  completed: '완성',
};

export type AiStep = 'question' | 'data' | 'method' | 'checklist';
export type WizardStep = 'question' | 'data' | 'method';
export const WIZARD_STEPS: WizardStep[] = ['question', 'data', 'method'];

export type Answer = 'yes' | 'unsure' | 'no';
export type ChecklistResult = 'green' | 'yellow' | 'red';

export type Project = {
  topicId: string | null;
  title: string;
  question: string;
  questionHint: string; // [조금 바꿔서 시작]일 때 회색 예시로 보여 줄 탐구 질문
  dataSource: string;
  dataUrl: string;
  dataColumns: string;
  method: string;
  tools: string;
  outputDesc: string;
  motivation: string;
  weeklyPlan: string[];
  aiUsedSteps: AiStep[];
  wizardDone: WizardStep[];
  status: Status;
  checklistAnswers: Partial<Record<string, Answer>>;
  checklistScore: number | null;
  checklistResult: ChecklistResult | null;
  checklistStale: boolean;
  submittedAt: string | null;
  updatedAt: string;
  needHelp: boolean; // 🙋 (추천 3개 미만 등)
};

export type RevisionReason = 'step' | 'submit' | 'resubmit';
export type Revision = {
  field: string;
  oldValue: string;
  newValue: string;
  reason: RevisionReason;
  createdAt: string;
};

export type BadgeCode = 'explorer' | 'validator' | 'designer' | 'helper' | 'sharer' | 'recorder' | 'finisher';

// 한 학생의 모든 기록. 지금은 브라우저(localStorage)에, 1-B 단계부터는 DB에 저장.
export type StudentData = {
  version: 1;
  profile: Profile | null;
  interests: Interests;
  project: Project;
  revisions: Revision[];
  committed: Record<string, string>; // 수정 이력 비교용: 마지막으로 [다음]/제출한 값
  badges: Partial<Record<BadgeCode, string>>; // 배지 코드 → 획득 시각
  recSeed: number; // 추천 동점 섞기용 (화면이 바뀔 때마다 순서가 흔들리지 않게)
  recPage: number;
  lastPath: string; // [이어서 하기]
  teacherComments: TeacherComment[]; // 보완요청 (읽기 전용, 정식 버전에서만)
};

export type TeacherComment = { id: string; comment: string; createdAt: string; resolvedAt: string | null };

// 수업 설정 (로컬 모드: 환경변수, 정식 버전: 서버의 학기 정보)
export type AppSettings = {
  weeks: number;
  popularity: Record<string, number>; // 같은 수강반에서 주제별 선택 인원 (추천 −1점)
};
