// ═══════════════════════════════════════════════════════════════════════════
// STATE & DATA
// ═══════════════════════════════════════════════════════════════════════════

const QUIZ_STEPS = [
    {
        id: "name",
        question: "First things first — what should we call you?",
        type: "text",
        placeholder: "Your name"
    },
    {
        id: "goal",
        question: "What's your current goal?",
        type: "single",
        options: [
            { value: "internship", label: "🎓 Find an Internship", desc: "During or after college" },
            { value: "first_job", label: "💼 Land My First Job", desc: "Entry-level full-time role" },
            { value: "career_switch", label: "🔄 Switch Careers", desc: "Explore a new path" },
            { value: "explore", label: "🧭 Explore Options", desc: "Not sure yet — chat with AI" }
        ]
    },
    {
        id: "education",
        question: "What's your education level?",
        type: "single",
        options: [
            { value: "high_school", label: "🏫 High School" },
            { value: "undergrad", label: "🎓 Undergraduate (Current)" },
            { value: "bachelors", label: "📜 Bachelor's Degree" },
            { value: "masters", label: "📚 Master's / PhD" }
        ]
    },
    {
        id: "interests",
        question: "Pick the fields that excite you.",
        type: "multi",
        options: [
            { value: "Technology", label: "💻 Technology" },
            { value: "Design & Creative", label: "🎨 Design & Creative" },
            { value: "Finance & Business", label: "📊 Finance & Business" },
            { value: "Healthcare", label: "🏥 Healthcare" },
            { value: "Science & Research", label: "🔬 Science & Research" },
            { value: "Education & Teaching", label: "📖 Education & Teaching" },
            { value: "Marketing & Sales", label: "📣 Marketing & Sales" },
            { value: "Engineering", label: "⚙️ Engineering" },
            { value: "Data & Analytics", label: "📈 Data & Analytics" },
            { value: "Social Impact / NGO", label: "🌍 Social Impact / NGO" }
        ]
    },
    {
        id: "work_style",
        question: "How do you prefer to work?",
        type: "single",
        options: [
            { value: "remote", label: "🏠 Remote", desc: "From home or anywhere" },
            { value: "onsite", label: "🏢 On-site", desc: "In an office environment" },
            { value: "hybrid", label: "🔀 Hybrid", desc: "A mix of both" }
        ]
    }
];

// Mapping from field names to domain keys for roadmap
const FIELD_TO_DOMAIN_MAP = {
    "Technology": "technology",
    "Design & Creative": "design",
    "Finance & Business": "business",
    "Healthcare": "healthcare",
    "Science & Research": "science",
    "Education & Teaching": "education",
    "Marketing & Sales": "marketing",
    "Engineering": "engineering",
    "Data & Analytics": "data",
    "Social Impact / NGO": "social-impact"
};

let currentStep = 0;
let answers = {};
let chatMessages = [];
let chatLoading = false;
let currentRecommendations = null; // Store recommendations for roadmap

const API_URL = "http://localhost:5000";

// Debug logging
console.log('CareerBot script loaded');
console.log('API URL:', API_URL);

// ═══════════════════════════════════════════════════════════════════════════
// NAVIGATION FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════════

function showPhase(phaseName) {
    console.log('Switching to phase:', phaseName);
    const phases = ['landing', 'quiz', 'chatbot', 'loading', 'results'];
    phases.forEach(p => {
        const element = document.getElementById(p);
        if (!element) {
            console.error('Missing element:', p);
            return;
        }
        element.style.display = p === phaseName ? (p === 'chatbot' ? 'flex' : 'block') : 'none';
    });
}

function startQuiz() {
    currentStep = 0;
    answers = {};
    showPhase('quiz');
    renderQuizStep();
}

function restart() {
    currentStep = 0;
    answers = {};
    chatMessages = [];
    currentRecommendations = null;
    showPhase('landing');
}

// ═══════════════════════════════════════════════════════════════════════════
// ROADMAP NAVIGATION
// ═══════════════════════════════════════════════════════════════════════════

function viewRoadmap() {
    // Get the primary field from user's interests
    const primaryField = answers.interests && answers.interests.length > 0 
        ? answers.interests[0] 
        : "Technology";
    
    // Get domain key
    const domainKey = FIELD_TO_DOMAIN_MAP[primaryField] || 'technology';
    
    // Save context for returning
    localStorage.setItem('careerpath-context', JSON.stringify({
        name: answers.name,
        field: primaryField,
        timestamp: new Date().toISOString()
    }));
    localStorage.setItem('careerpath-roadmap-domain', domainKey);
    
    // Show roadmap view inline (single-page)
    const appWrap = document.querySelector('.app-wrap');
    const roadmapContainer = document.querySelector('.roadmap-container');
    if (appWrap) appWrap.style.display = 'none';
    if (roadmapContainer) roadmapContainer.style.display = 'block';

    loadRoadmap();
    setTimeout(loadProgress, 100);
}

// ═══════════════════════════════════════════════════════════════════════════
// QUIZ LOGIC
// ═══════════════════════════════════════════════════════════════════════════

function renderQuizStep() {
    const step = QUIZ_STEPS[currentStep];
    
    // Update progress
    const progress = (currentStep / QUIZ_STEPS.length) * 100;
    document.getElementById('quiz-progress-fill').style.width = progress + '%';
    document.getElementById('quiz-step-label').textContent = `${currentStep + 1} / ${QUIZ_STEPS.length}`;
    
    // Update question
    document.getElementById('quiz-question').textContent = step.question;
    
    // Render input based on type
    const content = document.getElementById('quiz-content');
    content.innerHTML = '';
    
    if (step.type === 'text') {
        const input = document.createElement('input');
        input.className = 'quiz-input';
        input.type = 'text';
        input.placeholder = step.placeholder;
        input.value = answers[step.id] || '';
        input.oninput = (e) => { answers[step.id] = e.target.value; updateNextButton(); };
        input.focus();
        content.appendChild(input);
    } else {
        const grid = document.createElement('div');
        grid.className = step.options.length > 5 ? 'options-grid two-col' : 'options-grid';
        
        step.options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            
            if (step.type === 'single' && answers[step.id] === opt.value) {
                btn.classList.add('selected');
            } else if (step.type === 'multi' && answers[step.id] && answers[step.id].includes(opt.value)) {
                btn.classList.add('selected');
            }
            
            btn.onclick = () => handleOptionClick(step, opt.value, btn);
            
            const label = document.createElement('span');
            label.className = 'opt-label';
            label.textContent = opt.label;
            btn.appendChild(label);
            
            if (opt.desc) {
                const desc = document.createElement('span');
                desc.className = 'opt-desc';
                desc.textContent = opt.desc;
                btn.appendChild(desc);
            }
            
            grid.appendChild(btn);
        });
        
        content.appendChild(grid);
    }
    
    // Update back button visibility
    document.getElementById('btn-back').style.visibility = currentStep === 0 ? 'hidden' : 'visible';
    
    // Update next button text
    const nextBtn = document.getElementById('btn-next');
    if (step.id === 'goal' && answers.goal === 'explore') {
        nextBtn.textContent = 'Chat with AI →';
    } else if (currentStep === QUIZ_STEPS.length - 1) {
        nextBtn.textContent = 'Find My Matches →';
    } else {
        nextBtn.textContent = 'Continue →';
    }
    
    updateNextButton();
}

function handleOptionClick(step, value, btn) {
    if (step.type === 'single') {
        answers[step.id] = value;
        // Update UI
        document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
    } else {
        if (!answers[step.id]) answers[step.id] = [];
        const idx = answers[step.id].indexOf(value);
        if (idx > -1) {
            answers[step.id].splice(idx, 1);
            btn.classList.remove('selected');
        } else {
            answers[step.id].push(value);
            btn.classList.add('selected');
        }
    }
    updateNextButton();
}

function updateNextButton() {
    const step = QUIZ_STEPS[currentStep];
    const nextBtn = document.getElementById('btn-next');
    let canProceed = false;
    
    if (step.type === 'text') {
        canProceed = (answers[step.id] || '').trim().length > 0;
    } else if (step.type === 'single') {
        canProceed = !!answers[step.id];
    } else if (step.type === 'multi') {
        canProceed = answers[step.id] && answers[step.id].length > 0;
    }
    
    nextBtn.disabled = !canProceed;
}

function handleNext() {
    const step = QUIZ_STEPS[currentStep];
    
    // If user chose "explore", launch chatbot
    if (step.id === 'goal' && answers.goal === 'explore') {
        showPhase('chatbot');
        initChatbot();
        return;
    }
    
    if (currentStep < QUIZ_STEPS.length - 1) {
        currentStep++;
        renderQuizStep();
    } else {
        fetchRecommendations();
    }
}

