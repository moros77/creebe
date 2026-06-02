import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { ZodError, z } from 'zod';

import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendLoginCode } from '@/lib/telegram';

const requestSchema = z.object({
  phoneNumber: z.string().min(6, '전화번호를 입력해 주세요.'),
});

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
        error: '전화번호 형식이 올바르지 않습니다.',
        issues: error instanceof ZodError ? error.issues : undefined,
      },
      { status: 400 },
    );
  }

  try {
    const result = await sendLoginCode(body.phoneNumber);

    await prisma.telegramLoginAttempt.create({
      data: {
        userId: session.user.id,
        phoneNumber: body.phoneNumber,
        phoneCodeHash: result.phoneCodeHash,
      },
    });

    return NextResponse.json({
      phoneNumber: body.phoneNumber,
      isCodeViaApp: result.isCodeViaApp,
    });
  } catch (error) {
    console.error('텔레그램 인증코드 전송 실패:', error);
    return NextResponse.json({ error: '인증코드 전송 중 오류가 발생했습니다.' }, { status: 500 });
  }
}
