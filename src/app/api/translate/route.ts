import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { ZodError, z } from 'zod';

import { authOptions } from '@/lib/auth';
import { getGeminiModel } from '@/lib/gemini';
import { prisma } from '@/lib/prisma';
import { sendSavedMessage } from '@/lib/telegram';
import { chunkText, buildTranslationPrompt } from '@/lib/translate-helpers';
import {
  extractYouTubeId,
  fetchTranscriptText,
  fetchVideoMetadata,
} from '@/lib/youtube';

const requestSchema = z.object({
  youtubeUrl: z.string().url(),
  pushToTelegram: z.boolean().optional().default(true),
  additionalContext: z.string().optional(),
});

const MAX_PROMPT_CHARS = 6000;
const TELEGRAM_CHUNK_SIZE = 4000;

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }

  let body: z.infer<typeof requestSchema>;
  try {
    body = requestSchema.parse(await req.json());
  } catch (error) {
    return NextResponse.json(
      {
        error: '요청 본문 형식이 올바르지 않습니다.',
        issues: error instanceof ZodError ? error.issues : undefined,
      },
      { status: 400 },
    );
  }

  const { youtubeUrl, pushToTelegram, additionalContext } = body;

  const videoId = extractYouTubeId(youtubeUrl);
  if (!videoId) {
    return NextResponse.json({ error: '유효한 YouTube 링크가 아닙니다.' }, { status: 400 });
  }

  const transcript = await fetchTranscriptText(videoId);
  if (!transcript) {
    return NextResponse.json({ error: '자막을 가져오지 못했습니다.' }, { status: 404 });
  }

  const metadata = await fetchVideoMetadata(youtubeUrl);

  const trimmedTranscript =
    transcript.length > MAX_PROMPT_CHARS
      ? `${transcript.slice(0, MAX_PROMPT_CHARS)}... (생략)`
      : transcript;

  let translatedText = '';
  try {
    const model = getGeminiModel();
    const response = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: buildTranslationPrompt(trimmedTranscript, metadata, additionalContext),
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        topP: 0.8,
        topK: 40,
      },
    });

    translatedText = response.response?.text()?.trim() ?? '';
  } catch (error) {
    console.error('Gemini 요청 실패:', error);
    return NextResponse.json({ error: '번역 처리 중 오류가 발생했습니다.' }, { status: 500 });
  }

  if (!translatedText) {
    return NextResponse.json({ error: '번역 결과가 비어 있습니다.' }, { status: 500 });
  }

  const userId = session.user.id;
  const telegramMessageIds: number[] = [];

  if (pushToTelegram) {
    const activeTelegramSession = await prisma.telegramSession.findFirst({
      where: {
        userId,
        isActive: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    if (!activeTelegramSession) {
      return NextResponse.json({ error: '텔레그램 로그인이 필요합니다.' }, { status: 409 });
    }

    const headerLines = [
      `📺 YouTube 링크: ${youtubeUrl}`,
      metadata?.title ? `제목: ${metadata.title}` : undefined,
      metadata?.authorName ? `채널: ${metadata.authorName}` : undefined,
      '',
      '📝 번역 내용:',
    ].filter(Boolean) as string[];

    const messageChunks = [
      headerLines.join('\n'),
      ...chunkText(translatedText, TELEGRAM_CHUNK_SIZE),
    ];

    for (const chunk of messageChunks) {
      const { messageId } = await sendSavedMessage({
        sessionString: activeTelegramSession.sessionString,
        message: chunk,
      });
      if (typeof messageId === 'number') {
        telegramMessageIds.push(messageId);
      }
    }
  }

  await prisma.translationLog.create({
    data: {
      userId,
      youtubeUrl,
      sourceLanguage: 'en',
      originalText: trimmedTranscript,
      translatedText,
      telegramMessageId:
        telegramMessageIds.length > 0 ? telegramMessageIds.join(',') : null,
    },
  });

  return NextResponse.json({
    youtubeUrl,
    metadata,
    translatedText,
    telegramMessageIds,
  });
}
