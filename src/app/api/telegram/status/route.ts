import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';

import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  const telegramSession = await prisma.telegramSession.findFirst({
    where: {
      userId: session.user.id,
      isActive: true,
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return NextResponse.json({
    authenticated: Boolean(telegramSession),
  });
}
