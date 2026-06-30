
const fs = require('fs');
const content = fs.readFileSync('c:/Users/sulfi/OneDrive/Desktop/BrainMindz/Updated Indian Tribe/Indian_tribe_Frontend/about.html', 'utf8');

const styleMatch = content.match(/<style>\s*\/\* Mobile Responsive Styles for Small Screens \*\/([\s\S]*?)<\/style>/);
if (!styleMatch) {
    console.log("Could not find style block");
    process.exit(1);
}

const css = styleMatch[1];
let openBraces = 0;
let inQuote = false;
let quoteChar = '';

for (let i = 0; i < css.length; i++) {
    const char = css[i];
    if (char === '{') {
        if (!inQuote) openBraces++;
    } else if (char === '}') {
        if (!inQuote) openBraces--;
    } else if (char === '"' || char === "'") {
        if (!inQuote) {
            inQuote = true;
            quoteChar = char;
        } else if (char === quoteChar) {
            inQuote = false;
        }
    }
}

console.log("Brace balance:", openBraces);
console.log("In quote:", inQuote);
if (openBraces !== 0) {
    console.log("ERROR: Braces are not balanced!");
}
if (inQuote) {
    console.log("ERROR: Unclosed quote!");
}
