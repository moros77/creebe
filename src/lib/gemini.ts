import { GoogleGenerativeAI, GenerativeModel } from '@google/generative-ai';

let cachedModel: GenerativeModel | null = null;

export const getGeminiModel = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY가 설정되지 않았습니다.');
  }

  if (!cachedModel) {
    const client = new GoogleGenerativeAI(apiKey);
    cachedModel = client.getGenerativeModel({ model: 'gemini-1.5-flash' });
  }

  return cachedModel;
};
