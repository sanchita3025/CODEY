const categories = {
    Structure: { color: '#b535ff', keywords: ['class', 'struct', 'interface', 'namespace', 'module', '<html', '<body', '<div'] },
    Variables: { color: '#00ff88', keywords: ['let', 'const', 'var', 'int', 'float', 'string', 'bool'] },
    Logic: { color: '#00f3ff', keywords: ['function', '=>', 'def', 'return', 'yield'] },
    Conditions: { color: '#ff7700', keywords: ['if', 'else', 'switch', 'case', '?', ':'] },
    Loops: { color: '#ffea00', keywords: ['for', 'while', 'do', 'map', 'forEach', 'reduce'] },
    Events: { color: '#ff007f', keywords: ['on', 'addEvent', 'click', 'hover', 'listen'] },
    APIs: { color: '#00d0ff', keywords: ['fetch', 'axios', 'get', 'post', 'api', 'http'] },
    State: { color: '#ff00ff', keywords: ['state', 'setstate', 'useeffect', 'usestate', 'redux'] },
    Database: { color: '#ffff00', keywords: ['select', 'insert', 'update', 'delete', 'join', 'db'] },
    Theory: { color: '#aaaaaa', keywords: ['algorithm', 'complexity', 'O(', 'pattern'] },
    Unknown: { color: '#ffffff', keywords: [] }
};

// Canvas Setup
const canvas = document.getElementById('universe-canvas');
const ctx = canvas.getContext('2d');
let width, height;

function resizeCanvas() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Starfield
const stars = Array.from({ length: 200 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    size: Math.random() * 2 + 0.5,
    speed: Math.random() * 0.5 + 0.1,
    alpha: Math.random()
}));

// State
let blocks = [];
let gravityOn = true;
let camera = { x: 0, y: 0, zoom: 1 };
let isDraggingCamera = false;
let startDrag = { x: 0, y: 0 };
let activeBlock = null;

// DOM Elements
const world = document.getElementById('world-container');
const container = document.getElementById('particles-container');
const sidePanel = document.getElementById('side-panel');
const inputModal = document.getElementById('input-modal');
const analysisToast = document.getElementById('analysis-toast');
const learningModeSelect = document.getElementById('learning-mode');