function handleBack() {
    // If on education step and came from chatbot, go back to chat
    if (currentStep === 2 && answers.goal === 'explore' && chatMessages.length > 0) {
        showPhase('chatbot');
        return;
    }
    
    if (currentStep > 0) {
        currentStep--;
        renderQuizStep();
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// CHATBOT LOGIC
// ═══════════════════════════════════════════════════════════════════════════

function initChatbot() {
    if (chatMessages.length === 0) {
        chatLoading = true;
        renderChatMessages();
        
        fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                messages: [],
                user_name: answers.name || 'friend'
            })
        })
        .then(res => res.json())
        .then(data => {
            chatMessages.push({ role: 'bot', text: data.response });
            chatLoading = false;
            renderChatMessages();
        })
        .catch(() => {
            chatMessages.push({ role: 'bot', text: "Hey there! I'm your career advisor. What kind of work excites you?" });
            chatLoading = false;
            renderChatMessages();
        });
    }
    
    setTimeout(() => document.getElementById('chat-input').focus(), 200);
}

function sendMessage() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim();
    if (!msg || chatLoading) return;
    
    chatMessages.push({ role: 'user', text: msg });
    input.value = '';
    chatLoading = true;
    renderChatMessages();
    
    fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            messages: chatMessages.map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.text })),
            user_name: answers.name || 'friend'
        })
    })
    .then(res => res.json())
    .then(data => {
        chatMessages.push({ role: 'bot', text: data.response });
        chatLoading = false;
        renderChatMessages();
        
        // Check if bot suggests continuing
        const lower = data.response.toLowerCase();
        if (lower.includes('ready') && (lower.includes('next step') || lower.includes('continue') || lower.includes('quiz') || lower.includes('button'))) {
            document.getElementById('continue-quiz-btn').style.display = 'flex';
        }
    })
    .catch(() => {
        chatMessages.push({ role: 'bot', text: "Oops, something went wrong. Could you repeat that?" });
        chatLoading = false;
        renderChatMessages();
    });
}

function renderChatMessages() {
    const container = document.getElementById('chat-messages');
    container.innerHTML = '';
    
    chatMessages.forEach(m => {
        const msgDiv = document.createElement('div');
        msgDiv.className = m.role === 'user' ? 'msg user' : 'msg';
        
        const avatar = document.createElement('div');
        avatar.className = m.role === 'user' ? 'msg-avatar user' : 'msg-avatar bot';
        avatar.textContent = m.role === 'user' ? '😊' : '🤖';
        
        const bubble = document.createElement('div');
        bubble.className = m.role === 'user' ? 'msg-bubble user' : 'msg-bubble bot';
        bubble.textContent = m.text;
        
        msgDiv.appendChild(avatar);
        msgDiv.appendChild(bubble);
        container.appendChild(msgDiv);
    });
    
    if (chatLoading) {
        const msgDiv = document.createElement('div');
        msgDiv.className = 'msg';
        
        const avatar = document.createElement('div');
        avatar.className = 'msg-avatar bot';
        avatar.textContent = '🤖';
        
        const typingBubble = document.createElement('div');
        typingBubble.className = 'typing-bubble';
        for (let i = 0; i < 3; i++) {
            const dot = document.createElement('div');
            dot.className = 'typing-dot';
            typingBubble.appendChild(dot);
        }
        
        msgDiv.appendChild(avatar);
        msgDiv.appendChild(typingBubble);
        container.appendChild(msgDiv);
    }
    
    container.scrollTop = container.scrollHeight;
}

function continueFromChat() {
    currentStep = 2; // Jump to education
    showPhase('quiz');
    renderQuizStep();
}

// ═══════════════════════════════════════════════════════════════════════════
// RECOMMENDATIONS
// ═══════════════════════════════════════════════════════════════════════════

