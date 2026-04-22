// Simple validation without Judge0 - basic syntax and structure checking

export const validateProblem = async (problem) => {
  const { title, description, difficulty, tags, examples, constraints, testcases, codeSnippets, referenceSolutions } = problem;
  
  const errors = [];

  // Basic required field validation
  if (!title || title.trim().length < 3) {
    errors.push("Title must be at least 3 characters long");
  }

  if (!description || description.trim().length < 10) {
    errors.push("Description must be at least 10 characters long");
  }

  if (!['EASY', 'MEDIUM', 'HARD'].includes(difficulty)) {
    errors.push("Difficulty must be EASY, MEDIUM, or HARD");
  }

  if (!Array.isArray(tags) || tags.length === 0) {
    errors.push("Tags must be a non-empty array");
  }

  // Validate examples
  if (!Array.isArray(examples) || examples.length === 0) {
    errors.push("At least one example is required");
  } else {
    examples.forEach((example, index) => {
      if (!example.input || !example.output) {
        errors.push(`Example ${index + 1} must have both input and output`);
      }
    });
  }

  // Validate test cases
  if (!Array.isArray(testcases) || testcases.length === 0) {
    errors.push("At least one test case is required");
  } else {
    testcases.forEach((testcase, index) => {
      if (!testcase.input || !testcase.output) {
        errors.push(`Test case ${index + 1} must have both input and output`);
      }
    });
  }

  // Validate code snippets
  const supportedLanguages = ['javascript', 'python', 'java'];
  if (!codeSnippets || typeof codeSnippets !== 'object') {
    errors.push("Code snippets must be provided");
  } else {
    Object.keys(codeSnippets).forEach(lang => {
      if (!supportedLanguages.includes(lang.toLowerCase())) {
        errors.push(`Unsupported language: ${lang}. Supported: ${supportedLanguages.join(', ')}`);
      }
    });
  }

  // Validate reference solutions
  if (!referenceSolutions || typeof referenceSolutions !== 'object') {
    errors.push("Reference solutions must be provided");
  } else {
    Object.keys(referenceSolutions).forEach(lang => {
      if (!supportedLanguages.includes(lang.toLowerCase())) {
        errors.push(`Unsupported language in reference solutions: ${lang}`);
      }
      if (!referenceSolutions[lang] || referenceSolutions[lang].trim().length === 0) {
        errors.push(`Reference solution for ${lang} cannot be empty`);
      }
    });
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};