// Initial setup
function init() {
    document.getElementById('toggle-gravity').addEventListener('click', toggleGravity);
    document.getElementById('scatter-btn').addEventListener('click', scatterBlocks);
    document.getElementById('add-code-btn').addEventListener('click', () => inputModal.classList.remove('hidden'));
    document.getElementById('cancel-input').addEventListener('click', () => inputModal.classList.add('hidden'));
    document.getElementById('submit-input').addEventListener('click', processInput);
    document.getElementById('close-panel').addEventListener('click', () => sidePanel.classList.add('hidden'));
    document.getElementById('close-toast').addEventListener('click', () => analysisToast.classList.add('hidden'));
    
    // Micro-Explanation Panel
    document.getElementById('close-micro-panel').addEventListener('click', () => {
        document.getElementById('micro-panel').classList.add('hidden');
        document.querySelectorAll('.code-symbol').forEach(el => el.classList.remove('active-symbol'));
    });
    
    document.getElementById('btn-micro-practice').addEventListener('click', () => {
        document.getElementById('micro-practice-container').classList.remove('hidden');
    });

    document.getElementById('panel-code').addEventListener('click', (e) => {
        if (e.target.classList.contains('code-symbol')) {
            openMicroPanel(e.target.dataset.symbol);
            
            // Highlight matching symbols
            document.querySelectorAll('.code-symbol').forEach(el => {
                if (el.dataset.symbol === e.target.dataset.symbol) {
                    el.classList.add('active-symbol');
                } else {
                    el.classList.remove('active-symbol');
                }
            });
        }
    });

    // Terminal & Execution Flow
    document.getElementById('close-terminal').addEventListener('click', () => document.getElementById('terminal-console').classList.add('hidden'));
    document.getElementById('btn-run-flow').addEventListener('click', checkAndRunLogicFlow);
    document.getElementById('close-flowchart').addEventListener('click', () => document.getElementById('flowchart-container').classList.add('hidden'));
    
    document.getElementById('cancel-execution').addEventListener('click', () => document.getElementById('execution-input-modal').classList.add('hidden'));
    document.getElementById('submit-execution').addEventListener('click', () => {
        document.getElementById('execution-input-modal').classList.add('hidden');
        startExecutionFlow();
    });

    // Progress Map Controls
    const progressScreen = document.getElementById('progress-screen');
    document.getElementById('progress-map-btn').addEventListener('click', () => {
        updateProgressUI();
        progressScreen.classList.remove('hidden');
    });
    document.getElementById('close-progress').addEventListener('click', () => progressScreen.classList.add('hidden'));

    // Practice & Understanding Controls
    document.getElementById('btn-understood').addEventListener('click', markUnderstood);
    document.getElementById('btn-practice').addEventListener('click', openBottomPanel);
    
    const bottomPanel = document.getElementById('bottom-panel');
    document.getElementById('close-bottom-panel').addEventListener('click', () => bottomPanel.classList.add('hidden'));
    document.getElementById('btn-practice-hint').addEventListener('click', () => {
        document.getElementById('practice-hints').classList.remove('hidden');
    });
    document.getElementById('btn-practice-solution').addEventListener('click', () => {
        document.getElementById('practice-solution-container').classList.remove('hidden');
        document.getElementById('practice-solution').innerText = `// Guided Solution:\nfunction solveSimilar() {\n    // Extrapolated logic here based on your concept.\n    return true;\n}`;
    });

    // Learning Control buttons
    document.getElementById('btn-simpler').addEventListener('click', () => {
        learningModeSelect.value = 'beginner';
        if(activeBlock) openPanel(activeBlock);
    });
    document.getElementById('btn-analogy').addEventListener('click', () => {
        if(activeBlock) {
            document.getElementById('panel-what').innerHTML = `<strong>Analogy:</strong> Think of this like a traffic light. It stops other cars (threads/data) from crashing into each other while one is passing through the intersection!`;
        }
    });
    document.getElementById('btn-rewrite').addEventListener('click', () => {
        if(activeBlock) {
            document.getElementById('rewritten-code-container').classList.remove('hidden');
            document.getElementById('panel-alt-code').innerText = rewriteCodeSimplified(activeBlock.content);
        }
    });

    learningModeSelect.addEventListener('change', () => {
        if(activeBlock) openPanel(activeBlock);
    });

    // Pan & Zoom (Mouse & Touch)
    world.addEventListener('mousedown', (e) => {
        if (e.target !== world) return;
        isDraggingCamera = true;
        startDrag = { x: e.clientX - camera.x, y: e.clientY - camera.y };
    });
    world.addEventListener('touchstart', (e) => {
        if (e.target !== world) return;
        isDraggingCamera = true;
        startDrag = { x: e.touches[0].clientX - camera.x, y: e.touches[0].clientY - camera.y };
    }, {passive: true});

    window.addEventListener('mousemove', (e) => {
        if (isDraggingCamera) {
            camera.x = e.clientX - startDrag.x;
            camera.y = e.clientY - startDrag.y;
            updateCamera();
        }
    });
    window.addEventListener('touchmove', (e) => {
        if (isDraggingCamera) {
            camera.x = e.touches[0].clientX - startDrag.x;
            camera.y = e.touches[0].clientY - startDrag.y;
            updateCamera();
        }
    }, {passive: true});

    window.addEventListener('mouseup', () => isDraggingCamera = false);
    window.addEventListener('touchend', () => isDraggingCamera = false);
    world.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomDelta = e.deltaY > 0 ? 0.9 : 1.1;
        camera.zoom = Math.min(Math.max(camera.zoom * zoomDelta, 0.2), 3);
        updateCamera();
    });

    // Show input modal automatically on first load since there's no demo code
    inputModal.classList.remove('hidden');
    requestAnimationFrame(render);
}

