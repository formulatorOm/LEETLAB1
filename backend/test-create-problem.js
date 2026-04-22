import fetch from 'node-fetch';

const testProblem = {
  title: "Two Sum",
  description: "Given an array of integers and a target, return indices of two numbers that add up to target.",
  difficulty: "EASY",
  tags: ["array", "hashing"],
  examples: [
    {
      input: "[2,7,11,15], 9",
      output: "[0,1]",
      explanation: "Because nums[0] + nums[1] == 9, we return [0, 1]."
    }
  ],
  constraints: "2 <= nums.length <= 10^4, -10^9 <= nums[i] <= 10^9, -10^9 <= target <= 10^9",
  testcases: [
    { input: "[2,7,11,15]\n9", output: "[0,1]" },
    { input: "[3,2,4]\n6", output: "[1,2]" }
  ],
  codeSnippets: {
    javascript: "function twoSum(nums, target) {\n    // Your code here\n}",
    python: "def twoSum(nums, target):\n    # Your code here\n    pass"
  },
  referenceSolutions: {
    javascript: "function twoSum(nums, target) {\n    const map = new Map();\n    for(let i = 0; i < nums.length; i++) {\n        const complement = target - nums[i];\n        if(map.has(complement)) {\n            return [map.get(complement), i];\n        }\n        map.set(nums[i], i);\n    }\n    return [];\n}",
    python: "def twoSum(nums, target):\n    num_map = {}\n    for i, num in enumerate(nums):\n        complement = target - num\n        if complement in num_map:\n            return [num_map[complement], i]\n        num_map[num] = i\n    return []"
  }
};

async function testCreateProblem() {
  try {
    const response = await fetch('http://localhost:8080/api/v1/problems/create-problem', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testProblem)
    });

    const result = await response.text();
    console.log('Status:', response.status);
    console.log('Response:', result);
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testCreateProblem();
