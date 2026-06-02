export type VideoMetadata = {
  title?: string | null;
  authorName?: string | null;
};

export const chunkText = (value: string, size: number) => {
  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < value.length) {
    chunks.push(value.slice(cursor, cursor + size));
    cursor += size;
  }
  return chunks;
};

export const buildTranslationPrompt = (
  transcript: string,
  metadata: VideoMetadata | null,
  additionalContext?: string,
) => {
  const lines = [
    '당신은 전문 번역가입니다. 아래 유튜브 영상의 영어 자막을 자연스러운 한국어로 번역해 주세요.',
    '번역 시 구어체보다 자연스러운 문장체를 사용하고, 핵심 의미가 명확히 전달되도록 정리합니다.',
    '필요하다면 문단을 나누어 가독성을 높이고, 전문 용어는 가능한 한 그대로 유지합니다.',
  ];

  if (metadata?.title) {
    lines.push(`영상 제목: ${metadata.title}`);
  }

  if (metadata?.authorName) {
    lines.push(`채널명: ${metadata.authorName}`);
  }

  if (additionalContext) {
    lines.push('추가 요청:');
    lines.push(additionalContext);
  }

  lines.push('---');
  lines.push('자막 원문:');
  lines.push(transcript);

  return lines.join('\n');
};