function updateCamera() {
    container.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.zoom})`;
}

function detectLanguageAndTopic(text) {
    let lang = 'Custom Logic';
    let topic = 'Algorithm';
    let expectedOutput = 'Execution successful. Process exited with code 0.';
    
    if (text.includes('public class') || text.includes('System.out')) lang = 'Java';
    else if (text.includes('def ') || text.includes('import pandas')) lang = 'Python';
    else if (text.includes('useState') || text.includes('useEffect')) lang = 'React';
    else if (text.includes('#include') || text.includes('cout')) lang = 'C++';
    else if (text.includes('function') || text.includes('=>')) lang = 'JavaScript';
    else if (text.includes('SELECT') || text.includes('INSERT')) lang = 'SQL';

    if (text.toLowerCase().includes('synchronized') || text.includes('Thread')) {
        topic = 'Thread Synchronization';
        expectedOutput = '[Thread-1] Acquiring lock...\n[Thread-1] Executing critical section.\n[Thread-2] Waiting for lock...';
    }
    else if (text.toLowerCase().includes('palindrome')) {
        topic = 'Palindrome Logic';
        expectedOutput = 'Input: "racecar"\nOutput: true\n(String is a valid palindrome)';
    }
    else if (text.toLowerCase().includes('predict') || text.includes('sklearn')) {
        topic = 'Machine Learning Pipeline';
        expectedOutput = 'Model trained. Accuracy: 94.2%\nPredictions: [1, 0, 1, 1, 0]';
    }
    else if (text.includes('map') && text.includes('reduce')) {
        topic = 'Data Transformation';
        expectedOutput = 'Mapping array...\nReducing values...\nFinal result: 42';
    }
    
    return { summary: `You provided a ${lang} ${topic} program.`, expectedOutput };
}

// Progress Tracking System
function getProgress() {
    let p = localStorage.getItem('codey_progress');
    if (!p) return { understood: 0, practiced: 0, lastDate: Date.now(), streak: 1 };
    p = JSON.parse(p);
    // Simple streak logic
    const daysSince = Math.floor((Date.now() - p.lastDate) / (1000 * 60 * 60 * 24));
    if (daysSince === 1) p.streak += 1;
    else if (daysSince > 1) p.streak = 1;
    p.lastDate = Date.now();
    return p;
}

function saveProgress(data) {
    localStorage.setItem('codey_progress', JSON.stringify(data));
}

function updateProgressUI() {
    const p = getProgress();
    document.getElementById('stat-understood').innerText = p.understood;
    document.getElementById('stat-practiced').innerText = p.practiced;
    document.getElementById('stat-streak').innerText = p.streak + ' Days';
}

function markUnderstood() {
    if (!activeBlock) return;
    
    // Mark UI
    activeBlock.el.classList.add('mastered-block');
    activeBlock.isUnderstood = true;
    
    // Create massive energy pulse
    for (let i = 0; i < 50; i++) {
        burstParticles.push({
            x: activeBlock.x, y: activeBlock.y,
            vx: (Math.random() - 0.5) * 25,
            vy: (Math.random() - 0.5) * 25,
            life: 1.5,
            color: '#00ff88'
        });
    }

    // Save Progress
    const p = getProgress();
    p.understood += 1;
    saveProgress(p);
    
    sidePanel.classList.add('hidden');
    document.getElementById('toast-title').innerText = "Knowledge Ticket Acquired!";
    document.getElementById('toast-message').innerText = "Concept understood. Moving to Mastered Constellation.";
    document.getElementById('analysis-toast').classList.remove('hidden');

    activeBlock = null;
    blocks.forEach(b => b.el.classList.remove('dimmed', 'focused'));
}

function openBottomPanel() {
    if (!activeBlock) return;
    
    const p = getProgress();
    p.practiced += 1;
    saveProgress(p);

    const mode = document.getElementById('learning-mode').value;
    const type = activeBlock.category.name;
    const words = activeBlock.content.replace(/[^a-zA-Z0-9_]/g, ' ').split(/\s+/).filter(w => w.length > 2);
    const mainToken = words.length > 0 ? words[0] : 'concept';

    let problemText = `Write a function similar to what you just learned. Try to recreate the logic for handling ${mainToken} from memory.`;
    if (mode === 'interview') problemText = `INTERVIEW CHALLENGE: Re-implement the logic for ${mainToken} but ensure the time complexity is O(N). Write your code below or in your editor.`;
    else if (mode === 'beginner') problemText = `BEGINNER EXERCISE: Write just the first line of the logic for ${mainToken}. Don't worry about finishing it!`;

    document.getElementById('practice-problem').innerText = problemText;
    document.getElementById('practice-hints').classList.add('hidden');
    document.getElementById('practice-solution-container').classList.add('hidden');
    document.getElementById('practice-hint-text').innerText = `Remember how the original code used ${type.toLowerCase()} to structure the flow.`;
    
    document.getElementById('bottom-panel').classList.remove('hidden');
}

// Logic to parse input
function processInput() {
    const text = document.getElementById('code-input').value;
    if (!text.trim()) return;
    
    const analysis = detectLanguageAndTopic(text);
    document.getElementById('toast-message').innerText = analysis.summary;
    analysisToast.classList.remove('hidden');
    
    // Prepare terminal expected output
    document.getElementById('terminal-output-text').innerText = analysis.expectedOutput;

    // Split input into semantic blocks based on blank lines, or single lines if there are no blank lines
    let chunks = text.split(/\n\s*\n/);
    if (chunks.length === 1 && text.split('\n').length > 1) {
        // If it's a dense block of code, split by lines or statements
        chunks = text.split(/(?<=[;}])\s*\n/);
    }
    chunks = chunks.filter(c => c.trim().length > 0);
    
    // Clear old blocks for cinematic fresh start
    container.innerHTML = '';
    blocks = [];

    chunks.forEach((chunk, i) => {
        setTimeout(() => createBlock(chunk.trim()), i * 200); // Staggered entry
    });

    inputModal.classList.add('hidden');
    camera = { x: width/2 - 200, y: height/2 - 200, zoom: 1 };
    updateCamera();
}

