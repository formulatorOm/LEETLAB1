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


export const pollbatchResults = async (tokens) => {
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
};


export const submitBatch = async (submissions) => {
  const { data } = await axios.post(
    `${process.env.JUDGE_API_URL}/submissions/batch?base64_encoded=false`,
    {
      submissions, // Judge0 returns tokens
    }
  );

  return data; // contains tokens
};
