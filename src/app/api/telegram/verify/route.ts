import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { ZodError, z } from 'zod';

import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { completeLogin } from '@/lib/telegram';

const requestSchema = z.object({
  phoneNumber: z.string().min(6),
  code: z.string().min(3),
  password: z.string().optional(),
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
        error: '입력값을 확인해 주세요.',
        issues: error instanceof ZodError ? error.issues : undefined,
      },
      { status: 400 },
    );
  }

  const loginAttempt = await prisma.telegramLoginAttempt.findFirst({
    where: {
      userId: session.user.id,
      phoneNumber: body.phoneNumber,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  if (!loginAttempt) {
    return NextResponse.json({ error: '로그인 시도가 만료되었습니다.' }, { status: 410 });
  }

  try {
    const result = await completeLogin({
      phoneNumber: body.phoneNumber,
      phoneCodeHash: loginAttempt.phoneCodeHash,
      code: body.code,
      password: body.password,
    });

    await prisma.$transaction([
      prisma.telegramSession.updateMany({
        where: { userId: session.user.id },
        data: { isActive: false },
      }),
      prisma.telegramSession.create({
        data: {
          userId: session.user.id,
          sessionString: result.sessionString,
        },
      }),
      prisma.telegramLoginAttempt.deleteMany({
        where: { userId: session.user.id },
      }),
    ]);

    return NextResponse.json({
      telegramUserId: result.userId,
      username: result.username,
      firstName: result.firstName,
      lastName: result.lastName,
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'TELEGRAM_PASSWORD_REQUIRED') {
      return NextResponse.json({ error: '2단계 비밀번호가 필요합니다.' }, { status: 401 });
    }

    console.error('텔레그램 로그인 검증 실패:', error);
    return NextResponse.json({ error: '로그인 검증에 실패했습니다.' }, { status: 500 });
  }
}