function translateToFlowchart(block) {
    const text = block.content.toLowerCase();
    const type = block.category.name;
    
    if (text.includes('scanner') || text.includes('input') || text.includes('prompt') || text.includes('scanf')) {
        return "Wait for User Input";
    }
    if (text.includes('for') || text.includes('while')) {
        return "Repeat loop until condition is met";
    }
    if (text.includes('if') || text.includes('else') || text.includes('?')) {
        return "Check if condition is True or False";
    }
    if (text.includes('print') || text.includes('console.log') || text.includes('cout') || text.includes('system.out')) {
        return "Output Result to Console";
    }
    if (text.includes('function') || text.includes('def ')) {
        return "Define Logic Scope";
    }
    return `Process: ${text.split(' ')[0]} logic`;
}

function generateFlowchart() {
    const container = document.getElementById('flowchart-nodes');
    container.innerHTML = '';
    
    // Start Node
    const startNode = document.createElement('div');
    startNode.className = 'flowchart-node';
    startNode.innerText = 'START';
    startNode.style.color = '#00ff88';
    container.appendChild(startNode);
    
    blocks.forEach((b, index) => {
        const arrow = document.createElement('div');
        arrow.className = 'flowchart-arrow';
        arrow.innerText = '↓';
        container.appendChild(arrow);
        
        const node = document.createElement('div');
        node.className = 'flowchart-node';
        node.innerText = translateToFlowchart(b);
        node.style.color = b.category.color;
        // Save reference for animation
        b.flowchartNode = node;
        container.appendChild(node);
    });
    
    const arrow = document.createElement('div');
    arrow.className = 'flowchart-arrow';
    arrow.innerText = '↓';
    container.appendChild(arrow);
    
    const endNode = document.createElement('div');
    endNode.className = 'flowchart-node';
    endNode.innerText = 'END';
    endNode.style.color = '#ff3366';
    container.appendChild(endNode);

    document.getElementById('flowchart-container').classList.remove('hidden');
}

function checkAndRunLogicFlow() {
    if (blocks.length === 0) return;
    
    // Check if input is required
    const fullText = blocks.map(b => b.content).join(' ').toLowerCase();
    if (fullText.includes('scanner') || fullText.includes('input(') || fullText.includes('prompt') || fullText.includes('scanf')) {
        document.getElementById('execution-input-modal').classList.remove('hidden');
    } else {
        startExecutionFlow();
    }
}

