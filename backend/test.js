const fs = require('fs')
function addTwoNumbers(a,b){
    //write your code
}
//reading input from stdin (using fs toread all inputs  )
const input = fs.readFileSync(0, "utf-8").trim()
const [a,b] = input.split(" ").map(Number)
console.log(addTwoNumbers(a,b))