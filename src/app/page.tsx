'use client';

import { useEffect, useState } from 'react';
import { signIn, signOut, useSession } from 'next-auth/react';

type TranslationResponse = {
  youtubeUrl: string;
  translatedText: string;
  metadata?: {
    title?: string;
    authorName?: string;
  } | null;
  telegramMessageIds?: number[];
};

type ApiError = {
  error?: string;
};

export default function HomePage() {
  const { data: session, status } = useSession();

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [sendToTelegram, setSendToTelegram] = useState(true);
  const [translationResult, setTranslationResult] = useState<TranslationResponse | null>(null);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);

  const [telegramStatus, setTelegramStatus] = useState<'unknown' | 'connected' | 'disconnected'>(
    'unknown',
  );
  const [telegramMessage, setTelegramMessage] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [twoFaPassword, setTwoFaPassword] = useState('');
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [codeRequested, setCodeRequested] = useState(false);

  useEffect(() => {
    if (status === 'authenticated') {
      refreshTelegramStatus();
    } else if (status === 'unauthenticated') {
      setTelegramStatus('unknown');
      setTranslationResult(null);
    }
  }, [status]);

  const refreshTelegramStatus = async () => {
    try {
      const response = await fetch('/api/telegram/status', {
        cache: 'no-store',
      });
      const data = (await response.json()) as { authenticated?: boolean };
      setTelegramStatus(data.authenticated ? 'connected' : 'disconnected');
    } catch (error) {
      console.error('텔레그램 상태 확인 실패', error);
      setTelegramStatus('disconnected');
    }
  };

  const handleSendCode = async () => {
    setTelegramMessage(null);
    setIsSendingCode(true);
    try {
      const response = await fetch('/api/telegram/send-code', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ phoneNumber }),
      });

      if (!response.ok) {
        const error = (await response.json()) as ApiError;
        throw new Error(error.error ?? '인증코드 전송에 실패했습니다.');
      }

      setTelegramMessage('인증코드를 전송했습니다. 텔레그램 앱 또는 SMS를 확인해 주세요.');
      setCodeRequested(true);
    } catch (error) {
      setTelegramMessage(error instanceof Error ? error.message : '인증코드 전송 중 오류가 발생했습니다.');
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyCode = async () => {
    setTelegramMessage(null);
    setIsVerifyingCode(true);
    try {
      const response = await fetch('/api/telegram/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber,
          code: verificationCode,
          password: twoFaPassword || undefined,
        }),
      });

      if (!response.ok) {
        const error = (await response.json()) as ApiError;
        throw new Error(error.error ?? '로그인 검증에 실패했습니다.');
      }

      setTelegramMessage('텔레그램 계정 연결이 완료되었습니다.');
      setTelegramStatus('connected');
      setVerificationCode('');
      setTwoFaPassword('');
      setCodeRequested(false);
    } catch (error) {
      setTelegramMessage(error instanceof Error ? error.message : '로그인 검증 중 오류가 발생했습니다.');
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleTelegramLogout = async () => {
    setTelegramMessage(null);
    try {
      const response = await fetch('/api/telegram/logout', {
        method: 'POST',
      });

      if (!response.ok) {
        const error = (await response.json()) as ApiError;
        throw new Error(error.error ?? '로그아웃에 실패했습니다.');
      }

      setTelegramMessage('텔레그램 연결을 해제했습니다.');
      setTelegramStatus('disconnected');
    } catch (error) {
      setTelegramMessage(error instanceof Error ? error.message : '로그아웃 중 오류가 발생했습니다.');
    }
  };

  const handleTranslate = async () => {
    setTranslationResult(null);
    setTranslationError(null);
    setIsTranslating(true);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          youtubeUrl,
          pushToTelegram: sendToTelegram,
          additionalContext: additionalContext || undefined,
        }),
      });

      if (!response.ok) {
        const error = (await response.json()) as ApiError;
        throw new Error(error.error ?? '번역을 실행할 수 없습니다.');
      }

      const data = (await response.json()) as TranslationResponse;
      setTranslationResult(data);
      setTelegramMessage(
        sendToTelegram
          ? '번역 결과를 텔레그램 저장된 메시지에 기록했습니다.'
          : '번역이 완료되었습니다. (텔레그램 전송 안 함)'
      );
    } catch (error) {
      setTranslationError(error instanceof Error ? error.message : '번역 처리 중 오류가 발생했습니다.');
    } finally {
      setIsTranslating(false);
    }
  };

  const handleSignIn = () => signIn('google');
  const handleSignOut = () => signOut();

  const isAuthenticated = status === 'authenticated';

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-4 py-10">
        <header className="flex flex-col gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold">UTO Tele – YouTube → Gemini → Telegram</h1>
            <p className="text-sm text-slate-400">
              유튜브 링크를 입력하면 제미나이로 한글 번역 후 텔레그램 저장 메시지에 기록합니다.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <div className="text-right text-sm">
                  <p className="font-medium">{session?.user?.name ?? session?.user?.email}</p>
                  <p className="text-slate-400">Google 로그인</p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-md border border-slate-700 px-3 py-2 text-sm font-medium hover:border-slate-500"
                >
                  로그아웃
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400"
              >
                Google 로그인
              </button>
            )}
          </div>
        </header>

        {!isAuthenticated && (
          <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-6">
            <h2 className="text-lg font-semibold">접근 권한 필요</h2>
            <p className="mt-2 text-sm text-slate-400">
              구글 계정으로 로그인하면 번역과 텔레그램 연동 기능을 사용할 수 있습니다.
            </p>
          </section>
        )}

        {isAuthenticated && (
          <div className="flex flex-col gap-10">
            <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">텔레그램 계정 연결 상태</h2>
                <span
                  className={`text-xs font-medium uppercase ${
                    telegramStatus === 'connected'
                      ? 'text-emerald-400'
                      : telegramStatus === 'disconnected'
                      ? 'text-amber-400'
                      : 'text-slate-400'
                  }`}
                >
                  {telegramStatus === 'connected'
                    ? 'Connected'
                    : telegramStatus === 'disconnected'
                    ? 'Not connected'
                    : 'Loading...'}
                </span>
              </div>

              <div className="mt-4 space-y-4">
                {telegramStatus !== 'connected' && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="flex flex-col gap-2 text-sm">
                        <span className="text-slate-300">전화번호 (국가코드 포함)</span>
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(event) => setPhoneNumber(event.target.value)}
                          placeholder="예: +821012345678"
                          className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleSendCode}
                        disabled={isSendingCode || phoneNumber.trim().length < 6}
                        className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                      >
                        {isSendingCode ? '전송 중...' : '인증코드 전송'}
                      </button>
                      {codeRequested && (
                        <span className="text-xs text-slate-400">
                          인증코드가 도착하지 않았다면 1분 후 다시 시도하세요.
                        </span>
                      )}
                    </div>

                    {codeRequested && (
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <label className="flex flex-col gap-2 text-sm">
                          <span className="text-slate-300">6자리 인증코드</span>
                          <input
                            type="text"
                            value={verificationCode}
                            onChange={(event) => setVerificationCode(event.target.value)}
                            placeholder="12345"
                            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col gap-2 text-sm">
                          <span className="text-slate-300">2단계 비밀번호 (있는 경우)</span>
                          <input
                            type="password"
                            value={twoFaPassword}
                            onChange={(event) => setTwoFaPassword(event.target.value)}
                            placeholder="설정되어 있다면 입력"
                            className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={handleVerifyCode}
                          disabled={isVerifyingCode || verificationCode.trim().length < 3}
                          className="sm:col-span-2 rounded-md bg-emerald-500 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                        >
                          {isVerifyingCode ? '연결 중...' : '텔레그램 연결 완료'}
                        </button>
                      </div>
                    )}
                  </>
                )}

                {telegramStatus === 'connected' && (
                  <div className="flex flex-col gap-4 rounded-md border border-slate-800 bg-slate-950 p-4">
                    <p className="text-sm text-slate-300">텔레그램 계정이 연결되었습니다. 번역 결과가 자동으로 저장됩니다.</p>
                    <button
                      type="button"
                      onClick={handleTelegramLogout}
                      className="self-start rounded-md border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-red-400 hover:text-red-300"
                    >
                      연결 해제
                    </button>
                  </div>
                )}

                {telegramMessage && (
                  <div className="rounded-md border border-slate-700 bg-slate-950 p-3 text-sm text-slate-300">
                    {telegramMessage}
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-lg border border-slate-800 bg-slate-900/60 p-6">
              <h2 className="text-lg font-semibold">YouTube 번역 요청</h2>
              <div className="mt-4 grid gap-4">
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">YouTube 링크</span>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(event) => setYoutubeUrl(event.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-2 text-sm">
                  <span className="text-slate-300">번역 시 참고할 추가 요청 (선택)</span>
                  <textarea
                    value={additionalContext}
                    onChange={(event) => setAdditionalContext(event.target.value)}
                    rows={3}
                    className="rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm focus:border-indigo-400 focus:outline-none"
                    placeholder="예: 기술 용어는 영어를 병기해 주세요."
                  />
                </label>
                <label className="flex items-center gap-3 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={sendToTelegram}
                    onChange={(event) => setSendToTelegram(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-700 bg-slate-950"
                  />
                  번역 결과를 텔레그램 저장 메시지에 자동 전송
                </label>
                <button
                  type="button"
                  onClick={handleTranslate}
                  disabled={isTranslating || youtubeUrl.trim().length === 0}
                  className="rounded-md bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 disabled:cursor-not-allowed disabled:bg-slate-700"
                >
                  {isTranslating ? '번역 중...' : '번역 실행'}
                </button>
              </div>

              {translationError && (
                <p className="mt-4 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                  {translationError}
                </p>
              )}

              {translationResult && (
                <div className="mt-6 rounded-md border border-slate-800 bg-slate-950 p-4">
                  <div className="mb-3 text-sm text-slate-400">
                    <p>링크: {translationResult.youtubeUrl}</p>
                    {translationResult.metadata?.title && <p>제목: {translationResult.metadata.title}</p>}
                    {translationResult.metadata?.authorName && (
                      <p>채널: {translationResult.metadata.authorName}</p>
                    )}
                    {translationResult.telegramMessageIds && translationResult.telegramMessageIds.length > 0 && (
                      <p>텔레그램 메시지 ID: {translationResult.telegramMessageIds.join(', ')}</p>
                    )}
                  </div>
                  <article className="whitespace-pre-wrap text-sm leading-6 text-slate-100">
                    {translationResult.translatedText}
                  </article>
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
