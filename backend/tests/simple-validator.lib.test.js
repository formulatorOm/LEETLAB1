import { describe, it, expect } from "vitest";
import { validateProblem } from "../src/libs/simple-validator.lib.js";

const validProblem = () => ({
  title: "Two Sum",
  description: "Return indices of the two numbers adding up to target.",
  difficulty: "EASY",
  tags: ["array"],
  examples: [{ input: "1 2", output: "3" }],
  constraints: "1 <= n <= 10",
  testcases: [{ input: "1 2", output: "3" }],
  codeSnippets: { javascript: "function f(){}" },
  referenceSolutions: { javascript: "function f(){ return 1 }" },
});

describe("validateProblem", () => {
  it("accepts a fully valid problem", async () => {
    const result = await validateProblem(validProblem());
    expect(result).toEqual({ isValid: true, errors: [] });
  });

  it("rejects a title shorter than 3 characters", async () => {
    const { errors, isValid } = await validateProblem({ ...validProblem(), title: "ab" });
    expect(isValid).toBe(false);
    expect(errors).toContain("Title must be at least 3 characters long");
  });

  it("rejects a whitespace-only title", async () => {
    const { errors } = await validateProblem({ ...validProblem(), title: "     " });
    expect(errors).toContain("Title must be at least 3 characters long");
  });

  it("rejects a description shorter than 10 characters", async () => {
    const { errors } = await validateProblem({ ...validProblem(), description: "short" });
    expect(errors).toContain("Description must be at least 10 characters long");
  });

  it.each(["EASY", "MEDIUM", "HARD"])("accepts difficulty %s", async (difficulty) => {
    const { isValid } = await validateProblem({ ...validProblem(), difficulty });
    expect(isValid).toBe(true);
  });

  it.each(["easy", "IMPOSSIBLE", undefined])("rejects difficulty %s", async (difficulty) => {
    const { errors } = await validateProblem({ ...validProblem(), difficulty });
    expect(errors).toContain("Difficulty must be EASY, MEDIUM, or HARD");
  });

  it.each([[[]], [undefined], ["array"]])("rejects tags %s", async (tags) => {
    const { errors } = await validateProblem({ ...validProblem(), tags });
    expect(errors).toContain("Tags must be a non-empty array");
  });

  it("rejects a missing examples array", async () => {
    const { errors } = await validateProblem({ ...validProblem(), examples: undefined });
    expect(errors).toContain("At least one example is required");
  });

  it("reports the 1-based index of an incomplete example", async () => {
    const { errors } = await validateProblem({
      ...validProblem(),
      examples: [{ input: "1", output: "1" }, { input: "2" }],
    });
    expect(errors).toContain("Example 2 must have both input and output");
  });

  it("rejects an empty testcases array", async () => {
    const { errors } = await validateProblem({ ...validProblem(), testcases: [] });
    expect(errors).toContain("At least one test case is required");
  });

  it("reports the 1-based index of an incomplete test case", async () => {
    const { errors } = await validateProblem({
      ...validProblem(),
      testcases: [{ output: "3" }],
    });
    expect(errors).toContain("Test case 1 must have both input and output");
  });

  it("rejects missing code snippets", async () => {
    const { errors } = await validateProblem({ ...validProblem(), codeSnippets: undefined });
    expect(errors).toContain("Code snippets must be provided");
  });

  it("rejects an unsupported code snippet language", async () => {
    const { errors } = await validateProblem({
      ...validProblem(),
      codeSnippets: { ruby: "def f; end" },
    });
    expect(errors).toContain("Unsupported language: ruby. Supported: javascript, python, java");
  });

  it("accepts code snippet languages regardless of case", async () => {
    const { isValid } = await validateProblem({
      ...validProblem(),
      codeSnippets: { PYTHON: "def f(): pass" },
      referenceSolutions: { JAVA: "class A {}" },
    });
    expect(isValid).toBe(true);
  });

  it("rejects missing reference solutions", async () => {
    const { errors } = await validateProblem({ ...validProblem(), referenceSolutions: null });
    expect(errors).toContain("Reference solutions must be provided");
  });

  it("rejects an unsupported reference solution language", async () => {
    const { errors } = await validateProblem({
      ...validProblem(),
      referenceSolutions: { go: "func main() {}" },
    });
    expect(errors).toContain("Unsupported language in reference solutions: go");
  });

  it("rejects an empty reference solution body", async () => {
    const { errors } = await validateProblem({
      ...validProblem(),
      referenceSolutions: { javascript: "   " },
    });
    expect(errors).toContain("Reference solution for javascript cannot be empty");
  });

  it("collects every error for a fully invalid problem", async () => {
    const { isValid, errors } = await validateProblem({});
    expect(isValid).toBe(false);
    expect(errors).toEqual([
      "Title must be at least 3 characters long",
      "Description must be at least 10 characters long",
      "Difficulty must be EASY, MEDIUM, or HARD",
      "Tags must be a non-empty array",
      "At least one example is required",
      "At least one test case is required",
      "Code snippets must be provided",
      "Reference solutions must be provided",
    ]);
  });
});
