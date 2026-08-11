import { pollbatchResults, submitBatch, getLanguageName } from "../libs/judge0.lib.js";
import { db } from "../libs/db.js";
import { ApiError, asyncHandler } from "../libs/apiError.js";

export const executeCode = asyncHandler(async (req, res) => {
        const { sourceCode, language_id, stdin, expected_outputs, problemId } = req.body;
        const userId = req.user.id;

        if (!sourceCode || typeof sourceCode !== "string") {
            throw new ApiError(400, "sourceCode is required");
        }
        if (!Number.isInteger(language_id)) {
            throw new ApiError(400, "language_id must be an integer");
        }
        if (getLanguageName(language_id) === "unknown") {
            throw new ApiError(400, `Unsupported language_id: ${language_id}`);
        }
        if (!problemId || typeof problemId !== "string") {
            throw new ApiError(400, "problemId is required");
        }

        // Validate the test cases - proper array format
        if (!Array.isArray(stdin) || 
            stdin.length === 0 ||
            //..standard input should be an array of strings
            //expected outputs should be an array of strings
            //and this should be match...
            !Array.isArray(expected_outputs) ||
            expected_outputs.length !== stdin.length
        ) {
            throw new ApiError(400, "Invalid or missing test cases");
        }

        const problem = await db.problem.findUnique({ where: { id: problemId } });
        if (!problem) {
            throw new ApiError(404, "Problem not found");
        }

        // Prepare test cases for Judge0 batch submission
        const submissions = stdin.map((input, index) => ({
            source_code: sourceCode,
            language_id: language_id,
            stdin: input,
            expected_output: expected_outputs[index]
        }));

        // Submit batch to Judge0
        const submitResponse = await submitBatch(submissions);
        const tokens = submitResponse.map((result) => result.token);

        // Poll Judge0 for results
        const results = await pollbatchResults(tokens);

        //Now,,analyze karenge test cases ke result ko 

        // Compare results with expected outputs...standard output and expected output.
        //..make the allPassed variable true if all test cases pass

        let allPassed = true;
        const detailedResults = results.map((result, i) => {
            const stdout = result.stdout?.trim();
            const expected_output = expected_outputs[i]?.trim();
            const passed = stdout === expected_output;
            if(!passed) {
                allPassed = false;
            }
            //object return karenge ..go and check schema of testCaseResult schema
            //result se nikalna hoga and map karna hoga
            //...runtime mei time and memory bhi nikalna hoga

            return {
                testCase: i+1,
                passed,
                stdout,
                expected:expected_output,
                stderr:result.stderr || null,
                compile_output: result.compile_output || null,
                status: result.status.description,
                memory:result.memory ? `${result.memory} KB`:undefined,
                time:result.time ? `${result.time} s`:undefined
            }
        });

        // Persist the submission, its test case rows and the solved marker atomically so a
        // failure halfway through cannot leave a submission without results.
        const submissionWithTestCase = await db.$transaction(async (tx) => {
            // Save submission to database....store karo submission summary ko
            const submission = await tx.submission.create({
                data: {
                    userId,
                    problemId,
                    sourceCode,
                    language: getLanguageName(language_id),
                    stdin:stdin.join("\n"),
                    //stdout hamme detailedResults me se sirf stdout nikal ke stringify karke store karna hoga
                    stdout:JSON.stringify(detailedResults.map(r => r.stdout)),
                    //stderr bhi same tarah se stringify karke store karna hoga
                    stderr:detailedResults.some((r)=>r.stderr)
                    ? JSON.stringify(detailedResults.map(r => r.stderr))
                    : null,
                    compileOutput:detailedResults.some((r)=> r.compile_output)
                    ? JSON.stringify(detailedResults.map((r)=>r.compile_output))
                    : null,

                    status: allPassed ? "Accepted" : "Wrong Answer",
                    //..some() jo hai The Array.prototype.some() method in JavaScript checks if at 
                    // least one element in an array passes a test condition provided by a callback function. It returns a boolean (true or false) and stops iterating as soon as it
                    // finds a matching element (short-circuiting). 
                    time: detailedResults.some((r)=> r.time)
                    ? JSON.stringify(detailedResults.map((r)=> r.time))
                    : null, 
                }
            });

            // If all test cases passed, mark problem as solved..mark as done 
            if (allPassed) {
                await tx.problemSolved.upsert({
                    where: {
                        userId_problemId: {
                            userId,
                            problemId
                        }
                    },
                    update: {},
                    create: {
                        userId,
                        problemId
                    }
                });
            }

            //save the individual test case results and using detailed results
            await tx.testCaseResult.createMany({
                data: detailedResults.map((result)=>({
                    submissionId: submission.id,
                    testCase: result.testCase,
                    passed:result.passed,
                    stdout: result.stdout,
                    expected:result.expected,
                    stderr: result.stderr,
                    compileOutput: result.compile_output,
                    status: result.status,
                    time: result.time,
                    memory: result.memory
                }))
            })

            //it will do to get the submission with test cases
            return tx.submission.findUnique({
                where: {
                    id: submission.id
                },
                include: {
                    testCases: true
                }
            })
        });

        res.status(200).json({
            success: true,
            message: "Code executed successfully",
            submission: submissionWithTestCase
        });
});