function fetchRecommendations() {
    console.log('Fetching recommendations with data:', answers);
    showPhase('loading');
    
    const payload = {
        name: answers.name,
        goal: answers.goal,
        education: answers.education,
        interests: answers.interests || [],
        work_style: answers.work_style,
        chat_history: chatMessages.slice(-6).map(m => ({ role: m.role, text: m.text }))
    };
    
    console.log('Sending payload:', payload);
    
    fetch(`${API_URL}/recommend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(res => {
        console.log('Got response:', res.status);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
    })
    .then(data => {
        console.log('Recommendations received:', data);
        currentRecommendations = data; // Store for roadmap
        renderResults(data);
        showPhase('results');
    })
    .catch(err => {
        console.error('Error fetching recommendations:', err);
        const errorBox = document.getElementById('error-box');
        errorBox.textContent = 'Something went wrong. Please try again. Error: ' + err.message;
        errorBox.style.display = 'block';
        showPhase('quiz');
    });
}

function renderResults(data) {
    // Name
    document.getElementById('results-name').textContent = answers.name;
    
    // Tip
    document.querySelector('#results-tip p').textContent = data.tip;
    
    // Career paths
    const careerCards = document.getElementById('career-cards');
    careerCards.innerHTML = '';
    data.career_paths.forEach((cp, i) => {
        const card = document.createElement('div');
        card.className = 'career-card';
        card.innerHTML = `
            <div class="card-rank">#${i + 1}</div>
            <div class="card-body">
                <h3>${cp.title}</h3>
                <p>${cp.description}</p>
                <span class="match-badge">✓ ${cp.match_score}% Match</span>
            </div>
        `;
        careerCards.appendChild(card);
    });
    
    // Show roadmap CTA if we have a primary field
    if (answers.interests && answers.interests.length > 0) {
        const roadmapCta = document.getElementById('roadmap-cta');
        roadmapCta.style.display = 'block';
        
        const primaryField = answers.interests[0];
        const heading = roadmapCta.querySelector('h3');
        heading.textContent = `Want to know how to break into ${primaryField}?`;
    }
    
    // Internships
    const internCards = document.getElementById('internship-cards');
    internCards.innerHTML = '';
    const internships = data.internships || [];
    if (internships.length === 0) {
        const card = document.createElement('div');
        card.className = 'intern-card';
        card.innerHTML = `
            <div class="intern-left">
                <h4>No internships found</h4>
                <p>Try adjusting your interests or goal to get tailored internships.</p>
                <div class="intern-tags">
                    <span class="tag">Explore</span>
                    <span class="tag">Refine</span>
                </div>
            </div>
            <span class="intern-type">N/A</span>
        `;
        internCards.appendChild(card);
        return;
    }

    internships.forEach(intern => {
        const card = document.createElement('div');
        card.className = 'intern-card';
        card.innerHTML = `
            <div class="intern-left">
                <h4>${intern.role}</h4>
                <p>${intern.company_type} · ${intern.location} · ${intern.duration}</p>
                <div class="intern-tags">
                    ${intern.tags.map(t => `<span class="tag">${t}</span>`).join('')}
                </div>
            </div>
            <span class="intern-type">${intern.duration}</span>
        `;
        internCards.appendChild(card);
    });
    
    // Skills
    const skillsGrid = document.getElementById('skills-grid');
    skillsGrid.innerHTML = '';
    data.skills_to_develop.forEach((skill, i) => {
        const pill = document.createElement('span');
        pill.className = i % 2 === 1 ? 'skill-pill gap' : 'skill-pill';
        pill.textContent = skill;
        skillsGrid.appendChild(pill);
    });
}
const ROADMAP_DATA = {
    "technology": {
        icon: "💻",
        title: "Technology Career Roadmap",
        description: "Your complete guide to becoming a tech professional",
        timeline: "6-12 months to job-ready",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-3",
                subtitle: "Build Your Programming Base",
                steps: [
                    {
                        title: "Learn a Programming Language",
                        details: "Start with Python or JavaScript - pick one and get comfortable with syntax, variables, loops, and functions.",
                        resources: ["freeCodeCamp", "Codecademy", "CS50 by Harvard", "The Odin Project"]
                    },
                    {
                        title: "Master Version Control",
                        details: "Learn Git and GitHub - essential for all developers. Understand commits, branches, and pull requests.",
                        resources: ["Git tutorial by GitHub", "Git Immersion", "Atlassian Git tutorials"]
                    },
                    {
                        title: "Understand Basic Data Structures",
                        details: "Learn arrays, objects, linked lists, stacks, and queues. These are fundamental to programming.",
                        resources: ["FreeCodeCamp DS course", "Visualgo.net", "GeeksforGeeks"]
                    },
                    {
                        title: "Build 2-3 Small Projects",
                        details: "Create simple projects like a calculator, to-do list, or basic game to practice your skills.",
                        resources: ["GitHub project ideas", "r/beginnerprojects", "100DaysOfCode"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 4-6",
                subtitle: "Specialize & Build Real Projects",
                steps: [
                    {
                        title: "Choose Your Specialization",
                        details: "Pick a path: Web Development, Mobile Apps, Data Science, AI/ML, or Cloud. Focus on one area first.",
                        resources: ["roadmap.sh", "Career guides on Medium", "Tech Twitter"]
                    },
                    {
                        title: "Learn Key Frameworks",
                        details: "For web: React or Vue. For mobile: React Native or Flutter. For AI: TensorFlow or PyTorch.",
                        resources: ["Official documentation", "Udemy courses", "YouTube tutorials", "Scrimba"]
                    },
                    {
                        title: "Database Fundamentals",
                        details: "Learn SQL for relational databases and understand NoSQL basics. Practice CRUD operations.",
                        resources: ["SQLBolt", "MongoDB University", "PostgreSQL Tutorial"]
                    },
                    {
                        title: "Build 2-3 Full-Featured Projects",
                        details: "Create portfolio-worthy projects: full-stack web app, mobile app, or ML model with proper documentation.",
                        resources: ["GitHub Pages", "Heroku", "Vercel", "Netlify"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 7-9",
                subtitle: "Level Up & Get Interview Ready",
                steps: [
                    {
                        title: "System Design Basics",
                        details: "Learn how to architect scalable applications, understand load balancing, caching, and microservices.",
                        resources: ["System Design Primer", "Grokking System Design", "ByteByteGo"]
                    },
                    {
                        title: "Data Structures & Algorithms",
                        details: "Practice coding problems daily - essential for technical interviews at top companies.",
                        resources: ["LeetCode", "HackerRank", "AlgoExpert", "Cracking the Coding Interview"]
                    },
                    {
                        title: "Contribute to Open Source",
                        details: "Find beginner-friendly projects on GitHub, fix bugs, add features, and collaborate with developers.",
                        resources: ["First Timers Only", "Good First Issue", "Up For Grabs"]
                    },
                    {
                        title: "Build Your Portfolio",
                        details: "Create a professional portfolio website showcasing your best 3-5 projects with clean documentation.",
                        resources: ["GitHub Pages", "Portfolio templates", "Dev.to for blogging"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 10-12",
                subtitle: "Apply & Land Your First Role",
                steps: [
                    {
                        title: "Polish Your Resume",
                        details: "Highlight projects, technical skills, and any internships. Use ATS-friendly format and quantify achievements.",
                        resources: ["Resume.io", "r/cscareerquestions wiki", "Tech resume templates"]
                    },
                    {
                        title: "Practice Technical Interviews",
                        details: "Mock interviews for coding, system design, and behavioral questions. Get comfortable solving problems aloud.",
                        resources: ["Pramp (free)", "Interviewing.io", "LeetCode mock interviews"]
                    },
                    {
                        title: "Network Actively",
                        details: "Connect on LinkedIn, attend tech meetups, join hackathons, and engage in developer communities.",
                        resources: ["Meetup.com", "Discord tech servers", "Twitter tech community", "Dev.to"]
                    },
                    {
                        title: "Apply Strategically",
                        details: "Target 5-10 companies per week, tailor applications, follow up, and keep improving based on feedback.",
                        resources: ["LinkedIn Jobs", "AngelList", "Wellfound", "Company career pages"]
                    }
                ]
            }
        ],
        proTips: [
            "Don't try to learn everything - focus on one path and go deep before branching out",
            "Build projects while learning - theory + practice = skills that actually stick",
            "Join coding communities on Discord, Reddit, and Twitter. Ask questions and help others!",
            "Contribute to open source early - great for learning and networking with real developers",
            "Document your journey through blog posts or LinkedIn updates - helps you learn and get noticed"
        ],
        resources: [
            { icon: "🎓", name: "freeCodeCamp", description: "Free coding bootcamp with certifications" },
            { icon: "💼", name: "LinkedIn Learning", description: "Professional courses for tech skills" },
            { icon: "🏆", name: "LeetCode", description: "Practice coding interview questions" },
            { icon: "📚", name: "MDN Web Docs", description: "The definitive web development resource" },
            { icon: "🎬", name: "YouTube", description: "Thousands of free tutorials and courses" },
            { icon: "🤝", name: "GitHub", description: "Host code and collaborate on projects" }
        ]
    },
    
    "design": {
        icon: "🎨",
        title: "Design & Creative Career Roadmap",
        description: "Your path to becoming a professional designer",
        timeline: "6-9 months to portfolio-ready",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-2",
                subtitle: "Learn Design Fundamentals",
                steps: [
                    {
                        title: "Design Principles Basics",
                        details: "Master color theory, typography, layout, composition, and visual hierarchy.",
                        resources: ["Canva Design School", "Refactoring UI", "Design Better podcast"]
                    },
                    {
                        title: "Master Design Tools",
                        details: "Start with Figma (free and industry standard). Learn the interface, components, and auto-layout.",
                        resources: ["Figma tutorials", "DesignCourse YouTube", "Figma community files"]
                    },
                    {
                        title: "Study Great Design",
                        details: "Analyze award-winning designs. Understand what makes them work and try recreating them.",
                        resources: ["Dribbble", "Behance", "Awwwards", "Mobbin for mobile UI"]
                    },
                    {
                        title: "Create Your First Designs",
                        details: "Design simple screens: login page, landing page, mobile app interface.",
                        resources: ["Daily UI challenge", "Design prompts on Twitter"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 3-5",
                subtitle: "Build Real-World Projects",
                steps: [
                    {
                        title: "UX Research Basics",
                        details: "Learn user research methods, persona creation, user journey mapping, and usability testing.",
                        resources: ["NNGroup articles", "Laws of UX", "UX Collective on Medium"]
                    },
                    {
                        title: "Design Systems",
                        details: "Understand component libraries, design tokens, and maintaining consistency at scale.",
                        resources: ["Material Design", "Apple HIG", "Design Systems Repo"]
                    },
                    {
                        title: "Advanced Tool Skills",
                        details: "Master prototyping, animations, variables, and advanced Figma/Adobe features.",
                        resources: ["Figma advanced tutorials", "Adobe Creative Cloud"]
                    },
                    {
                        title: "Complete 3-5 Full Projects",
                        details: "Design complete products: mobile app, website, dashboard - with proper case studies.",
                        resources: ["Briefbox for briefs", "Behance case studies"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 6-7",
                subtitle: "Specialize & Build Portfolio",
                steps: [
                    {
                        title: "Choose Your Niche",
                        details: "Specialize in UX/UI, branding, illustration, motion design, or 3D design.",
                        resources: ["Design career paths", "Industry reports"]
                    },
                    {
                        title: "Advanced Skills",
                        details: "Learn motion design, 3D tools (Spline/Blender), or advanced illustration techniques.",
                        resources: ["After Effects", "Spline", "Procreate", "Cinema 4D"]
                    },
                    {
                        title: "Build Your Portfolio",
                        details: "Create a stunning portfolio website with 5-7 best projects and detailed case studies.",
                        resources: ["Webflow", "Framer", "Portfolio templates"]
                    },
                    {
                        title: "Get Feedback & Iterate",
                        details: "Share work in design communities, get critiques, and continuously improve.",
                        resources: ["ADPList for mentorship", "Designer Hangout", "r/design_critiques"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 8-9",
                subtitle: "Land Your Design Role",
                steps: [
                    {
                        title: "Polish Your Brand",
                        details: "Professional resume, LinkedIn, portfolio site, and consistent visual identity.",
                        resources: ["Design resume templates", "LinkedIn optimization"]
                    },
                    {
                        title: "Network with Designers",
                        details: "Join design communities, attend meetups, participate in design challenges and contests.",
                        resources: ["Design meetups", "Twitter design community", "Slack groups"]
                    },
                    {
                        title: "Practice Design Interviews",
                        details: "Prepare for design challenges, portfolio presentations, and whiteboard sessions.",
                        resources: ["Design interview prep guides", "Mock interviews"]
                    },
                    {
                        title: "Apply & Follow Up",
                        details: "Target companies whose products you love. Tailor portfolio for each application.",
                        resources: ["AngelList", "Dribbble jobs", "LinkedIn", "Company sites"]
                    }
                ]
            }
        ],
        proTips: [
            "Copy great designs to learn - it's how all pros started, then add your twist",
            "Get feedback early and often - join design communities and be open to critique",
            "Build a portfolio from day one - even simple projects show your growth",
            "Focus on solving real problems, not just making things look pretty",
            "Stay updated with design trends but develop your own style"
        ],
        resources: [
            { icon: "🎨", name: "Figma", description: "Industry-standard design tool (free)" },
            { icon: "✨", name: "Dribbble", description: "Inspiration and design community" },
            { icon: "📐", name: "Refactoring UI", description: "Practical UI design tips" },
            { icon: "🎬", name: "DesignCourse", description: "YouTube tutorials by Gary Simon" },
            { icon: "📚", name: "Laws of UX", description: "UX principles every designer should know" },
            { icon: "🤝", name: "ADPList", description: "Free mentorship from design pros" }
        ]
    },

    "business": {
        icon: "💼",
        title: "Finance & Business Career Roadmap",
        description: "Your pathway to business and finance success",
        timeline: "8-12 months to career-ready",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-3",
                subtitle: "Business & Finance Basics",
                steps: [
                    {
                        title: "Business Fundamentals",
                        details: "Understand core concepts: accounting, finance, marketing, operations, and strategy.",
                        resources: ["Khan Academy Business", "Investopedia", "Wall Street Prep free resources"]
                    },
                    {
                        title: "Excel Mastery",
                        details: "Master formulas, pivot tables, VLOOKUP, conditional formatting - essential for business roles.",
                        resources: ["Excel tutorials", "Chandoo.org", "Corporate Finance Institute"]
                    },
                    {
                        title: "Financial Analysis Basics",
                        details: "Learn to read financial statements, calculate ratios, and understand company performance.",
                        resources: ["Coursera Finance courses", "Breaking Into Wall Street free guide"]
                    },
                    {
                        title: "Business Communication",
                        details: "Develop professional writing and presentation skills. Practice creating executive summaries.",
                        resources: ["Business writing courses", "TED Talks", "HBR articles"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 4-7",
                subtitle: "Develop Core Skills",
                steps: [
                    {
                        title: "Financial Modeling",
                        details: "Build DCF models, comparable company analysis, and precedent transactions.",
                        resources: ["Wall Street Prep", "Macabacus", "YouTube modeling tutorials"]
                    },
                    {
                        title: "Industry Knowledge",
                        details: "Deep dive into industries that interest you. Follow market trends and major deals.",
                        resources: ["Bloomberg", "Financial Times", "WSJ", "Industry reports"]
                    },
                    {
                        title: "PowerPoint & Storytelling",
                        details: "Create compelling presentations. Learn to tell stories with data and visuals.",
                        resources: ["McKinsey presentation templates", "Consulting case prep"]
                    },
                    {
                        title: "Case Studies & Analysis",
                        details: "Practice business cases, market sizing, and strategic analysis problems.",
                        resources: ["Case in Point book", "Victor Cheng resources", "Consulting clubs"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 8-10",
                subtitle: "Specialize & Network",
                steps: [
                    {
                        title: "Choose Your Path",
                        details: "Focus on: Investment Banking, Consulting, Corporate Finance, or Private Equity.",
                        resources: ["M&I guides", "WSO forums", "Industry insider podcasts"]
                    },
                    {
                        title: "Get Certifications",
                        details: "Consider CFA Level 1, FRM, or relevant certifications for your target role.",
                        resources: ["CFA Institute", "FRM program", "Bloomberg certification"]
                    },
                    {
                        title: "Build Finance Models Portfolio",
                        details: "Create sample models, pitch decks, and investment memos for your portfolio.",
                        resources: ["Breaking Into Wall Street", "Financial Modeling Institute"]
                    },
                    {
                        title: "Network Intensively",
                        details: "Coffee chats, alumni connections, industry events. Build genuine relationships.",
                        resources: ["LinkedIn", "Alumni networks", "Industry conferences"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 11-12",
                subtitle: "Interview & Land Offers",
                steps: [
                    {
                        title: "Perfect Your Resume",
                        details: "Quantify achievements, highlight deal experience, use finance-specific action verbs.",
                        resources: ["Finance resume templates", "WSO resume review"]
                    },
                    {
                        title: "Technical Interview Prep",
                        details: "Practice accounting questions, valuation methods, and technical knowledge.",
                        resources: ["400 Investment Banking Questions", "Technical guides"]
                    },
                    {
                        title: "Behavioral Stories",
                        details: "Prepare STAR method responses for common behavioral interview questions.",
                        resources: ["Interview prep guides", "Mock interviews"]
                    },
                    {
                        title: "Apply & Recruit",
                        details: "Target bulge bracket, boutiques, Big 4, or corporations based on your goals.",
                        resources: ["LinkedIn", "Company career pages", "Recruiting timelines"]
                    }
                ]
            }
        ],
        proTips: [
            "Network relentlessly - most finance jobs come from referrals and connections",
            "Stay informed about markets, deals, and economic trends daily",
            "Quality over quantity in your applications - tailor each one carefully",
            "Start recruiting early - timelines can be a year in advance for some roles",
            "Develop both technical skills AND soft skills - communication is crucial"
        ],
        resources: [
            { icon: "📊", name: "Wall Street Prep", description: "Premium financial modeling training" },
            { icon: "💰", name: "Investopedia", description: "Financial education and definitions" },
            { icon: "📈", name: "Bloomberg", description: "Market news and financial data" },
            { icon: "🎓", name: "Coursera", description: "Business and finance courses" },
            { icon: "🤝", name: "LinkedIn", description: "Networking and job opportunities" },
            { icon: "📚", name: "WSO", description: "Wall Street Oasis community forum" }
        ]
    },

    "healthcare": {
        icon: "🏥",
        title: "Healthcare Career Roadmap",
        description: "Your pathway to a rewarding healthcare career",
        timeline: "2-4 years with proper education",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-6",
                subtitle: "Understanding Healthcare",
                steps: [
                    {
                        title: "Study Anatomy & Physiology",
                        details: "Build foundational knowledge of human body systems, disease processes, and medical terminology.",
                        resources: ["Khan Academy Health", "Coursera Medical Courses", "Osmosis", "USMLE Prep"]
                    },
                    {
                        title: "Research Healthcare Roles",
                        details: "Explore nursing, medicine, therapy, public health, and healthcare management positions.",
                        resources: ["Bureau of Labor Stats", "Healthcare career guides", "Informational interviews"]
                    },
                    {
                        title: "Volunteer in Healthcare Settings",
                        details: "Gain exposure through hospital volunteering, shadowing physicians, or working as a CNA.",
                        resources: ["Hospital volunteer programs", "Senior care facilities", "Clinics"]
                    },
                    {
                        title: "Develop Soft Skills",
                        details: "Build empathy, communication, and patience - essential for healthcare professionals.",
                        resources: ["Leadership workshops", "Patient care training", "Communication courses"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 7-18",
                subtitle: "Build Clinical Competencies",
                steps: [
                    {
                        title: "Pursue Relevant Certifications",
                        details: "Get CNA, EMT, phlebotomy, or nursing certifications depending on your chosen path.",
                        resources: ["Certification exam prep", "Community college programs", "Online courses"]
                    },
                    {
                        title: "Gain Clinical Experience",
                        details: "Work as an intern or assistant in hospitals, clinics, or care facilities.",
                        resources: ["Healthcare internships", "Hospital jobs", "Medical assistant positions"]
                    },
                    {
                        title: "Continue Education",
                        details: "Pursue degree in nursing, public health, therapy, or healthcare administration.",
                        resources: ["University programs", "Nursing schools", "Online degree programs"]
                    },
                    {
                        title: "Develop Medical Knowledge",
                        details: "Deepen understanding of pharmacology, pathology, and evidence-based practice.",
                        resources: ["Medical textbooks", "Journal articles", "Case studies"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 19-36",
                subtitle: "Specialize & Become Expert",
                steps: [
                    {
                        title: "Choose Your Specialty",
                        details: "Focus on pediatrics, oncology, emergency medicine, surgery, or other specializations.",
                        resources: ["Specialty training programs", "Fellowship opportunities", "Residency programs"]
                    },
                    {
                        title: "Get Professional Licensure",
                        details: "Pass NCLEX-RN, USMLE, or relevant licensing exams for your healthcare role.",
                        resources: ["Licensing exam prep", "Study groups", "Review courses"]
                    },
                    {
                        title: "Build Professional Network",
                        details: "Join professional organizations and connect with mentors in your specialty.",
                        resources: ["AMA, ANA, APA", "Professional conferences", "Networking events"]
                    },
                    {
                        title: "Develop Leadership Skills",
                        details: "Prepare for supervisory, management, or leadership roles in healthcare settings.",
                        resources: ["Leadership training", "Management courses", "Healthcare administration"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 37-48",
                subtitle: "Secure Your Healthcare Role",
                steps: [
                    {
                        title: "Prepare Professional Portfolio",
                        details: "Compile credentials, certifications, licenses, and clinical accomplishments.",
                        resources: ["Professional resume", "Portfolio templates", "Credential verification"]
                    },
                    {
                        title: "Interview Preparation",
                        details: "Practice behavioral interviews and clinical scenario discussions.",
                        resources: ["Interview coaching", "Mock interviews", "Healthcare interview guides"]
                    },
                    {
                        title: "Network with Healthcare Employers",
                        details: "Connect with hospitals, clinics, and healthcare organizations.",
                        resources: ["LinkedIn Healthcare", "Job boards", "Recruitment agencies"]
                    },
                    {
                        title: "Secure Your First Position",
                        details: "Apply strategically to positions matching your qualifications and career goals.",
                        resources: ["Indeed", "LinkedIn Jobs", "Specialty job boards"]
                    }
                ]
            }
        ],
        proTips: [
            "Patient care comes first - always prioritize patient safety and well-being",
            "Continuous learning is essential - medicine and healthcare constantly evolve",
            "Build strong relationships with colleagues and mentors",
            "Balance compassion with professional boundaries",
            "Stay updated with latest medical research and best practices"
        ],
        resources: [
            { icon: "📚", name: "Osmosis", description: "Medical learning platform" },
            { icon: "🎓", name: "Khan Academy", description: "Free health and anatomy education" },
            { icon: "💊", name: "Medscape", description: "Medical news and education" },
            { icon: "🏥", name: "UpToDate", description: "Clinical decision support" },
            { icon: "📖", name: "PubMed", description: "Medical research database" },
            { icon: "🤝", name: "AMA", description: "American Medical Association" }
        ]
    },

    "science": {
        icon: "🔬",
        title: "Science & Research Career Roadmap",
        description: "Your journey to scientific discovery and innovation",
        timeline: "4-6 years with advanced degrees",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-12",
                subtitle: "Build Scientific Foundation",
                steps: [
                    {
                        title: "Master Core Sciences",
                        details: "Master chemistry, biology, physics, and mathematics fundamentals.",
                        resources: ["Khan Academy", "MIT OpenCourseWare", "Crash Course Science"]
                    },
                    {
                        title: "Learn Research Methods",
                        details: "Understand experimental design, hypothesis testing, and scientific method.",
                        resources: ["Research methodology courses", "Statistics courses", "Lab techniques"]
                    },
                    {
                        title: "Get Laboratory Experience",
                        details: "Work as a lab assistant or intern to gain hands-on experience.",
                        resources: ["University labs", "Research internships", "Lab apprenticeships"]
                    },
                    {
                        title: "Develop Technical Skills",
                        details: "Learn data analysis, programming (Python, R), and lab equipment operation.",
                        resources: ["Python for science", "R programming", "Data analysis courses"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 13-30",
                subtitle: "Deepen Scientific Knowledge",
                steps: [
                    {
                        title: "Pursue Advanced Degree",
                        details: "Enroll in Master's program in your science field of interest.",
                        resources: ["University Master's programs", "Online graduate schools"]
                    },
                    {
                        title: "Conduct Independent Research",
                        details: "Design and lead research projects, publish findings in journals.",
                        resources: ["Research journals", "Thesis supervision", "Research funding"]
                    },
                    {
                        title: "Specialize in Research Area",
                        details: "Focus on molecular biology, astrophysics, environmental science, etc.",
                        resources: ["Specialized courses", "Research groups", "Expert mentorship"]
                    },
                    {
                        title: "Develop Communication Skills",
                        details: "Learn to write research papers and present findings effectively.",
                        resources: ["Writing workshops", "Presentation training", "Science communication"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 31-60",
                subtitle: "Become Research Leader",
                steps: [
                    {
                        title: "Pursue PhD (if applicable)",
                        details: "Advanced doctoral research in your specialized field.",
                        resources: ["PhD programs", "Dissertation advisors", "Grant writing"]
                    },
                    {
                        title: "Publish and Present Research",
                        details: "Publish in peer-reviewed journals and present at major conferences.",
                        resources: ["Scientific journals", "Conferences", "Research networks"]
                    },
                    {
                        title: "Build Research Network",
                        details: "Collaborate with scientists worldwide and establish professional reputation.",
                        resources: ["Conferences", "Research collaborations", "Professional societies"]
                    },
                    {
                        title: "Seek Postdoctoral Positions",
                        details: "Further research experience and specialization in leading labs.",
                        resources: ["Postdoc opportunities", "Research institutions", "Fellowship programs"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 61-72",
                subtitle: "Secure Research Position",
                steps: [
                    {
                        title: "Build Research Portfolio",
                        details: "Compile publications, citations, grants, and research contributions.",
                        resources: ["CV building", "Impact metrics", "Research database"]
                    },
                    {
                        title: "Apply to Research Positions",
                        details: "Target universities, government labs, or industry research roles.",
                        resources: ["Academic job boards", "Nature jobs", "ResearchGate"]
                    },
                    {
                        title: "Secure Funding/Grants",
                        details: "Write grant proposals and secure funding for research projects.",
                        resources: ["NSF grants", "NIH funding", "Foundation grants"]
                    },
                    {
                        title: "Land Your Research Role",
                        details: "Secure position as researcher, faculty, or industry scientist.",
                        resources: ["University faculty jobs", "Lab positions", "Industry research"]
                    }
                ]
            }
        ],
        proTips: [
            "Curiosity and persistence are more important than raw intelligence",
            "Collaborate and share knowledge - science advances through teamwork",
            "Embrace failure as part of the scientific process",
            "Stay updated with latest discoveries in your field",
            "Balance specialization with broad scientific literacy"
        ],
        resources: [
            { icon: "📚", name: "arXiv", description: "Preprint research papers" },
            { icon: "🔬", name: "PubMed Central", description: "Free biomedical research" },
            { icon: "📊", name: "Google Scholar", description: "Academic search engine" },
            { icon: "🎓", name: "Coursera Science", description: "Free science courses" },
            { icon: "🤝", name: "ResearchGate", description: "Research networking" },
            { icon: "💡", name: "TED Science", description: "Science talks and ideas" }
        ]
    },

    "education": {
        icon: "📖",
        title: "Education & Teaching Career Roadmap",
        description: "Your path to inspiring and educating future generations",
        timeline: "2-4 years with education degree",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-6",
                subtitle: "Explore Teaching Path",
                steps: [
                    {
                        title: "Assess Teaching Passion",
                        details: "Volunteer in classrooms, tutor students, or work as teaching assistant.",
                        resources: ["School volunteering", "Tutoring platforms", "Classroom observation"]
                    },
                    {
                        title: "Study Subject Matter Deeply",
                        details: "Master the subject(s) you want to teach - content expertise is crucial.",
                        resources: ["University courses", "Subject-specific books", "Expert mentorship"]
                    },
                    {
                        title: "Learn Teaching Methodologies",
                        details: "Understand different teaching approaches, learning styles, and student engagement.",
                        resources: ["Education books", "Online courses", "Pedagogy workshops"]
                    },
                    {
                        title: "Develop Communication Skills",
                        details: "Build ability to explain complex concepts in simple, engaging ways.",
                        resources: ["Public speaking", "Presentation skills", "Communication training"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 7-18",
                subtitle: "Get Formal Education",
                steps: [
                    {
                        title: "Pursue Teaching Degree",
                        details: "Enroll in Bachelor's/Master's in Education or specific subject pedagogy.",
                        resources: ["Education degree programs", "Teacher certification", "Online universities"]
                    },
                    {
                        title: "Complete Practicum",
                        details: "Gain classroom teaching experience under supervision in student teaching.",
                        resources: ["Student teaching programs", "Cooperating teachers", "School partnerships"]
                    },
                    {
                        title: "Get Teaching Certification",
                        details: "Obtain state teaching license and subject-specific certifications.",
                        resources: ["State education department", "Certification exams", "Credential programs"]
                    },
                    {
                        title: "Develop Classroom Management",
                        details: "Learn to create engaging, inclusive, and well-managed learning environments.",
                        resources: ["Classroom management courses", "Workshops", "Experienced teacher mentoring"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 19-30",
                subtitle: "Build Teaching Expertise",
                steps: [
                    {
                        title: "Specialize in Your Subject",
                        details: "Deepen expertise in your subject area - elementary, secondary, or special education.",
                        resources: ["Subject-specific training", "Advanced degrees", "Teacher workshops"]
                    },
                    {
                        title: "Develop Innovative Lessons",
                        details: "Create engaging, technology-enhanced, and differentiated learning experiences.",
                        resources: ["EdTech tools", "Curriculum design", "Lesson planning resources"]
                    },
                    {
                        title: "Learn Student Support",
                        details: "Understand special education, ESL, and supporting diverse learners.",
                        resources: ["Special education training", "Diversity workshops", "Inclusion strategies"]
                    },
                    {
                        title: "Build Professional Network",
                        details: "Connect with other educators and join professional teaching organizations.",
                        resources: ["Teacher associations", "Conferences", "Professional development"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 31-48",
                subtitle: "Secure Teaching Position",
                steps: [
                    {
                        title: "Polish Your Portfolio",
                        details: "Compile lesson plans, student work samples, certifications, and teaching philosophy.",
                        resources: ["Portfolio templates", "Teaching portfolio tools", "Reference development"]
                    },
                    {
                        title: "Interview Preparation",
                        details: "Practice teaching interviews and demonstrate classroom effectiveness.",
                        resources: ["Interview prep", "Demonstration lessons", "Interview coaching"]
                    },
                    {
                        title: "Network with Schools",
                        details: "Connect with school administrators, attend job fairs, and build relationships.",
                        resources: ["School job boards", "Networking events", "Alumni connections"]
                    },
                    {
                        title: "Land Your First Teaching Role",
                        details: "Secure position in school that aligns with your values and goals.",
                        resources: ["Indeed", "School district portals", "Education job sites"]
                    }
                ]
            }
        ],
        proTips: [
            "Teaching transforms lives - your impact extends beyond the classroom",
            "Never stop learning - education is always evolving",
            "Build genuine relationships with students - connection fosters learning",
            "Be patient and celebrate small wins with students",
            "Join a strong school community that supports your growth"
        ],
        resources: [
            { icon: "📚", name: "EdTech Magazine", description: "Education technology news" },
            { icon: "🎓", name: "TeachingChannel", description: "Teaching strategies and videos" },
            { icon: "💡", name: "Khan Academy", description: "Free teaching resources" },
            { icon: "🌍", name: "Common Sense Media", description: "Education research" },
            { icon: "📖", name: "ASCD", description: "Education leadership org" },
            { icon: "🤝", name: "LinkedIn Learning", description: "Professional development" }
        ]
    },

    "marketing": {
        icon: "📣",
        title: "Marketing & Sales Career Roadmap",
        description: "Your path to building brands and driving business growth",
        timeline: "6-12 months to career-ready",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-3",
                subtitle: "Marketing Fundamentals",
                steps: [
                    {
                        title: "Learn Marketing Basics",
                        details: "Master 4Ps (Product, Price, Place, Promotion) and consumer behavior fundamentals.",
                        resources: ["HubSpot Academy", "Google Digital Garage", "Marketing courses"]
                    },
                    {
                        title: "Understand Digital Marketing",
                        details: "Learn SEO, SEM, social media, email marketing, and content marketing.",
                        resources: ["Google Analytics Academy", "Moz", "Digital marketing guides"]
                    },
                    {
                        title: "Study Market Research",
                        details: "Understand how to research markets, competitors, and customer insights.",
                        resources: ["Research methodologies", "Case studies", "Analysis tools"]
                    },
                    {
                        title: "Build Analytical Skills",
                        details: "Learn data analysis, metrics, KPIs, and marketing ROI calculations.",
                        resources: ["Google Analytics", "Excel basics", "Data analysis courses"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 4-6",
                subtitle: "Develop Core Competencies",
                steps: [
                    {
                        title: "Master Digital Tools",
                        details: "Get proficient with HubSpot, Google Ads, Facebook Ads, LinkedIn, and Mailchimp.",
                        resources: ["Platform tutorials", "Certification programs", "Hands-on projects"]
                    },
                    {
                        title: "Create Marketing Campaigns",
                        details: "Plan and execute small marketing campaigns to build portfolio.",
                        resources: ["Campaign templates", "Creative tools", "Project guidance"]
                    },
                    {
                        title: "Develop Content Marketing",
                        details: "Learn to create engaging blog posts, videos, and social media content.",
                        resources: ["Content strategy guides", "Copywriting courses", "Video tools"]
                    },
                    {
                        title: "Build Personal Brand",
                        details: "Create LinkedIn profile, blog, or portfolio showcasing your work.",
                        resources: ["LinkedIn optimization", "Portfolio platforms", "Personal branding"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 7-9",
                subtitle: "Specialize & Build Experience",
                steps: [
                    {
                        title: "Choose Your Specialization",
                        details: "Focus on digital, product, brand, performance, or content marketing.",
                        resources: ["Specialization courses", "Industry certifications", "Expert mentorship"]
                    },
                    {
                        title: "Gain Real-World Experience",
                        details: "Internship, freelance projects, or junior marketing role.",
                        resources: ["Marketing internships", "Freelance platforms", "Entry-level jobs"]
                    },
                    {
                        title: "Build Analytics Skills",
                        details: "Master A/B testing, conversion optimization, and marketing analytics.",
                        resources: ["Analytics training", "Experimentation courses", "Tools practice"]
                    },
                    {
                        title: "Develop Sales Knowledge",
                        details: "Understand sales funnels, customer journey, and lead generation.",
                        resources: ["Sales training", "CRM systems", "Lead generation guides"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 10-12",
                subtitle: "Land Your Marketing Role",
                steps: [
                    {
                        title: "Build Strong Portfolio",
                        details: "Showcase campaigns, results, case studies, and measurable impact.",
                        resources: ["Portfolio platforms", "Case study templates", "Behance/Dribbble"]
                    },
                    {
                        title: "Get Certifications",
                        details: "Google Analytics, Google Ads, HubSpot, or Facebook Blueprint certification.",
                        resources: ["Certification exams", "Study guides", "Official programs"]
                    },
                    {
                        title: "Network with Marketers",
                        details: "Join marketing communities, attend events, and build professional relationships.",
                        resources: ["Marketing associations", "LinkedIn groups", "Networking events"]
                    },
                    {
                        title: "Apply to Marketing Roles",
                        details: "Target marketing coordinator, digital marketing, or brand specialist positions.",
                        resources: ["LinkedIn", "Marketing job boards", "Company career pages"]
                    }
                ]
            }
        ],
        proTips: [
            "Data drives decisions - always measure and optimize your campaigns",
            "Understand your customer deeply - empathy is crucial",
            "Stay updated with marketing trends and platform changes",
            "Build genuine connections with your audience",
            "Experiment constantly - marketing requires testing and iteration"
        ],
        resources: [
            { icon: "📊", name: "HubSpot Academy", description: "Free marketing courses" },
            { icon: "📈", name: "Google Analytics", description: "Data analysis platform" },
            { icon: "📱", name: "Hootsuite Academy", description: "Social media training" },
            { icon: "💡", name: "MarketingProfs", description: "Marketing community" },
            { icon: "🎓", name: "Coursera Marketing", description: "University marketing courses" },
            { icon: "📚", name: "Seth Godin Blog", description: "Marketing insights" }
        ]
    },

    "engineering": {
        icon: "⚙️",
        title: "Engineering Career Roadmap",
        description: "Your path to building and innovating through engineering",
        timeline: "4-6 years with degree and experience",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-12",
                subtitle: "Engineering Fundamentals",
                steps: [
                    {
                        title: "Master Core Sciences",
                        details: "Strong foundation in mathematics, physics, chemistry, and mechanics.",
                        resources: ["Khan Academy Math/Physics", "MIT OpenCourseWare", "Textbooks"]
                    },
                    {
                        title: "Learn Technical Skills",
                        details: "CAD software, MATLAB, Python, and basic programming languages.",
                        resources: ["AutoCAD training", "MATLAB tutorials", "Programming courses"]
                    },
                    {
                        title: "Understand Engineering Disciplines",
                        details: "Explore civil, mechanical, electrical, chemical, software engineering.",
                        resources: ["Engineering guides", "Introductory courses", "Project exposure"]
                    },
                    {
                        title: "Work on Projects",
                        details: "Build projects and prototypes to apply theoretical knowledge.",
                        resources: ["DIY projects", "Robotics clubs", "Engineering design competitions"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 13-36",
                subtitle: "Formal Engineering Education",
                steps: [
                    {
                        title: "Pursue Engineering Degree",
                        details: "Bachelor's in Engineering - choose your specialization path.",
                        resources: ["Engineering programs", "ABET accredited schools"]
                    },
                    {
                        title: "Get Internship Experience",
                        details: "Work as engineering intern at companies in your field of interest.",
                        resources: ["Engineering internships", "Major companies", "Design firms"]
                    },
                    {
                        title: "Develop Specialization",
                        details: "Focus on civil, mechanical, electrical, or other engineering specialty.",
                        resources: ["Specialized courses", "Advanced labs", "Expert instruction"]
                    },
                    {
                        title: "Build Advanced Technical Skills",
                        details: "Advanced CAD, FEA analysis, circuit design, or software architecture.",
                        resources: ["Advanced software", "Specialized training", "Project experience"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 37-72",
                subtitle: "Professional Engineering Practice",
                steps: [
                    {
                        title: "Pass FE Exam",
                        details: "Fundamentals of Engineering exam - first step to becoming a Professional Engineer.",
                        resources: ["FE exam prep", "Study guides", "Review courses"]
                    },
                    {
                        title: "Gain Professional Experience",
                        details: "Work as junior engineer while accumulating professional experience hours.",
                        resources: ["Junior engineer positions", "Design firms", "Tech companies"]
                    },
                    {
                        title: "Pursue Advanced Degree (Optional)",
                        details: "Master's in Engineering for specialization and career advancement.",
                        resources: ["Master's programs", "Part-time programs", "Online options"]
                    },
                    {
                        title: "Build Professional Network",
                        details: "Join professional engineering societies and build industry connections.",
                        resources: ["IEEE", "ASCE", "ASME", "Professional societies"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 73-84",
                subtitle: "Secure Engineering Position",
                steps: [
                    {
                        title: "Prepare Engineering Portfolio",
                        details: "Compile projects, designs, analysis work, and technical achievements.",
                        resources: ["Portfolio tools", "GitHub", "Project documentation"]
                    },
                    {
                        title: "Pass PE Exam (Optional)",
                        details: "Professional Engineer license for leadership and client-facing roles.",
                        resources: ["PE exam prep", "Study materials", "Review courses"]
                    },
                    {
                        title: "Network with Engineering Companies",
                        details: "Connect with leading engineering firms, manufacturers, and tech companies.",
                        resources: ["LinkedIn", "Engineering job boards", "Conferences"]
                    },
                    {
                        title: "Secure Engineering Role",
                        details: "Land position as design engineer, structural engineer, or software engineer.",
                        resources: ["Indeed", "LinkedIn", "Company career pages"]
                    }
                ]
            }
        ],
        proTips: [
            "Engineering is about solving real problems - focus on user needs",
            "Never stop learning - technology evolves rapidly",
            "Collaborate across disciplines - best solutions come from teamwork",
            "Test and iterate - failure is part of the design process",
            "Pursue professional licensing for career advancement"
        ],
        resources: [
            { icon: "📐", name: "Coursera Engineering", description: "University engineering courses" },
            { icon: "🔧", name: "EngineerJobs", description: "Engineering job board" },
            { icon: "💻", name: "GitHub", description: "Project portfolio platform" },
            { icon: "📚", name: "IEEE Xplore", description: "Engineering research" },
            { icon: "🏗️", name: "Professional Societies", description: "IEEE, ASCE, ASME" },
            { icon: "🤝", name: "LinkedIn Engineering", description: "Networking platform" }
        ]
    },

    "data": {
        icon: "📈",
        title: "Data & Analytics Career Roadmap",
        description: "Your path to becoming a data-driven professional",
        timeline: "6-12 months to job-ready",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-3",
                subtitle: "Data Fundamentals",
                steps: [
                    {
                        title: "Learn Data Basics",
                        details: "Understand data types, sources, collection methods, and data lifecycle.",
                        resources: ["DataCamp intro courses", "Coursera Data Science", "Khan Academy Statistics"]
                    },
                    {
                        title: "Master Statistics",
                        details: "Probability, distributions, hypothesis testing, and statistical analysis.",
                        resources: ["Statistics courses", "Khan Academy", "StatQuest YouTube"]
                    },
                    {
                        title: "Learn Programming",
                        details: "Python or R for data analysis - essential tool for any data professional.",
                        resources: ["DataCamp", "Codecademy", "freeCodeCamp"]
                    },
                    {
                        title: "Get Database Knowledge",
                        details: "SQL fundamentals - querying, joining, and manipulating data.",
                        resources: ["SQLBolt", "Mode Analytics SQL", "LeetCode SQL"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 4-6",
                subtitle: "Build Data Skills",
                steps: [
                    {
                        title: "Master Data Visualization",
                        details: "Learn Tableau, Power BI, or Matplotlib to tell stories with data.",
                        resources: ["Tableau Academy", "Power BI tutorials", "Visualization courses"]
                    },
                    {
                        title: "Learn Data Analysis",
                        details: "EDA, data cleaning, feature engineering, and business analysis.",
                        resources: ["Advanced Python courses", "Analytics courses", "Real datasets"]
                    },
                    {
                        title: "Explore Machine Learning",
                        details: "Supervised/unsupervised learning, model evaluation, and prediction.",
                        resources: ["Scikit-learn tutorials", "Andrew Ng's ML course", "Kaggle competitions"]
                    },
                    {
                        title: "Build Data Projects",
                        details: "Create portfolio projects from data collection to visualization.",
                        resources: ["Kaggle datasets", "GitHub projects", "Portfolio platforms"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 7-9",
                subtitle: "Develop Expertise",
                steps: [
                    {
                        title: "Specialize Your Path",
                        details: "Data analyst, data scientist, ML engineer, or analytics engineer.",
                        resources: ["Specialization courses", "Expert mentorship", "Industry guides"]
                    },
                    {
                        title: "Master Advanced Tools",
                        details: "Spark, cloud platforms (AWS/GCP), deep learning frameworks.",
                        resources: ["Advanced courses", "Cloud certifications", "Framework tutorials"]
                    },
                    {
                        title: "Work on Real Projects",
                        details: "Internship or freelance projects analyzing real business data.",
                        resources: ["Data science internships", "Freelance platforms", "Competitions"]
                    },
                    {
                        title: "Build Communication Skills",
                        details: "Present findings, write reports, and communicate insights to non-technical stakeholders.",
                        resources: ["Communication workshops", "Storytelling courses", "Presentation training"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 10-12",
                subtitle: "Secure Data Role",
                steps: [
                    {
                        title: "Curate Impressive Portfolio",
                        details: "Showcase 3-5 best projects with clear impact and reproducible code.",
                        resources: ["GitHub", "Portfolio websites", "Kaggle profiles"]
                    },
                    {
                        title: "Get Certifications",
                        details: "Google Data Analytics, AWS, or other relevant certifications.",
                        resources: ["Certification programs", "Exam prep", "Official courses"]
                    },
                    {
                        title: "Network with Data Professionals",
                        details: "Join data communities, attend meetups, connect on LinkedIn.",
                        resources: ["Data meetups", "LinkedIn groups", "Data conferences"]
                    },
                    {
                        title: "Apply to Data Positions",
                        details: "Target data analyst, data scientist, or analytics roles.",
                        resources: ["LinkedIn", "Glassdoor", "Data job boards"]
                    }
                ]
            }
        ],
        proTips: [
            "Data tells stories - focus on asking the right questions",
            "Accuracy and integrity are paramount - verify your analysis",
            "Keep learning - data science tools and techniques evolve constantly",
            "Combine technical and communication skills for maximum impact",
            "Practice on real datasets - Kaggle competitions are great training grounds"
        ],
        resources: [
            { icon: "📊", name: "Tableau Public", description: "Data visualization platform" },
            { icon: "🐍", name: "DataCamp", description: "Interactive data science courses" },
            { icon: "🤖", name: "Kaggle", description: "Datasets and competitions" },
            { icon: "📈", name: "Mode Analytics", description: "SQL and analytics tutorials" },
            { icon: "🎓", name: "Coursera Data Science", description: "University courses" },
            { icon: "💼", name: "LinkedIn Learning", description: "Professional development" }
        ]
    },

    "social-impact": {
        icon: "🌍",
        title: "Social Impact & NGO Career Roadmap",
        description: "Your journey to creating positive change in the world",
        timeline: "2-4 years with relevant experience",
        phases: [
            {
                phase: "Foundation",
                timeframe: "Months 1-6",
                subtitle: "Discover Your Passion",
                steps: [
                    {
                        title: "Identify Your Cause",
                        details: "Explore causes you're passionate about - education, environment, health, poverty, etc.",
                        resources: ["UN SDGs", "Cause exploration guides", "NGO websites"]
                    },
                    {
                        title: "Volunteer with Organizations",
                        details: "Gain hands-on experience volunteering with NGOs or social enterprises.",
                        resources: ["VolunteerMatch", "IDEALIST.org", "Local NGOs"]
                    },
                    {
                        title: "Learn Nonprofit Sector",
                        details: "Understand nonprofit operations, fundraising, and impact measurement.",
                        resources: ["Nonprofit courses", "Stanford Social Innovation", "GiveWell"]
                    },
                    {
                        title: "Develop Soft Skills",
                        details: "Communication, cultural sensitivity, and empathy are essential.",
                        resources: ["Leadership training", "Communication workshops", "Diversity training"]
                    }
                ]
            },
            {
                phase: "Intermediate",
                timeframe: "Months 7-18",
                subtitle: "Build Professional Foundation",
                steps: [
                    {
                        title: "Get Relevant Degree",
                        details: "Public health, international development, social work, or nonprofit management.",
                        resources: ["Masters programs", "Online degrees", "Universities"]
                    },
                    {
                        title: "Gain Field Experience",
                        details: "Work or intern with NGOs, social enterprises, or international organizations.",
                        resources: ["NGO internships", "Field positions", "Fellowships"]
                    },
                    {
                        title: "Develop Specialized Skills",
                        details: "Program management, grant writing, monitoring & evaluation, or fundraising.",
                        resources: ["Training programs", "Online courses", "Workshops"]
                    },
                    {
                        title: "Build Language Skills",
                        details: "Learn local languages if working internationally - increases impact.",
                        resources: ["Language courses", "Immersion programs", "Online platforms"]
                    }
                ]
            },
            {
                phase: "Advanced",
                timeframe: "Months 19-36",
                subtitle: "Develop Expertise",
                steps: [
                    {
                        title: "Specialize in Your Focus",
                        details: "Education, healthcare, environment, human rights, economic development, etc.",
                        resources: ["Advanced training", "Expert mentorship", "Conferences"]
                    },
                    {
                        title: "Lead Programs & Projects",
                        details: "Manage social impact projects from conception to evaluation.",
                        resources: ["Project management training", "Leadership development", "Case studies"]
                    },
                    {
                        title: "Build Global Network",
                        details: "Connect with social impact leaders and organizations worldwide.",
                        resources: ["Social impact conferences", "Networking events", "LinkedIn communities"]
                    },
                    {
                        title: "Develop Strategic Thinking",
                        details: "Move from project management to strategic planning and organizational leadership.",
                        resources: ["Strategy courses", "Business skills", "Leadership training"]
                    }
                ]
            },
            {
                phase: "Job Ready",
                timeframe: "Months 37-48",
                subtitle: "Secure Leadership Role",
                steps: [
                    {
                        title: "Build Impressive Resume",
                        details: "Highlight impact, projects managed, people trained, and lives changed.",
                        resources: ["Impact-focused resume", "Case studies", "Portfolio development"]
                    },
                    {
                        title: "Network with Organizations",
                        details: "Connect with NGOs, social enterprises, and development organizations.",
                        resources: ["IDEALIST.org", "LinkedIn", "Networking events", "Conferences"]
                    },
                    {
                        title: "Prepare for Leadership Interviews",
                        details: "Demonstrate your vision, impact focus, and organizational abilities.",
                        resources: ["Interview coaching", "Leadership assessment", "Mock interviews"]
                    },
                    {
                        title: "Secure Impact-Focused Role",
                        details: "Land position as program officer, project manager, or organizational leader.",
                        resources: ["IDEALIST jobs", "NGO job boards", "LinkedIn", "Organization websites"]
                    }
                ]
            }
        ],
        proTips: [
            "Impact over salary - choose organizations aligned with your values",
            "Understand local context - solutions must be culturally appropriate",
            "Build trust with communities - transparency and respect are crucial",
            "Measure and learn - track your impact and adapt strategies",
            "Collaborate across sectors - solve complex problems through partnerships"
        ],
        resources: [
            { icon: "🌍", name: "IDEALIST.org", description: "Social impact job board" },
            { icon: "📚", name: "Stanford Social Innovation Review", description: "Nonprofit strategy" },
            { icon: "🎓", name: "Coursera Social Impact", description: "Social change courses" },
            { icon: "🤝", name: "NetSquared", description: "Tech for social good" },
            { icon: "💡", name: "GiveWell", description: "Charity effectiveness research" },
            { icon: "📖", name: "Ashoka", description: "Social entrepreneurship" }
        ]
    }
};

// Get domain from URL parameter
function getDomainFromURL() {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get('domain');
    if (fromUrl) return fromUrl;

    const fromStorage = localStorage.getItem('careerpath-roadmap-domain');
    return fromStorage || 'technology';
}

// Load and display roadmap
function loadRoadmap() {
    const domain = getDomainFromURL();
    const data = ROADMAP_DATA[domain];
    
    if (!data) {
        console.error('Domain not found:', domain);
        return;
    }
    
    // Update header
    document.getElementById('domain-icon').textContent = data.icon;
    document.getElementById('roadmap-title').textContent = data.title;
    document.getElementById('roadmap-description').textContent = data.description;
    document.getElementById('timeline-text').textContent = data.timeline;
    
    // Render phases
    renderPhases(data.phases);
    
    // Render pro tips
    renderProTips(data.proTips);
    
    // Render resources
    renderResources(data.resources);
}

function renderPhases(phases) {
    const container = document.getElementById('phases-container');
    container.innerHTML = '';
    
    phases.forEach((phase, index) => {
        const phaseCard = document.createElement('div');
        phaseCard.className = 'phase-card';
        phaseCard.innerHTML = `
            <div class="phase-header">
                <div class="phase-number">${index + 1}</div>
                <div class="phase-info">
                    <h2>${phase.phase} <span style="color: #888;">• ${phase.timeframe}</span></h2>
                    <p class="phase-subtitle">${phase.subtitle}</p>
                </div>
            </div>
            <div class="steps-grid">
                ${phase.steps.map(step => `
                    <div class="step-card" onclick="toggleStepCompletion(this)">
                        <div class="step-header">
                            <div class="step-checkbox"></div>
                            <div class="step-content">
                                <h3>${step.title}</h3>
                                <p>${step.details}</p>
                            </div>
                        </div>
                        <div class="resources-section">
                            <div class="resources-label">📚 Resources</div>
                            <div class="resource-tags">
                                ${step.resources.map(resource => `
                                    <span class="resource-tag">${resource}</span>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        container.appendChild(phaseCard);
    });
}

function renderProTips(tips) {
    const container = document.getElementById('tips-grid');
    container.innerHTML = '';
    
    tips.forEach(tip => {
        const tipCard = document.createElement('div');
        tipCard.className = 'tip-card';
        tipCard.innerHTML = `<p>${tip}</p>`;
        container.appendChild(tipCard);
    });
}

function renderResources(resources) {
    const container = document.getElementById('resource-cards');
    container.innerHTML = '';
    
    resources.forEach(resource => {
        const card = document.createElement('div');
        card.className = 'resource-card';
        card.innerHTML = `
            <div class="icon">${resource.icon}</div>
            <h3>${resource.name}</h3>
            <p>${resource.description}</p>
        `;
        container.appendChild(card);
    });
}

function toggleStepCompletion(element) {
    element.classList.toggle('completed');
    updateProgress();
    saveProgress();
}

function updateProgress() {
    const totalSteps = document.querySelectorAll('.step-card').length;
    const completedSteps = document.querySelectorAll('.step-card.completed').length;
    const progress = (completedSteps / totalSteps) * 100;
    
    document.getElementById('progress-bar').style.width = `${progress}%`;
}

function saveProgress() {
    const domain = getDomainFromURL();
    const completedSteps = Array.from(document.querySelectorAll('.step-card.completed')).map(card => {
        return Array.from(card.parentElement.children).indexOf(card);
    });
    localStorage.setItem(`roadmap-progress-${domain}`, JSON.stringify(completedSteps));
}

function loadProgress() {
    const domain = getDomainFromURL();
    const saved = localStorage.getItem(`roadmap-progress-${domain}`);
    if (saved) {
        const completedIndexes = JSON.parse(saved);
        const allSteps = document.querySelectorAll('.step-card');
        completedIndexes.forEach(index => {
            if (allSteps[index]) {
                allSteps[index].classList.add('completed');
            }
        });
        updateProgress();
    }
}

function goBack() {
    const roadmapContainer = document.querySelector('.roadmap-container');
    const appWrap = document.querySelector('.app-wrap');

    if (roadmapContainer) roadmapContainer.style.display = 'none';
    if (appWrap) appWrap.style.display = 'block';

    showPhase('results');
}

// Initialize on page load
function initRoadmap() {
    if (!document.getElementById('phases-container')) return;

    loadRoadmap();
    setTimeout(loadProgress, 100);
}

// Run immediately
initRoadmap();

// Also run if page loads later (for merged pages)
window.addEventListener('load', initRoadmap);