function startExecutionFlow() {
    generateFlowchart();
    document.getElementById('terminal-console').classList.remove('hidden');
    const term = document.getElementById('terminal-output-text');
    term.innerText = 'Executing...\n';
    
    const userInputValue = document.getElementById('execution-input-value').value || 'Default_Input';

    let activeIndex = 0;
    const interval = setInterval(() => {
        // Clear previous focus
        blocks.forEach(b => {
            b.el.classList.remove('focused');
            b.el.classList.add('dimmed');
            if(b.flowchartNode) b.flowchartNode.classList.remove('active-node');
        });

        if (activeIndex < blocks.length) {
            const block = blocks[activeIndex];
            // Highlight current execution step
            block.el.classList.remove('dimmed');
            block.el.classList.add('focused');
            if (block.flowchartNode) {
                block.flowchartNode.classList.add('active-node');
                block.flowchartNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            
            // Pan camera to block
            camera.x = -block.x * camera.zoom + (width / 2);
            camera.y = -block.y * camera.zoom + (height / 2);
            updateCamera();

            // Dynamic Output Generation
            const logicType = translateToFlowchart(block);
            if (logicType === "Wait for User Input") {
                term.innerText += `> Input received: ${userInputValue}\n`;
            } else if (logicType === "Output Result to Console") {
                term.innerText += `> Processing Output based on ${userInputValue}...\n> Result computed.\n`;
            } else if (logicType.includes('Check if condition')) {
                term.innerText += `> Evaluated condition: YES path taken.\n`;
            } else {
                term.innerText += `> Step ${activeIndex+1} complete.\n`;
            }

            activeIndex++;
        } else {
            clearInterval(interval);
            // End of execution
            term.innerText += `> Program Finished. Exit Code 0.`;
            blocks.forEach(b => {
                b.el.classList.remove('focused');
                b.el.classList.remove('dimmed');
                if(b.flowchartNode) b.flowchartNode.classList.remove('active-node');
            });
        }
    }, 1500);
}

function determineCategory(text) {
    const lowerText = text.toLowerCase();
    for (const [cat, data] of Object.entries(categories)) {
        if (data.keywords.some(kw => lowerText.includes(kw))) {
            return { name: cat, color: data.color };
        }
    }
    return { name: 'Unknown', color: categories.Unknown.color };
}

function createBlock(content) {
    const category = determineCategory(content);
    const el = document.createElement('div');
    el.className = 'knowledge-block glow-effect';
    el.style.color = category.color;
    
    const label = document.createElement('div');
    label.className = 'block-label';
    label.innerText = category.name;
    
    const pre = document.createElement('div');
    pre.className = 'content-preview';
    pre.innerText = content.length > 100 ? content.substring(0, 100) + '...' : content;

    el.appendChild(label);
    el.appendChild(pre);
    container.appendChild(el);

    const block = {
        id: Math.random().toString(36).substr(2, 9),
        el: el,
        content: content,
        category: category,
        x: (Math.random() - 0.5) * 800 + width/2,
        y: (Math.random() - 0.5) * 600 + height/2,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        targetX: width/2,
        targetY: height/2,
        width: 0, height: 0
    };

    el.addEventListener('click', (e) => {
        e.stopPropagation();
        openPanel(block);
        
        // Particle burst effect
        createBurst(block.x, block.y, category.color);
    });

    el.addEventListener('mouseenter', () => {
        // Slow down and gently pull adjacent blocks
        block.vx *= 0.1;
        block.vy *= 0.1;
    });

    blocks.push(block);
    
    // Update dims after rendering
    setTimeout(() => {
        block.width = el.offsetWidth;
        block.height = el.offsetHeight;
    }, 50);
}

// Code Rewriter for "Simpler version"
function rewriteCodeSimplified(content) {
    let rewritten = content;
    if (content.includes('?')) {
        rewritten = content.replace(/(.*)\s*\?\s*(.*)\s*:\s*(.*);?/, 'if ($1) {\n    return $2;\n} else {\n    return $3;\n}');
    }
    if (content.includes('for (')) {
        rewritten = content.replace(/for\s*\([^;]+;\s*[^;]+;\s*[^)]+\)\s*\{/, 'for (let item of collection) { // Simplified loop logic\n');
    }
    return rewritten + '\n\n// Rewritten into an easier-to-read, beginner-friendly format.';
}

// Cinematic Details Generator based dynamically on USER INPUT and MODE
function generateInsights(block, mode) {
    const type = block.category.name;
    const content = block.content.trim();
    
    // Extract dynamic tokens from the user's input to make it feel highly tailored
    const words = content.replace(/[^a-zA-Z0-9_]/g, ' ').split(/\s+/).filter(w => w.length > 2);
    const mainToken = words.length > 0 ? words[0] : 'this snippet';
    const secondaryToken = words.length > 1 ? words[1] : 'its components';

    // Base Explanations
    let what = `This block processes the specific logic for <strong>${mainToken}</strong>.`;
    let why = `In the context of the provided code, relying on <strong>${mainToken}</strong> is essential for proper execution.`;
    let when = `You use this specifically when dealing with <strong>${secondaryToken}</strong> or similar patterns.`;
    let whyNot = `If you omit the logic for <strong>${mainToken}</strong>, the system will fail to process <strong>${secondaryToken}</strong> correctly.`;
    let where = `This typically belongs in the business logic or service layer of a project architecture.`;
    let breaks = `The pipeline will throw a null reference or logical exception if <strong>${mainToken}</strong> fails.`;
    let interview = `Interviewers look for your ability to optimize <strong>${mainToken}</strong> for time complexity.`;
    let exam = `In exams, properly defining <strong>${mainToken}</strong> shows you understand core syllabus concepts.`;
    let purpose = `Engineers implement blocks like <strong>${mainToken}</strong> to decouple this behavior from the rest of the architecture.`;
    let mistakes = [
        `Misspelling or misconfiguring <strong>${mainToken}</strong>.`,
        `Failing to validate <strong>${secondaryToken}</strong> before passing it.`,
        `Ignoring edge cases when executing this exact statement.`
    ];

    // Adapt based on Mode
    if (mode === 'beginner') {
        what = `Imagine <strong>${mainToken}</strong> as a simple instruction manual. It just tells the computer what to do step-by-step.`;
        why = `We need it because the computer doesn't know what <strong>${secondaryToken}</strong> means unless we explicitly tell it!`;
        mistakes = [`Forgetting a semicolon.`, `Typing the name wrong.`, `Putting it in the wrong file.`];
    } else if (mode === 'exam') {
        what = `[DEFINITION]: <strong>${mainToken}</strong> is a deterministic sequence of instructions intended to mutate state regarding <strong>${secondaryToken}</strong>.`;
        exam = `*PRO TIP: Always write comments explaining the Big-O complexity of <strong>${mainToken}</strong> to get full marks from the examiner!*`;
    } else if (mode === 'interview') {
        interview = `Be prepared to discuss the memory tradeoffs of <strong>${mainToken}</strong> vs alternative hash-map implementations.`;
        what = `This is the core algorithmic component for processing <strong>${mainToken}</strong>.`;
    }

    // Enhance and personalize based on category and actual regex matches
    if (type === 'Logic' || type === 'Functions' || content.includes('function') || content.includes('def')) {
        const funcMatch = content.match(/(?:function|def|=>|class)\s*([a-zA-Z0-9_]+)?\s*\(([^)]*)\)/);
        const name = funcMatch && funcMatch[1] ? funcMatch[1] : mainToken;
        const args = funcMatch && funcMatch[2] ? funcMatch[2] : secondaryToken;
        what = mode === 'beginner' ? `This makes a recipe called <strong>${name}</strong> that takes ingredients: <strong>${args}</strong>.` : `This block defines a callable routine or logic structure named <strong>${name}</strong> that operates on <strong>${args || 'internal state'}</strong>.`;
        why = `We encapsulate this behavior into <strong>${name}</strong> so it can be reused without duplicating code.`;
        where = `In a real-world codebase, <strong>${name}</strong> belongs in a dedicated utility file.`;
    } else if (type === 'Variables' || content.match(/(?:let|const|var|int|float|string)\s+/)) {
        const varMatch = content.match(/(?:let|const|var|int|float|string)\s+([a-zA-Z0-9_]+)\s*=?/);
        const name = varMatch && varMatch[1] ? varMatch[1] : mainToken;
        what = mode === 'beginner' ? `This creates a box named <strong>${name}</strong> to store some information.` : `This block allocates memory and assigns a value to the identifier <strong>${name}</strong>.`;
        why = `Without <strong>${name}</strong>, the system cannot store this state during runtime.`;
    } else if (type === 'Conditions' || content.includes('if') || content.includes('else')) {
        what = mode === 'beginner' ? `This is a fork in the road. If true, go left; else, go right.` : `This is a conditional branch that evaluates whether a specific state is truthy before executing.`;
    }

    return { what, why, when, whyNot, where, breaks, mistakes, interview, exam, purpose };
}

