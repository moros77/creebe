import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { Api } from 'telegram/tl';

const ensureTelegramCredentials = () => {
  const apiId = Number(process.env.TELEGRAM_API_ID ?? '');
  const apiHash = process.env.TELEGRAM_API_HASH;

  if (!apiId || Number.isNaN(apiId) || !apiHash) {
    throw new Error('TELEGRAM_API_ID 또는 TELEGRAM_API_HASH가 설정되지 않았습니다.');
  }

  return { apiId, apiHash };
};

const createClient = (session?: string) => {
  const { apiId, apiHash } = ensureTelegramCredentials();
  const stringSession = new StringSession(session ?? '');
  const client = new TelegramClient(
    stringSession,
    apiId,
    apiHash,
    {
      connectionRetries: 5,
    },
  );

  return { client, stringSession };
};

export const sendLoginCode = async (phoneNumber: string) => {
  const { apiId, apiHash } = ensureTelegramCredentials();
  const { client } = createClient();
  await client.connect();
  try {
    return await client.sendCode({ apiId, apiHash }, phoneNumber);
  } finally {
    await client.disconnect();
  }
};

type CompleteLoginParams = {
  phoneNumber: string;
  phoneCodeHash: string;
  code: string;
  password?: string;
};

export const completeLogin = async ({
  phoneNumber,
  phoneCodeHash,
  code,
  password,
}: CompleteLoginParams) => {
  const credentials = ensureTelegramCredentials();
  const { client, stringSession } = createClient();
  await client.connect();
  try {
    try {
      await client.invoke(
        new Api.auth.SignIn({
          phoneNumber,
          phoneCodeHash,
          phoneCode: code,
        }),
      );
    } catch (error) {
      if (error instanceof Error && 'errorMessage' in error && (error as { errorMessage: string }).errorMessage === 'SESSION_PASSWORD_NEEDED') {
        if (!password) {
          throw new Error('TELEGRAM_PASSWORD_REQUIRED');
        }

        await client.signInWithPassword(credentials, {
          password: async () => password,
          onError: async (err) => {
            throw err;
          },
        });
      } else {
        throw error;
      }
    }

    const me = await client.getMe();
    const sessionString = stringSession.save();

    return {
      sessionString,
      userId: me?.id?.toString(),
      username: 'username' in me ? me.username : undefined,
      firstName: 'firstName' in me ? me.firstName : undefined,
      lastName: 'lastName' in me ? me.lastName : undefined,
    };
  } finally {
    await client.disconnect();
  }
};

type SendSavedMessageParams = {
  sessionString: string;
  message: string;
};

export const sendSavedMessage = async ({ sessionString, message }: SendSavedMessageParams) => {
  const { client } = createClient(sessionString);
  await client.connect();
  try {
    const sentMessage = await client.sendMessage('me', {
      message,
      linkPreview: false,
    });

    return {
      messageId: sentMessage.id,
      date: sentMessage.date,
    };
  } finally {
    await client.disconnect();
  }
};
