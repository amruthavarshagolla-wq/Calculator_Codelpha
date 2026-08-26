/* =========================================
   CODEALPHA CALCULATOR
   Complete Calculator Logic
   ========================================= */


/* =========================================
   DOM ELEMENTS
   ========================================= */

const expressionDisplay = document.getElementById("expression");
const resultDisplay = document.getElementById("result");

const historyList = document.getElementById("historyList");
const clearHistoryButton = document.getElementById("clearHistory");

const basicModeButton = document.getElementById("basicMode");
const scientificModeButton = document.getElementById("scientificMode");
const scientificButtons = document.getElementById("scientificButtons");

const angleButton = document.getElementById("angleButton");


/* =========================================
   VARIABLES
   ========================================= */

let expression = "";
let angleMode = "DEG";

let history = JSON.parse(
    localStorage.getItem("calculatorHistory")
) || [];


/* =========================================
   DISPLAY
   ========================================= */

function prettyExpression(value) {
    return value
        .replace(/\*/g, "×")
        .replace(/\//g, "÷")
        .replace(/sqrt\(/g, "√(")
        .replace(/pi/g, "π");
}


function updateDisplay() {

    expressionDisplay.textContent =
        expression ? prettyExpression(expression) : "0";

    if (!expression) {
        resultDisplay.textContent = "0";
        return;
    }

    try {

        const result = evaluateExpression(expression);

        resultDisplay.textContent =
            formatNumber(result);

    } catch {

        resultDisplay.textContent = "";
    }
}


/* =========================================
   NUMBER FORMATTING
   ========================================= */

function formatNumber(number) {

    if (!Number.isFinite(number)) {
        return "Error";
    }

    if (Math.abs(number) < 1e-12) {
        number = 0;
    }

    return Number(
        number.toPrecision(12)
    ).toString();
}


/* =========================================
   INPUT
   ========================================= */

function appendValue(value) {

    expression += value;

    updateDisplay();
}


/* =========================================
   CLEAR
   ========================================= */

function clearCalculator() {

    expression = "";

    updateDisplay();
}


/* =========================================
   DELETE
   ========================================= */

function deleteLast() {

    if (!expression) {
        return;
    }

    /*
       Delete complete scientific function
       names together.
    */

    const functions = [
        "sqrt(",
        "sin(",
        "cos(",
        "tan(",
        "log(",
        "ln(",
        "abs("
    ];

    for (const func of functions) {

        if (expression.endsWith(func)) {

            expression =
                expression.slice(
                    0,
                    -func.length
                );

            updateDisplay();

            return;
        }
    }

    expression =
        expression.slice(0, -1);

    updateDisplay();
}


/* =========================================
   CALCULATE
   ========================================= */

function calculate() {

    if (!expression) {
        return;
    }

    try {

        const result =
            evaluateExpression(expression);

        const formattedResult =
            formatNumber(result);

        addHistory(
            expression,
            formattedResult
        );

        expressionDisplay.textContent =
            prettyExpression(expression);

        resultDisplay.textContent =
            formattedResult;

        /*
           Keep the result as the current
           expression so the user can continue
           calculating.
        */

        expression = formattedResult;

    } catch (error) {

        expressionDisplay.textContent =
            prettyExpression(expression);

        resultDisplay.textContent =
            "Error";
    }
}


/* =========================================
   TOKENIZER
   ========================================= */

function tokenize(input) {

    const tokens = [];

    let i = 0;

    while (i < input.length) {

        const char = input[i];


        /* Ignore spaces */

        if (/\s/.test(char)) {

            i++;

            continue;
        }


        /* ---------------------------------
           Numbers
           --------------------------------- */

        if (
            /[0-9.]/.test(char)
        ) {

            let number = "";

            while (
                i < input.length &&
                /[0-9.]/.test(input[i])
            ) {

                number += input[i];

                i++;
            }


            /*
               Only one decimal point is allowed.
            */

            if (
                (number.match(/\./g) || [])
                    .length > 1
            ) {

                throw new Error(
                    "Invalid number"
                );
            }


            if (number === ".") {

                throw new Error(
                    "Invalid number"
                );
            }


            tokens.push({
                type: "number",
                value: number
            });

            continue;
        }


        /* ---------------------------------
           Words / Functions / Constants
           --------------------------------- */

        if (
            /[a-zA-Z]/.test(char)
        ) {

            let word = "";

            while (
                i < input.length &&
                /[a-zA-Z]/.test(input[i])
            ) {

                word += input[i];

                i++;
            }


            const allowedWords = [
                "sin",
                "cos",
                "tan",
                "sqrt",
                "log",
                "ln",
                "abs",
                "pi",
                "e",
                "mod"
            ];


            if (
                !allowedWords.includes(word)
            ) {

                throw new Error(
                    "Unknown function"
                );
            }


            tokens.push({
                type: "word",
                value: word
            });

            continue;
        }


        /* ---------------------------------
           Operators
           --------------------------------- */

        if (
            "+-*/^()%!".includes(char)
        ) {

            tokens.push({
                type: "operator",
                value: char
            });

            i++;

            continue;
        }


        throw new Error(
            "Invalid character"
        );
    }


    return tokens;
}


/* =========================================
   EXPRESSION PARSER
   ========================================= */

function evaluateExpression(input) {

    const tokens = tokenize(input);

    let position = 0;


    /* ---------------------------------
       Current token
       --------------------------------- */

    function peek() {

        return tokens[position];

    }


    /* ---------------------------------
       Take current token and move forward
       --------------------------------- */

    function consume() {

        return tokens[position++];

    }


    /* =================================
       ADDITION / SUBTRACTION
       ================================= */

    function parseExpression() {

        let value =
            parseTerm();


        while (true) {

            const token = peek();

            if (
                token &&
                (token.value === "+" ||
                 token.value === "-")
            ) {

                const operator =
                    consume().value;

                const right =
                    parseTerm();


                if (operator === "+") {

                    value += right;

                } else {

                    value -= right;
                }

            } else {

                break;
            }
        }


        return value;
    }


    /* =================================
       MULTIPLICATION / DIVISION / MOD
       ================================= */

    function parseTerm() {

        let value =
            parsePower();


        while (true) {

            const token = peek();

            if (!token) {
                break;
            }


            const operator =
                token.value;


            if (
                operator !== "*" &&
                operator !== "/" &&
                operator !== "mod"
            ) {

                break;
            }


            consume();


            const right =
                parsePower();


            if (operator === "*") {

                value *= right;

            }

            else if (operator === "/") {

                if (right === 0) {

                    throw new Error(
                        "Cannot divide by zero"
                    );
                }

                value /= right;

            }

            else if (operator === "mod") {

                if (right === 0) {

                    throw new Error(
                        "Cannot divide by zero"
                    );
                }

                value %= right;
            }
        }


        return value;
    }


    /* =================================
       POWERS
       ================================= */

    function parsePower() {

        let value =
            parseUnary();


        const token = peek();


        if (
            token &&
            token.value === "^"
        ) {

            consume();


            const exponent =
                parsePower();


            value =
                Math.pow(
                    value,
                    exponent
                );
        }


        return value;
    }


    /* =================================
       POSITIVE / NEGATIVE
       ================================= */

    function parseUnary() {

        const token = peek();


        if (
            token &&
            token.value === "+"
        ) {

            consume();

            return parseUnary();
        }


        if (
            token &&
            token.value === "-"
        ) {

            consume();

            return -parseUnary();
        }


        return parsePostfix();
    }


    /* =================================
       FACTORIAL / PERCENTAGE
       ================================= */

    function parsePostfix() {

        let value =
            parsePrimary();


        while (true) {

            const token = peek();


            if (
                token &&
                token.value === "!"
            ) {

                consume();

                value =
                    factorial(value);

                continue;
            }


            if (
                token &&
                token.value === "%"
            ) {

                consume();

                value =
                    value / 100;

                continue;
            }


            break;
        }


        return value;
    }


    /* =================================
       NUMBERS / FUNCTIONS / PARENTHESES
       ================================= */

    function parsePrimary() {

        const token = peek();


        if (!token) {

            throw new Error(
                "Incomplete expression"
            );
        }


        /* ---------------------------------
           Parentheses
           --------------------------------- */

        if (
            token.value === "("
        ) {

            consume();


            const value =
                parseExpression();


            const closing =
                consume();


            if (
                !closing ||
                closing.value !== ")"
            ) {

                throw new Error(
                    "Missing closing parenthesis"
                );
            }


            return value;
        }


        /* ---------------------------------
           Number
           --------------------------------- */

        if (
            token.type === "number"
        ) {

            consume();

            return Number(
                token.value
            );
        }


        /* ---------------------------------
           Constants
           --------------------------------- */

        if (
            token.value === "pi"
        ) {

            consume();

            return Math.PI;
        }


        if (
            token.value === "e"
        ) {

            consume();

            return Math.E;
        }


        /* ---------------------------------
           Scientific functions
           --------------------------------- */

        const functions = [
            "sin",
            "cos",
            "tan",
            "sqrt",
            "log",
            "ln",
            "abs"
        ];


        if (
            token.type === "word" &&
            functions.includes(token.value)
        ) {

            const functionName =
                consume().value;


            const opening =
                consume();


            if (
                !opening ||
                opening.value !== "("
            ) {

                throw new Error(
                    "Function needs parentheses"
                );
            }


            const argument =
                parseExpression();


            const closing =
                consume();


            if (
                !closing ||
                closing.value !== ")"
            ) {

                throw new Error(
                    "Missing closing parenthesis"
                );
            }


            return applyFunction(
                functionName,
                argument
            );
        }


        throw new Error(
            "Invalid expression"
        );
    }


    /* ---------------------------------
       Start parser
       --------------------------------- */

    const answer =
        parseExpression();


    /*
       There should be no unused tokens.
    */

    if (
        position !== tokens.length
    ) {

        throw new Error(
            "Invalid expression"
        );
    }


    return answer;
}


/* =========================================
   SCIENTIFIC FUNCTIONS
   ========================================= */

function applyFunction(
    name,
    value
) {

    switch (name) {


        /* ---------------------------------
           Sine
           --------------------------------- */

        case "sin":

            return Math.sin(
                convertAngle(value)
            );


        /* ---------------------------------
           Cosine
           --------------------------------- */

        case "cos":

            return Math.cos(
                convertAngle(value)
            );


        /* ---------------------------------
           Tangent
           --------------------------------- */

        case "tan":

            return Math.tan(
                convertAngle(value)
            );


        /* ---------------------------------
           Square root
           --------------------------------- */

        case "sqrt":

            if (value < 0) {

                throw new Error(
                    "Invalid square root"
                );
            }

            return Math.sqrt(value);


        /* ---------------------------------
           Log base 10
           --------------------------------- */

        case "log":

            if (value <= 0) {

                throw new Error(
                    "Invalid logarithm"
                );
            }

            return Math.log10(value);


        /* ---------------------------------
           Natural logarithm
           --------------------------------- */

        case "ln":

            if (value <= 0) {

                throw new Error(
                    "Invalid logarithm"
                );
            }

            return Math.log(value);


        /* ---------------------------------
           Absolute value
           --------------------------------- */

        case "abs":

            return Math.abs(value);


        default:

            throw new Error(
                "Unknown function"
            );
    }
}


/* =========================================
   DEG / RAD
   ========================================= */

function convertAngle(value) {

    if (angleMode === "DEG") {

        return value *
            Math.PI /
            180;
    }

    return value;
}


/* =========================================
   FACTORIAL
   ========================================= */

function factorial(number) {

    if (
        !Number.isInteger(number) ||
        number < 0 ||
        number > 170
    ) {

        throw new Error(
            "Factorial only supports integers from 0 to 170"
        );
    }


    let result = 1;


    for (
        let i = 2;
        i <= number;
        i++
    ) {

        result *= i;
    }


    return result;
}


/* =========================================
   HISTORY
   ========================================= */

function addHistory(
    expressionValue,
    resultValue
) {

    history.unshift({

        expression: expressionValue,

        result: resultValue
    });


    /*
       Keep maximum 20 calculations.
    */

    if (
        history.length > 20
    ) {

        history.pop();
    }


    localStorage.setItem(
        "calculatorHistory",
        JSON.stringify(history)
    );


    renderHistory();
}


/* =========================================
   RENDER HISTORY
   ========================================= */

function renderHistory() {

    historyList.innerHTML = "";


    if (
        history.length === 0
    ) {

        const emptyMessage =
            document.createElement("p");

        emptyMessage.className =
            "empty-history";

        emptyMessage.textContent =
            "No calculations yet";

        historyList.appendChild(
            emptyMessage
        );

        return;
    }


    history.forEach(
        (item) => {

            const historyItem =
                document.createElement("div");

            historyItem.className =
                "history-item";


            const historyExpression =
                document.createElement("div");

            historyExpression.className =
                "history-expression";

            historyExpression.textContent =
                prettyExpression(
                    item.expression
                );


            const historyResult =
                document.createElement("div");

            historyResult.className =
                "history-result";

            historyResult.textContent =
                "= " + item.result;


            historyItem.appendChild(
                historyExpression
            );

            historyItem.appendChild(
                historyResult
            );


            /*
               Clicking history loads the
               previous result.
            */

            historyItem.addEventListener(
                "click",
                () => {

                    expression =
                        item.result;

                    updateDisplay();
                }
            );


            historyList.appendChild(
                historyItem
            );
        }
    );
}


/* =========================================
   CLEAR HISTORY
   ========================================= */

clearHistoryButton.addEventListener(
    "click",
    () => {

        history = [];

        localStorage.removeItem(
            "calculatorHistory"
        );

        renderHistory();
    }
);


/* =========================================
   CALCULATOR BUTTONS
   ========================================= */

document
    .querySelectorAll(
        ".buttons button, .scientific-buttons button"
    )
    .forEach(
        (button) => {

            button.addEventListener(
                "click",
                () => {

                    const value =
                        button.dataset.value;

                    const action =
                        button.dataset.action;


                    /* Clear */

                    if (
                        action === "clear"
                    ) {

                        clearCalculator();

                        return;
                    }


                    /* Delete */

                    if (
                        action === "delete"
                    ) {

                        deleteLast();

                        return;
                    }


                    /* Calculate */

                    if (
                        action === "calculate"
                    ) {

                        calculate();

                        return;
                    }


                    /* Normal value */

                    if (value) {

                        handleInput(value);
                    }
                }
            );
        }
    );


/* =========================================
   HANDLE BUTTON INPUT
   ========================================= */

function handleInput(value) {


    /* ---------------------------------
       Scientific functions
       --------------------------------- */

    const functions = [
        "sin(",
        "cos(",
        "tan(",
        "sqrt(",
        "log(",
        "ln(",
        "abs("
    ];


    if (
        functions.includes(value)
    ) {

        /*
           If the previous character is a
           number or closing parenthesis,
           automatically insert multiplication.

           Example:

           2 × sin(30)
        */

        if (
            expression &&
            /[0-9)]$/.test(expression)
        ) {

            expression += "*";
        }


        expression += value;

        updateDisplay();

        return;
    }


    /* ---------------------------------
       Constants
       --------------------------------- */

    if (
        value === "pi" ||
        value === "e"
    ) {

        if (
            expression &&
            /[0-9)]$/.test(expression)
        ) {

            expression += "*";
        }


        expression += value;

        updateDisplay();

        return;
    }


    /* ---------------------------------
       Decimal
       --------------------------------- */

    if (
        value === "."
    ) {

        const lastNumber =
            expression.split(
                /[+\-*/^()%]/
            ).pop();


        if (
            lastNumber.includes(".")
        ) {

            return;
        }


        /*
           If decimal is the first thing,
           create 0.
        */

        if (
            !lastNumber &&
            (
                !expression ||
                /[+\-*/^(]$/.test(expression)
            )
        ) {

            expression += "0.";
        }

        else {

            expression += ".";
        }


        updateDisplay();

        return;
    }


    /* ---------------------------------
       Operators
       --------------------------------- */

    const operators = [
        "+",
        "-",
        "*",
        "/",
        "^",
        "mod"
    ];


    if (
        operators.includes(value)
    ) {

        const lastCharacter =
            expression.slice(-1);


        /*
           Don't allow two normal operators
           next to each other.

           Exception:
           '-' can be used as a negative number.
        */

        if (
            ["+", "*", "/", "^"].includes(
                value
            )
        ) {

            if (
                ["+", "*", "/", "^"].includes(
                    lastCharacter
                )
            ) {

                expression =
                    expression.slice(0, -1);
            }
        }


        expression += value;

        updateDisplay();

        return;
    }


    /* ---------------------------------
       Closing parenthesis
       --------------------------------- */

    if (
        value === ")"
    ) {

        expression += ")";

        updateDisplay();

        return;
    }


    /* ---------------------------------
       Everything else
       --------------------------------- */

    expression += value;

    updateDisplay();
}


/* =========================================
   BASIC / SCIENTIFIC MODE
   ========================================= */

basicModeButton.addEventListener(
    "click",
    () => {

        scientificButtons.classList.add(
            "hidden"
        );

        basicModeButton.classList.add(
            "active"
        );

        scientificModeButton.classList.remove(
            "active"
        );
    }
);


scientificModeButton.addEventListener(
    "click",
    () => {

        scientificButtons.classList.remove(
            "hidden"
        );

        scientificModeButton.classList.add(
            "active"
        );

        basicModeButton.classList.remove(
            "active"
        );
    }
);


/* =========================================
   DEG / RAD BUTTON
   ========================================= */

angleButton.addEventListener(
    "click",
    () => {

        if (
            angleMode === "DEG"
        ) {

            angleMode = "RAD";

            angleButton.textContent =
                "RAD";

        }

        else {

            angleMode = "DEG";

            angleButton.textContent =
                "DEG";
        }


        updateDisplay();
    }
);


/* =========================================
   KEYBOARD SUPPORT
   ========================================= */

document.addEventListener(
    "keydown",
    (event) => {

        const key =
            event.key;


        /* Numbers */

        if (
            /^[0-9]$/.test(key)
        ) {

            appendValue(key);

            return;
        }


        /* Operators */

        if (
            ["+", "-", "*", "/", "^", "%"]
                .includes(key)
        ) {

            handleInput(key);

            return;
        }


        /* Decimal */

        if (
            key === "."
        ) {

            handleInput(".");

            return;
        }


        /* Parentheses */

        if (
            key === "(" ||
            key === ")"
        ) {

            handleInput(key);

            return;
        }


        /* Enter */

        if (
            key === "Enter" ||
            key === "="
        ) {

            event.preventDefault();

            calculate();

            return;
        }


        /* Backspace */

        if (
            key === "Backspace"
        ) {

            deleteLast();

            return;
        }


        /* Escape */

        if (
            key === "Escape"
        ) {

            clearCalculator();
        }
    }
);


/* =========================================
   INITIALIZE CALCULATOR
   ========================================= */

renderHistory();

updateDisplay();