// Micro-Level Symbol Dictionary
const symbolDictionary = {
    "==": {
        what: "Compares two values for equality, allowing type coercion.",
        why: "Used to check whether two distinct values are effectively the same.",
        when: "Use `==` when comparing simple values (like numbers or strings in most languages).",
        confusion: "Many beginners confuse `=` (assigning a value) with `==` (checking a value).",
        analogy: "`=` means 'put this in the box'. `==` means 'look inside the box and check if it matches'.",
        example: "if (x == 5) { // true if x is 5 }",
        practice: "What does `(5 == '5')` evaluate to in JavaScript?"
    },
    "===": {
        what: "Strictly compares two values for equality without type coercion.",
        why: "Prevents accidental bugs when comparing different types (like string '5' and number 5).",
        when: "Use `===` almost always in JavaScript instead of `==` for safety.",
        confusion: "Beginners forget the third equals sign and get unexpected true results.",
        analogy: "`===` checks if two things are the same object AND made of the same material.",
        example: "if (x === 5) { // false if x is '5' }",
        practice: "Is `0 === false` true or false?"
    },
    "=": {
        what: "Assigns the value on the right to the variable on the left.",
        why: "To store data in memory for later use.",
        when: "When initializing a variable or updating its stored state.",
        confusion: "Using `=` inside an `if` statement accidentally assigns the value instead of checking it, causing bugs.",
        analogy: "It's like putting a label on a box and storing an item inside.",
        example: "let user = 'John';",
        practice: "What is the value of x after `x = 10; x = x + 5;`?"
    },
    "!=": {
        what: "Not Equal operator. Checks if two values are different.",
        why: "To execute logic only when a condition is NOT met.",
        when: "When you want to proceed as long as a value doesn't match a specific edge case.",
        confusion: "The exclamation mark `!` in programming universally means 'NOT'.",
        analogy: "Like a bouncer at a club saying 'You can enter as long as your ID is NOT expired'.",
        example: "if (status != 'error')",
        practice: "If x is 5, does `x != 5` evaluate to true?"
    },
    "for": {
        what: "A loop control structure that repeats a block of code a specific number of times.",
        why: "To avoid writing the same code over and over manually.",
        when: "When you know exactly how many times you need to iterate.",
        confusion: "The syntax has 3 parts: setup, condition, and increment. Forgetting one creates an infinite loop.",
        analogy: "Running laps on a track. (Setup: Start line. Condition: Have I run 4 laps? Increment: Count 1 lap).",
        example: "for (let i = 0; i < 5; i++) { ... }",
        practice: "In `for(let i=0; i<3; i++)`, how many times does the loop run?"
    },
    "async": {
        what: "Declares a function as asynchronous, meaning it operates independently of the main execution thread.",
        why: "Prevents the entire program from freezing while waiting for a slow task (like fetching data).",
        when: "When making network requests, reading large files, or interacting with a database.",
        confusion: "Beginners try to use the result immediately, forgetting they have to wait for the promise to resolve.",
        analogy: "Like ordering a pizza. You place the order (`async`) and do other things until it arrives.",
        example: "async function getData() { ... }",
        practice: "If you call an async function, does the next line of code wait for it to finish?"
    }
};

