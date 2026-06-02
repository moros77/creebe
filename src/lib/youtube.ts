import axios from 'axios';
import { YoutubeTranscript } from 'youtube-transcript';

const FALLBACK_ID_REGEX = /(?:v=|\/)([0-9A-Za-z_-]{11})(?:[&?\s]|$)/;

export const extractYouTubeId = (value: string): string | null => {
  try {
    const url = new URL(value);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.replace('/', '') || null;
    }

    if (url.hostname.includes('youtube.com')) {
      const paramsId = url.searchParams.get('v');
      if (paramsId) {
        return paramsId;
      }

      if (url.pathname.startsWith('/shorts/')) {
        return url.pathname.split('/')[2] ?? null;
      }
    }
  } catch {
    // value가 URL 포맷이 아닐 경우 정규식으로 재시도
  }

  if (!value.toLowerCase().includes('youtu')) {
    return null;
  }

  const regexMatch = value.match(FALLBACK_ID_REGEX);
  return regexMatch ? regexMatch[1] : null;
};

export const fetchTranscriptText = async (videoId: string) => {
  try {
    const transcript = await YoutubeTranscript.fetchTranscript(videoId, {
      lang: 'en',
      country: 'US',
    });

    if (!transcript || transcript.length === 0) {
      return null;
    }

    return transcript
      .map((segment) => segment.text.trim())
      .filter(Boolean)
      .join(' ');
  } catch (error) {
    console.error('Transcript 가져오기 실패:', error);
    return null;
  }
};

export const fetchVideoMetadata = async (youtubeUrl: string) => {
  try {
    const { data } = await axios.get('https://www.youtube.com/oembed', {
      params: {
        url: youtubeUrl,
        format: 'json',
      },
    });

    return {
      title: data.title as string,
      authorName: data.author_name as string,
      thumbnailUrl: data.thumbnail_url as string | undefined,
    };
  } catch (error) {
    console.error('YouTube 메타데이터 조회 실패:', error);
    return null;
  }
};
