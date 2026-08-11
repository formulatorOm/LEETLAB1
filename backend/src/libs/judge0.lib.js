import axios from "axios";
import { ApiError } from "./apiError.js";

export const getjudge0LanguageId = (language) => {
  const languageMap = {
    PYTHON: 71,
    JAVA: 62,
    JAVASCRIPT: 63,
  };

  return languageMap[language.toUpperCase()];
};


const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const POLL_INTERVAL_MS = 1000;
const POLL_TIMEOUT_MS = 60_000;

const judge0Error = (operation, error) => {
  const status = error.response?.status;
  const detail = error.response?.data || error.message;
  console.error(`Judge0 ${operation} error:`, detail);
  return new ApiError(502, `Judge0 API error during ${operation}${status ? ` (HTTP ${status})` : ""}`, {
    cause: error,
  });
};

const judge0BaseUrl = () => {
  if (!process.env.JUDGE_API_URL) {
    throw new ApiError(503, "Code execution is unavailable: JUDGE_API_URL is not configured");
  }
  return process.env.JUDGE_API_URL;
};


export const pollbatchResults = async (tokens) => {
  if (!Array.isArray(tokens) || tokens.length === 0) {
    throw new ApiError(502, "Judge0 API error: no submission tokens returned");
  }

  const baseUrl = judge0BaseUrl();
  const deadline = Date.now() + POLL_TIMEOUT_MS;

  while (true) {
    let data;
    try {
      ({ data } = await axios.get(`${baseUrl}/submissions/batch`, {
        params: {
          // token array → comma separated string
          tokens: tokens.join(","),
          base64_encoded: false,
        },
      }));
    } catch (error) {
      throw judge0Error("pollbatchResults", error);
    }

    const results = data.submissions;
    if (!Array.isArray(results)) {
      throw new ApiError(502, "Judge0 API error: unexpected batch response shape");
    }

    // every() → true if all submissions finished
    const isAllDone = results.every((r) => r.status.id !== 1 && r.status.id !== 2);
    if (isAllDone) {
      return results;
    }

    if (Date.now() >= deadline) {
      throw new ApiError(504, "Judge0 API timed out while waiting for submission results");
    }

    await sleep(POLL_INTERVAL_MS); // wait & poll again
  }
};


export const submitBatch = async (submissions) => {
  const baseUrl = judge0BaseUrl();
  let data;
  try {
    ({ data } = await axios.post(
      `${baseUrl}/submissions/batch?base64_encoded=false`,
      {
        submissions, // Judge0 returns tokens
      }
    ));
  } catch (error) {
    throw judge0Error("submitBatch", error);
  }

  if (!Array.isArray(data)) {
    throw new ApiError(502, "Judge0 API error: unexpected submitBatch response shape");
  }
  return data; // contains tokens
};
//language id accept kar raha hai 
export function getLanguageName(languageId){
  const LANGUAGES_NAMES = {
    74: "TYPESCRIPT",
    63: "JAVASCRIPT",
    71: "PYTHON",
    62: "JAVA"
  }
  return LANGUAGES_NAMES[languageId] || "unknown";

}