function tokenizeSymbols(text) {
    let result = text;
    const targets = ["===", "==", "=", "!=", "for", "async"];
    
    targets.forEach(sym => {
        if (["===", "==", "=", "!="].includes(sym)) {
            result = result.split(sym).join(`##${sym}##`);
        } else {
            result = result.replace(new RegExp(`\\b${sym}\\b`, 'g'), `##${sym}##`);
        }
    });

    targets.forEach(sym => {
        result = result.split(`##${sym}##`).join(`<span class="code-symbol" data-symbol="${sym}">${sym}</span>`);
    });

    return result;
}

function openMicroPanel(symbol) {
    const data = symbolDictionary[symbol] || {
        what: `Represents the specific syntax or token '${symbol}'.`,
        why: "Required by the language's grammar compiler/interpreter.",
        when: "Used contextually depending on the logic flow.",
        confusion: "Often misunderstood outside of macro context.",
        analogy: "It's a building block of the language.",
        example: `// Example with ${symbol}`,
        practice: `Try experimenting with ${symbol} in your console.`
    };

    document.getElementById('micro-title').innerText = `Symbol Analysis: ${symbol}`;
    document.getElementById('micro-what').innerHTML = data.what;
    document.getElementById('micro-why').innerHTML = data.why;
    document.getElementById('micro-when').innerHTML = data.when;
    document.getElementById('micro-confusion').innerHTML = data.confusion;
    document.getElementById('micro-analogy').innerHTML = data.analogy;
    document.getElementById('micro-example').innerHTML = data.example;
    
    document.getElementById('micro-practice-q').innerHTML = data.practice;
    document.getElementById('micro-practice-container').classList.add('hidden');

    document.getElementById('micro-panel').classList.remove('hidden');
}

function openPanel(block) {
    activeBlock = block;
    document.getElementById('rewritten-code-container').classList.add('hidden');
    
    // Populate panel
    document.getElementById('panel-category').innerText = block.category.name;
    document.getElementById('panel-category').style.color = block.category.color;
    document.getElementById('panel-category').style.borderColor = block.category.color;
    
    document.getElementById('panel-title').innerText = block.content.split(' ')[0].replace(/[^a-zA-Z]/g, '') + ' Analysis';
    
    // Interactive Code Tokenization
    document.getElementById('panel-code').innerHTML = tokenizeSymbols(block.content);

    const mode = document.getElementById('learning-mode').value;
    const insights = generateInsights(block, mode);
    
    document.getElementById('panel-what').innerHTML = insights.what;
    document.getElementById('panel-why').innerHTML = insights.why;
    document.getElementById('panel-when').innerHTML = insights.when;
    document.getElementById('panel-why-not').innerHTML = insights.whyNot;
    document.getElementById('panel-where').innerHTML = insights.where;
    document.getElementById('panel-breaks').innerHTML = insights.breaks;
    document.getElementById('panel-interview').innerHTML = insights.interview;
    document.getElementById('panel-exam').innerHTML = insights.exam;
    document.getElementById('panel-purpose').innerHTML = insights.purpose;
    
    const mistakesHtml = insights.mistakes.map(m => `<li>${m}</li>`).join('');
    document.getElementById('panel-mistakes').innerHTML = mistakesHtml;

    sidePanel.classList.remove('hidden');

    // Focus Mode Logic: Dim other blocks
    blocks.forEach(b => {
        if (b === activeBlock) {
            b.el.classList.add('focused');
            b.el.classList.remove('dimmed');
        } else {
            b.el.classList.remove('focused');
            b.el.classList.add('dimmed');
        }
    });

    // Camera shift to focus smoothly
    camera.x = -block.x * camera.zoom + (width * 0.3); // Shift left to make room for panel
    camera.y = -block.y * camera.zoom + (height / 2);
    updateCamera();
}

// Add a way to clear focus mode if clicking empty space
world.addEventListener('click', (e) => {
    if (e.target === world || e.target === container) {
        sidePanel.classList.add('hidden');
        document.getElementById('bottom-panel').classList.add('hidden');
        activeBlock = null;
        blocks.forEach(b => {
            b.el.classList.remove('focused');
            b.el.classList.remove('dimmed');
        });
    }
});

function toggleGravity() {
    gravityOn = !gravityOn;
    const btn = document.getElementById('toggle-gravity');
    btn.innerText = gravityOn ? 'Gravity: ON' : 'Gravity: OFF (Study Mode)';
    btn.classList.toggle('active', gravityOn);
    
    // Stop all velocities immediately when turned off
    if (!gravityOn) {
        blocks.forEach(b => {
            b.vx = 0;
            b.vy = 0;
        });
    }
}

