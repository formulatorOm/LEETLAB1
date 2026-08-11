import axios from "axios";

// Single source of truth for the language <-> Judge0 id mapping.
const JUDGE0_LANGUAGE_IDS = {
  JAVA: 62,
  JAVASCRIPT: 63,
  PYTHON: 71,
  TYPESCRIPT: 74,
};

const JUDGE0_LANGUAGE_NAMES = Object.fromEntries(
  Object.entries(JUDGE0_LANGUAGE_IDS).map(([name, id]) => [id, name])
);

export const getjudge0LanguageId = (language) =>
  JUDGE0_LANGUAGE_IDS[language.toUpperCase()];

//language id accept kar raha hai 
export function getLanguageName(languageId) {
  return JUDGE0_LANGUAGE_NAMES[languageId] || "unknown";
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Wraps every Judge0 call so the API error handling lives in one place.
const judge0Request = async (operation, request) => {
  try {
    return await request();
  } catch (error) {
    console.error(`Judge0 ${operation} error:`, error.response?.data || error.message);
    throw new Error(`Judge0 API error: ${error.response?.status || 'Unknown'}`);
  }
};

export const pollbatchResults = (tokens) =>
  judge0Request("pollbatchResults", async () => {
    while (true) {
      const { data } = await axios.get(
        `${process.env.JUDGE_API_URL}/submissions/batch`,
        {
          params: {
            // token array → comma separated string
            tokens: tokens.join(","),
            base64_encoded: false,
          },
        }
      );

      const results = data.submissions;

      // every() → true if all submissions finished
      const isAllDone = results.every(
        (r) => r.status.id !== 1 && r.status.id !== 2
      );

      if (isAllDone) {
        console.log("Submissions Results", results);
        return results;
      }

      await sleep(1000); // wait & poll again
    }
  });

export const submitBatch = (submissions) =>
  judge0Request("submitBatch", async () => {
    const { data } = await axios.post(
      `${process.env.JUDGE_API_URL}/submissions/batch?base64_encoded=false`,
      {
        submissions, // Judge0 returns tokens
      }
    );
    console.log("Judge0 submitBatch response:", data);
    return data; // contains tokens
  });
