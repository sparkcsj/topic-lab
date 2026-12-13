// data/*.csv → lib/generated/*.json
// `npm run dev`, `npm run build` 전에 자동으로 실행된다.
// 엑셀에서 저장해 한글 인코딩(CP949)이 된 CSV도 읽는다.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from '../lib/csv';
import { toShowcases, toTopics } from '../lib/bank';

const root = join(__dirname, '..');

function readCsv(name: string) {
  const buf = readFileSync(join(root, 'data', name));
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    text = new TextDecoder('euc-kr').decode(buf);
    console.log(`ℹ️  ${name}: 엑셀 한글 인코딩(CP949)으로 읽었습니다.`);
  }
  return parseCsv(text);
}

const errors: string[] = [];
const topics = toTopics(readCsv('topic_bank.csv'), errors);
const showcases = toShowcases(readCsv('showcases.csv'), errors);
if (errors.length) {
  console.error('❌ CSV 파일에 고칠 곳이 있습니다:\n- ' + errors.join('\n- '));
  process.exit(1);
}
mkdirSync(join(root, 'lib/generated'), { recursive: true });
writeFileSync(join(root, 'lib/generated/topics.json'), JSON.stringify(topics, null, 1));
writeFileSync(join(root, 'lib/generated/showcases.json'), JSON.stringify(showcases, null, 1));
console.log(`✅ 주제 ${topics.length}개, 우수 사례 ${showcases.length}개를 읽었습니다.`);