function scatterBlocks() {
    gravityOn = false;
    document.getElementById('toggle-gravity').innerText = 'Gravity: OFF';
    document.getElementById('toggle-gravity').classList.remove('active');
    
    blocks.forEach(b => {
        b.vx = (Math.random() - 0.5) * 20;
        b.vy = (Math.random() - 0.5) * 20;
    });
}

let burstParticles = [];
function createBurst(x, y, color) {
    for (let i = 0; i < 20; i++) {
        burstParticles.push({
            x, y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10,
            life: 1,
            color
        });
    }
}

// Render loop
function render() {
    // Motion Blur Effect
    ctx.fillStyle = 'rgba(2, 3, 8, 0.4)';
    ctx.fillRect(0, 0, width, height);

    // Render Stars
    ctx.fillStyle = '#ffffff';
    stars.forEach(star => {
        ctx.globalAlpha = star.alpha;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
        star.y -= star.speed;
        if (star.y < 0) {
            star.y = height;
            star.x = Math.random() * width;
        }
    });
    ctx.globalAlpha = 1;

    // Draw connecting lines between nearby blocks (world coordinates mapped to screen)
    ctx.lineWidth = 1;
    for (let i = 0; i < blocks.length; i++) {
        for (let j = i + 1; j < blocks.length; j++) {
            const dx = blocks[i].x - blocks[j].x;
            const dy = blocks[i].y - blocks[j].y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist < 300) {
                // Map to screen coordinates based on camera
                const x1 = blocks[i].x * camera.zoom + camera.x + (blocks[i].width/2 || 0)*camera.zoom;
                const y1 = blocks[i].y * camera.zoom + camera.y + (blocks[i].height/2 || 0)*camera.zoom;
                const x2 = blocks[j].x * camera.zoom + camera.x + (blocks[j].width/2 || 0)*camera.zoom;
                const y2 = blocks[j].y * camera.zoom + camera.y + (blocks[j].height/2 || 0)*camera.zoom;

                ctx.strokeStyle = `rgba(100, 200, 255, ${0.3 - (dist/300)*0.3})`;
                ctx.beginPath();
                ctx.moveTo(x1, y1);
                ctx.lineTo(x2, y2);
                ctx.stroke();
            }
        }
    }

    // Render Burst Particles
    for (let i = burstParticles.length - 1; i >= 0; i--) {
        const p = burstParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life -= 0.02;
        
        if (p.life <= 0) {
            burstParticles.splice(i, 1);
            continue;
        }
        
        const screenX = p.x * camera.zoom + camera.x;
        const screenY = p.y * camera.zoom + camera.y;

        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(screenX, screenY, 3 * p.life, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Physics for Blocks
    const centerWorldX = (width/2 - camera.x) / camera.zoom;
    const centerWorldY = (height/2 - camera.y) / camera.zoom;

    // Define Understood Orbit Coordinate (top-left in world space)
    const orbitCenterX = centerWorldX - 800;
    const orbitCenterY = centerWorldY - 400;

    const time = Date.now() * 0.001;

    blocks.forEach((b, index) => {
        // Only apply movement if gravity is ON
        if (gravityOn) {
            // Friction
            b.vx *= 0.95;
            b.vy *= 0.95;

            if (b.isUnderstood) {
                // Orbit mechanic for mastered blocks
                const targetX = orbitCenterX + Math.cos(time + index) * 300;
                const targetY = orbitCenterY + Math.sin(time + index) * 300;
                const dx = targetX - b.x;
                const dy = targetY - b.y;
                b.vx += dx * 0.005;
                b.vy += dy * 0.005;
            } else {
                // Gravity Pull for active workspace blocks
                const dx = centerWorldX - b.x;
                const dy = centerWorldY - b.y;
                b.vx += dx * 0.0001;
                b.vy += dy * 0.0001;
                
                // Repulsion for active blocks
                blocks.forEach(other => {
                    if (other === b || other.isUnderstood) return;
                    const dxOther = b.x - other.x;
                    const dyOther = b.y - other.y;
                    const distOther = Math.sqrt(dxOther*dxOther + dyOther*dyOther);
                    if (distOther < 150 && distOther > 0) {
                        b.vx += (dxOther / distOther) * 0.5;
                        b.vy += (dyOther / distOther) * 0.5;
                    }
                });
            }

            // Drift noise
            b.vx += (Math.random() - 0.5) * 0.1;
            b.vy += (Math.random() - 0.5) * 0.1;

            b.x += b.vx;
            b.y += b.vy;
        }

        // Apply transforms
        b.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
    });

    requestAnimationFrame(render);
}

// Start
window.onload = init;
