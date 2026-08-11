import axios from "axios";


export const getjudge0LanguageId = (language) => {
  const languageMap = {
    PYTHON: 71,
    JAVA: 62,
    JAVASCRIPT: 63,
  };

  return languageMap[language.toUpperCase()];
};


const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const judge0Headers = () =>
  process.env.JUDGE0_AUTHN_TOKEN ? { "X-Auth-Token": process.env.JUDGE0_AUTHN_TOKEN } : {};


export const pollbatchResults = async (tokens) => {
  try {
    while (true) {
      const { data } = await axios.get(
        `${process.env.JUDGE_API_URL}/submissions/batch`,
        {
          headers: judge0Headers(),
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
  } catch (error) {
    console.error("Judge0 pollbatchResults error:", error.response?.data || error.message);
    throw new Error(`Judge0 API error: ${error.response?.status || 'Unknown'}`);
  }
};


export const submitBatch = async (submissions) => {
  try {
    const { data } = await axios.post(
      `${process.env.JUDGE_API_URL}/submissions/batch?base64_encoded=false`,
      {
        submissions, // Judge0 returns tokens
      },
      { headers: judge0Headers() }
    );
    console.log("Judge0 submitBatch response:", data);
    return data; // contains tokens
  } catch (error) {
    console.error("Judge0 submitBatch error:", error.response?.data || error.message);
    throw new Error(`Judge0 API error: ${error.response?.status || 'Unknown'}`);
  }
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
