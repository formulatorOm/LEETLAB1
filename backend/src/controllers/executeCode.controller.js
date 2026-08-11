import { pollbatchResults, submitBatch, getLanguageName } from "../libs/judge0.lib.js";
import { db } from "../libs/db.js";

const SUPPORTED_LANGUAGE_IDS = [62, 63, 71, 74];
const MAX_TEST_CASES = 50;
const MAX_SOURCE_CODE_LENGTH = 100_000;
const MAX_STDIN_LENGTH = 10_000;

export const executeCode = async (req, res) => {
    try {
        const { sourceCode, language_id, stdin, expected_outputs, problemId } = req.body;
        const userId = req.user.id;

        if (typeof sourceCode !== "string" || sourceCode.length === 0 || sourceCode.length > MAX_SOURCE_CODE_LENGTH) {
            return res.status(400).json({
                error: "Invalid source code"
            });
        }

        if (!SUPPORTED_LANGUAGE_IDS.includes(language_id)) {
            return res.status(400).json({
                error: "Unsupported language"
            });
        }

        if (typeof problemId !== "string" || problemId.length === 0) {
            return res.status(400).json({
                error: "Invalid problem id"
            });
        }

        // Validate the test cases - proper array format
        if (!Array.isArray(stdin) || 
            stdin.length === 0 ||
            stdin.length > MAX_TEST_CASES ||
            //..standard input should be an array of strings
            //expected outputs should be an array of strings
            //and this should be match...
            !Array.isArray(expected_outputs) ||
            expected_outputs.length !== stdin.length ||
            !stdin.every((input) => typeof input === "string" && input.length <= MAX_STDIN_LENGTH) ||
            !expected_outputs.every((output) => typeof output === "string" && output.length <= MAX_STDIN_LENGTH)
        ) {
            return res.status(400).json({
                error: "Invalid or Missing test cases"
            });
        }

        const problem = await db.problem.findUnique({ where: { id: problemId }, select: { id: true } });
        if (!problem) {
            return res.status(404).json({
                error: "Problem not found"
            });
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
        const tokens = submitResponse.map((res) => res.token);

        // Poll Judge0 for results
        const results = await pollbatchResults(tokens);
        console.log("Results:", results);

        //Now,,analyze karenge test cases ke result ko 

        // Compare results with expected outputs...standard output and expected output.
        //..make the allPassed variable true if all test cases pass

        let allPassed = true;
        const detailedResults = results.map((result, i) => {
            const stdout = result.stdout?.trim();
            const expected_output = expected_outputs[i]?.trim();
            const passed = stdout === expected_output;
            //..
            // console.log(`TestCase #${i + 1}:`)
            // console.log(`Input #${i + 1}: ${stdin[i]}`)
            // console.log(`Expected Output  for the testcase #${i + 1}: ${expected_output}`)
            // console.log(`Actual Output for the testcase #${i + 1}: ${stdout}`)
            // console.log(`Passed: #${i + 1}: ${passed}`)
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
        console.log(detailedResults);


        // Save submission to database....store karo submission summary ko
        const submission = await db.submission.create({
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
            // .upsert() method is used to insert a new record if it doesn't exist, or update it if it does.upsert is a function on the Map prototype.
            //The first argument is the key that you want to use.
            // //The second is the function you want to operate on the existing value, if found.
            // //The third is what you want to happen if the key does not currently exist.
            await db.problemSolved.upsert({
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
        const testCaseResults = detailedResults.map((result)=>({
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
        await db.testCaseResult.createMany({
            data: testCaseResults
        })
        //it will do to get the submission with test cases
        //important point is that we are using findUnique to get the submission with test cases
        const submissionWithTestCase = await db.submission.findUnique({
            where: {
                id: submission.id
            },
            include: {
                testCases: true
            }
        })
        //


        res.status(200).json({
            message: "Code executed successfully",
            submission: submissionWithTestCase
        });

    } catch (error) {
        console.error("ERROR executing code:", error);
        res.status(500).json({ 
            error: "Failed to execute code"
        });
    }
};
