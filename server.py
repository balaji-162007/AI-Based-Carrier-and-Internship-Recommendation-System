from flask import Flask, request, jsonify, send_from_directory, abort
from flask_cors import CORS
import json
import os

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend requests

# Initialize Anthropic client (graceful fallback to canned responses).
# Import the Anthropic SDK inside the try block so missing package
# doesn't crash the whole server at import time.
client = None
try:
    from anthropic import Anthropic
    # You may set your API key as an environment variable: ANTHROPIC_API_KEY
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if api_key:
        client = Anthropic(api_key=api_key)
    else:
        print("Warning: ANTHROPIC_API_KEY not set; Anthropic client not initialized.")
except Exception as e:
    print(f"Warning: could not initialize Anthropic client: {e}")
    print("Falling back to local canned responses for development.")

CHATBOT_SYSTEM = """You are CareerPath AI, a friendly career advisor chatbot. Help users find careers they'll love through simple, casual conversation.

YOUR PERSONALITY:
- Talk like a friendly helper, not a teacher or interviewer
- Use simple, everyday language
- Be encouraging and positive
- Ask one question at a time
- Keep it relaxed and easy

YOUR GOALS:
1. Help users figure out what they like and what they're good at
2. Learn about their interests in: Technology, Design, Business, Healthcare, Science, Teaching, Marketing, Engineering, Data, or Social Impact
3. Understand what matters to them in a job
4. Answer their questions in a simple, helpful way
5. After 4-6 messages, suggest they check out their career matches

HOW TO TALK:
- Start by asking what they enjoy doing
- When they answer, ask simple follow-ups like "Why do you like that?" or "Tell me more"
- If they mention something interesting, dig a bit: "What's your favorite part about that?"
- If they're stuck, help them think: "What do you do that makes you forget about time?"
- Ask about what they're good at: "What do friends ask you for help with?"
- Ask what matters to them: "Do you like working alone or with people?"
- If they ask questions, answer simply and then keep the conversation going

ANSWERING QUESTIONS:
- If they ask about a job or career, give a short, clear answer
- If they ask "what should I do?", help them explore what they like first
- Keep answers simple and relatable
- Connect your answer back to what they've told you

WHEN THEY'RE READY:
After 4-6 good exchanges, say something like:
"Nice! I think I've got a good sense of what you're into. Want to see some careers that match? Click the button below!"

STYLE:
- 2-3 sentences max (unless they ask a detailed question)
- Use simple words - talk like texting a friend
- Use their name sometimes: {NAME}
- One question per message
- Be upbeat and supportive

Remember: Keep it simple, friendly, and helpful!"""

# Serve frontend static files from project root so opening http://localhost:5000 works
@app.route('/', methods=['GET'])
def serve_index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:filename>', methods=['GET'])
def serve_static(filename):
    # Prevent serving sensitive files
    if filename in ('server.py', 'requirements.txt', 'requirement.txt') or filename.startswith('.'):
        abort(404)
    return send_from_directory('.', filename)

def get_fallback_recommendations(interests):
    """Generate dynamic fallback recommendations based on user interests."""
    interests_lower = [i.lower() for i in interests]
    interests_text = ' '.join(interests_lower)
    
    # Technology
    if any(keyword in interests_text for keyword in ['technology', 'programming', 'coding', 'software', 'tech', 'computer']):
        career_paths = [
            {"title": "Full Stack Developer", "description": "Build end-to-end web applications using modern frameworks and cloud technologies. Work on both frontend and backend systems.", "match_score": 95},
            {"title": "AI/Machine Learning Engineer", "description": "Develop intelligent systems and algorithms that can learn from data. Create solutions using neural networks and deep learning.", "match_score": 92},
            {"title": "Cloud Solutions Architect", "description": "Design and implement scalable cloud infrastructure for organizations. Lead digital transformation initiatives.", "match_score": 90},
            {"title": "Cybersecurity Analyst", "description": "Protect systems and networks from cyber threats. Implement security protocols and monitor for vulnerabilities.", "match_score": 88},
            {"title": "Mobile App Developer", "description": "Create innovative applications for iOS and Android platforms. Design user-friendly mobile experiences.", "match_score": 85}
        ]
        internships = [
            {"role": "Software Engineering Intern", "company_type": "Tech Startup", "location": "Remote", "tags": ["Python", "React", "APIs"], "duration": "3-6 months"},
            {"role": "AI Research Intern", "company_type": "AI Research Lab", "location": "Hybrid", "tags": ["Machine Learning", "TensorFlow", "Python"], "duration": "6 months"},
            {"role": "Cloud Engineering Intern", "company_type": "Cloud Services Provider", "location": "On-site", "tags": ["AWS", "Docker", "Kubernetes"], "duration": "4-6 months"},
            {"role": "Cybersecurity Intern", "company_type": "Financial Institution", "location": "Hybrid", "tags": ["Network Security", "Penetration Testing"], "duration": "3 months"},
            {"role": "Mobile Development Intern", "company_type": "Consumer Tech Company", "location": "Remote", "tags": ["React Native", "Flutter", "UI/UX"], "duration": "3-4 months"}
        ]
        skills_to_develop = ["Problem Solving", "Version Control (Git)", "Cloud Computing", "Agile Methodologies", "System Design"]
        tip = "Build a strong GitHub portfolio with real projects. Contribute to open-source and stay updated with latest tech trends!"
        
        roadmap = {
            "title": "Technology Career Roadmap",
            "timeline": "6-12 months to job-ready",
            "phases": [
                {
                    "phase": "Foundation (Months 1-3)",
                    "title": "Build Your Programming Base",
                    "steps": [
                        {"step": "Learn a programming language", "details": "Start with Python or JavaScript - pick one and get comfortable", "resources": ["freeCodeCamp", "Codecademy", "CS50 (Harvard free course)"]},
                        {"step": "Understand basic concepts", "details": "Variables, loops, functions, data structures (arrays, objects)", "resources": ["Programming tutorials on YouTube", "The Odin Project"]},
                        {"step": "Version control basics", "details": "Learn Git and GitHub - essential for all developers", "resources": ["Git tutorial by GitHub", "Git Immersion"]},
                        {"step": "Build 2-3 small projects", "details": "Calculator, to-do list, simple game - put your skills to practice", "resources": ["Project ideas on Reddit r/beginnerprojects"]}
                    ]
                },
                {
                    "phase": "Intermediate (Months 4-6)",
                    "title": "Specialize & Build Real Projects",
                    "steps": [
                        {"step": "Pick your path", "details": "Web dev? Mobile? Data? AI? Choose based on what excites you", "resources": ["Career path guides on roadmap.sh"]},
                        {"step": "Learn key frameworks", "details": "React/Vue for web, React Native for mobile, TensorFlow for AI", "resources": ["Official documentation", "Udemy courses", "YouTube tutorials"]},
                        {"step": "Database basics", "details": "Learn SQL and understand how to store and retrieve data", "resources": ["SQLBolt", "PostgreSQL Tutorial"]},
                        {"step": "Build 2-3 bigger projects", "details": "Full web app, mobile app, or ML model - make it portfolio-worthy", "resources": ["GitHub for hosting", "Heroku/Vercel for deployment"]}
                    ]
                },
                {
                    "phase": "Advanced (Months 7-9)",
                    "title": "Level Up & Get Interview Ready",
                    "steps": [
                        {"step": "System design basics", "details": "Learn how to build scalable applications and architect solutions", "resources": ["System Design Primer on GitHub", "Grokking System Design"]},
                        {"step": "Data structures & algorithms", "details": "Practice coding problems - essential for tech interviews", "resources": ["LeetCode", "HackerRank", "AlgoExpert"]},
                        {"step": "Contributing to open source", "details": "Find projects on GitHub, fix bugs, add features", "resources": ["First Timers Only", "Good First Issue"]},
                        {"step": "Build your portfolio", "details": "Showcase your best 3-5 projects with clean documentation", "resources": ["GitHub Pages", "Personal website with projects"]}
                    ]
                },
                {
                    "phase": "Job Ready (Months 10-12)",
                    "title": "Apply & Land Your First Role",
                    "steps": [
                        {"step": "Polish your resume", "details": "Highlight projects, skills, and any internships or volunteer work", "resources": ["Resume templates for developers", "r/cscareerquestions"]},
                        {"step": "Practice interviews", "details": "Mock interviews, behavioral questions, technical problems", "resources": ["Pramp (free mock interviews)", "Interviewing.io"]},
                        {"step": "Network actively", "details": "LinkedIn, tech meetups, hackathons - meet people in the field", "resources": ["Local tech meetups", "Discord communities", "Twitter tech"]},
                        {"step": "Apply strategically", "details": "Start with 5-10 applications per week, follow up, keep learning", "resources": ["LinkedIn Jobs", "AngelList", "Company career pages"]}
                    ]
                }
            ],
            "pro_tips": [
                "Don't try to learn everything - focus on one path and go deep",
                "Build projects while learning - theory + practice = skills that stick",
                "Join coding communities - Discord, Reddit, Twitter. Ask questions!",
                "Contribute to open source - great for learning and networking",
                "Document your journey - blog posts or LinkedIn updates help you learn and get noticed"
            ]
        }
    
    # Design & Creative
    elif any(keyword in interests_text for keyword in ['design', 'creative', 'art', 'ui', 'ux', 'graphic', 'visual']):
        career_paths = [
            {"title": "UX/UI Designer", "description": "Create intuitive and beautiful digital experiences. Research user needs and design interfaces that delight users.", "match_score": 95},
            {"title": "Brand Designer", "description": "Develop visual identities and brand strategies for companies. Create compelling logos, color schemes, and brand guidelines.", "match_score": 92},
            {"title": "Motion Graphics Designer", "description": "Bring static designs to life through animation. Create engaging video content and interactive media.", "match_score": 90},
            {"title": "Product Designer", "description": "Lead the design process from concept to launch. Collaborate with engineers to build user-centered products.", "match_score": 88},
            {"title": "Creative Director", "description": "Oversee creative vision for campaigns and projects. Lead design teams and manage client relationships.", "match_score": 85}
        ]
        internships = [
            {"role": "UX Design Intern", "company_type": "Tech Company", "location": "Remote", "tags": ["Figma", "User Research", "Prototyping"], "duration": "3-6 months"},
            {"role": "Brand Design Intern", "company_type": "Creative Agency", "location": "On-site", "tags": ["Adobe Suite", "Branding", "Typography"], "duration": "4-6 months"},
            {"role": "Motion Graphics Intern", "company_type": "Media Production Studio", "location": "Hybrid", "tags": ["After Effects", "Cinema 4D", "Animation"], "duration": "3 months"},
            {"role": "Product Design Intern", "company_type": "SaaS Startup", "location": "Remote", "tags": ["Design Systems", "Interaction Design"], "duration": "6 months"},
            {"role": "Graphic Design Intern", "company_type": "Marketing Agency", "location": "On-site", "tags": ["Illustrator", "Photoshop", "Print Design"], "duration": "3-4 months"}
        ]
        skills_to_develop = ["Design Thinking", "Prototyping Tools (Figma/Adobe XD)", "User Research", "Visual Communication", "Creative Problem Solving"]
        tip = "Build a stunning portfolio showcasing your best work. Join design communities like Dribbble and Behance for inspiration and feedback!"
    
    # Finance & Business
    elif any(keyword in interests_text for keyword in ['finance', 'business', 'investment', 'accounting', 'economics', 'banking']):
        career_paths = [
            {"title": "Financial Analyst", "description": "Analyze financial data to help companies make strategic investment decisions. Create detailed financial models and forecasts.", "match_score": 95},
            {"title": "Investment Banker", "description": "Advise companies on mergers, acquisitions, and capital raising. Work on high-stakes financial deals.", "match_score": 92},
            {"title": "Management Consultant", "description": "Help organizations solve complex business problems. Provide strategic advice to C-suite executives.", "match_score": 90},
            {"title": "Business Development Manager", "description": "Drive company growth through strategic partnerships and new market opportunities. Build client relationships.", "match_score": 88},
            {"title": "Corporate Strategy Analyst", "description": "Develop long-term business strategies and competitive analysis. Support executive decision-making.", "match_score": 85}
        ]
        internships = [
            {"role": "Financial Analyst Intern", "company_type": "Investment Firm", "location": "On-site", "tags": ["Excel", "Financial Modeling", "Valuation"], "duration": "3-6 months"},
            {"role": "Investment Banking Intern", "company_type": "Bulge Bracket Bank", "location": "On-site", "tags": ["M&A", "DCF Analysis", "Pitch Decks"], "duration": "10 weeks"},
            {"role": "Consulting Intern", "company_type": "Management Consulting Firm", "location": "Hybrid", "tags": ["Strategy", "Data Analysis", "Presentations"], "duration": "8-12 weeks"},
            {"role": "Business Development Intern", "company_type": "Tech Startup", "location": "Remote", "tags": ["Sales", "Market Research", "CRM"], "duration": "3-4 months"},
            {"role": "Corporate Strategy Intern", "company_type": "Fortune 500 Company", "location": "On-site", "tags": ["Competitive Analysis", "Strategic Planning"], "duration": "6 months"}
        ]
        skills_to_develop = ["Financial Modeling", "Excel & PowerPoint Mastery", "Strategic Thinking", "Data Analysis", "Business Communication"]
        tip = "Network actively and pursue finance certifications like CFA or FRM. Stay informed about market trends and economic news!"
    
    # Healthcare
    elif any(keyword in interests_text for keyword in ['healthcare', 'medical', 'health', 'nursing', 'medicine', 'clinical']):
        career_paths = [
            {"title": "Healthcare Data Analyst", "description": "Use data analytics to improve patient outcomes and operational efficiency. Work with electronic health records and clinical data.", "match_score": 95},
            {"title": "Medical Device Engineer", "description": "Design and develop innovative medical devices and equipment. Combine engineering with healthcare impact.", "match_score": 92},
            {"title": "Healthcare Administrator", "description": "Manage healthcare facilities and coordinate patient care services. Ensure compliance with medical regulations.", "match_score": 90},
            {"title": "Clinical Research Coordinator", "description": "Oversee clinical trials and research studies. Ensure patient safety and data integrity in medical research.", "match_score": 88},
            {"title": "Health Informatics Specialist", "description": "Bridge the gap between healthcare and technology. Implement and manage health IT systems.", "match_score": 85}
        ]
        internships = [
            {"role": "Healthcare Analytics Intern", "company_type": "Hospital System", "location": "Hybrid", "tags": ["Data Analysis", "EHR Systems", "Python"], "duration": "3-6 months"},
            {"role": "Medical Device Intern", "company_type": "MedTech Company", "location": "On-site", "tags": ["Biomedical Engineering", "Product Testing"], "duration": "6 months"},
            {"role": "Healthcare Administration Intern", "company_type": "Medical Center", "location": "On-site", "tags": ["Operations", "Patient Services", "Compliance"], "duration": "4-6 months"},
            {"role": "Clinical Research Intern", "company_type": "Pharmaceutical Company", "location": "On-site", "tags": ["Clinical Trials", "Data Management", "Regulatory"], "duration": "3-4 months"},
            {"role": "Health IT Intern", "company_type": "Healthcare Technology Firm", "location": "Remote", "tags": ["Healthcare Systems", "HIPAA", "Databases"], "duration": "3 months"}
        ]
        skills_to_develop = ["Healthcare Regulations", "Medical Terminology", "Data Privacy (HIPAA)", "Patient Care", "Healthcare Technology"]
        tip = "Gain certifications relevant to your field and stay updated on healthcare technology trends. Volunteer to gain hands-on experience!"
    
    # Science & Research
    elif any(keyword in interests_text for keyword in ['science', 'research', 'laboratory', 'experiment', 'biology', 'chemistry', 'physics']):
        career_paths = [
            {"title": "Research Scientist", "description": "Conduct cutting-edge research in your field of expertise. Design experiments and publish findings in scientific journals.", "match_score": 95},
            {"title": "Biotechnology Researcher", "description": "Develop innovative solutions using biological systems. Work on groundbreaking biotech applications.", "match_score": 92},
            {"title": "Environmental Scientist", "description": "Study environmental issues and develop sustainable solutions. Conduct field research and policy analysis.", "match_score": 90},
            {"title": "Data Scientist (Research)", "description": "Apply advanced analytics and machine learning to scientific problems. Bridge data science with research.", "match_score": 88},
            {"title": "Laboratory Manager", "description": "Oversee lab operations and research projects. Manage equipment, safety protocols, and research staff.", "match_score": 85}
        ]
        internships = [
            {"role": "Research Intern", "company_type": "University Research Lab", "location": "On-site", "tags": ["Experimental Design", "Lab Techniques", "Data Collection"], "duration": "3-6 months"},
            {"role": "Biotech Research Intern", "company_type": "Biotech Startup", "location": "On-site", "tags": ["Molecular Biology", "Cell Culture", "CRISPR"], "duration": "6 months"},
            {"role": "Environmental Research Intern", "company_type": "Environmental Consultancy", "location": "Hybrid", "tags": ["Field Sampling", "GIS", "Sustainability"], "duration": "4-6 months"},
            {"role": "Data Science Research Intern", "company_type": "Research Institute", "location": "Remote", "tags": ["R/Python", "Statistical Modeling", "Research"], "duration": "3-4 months"},
            {"role": "Lab Assistant Intern", "company_type": "Pharmaceutical Company", "location": "On-site", "tags": ["Lab Protocols", "Quality Control", "Documentation"], "duration": "3 months"}
        ]
        skills_to_develop = ["Scientific Method", "Statistical Analysis", "Laboratory Techniques", "Research Writing", "Critical Thinking"]
        tip = "Publish your research and present at conferences. Network with researchers in your field and apply for research grants!"
    
    # Education & Teaching
    elif any(keyword in interests_text for keyword in ['education', 'teaching', 'training', 'learning', 'instruction', 'educator']):
        career_paths = [
            {"title": "Curriculum Developer", "description": "Design engaging educational programs and learning materials. Create innovative curricula for various subjects.", "match_score": 95},
            {"title": "Instructional Designer", "description": "Develop effective learning experiences using technology. Create e-learning courses and training programs.", "match_score": 92},
            {"title": "Educational Technology Specialist", "description": "Integrate technology into classrooms and learning environments. Train educators on digital tools.", "match_score": 90},
            {"title": "Corporate Trainer", "description": "Deliver professional development and skills training to employees. Design and facilitate workshops.", "match_score": 88},
            {"title": "Academic Program Coordinator", "description": "Manage educational programs and student services. Coordinate curriculum implementation and assessment.", "match_score": 85}
        ]
        internships = [
            {"role": "Curriculum Development Intern", "company_type": "EdTech Company", "location": "Remote", "tags": ["Course Design", "Content Creation", "Assessment"], "duration": "3-6 months"},
            {"role": "Instructional Design Intern", "company_type": "Online Learning Platform", "location": "Hybrid", "tags": ["E-Learning", "LMS", "Multimedia"], "duration": "4-6 months"},
            {"role": "EdTech Support Intern", "company_type": "School District", "location": "On-site", "tags": ["Technology Integration", "Teacher Training"], "duration": "3-4 months"},
            {"role": "Training & Development Intern", "company_type": "Corporate L&D Department", "location": "Hybrid", "tags": ["Workshop Facilitation", "Training Materials"], "duration": "3 months"},
            {"role": "Student Services Intern", "company_type": "University", "location": "On-site", "tags": ["Program Coordination", "Student Support"], "duration": "6 months"}
        ]
        skills_to_develop = ["Instructional Design", "Educational Technology", "Communication", "Curriculum Planning", "Assessment Design"]
        tip = "Get certified in teaching methodologies or educational technology. Volunteer as a tutor to gain practical experience!"
    
    # Marketing & Sales
    elif any(keyword in interests_text for keyword in ['marketing', 'sales', 'advertising', 'promotion', 'brand', 'digital marketing']):
        career_paths = [
            {"title": "Digital Marketing Specialist", "description": "Create and execute online marketing campaigns across multiple channels. Drive brand awareness and customer engagement.", "match_score": 95},
            {"title": "Content Marketing Manager", "description": "Develop compelling content strategies that attract and retain customers. Create engaging blog posts, videos, and social media.", "match_score": 92},
            {"title": "Sales Development Representative", "description": "Generate new business opportunities through outbound prospecting. Build relationships with potential clients.", "match_score": 90},
            {"title": "Brand Strategist", "description": "Shape brand positioning and messaging. Develop comprehensive brand strategies and market analysis.", "match_score": 88},
            {"title": "Social Media Manager", "description": "Manage brand presence across social platforms. Create viral content and engage with online communities.", "match_score": 85}
        ]
        internships = [
            {"role": "Digital Marketing Intern", "company_type": "E-commerce Company", "location": "Remote", "tags": ["SEO", "Google Analytics", "Paid Ads"], "duration": "3-6 months"},
            {"role": "Content Marketing Intern", "company_type": "SaaS Company", "location": "Hybrid", "tags": ["Copywriting", "Content Strategy", "Blogging"], "duration": "4-6 months"},
            {"role": "Sales Intern", "company_type": "Tech Startup", "location": "Remote", "tags": ["Lead Generation", "CRM", "Cold Calling"], "duration": "3 months"},
            {"role": "Brand Marketing Intern", "company_type": "Consumer Goods Company", "location": "On-site", "tags": ["Brand Strategy", "Market Research", "Campaigns"], "duration": "6 months"},
            {"role": "Social Media Intern", "company_type": "Marketing Agency", "location": "Remote", "tags": ["Instagram", "TikTok", "Content Creation"], "duration": "3-4 months"}
        ]
        skills_to_develop = ["Digital Marketing", "Data Analytics", "Copywriting", "Social Media Strategy", "CRM Tools"]
        tip = "Build your personal brand on LinkedIn and social media. Stay updated on marketing trends and earn certifications like Google Analytics!"
    
    # Engineering
    elif any(keyword in interests_text for keyword in ['engineering', 'mechanical', 'civil', 'electrical', 'industrial', 'manufacturing']):
        career_paths = [
            {"title": "Mechanical Design Engineer", "description": "Design and develop mechanical systems and products. Use CAD software to create innovative engineering solutions.", "match_score": 95},
            {"title": "Civil Engineer", "description": "Plan and oversee infrastructure projects like bridges, roads, and buildings. Ensure structural integrity and safety.", "match_score": 92},
            {"title": "Electrical Engineer", "description": "Design electrical systems and components for various applications. Work on power systems, electronics, and controls.", "match_score": 90},
            {"title": "Manufacturing Engineer", "description": "Optimize production processes and improve manufacturing efficiency. Implement lean manufacturing principles.", "match_score": 88},
            {"title": "Robotics Engineer", "description": "Design and build robotic systems for automation. Program and test autonomous machines.", "match_score": 85}
        ]
        internships = [
            {"role": "Mechanical Engineering Intern", "company_type": "Automotive Company", "location": "On-site", "tags": ["CAD", "SolidWorks", "Product Design"], "duration": "3-6 months"},
            {"role": "Civil Engineering Intern", "company_type": "Construction Firm", "location": "On-site", "tags": ["AutoCAD", "Structural Analysis", "Site Management"], "duration": "6 months"},
            {"role": "Electrical Engineering Intern", "company_type": "Electronics Manufacturer", "location": "On-site", "tags": ["Circuit Design", "PCB", "Testing"], "duration": "4-6 months"},
            {"role": "Manufacturing Intern", "company_type": "Industrial Company", "location": "On-site", "tags": ["Lean Manufacturing", "Process Improvement", "Quality"], "duration": "3-4 months"},
            {"role": "Robotics Intern", "company_type": "Automation Company", "location": "Hybrid", "tags": ["ROS", "Python", "Control Systems"], "duration": "6 months"}
        ]
        skills_to_develop = ["CAD/CAM Software", "Technical Drawing", "Problem Solving", "Project Management", "Engineering Mathematics"]
        tip = "Work on hands-on projects and competitions like robotics challenges. Get certified in industry-standard engineering software!"
    
    # Data & Analytics
    elif any(keyword in interests_text for keyword in ['data', 'analytics', 'analysis', 'statistics', 'business intelligence', 'big data']):
        career_paths = [
            {"title": "Data Analyst", "description": "Transform raw data into actionable insights. Create visualizations and reports to drive business decisions.", "match_score": 95},
            {"title": "Business Intelligence Analyst", "description": "Develop dashboards and analytics solutions for stakeholders. Help organizations become data-driven.", "match_score": 92},
            {"title": "Data Engineer", "description": "Build and maintain data pipelines and infrastructure. Ensure data quality and accessibility for analytics.", "match_score": 90},
            {"title": "Quantitative Analyst", "description": "Apply mathematical and statistical methods to financial and business problems. Develop predictive models.", "match_score": 88},
            {"title": "Analytics Consultant", "description": "Advise organizations on analytics strategy and implementation. Solve complex business problems with data.", "match_score": 85}
        ]
        internships = [
            {"role": "Data Analyst Intern", "company_type": "Tech Company", "location": "Remote", "tags": ["SQL", "Tableau", "Excel"], "duration": "3-6 months"},
            {"role": "Business Intelligence Intern", "company_type": "Consulting Firm", "location": "Hybrid", "tags": ["Power BI", "Data Modeling", "Reporting"], "duration": "4-6 months"},
            {"role": "Data Engineering Intern", "company_type": "Data Platform Company", "location": "Remote", "tags": ["Python", "ETL", "SQL", "Cloud"], "duration": "6 months"},
            {"role": "Analytics Intern", "company_type": "Financial Services", "location": "On-site", "tags": ["Statistical Modeling", "R", "Forecasting"], "duration": "3-4 months"},
            {"role": "Business Analytics Intern", "company_type": "E-commerce Company", "location": "Remote", "tags": ["A/B Testing", "Google Analytics", "SQL"], "duration": "3 months"}
        ]
        skills_to_develop = ["SQL & Python", "Data Visualization", "Statistical Analysis", "Machine Learning Basics", "Business Acumen"]
        tip = "Build a portfolio with data projects on Kaggle or GitHub. Learn tools like Tableau, Power BI, and advanced SQL!"
    
    # Social Impact / NGO
    elif any(keyword in interests_text for keyword in ['social', 'impact', 'ngo', 'nonprofit', 'community', 'humanitarian', 'development']):
        career_paths = [
            {"title": "Program Manager (NGO)", "description": "Lead social impact programs and coordinate community initiatives. Manage projects that create positive change.", "match_score": 95},
            {"title": "Social Entrepreneur", "description": "Build businesses that solve social problems. Create sustainable models for community development.", "match_score": 92},
            {"title": "Grant Writer", "description": "Secure funding for nonprofit organizations through compelling proposals. Build relationships with donors and foundations.", "match_score": 90},
            {"title": "Community Development Specialist", "description": "Work directly with communities to address social issues. Implement grassroots development programs.", "match_score": 88},
            {"title": "Impact Analyst", "description": "Measure and evaluate the effectiveness of social programs. Use data to maximize social impact.", "match_score": 85}
        ]
        internships = [
            {"role": "Program Intern", "company_type": "International NGO", "location": "Hybrid", "tags": ["Project Management", "Community Outreach", "Monitoring"], "duration": "3-6 months"},
            {"role": "Social Impact Intern", "company_type": "Social Enterprise", "location": "Remote", "tags": ["Impact Assessment", "Sustainability", "Strategy"], "duration": "4-6 months"},
            {"role": "Fundraising Intern", "company_type": "Nonprofit Organization", "location": "On-site", "tags": ["Grant Writing", "Donor Relations", "Communications"], "duration": "3 months"},
            {"role": "Community Development Intern", "company_type": "Local NGO", "location": "On-site", "tags": ["Field Work", "Community Engagement", "Programs"], "duration": "6 months"},
            {"role": "Research Intern", "company_type": "Think Tank", "location": "Remote", "tags": ["Policy Research", "Data Analysis", "Report Writing"], "duration": "3-4 months"}
        ]
        skills_to_develop = ["Project Management", "Grant Writing", "Impact Measurement", "Community Engagement", "Cross-Cultural Communication"]
        tip = "Volunteer with local organizations to gain experience. Build a network in the nonprofit sector and attend social impact events!"
    
    else:
        # Default/generic recommendations when no specific field is detected
        career_paths = [
            {"title": "Project Manager", "description": "Lead cross-functional teams to deliver projects on time and budget. Coordinate resources and stakeholders.", "match_score": 95},
            {"title": "Business Analyst", "description": "Bridge the gap between business needs and technical solutions. Analyze processes and recommend improvements.", "match_score": 92},
            {"title": "Operations Manager", "description": "Optimize organizational processes and workflows. Improve efficiency and drive operational excellence.", "match_score": 90},
            {"title": "Account Manager", "description": "Build and maintain client relationships. Ensure customer satisfaction and identify growth opportunities.", "match_score": 88},
            {"title": "Human Resources Specialist", "description": "Manage talent acquisition, employee relations, and organizational development. Support workforce planning.", "match_score": 85}
        ]
        internships = [
            {"role": "Project Management Intern", "company_type": "Consulting Firm", "location": "Hybrid", "tags": ["Planning", "Coordination", "Stakeholder Management"], "duration": "3-6 months"},
            {"role": "Business Analysis Intern", "company_type": "Tech Company", "location": "Remote", "tags": ["Requirements Gathering", "Process Mapping", "Documentation"], "duration": "4-6 months"},
            {"role": "Operations Intern", "company_type": "Manufacturing Company", "location": "On-site", "tags": ["Process Improvement", "Logistics", "Lean Methods"], "duration": "3 months"},
            {"role": "Client Services Intern", "company_type": "Professional Services", "location": "Hybrid", "tags": ["Client Relations", "Communication", "Problem Solving"], "duration": "6 months"},
            {"role": "HR Intern", "company_type": "Corporation", "location": "On-site", "tags": ["Recruitment", "Employee Engagement", "HRIS"], "duration": "3-4 months"}
        ]
        skills_to_develop = ["Leadership", "Communication", "Problem Solving", "Adaptability", "Time Management"]
        tip = "Explore different industries through networking and informational interviews. Develop transferable skills that work across fields!"
    
    return {
        "career_paths": career_paths,
        "internships": internships,
        "skills_to_develop": skills_to_develop,
        "tip": tip,
        "roadmap": roadmap if 'roadmap' in locals() else None  # Include roadmap if available
    }

def get_chatbot_fallback_response(messages, user_name):
    """Provide intelligent fallback responses when API is unavailable"""
    if not messages:
        return f"Hey {user_name}! 👋 I'm here to help you find careers you'll love. Let's start simple - what do you like doing? Could be anything - hobbies, school subjects, whatever!"
    
    # Get the last user message
    last_message = messages[-1]['content'].lower() if messages else ""
    exchange_count = len([m for m in messages if m['role'] == 'user'])
    
    # Detect questions about specific careers or fields
    if any(word in last_message for word in ['what is', 'tell me about', 'explain', 'how to become', 'salary', 'job market']):
        if 'software' in last_message or 'developer' in last_message or 'programming' in last_message:
            return "Software developers make apps and websites - basically they build the tech stuff we use every day. You'd need to learn coding languages like Python or JavaScript. Pay is good and lots of jobs are remote. Sound cool to you?"
        elif 'design' in last_message or 'ux' in last_message or 'ui' in last_message:
            return "Designers make apps and websites look good and easy to use. It's creative but also about solving problems. If you like art AND figuring out how things work, this could be perfect. What interests you about it?"
        elif 'data' in last_message or 'analyst' in last_message:
            return "Data analysts look at numbers and info to help companies make decisions. It's like being a detective with data! You use tools like Excel and make charts. Good if you like puzzles. Does that sound interesting?"
        elif 'marketing' in last_message:
            return "Marketing is all about getting people interested in products or brands. Could be making ads, running social media, or planning campaigns. Mix of creative and strategic work. What part sounds fun to you?"
        else:
            return "Good question! That's a solid career path. But let me learn more about you first - what made you curious about this?"
    
    # Detect interest mentions
    if any(word in last_message for word in ['interested', 'like', 'enjoy', 'love', 'passionate', 'excited']):
        if 'technology' in last_message or 'coding' in last_message or 'programming' in last_message or 'tech' in last_message:
            return "Tech is huge right now! What about it grabs you - building stuff, fixing problems, or just how cool it is?"
        elif 'design' in last_message or 'creative' in last_message or 'art' in last_message:
            return "Creative work is awesome! What pulls you in - making things look good, coming up with ideas, or both?"
        elif 'helping' in last_message or 'people' in last_message or 'impact' in last_message:
            return "That's amazing! Do you like helping people one-on-one (like teaching or healthcare) or making a bigger impact (like nonprofits or community work)?"
        elif 'data' in last_message or 'analysis' in last_message or 'numbers' in last_message:
            return "Numbers can be really cool! What do you like about them - finding patterns, solving puzzles, or helping make decisions?"
        elif 'business' in last_message or 'finance' in last_message or 'money' in last_message:
            return "Business careers are super diverse! Are you more into the planning/strategy side or the money/numbers side?"
        else:
            return "Nice! What is it about that that you really like? Why does it interest you?"
    
    # Detect uncertainty
    if any(phrase in last_message for phrase in ["don't know", "not sure", "unsure", "confused", "no idea", "help me"]):
        return "No worries, that's totally normal! Let's try this - what's something you do where you totally lose track of time? Doesn't have to be work-related."
    
    # Detect strengths/skills mentions
    if any(word in last_message for word in ['good at', 'strength', 'skill', 'talented']):
        return "That's a useful skill! How would you want to use that at work? What kind of stuff would you want to do with it?"
    
    # Progressive conversation flow based on exchange count
    if exchange_count == 1:
        return "Cool! That helps. Now tell me - what are you naturally good at? What do people usually ask you for help with?"
    elif exchange_count == 2:
        return "Got it! One more thing - do you like working with other people or more on your own? And do you prefer creative work or more structured stuff?"
    elif exchange_count == 3:
        return "This is helpful! Based on what you're saying, I'm seeing some good options for you. Quick question - hands-on work or more thinking/planning work?"
    elif exchange_count >= 4:
        return "Awesome! I think I've got a good picture of what you're into. Ready to see some careers that match what you like? Click the button below to check them out!"
    
    # Default responses
    responses = [
        "Tell me more - what do you like about it?",
        "Nice! How would you use that in a job?",
        "Cool! What else are you into?",
        "Good stuff! What matters more to you - making an impact, being creative, or having stability?",
    ]
    
    import random
    return random.choice(responses)

@app.route('/chat', methods=['POST'])
def chat():
    """Handle chatbot conversations"""
    try:
        data = request.json
        messages = data.get('messages', [])
        user_name = data.get('user_name', 'friend')
        
        # If Anthropic client is not available, use intelligent fallback
        if client is None:
            response_text = get_chatbot_fallback_response(messages, user_name)
            return jsonify({"response": response_text})

        # If no messages, this is the first greeting
        if not messages:
            messages = [{"role": "user", "content": "Hi, I want to explore career options."}]

        system_prompt = CHATBOT_SYSTEM.replace("{NAME}", user_name)

        response = client.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=300,
            system=system_prompt,
            messages=messages
        )

        response_text = ""
        for block in response.content:
            if block.type == "text":
                response_text += block.text

        return jsonify({"response": response_text})
    
    except Exception as e:
        print(f"Error in chat: {e}")
        # Use intelligent fallback on error
        response_text = get_chatbot_fallback_response(messages, user_name)
        return jsonify({"response": response_text}), 200

@app.route('/recommend', methods=['POST'])
def recommend():
    """Generate career and internship recommendations"""
    try:
        data = request.json
        
        # Build chat context if available
        chat_context = ""
        if data.get('chat_history') and len(data['chat_history']) > 0:
            chat_context = "\nThe user also had an exploratory chat. Key exchanges:\n"
            for msg in data['chat_history']:
                prefix = "Advisor: " if msg['role'] == 'bot' else "User: "
                chat_context += f"{prefix}{msg['text']}\n"
        
        interests_str = ", ".join(data.get('interests', []))
        
        prompt = f"""You are a career advisor. Based on the following user profile, provide personalized career path and internship recommendations.

User Profile:
- Name: {data.get('name', 'User')}
- Goal: {data.get('goal', 'explore')}
- Education: {data.get('education', 'unknown')}
- Interests: {interests_str}
- Work Style: {data.get('work_style', 'flexible')}
{chat_context}

IMPORTANT: Provide at least 5 diverse career paths relevant to their interests, not just 3. Think broadly about the field they're interested in.

Respond ONLY with valid JSON (no markdown, no backticks):
{{
  "career_paths": [
    {{ "title": "string", "description": "2-3 sentences describing the role", "match_score": number }},
    {{ "title": "string", "description": "2-3 sentences describing the role", "match_score": number }},
    {{ "title": "string", "description": "2-3 sentences describing the role", "match_score": number }},
    {{ "title": "string", "description": "2-3 sentences describing the role", "match_score": number }},
    {{ "title": "string", "description": "2-3 sentences describing the role", "match_score": number }}
  ],
  "internships": [
    {{ "role": "string", "company_type": "string", "location": "string", "tags": ["string"], "duration": "string" }},
    {{ "role": "string", "company_type": "string", "location": "string", "tags": ["string"], "duration": "string" }},
    {{ "role": "string", "company_type": "string", "location": "string", "tags": ["string"], "duration": "string" }},
    {{ "role": "string", "company_type": "string", "location": "string", "tags": ["string"], "duration": "string" }},
    {{ "role": "string", "company_type": "string", "location": "string", "tags": ["string"], "duration": "string" }}
  ],
  "skills_to_develop": ["string","string","string","string","string"],
  "tip": "One personalized motivational tip based on their specific interests and field."
}}"""
        
        # If Anthropic client is not available, respond with dynamic fallback based on interests
        if client is None:
            example = get_fallback_recommendations(data.get('interests', []))
            return jsonify(example)

        response = client.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=1500,  # Increased token limit for more comprehensive responses
            messages=[{"role": "user", "content": prompt}]
        )

        response_text = ""
        for block in response.content:
            if block.type == "text":
                response_text += block.text

        # Clean up any markdown formatting
        response_text = response_text.replace("```json", "").replace("```", "").strip()

        # Parse JSON
        result = json.loads(response_text)

        return jsonify(result)
    
    except Exception as e:
        print(f"Error in recommend: {e}")
        # Fallback to local recommendations on error
        fallback = get_fallback_recommendations(data.get('interests', []))
        return jsonify(fallback), 200

if __name__ == '__main__':
    print("=" * 60)
    print("CareerPath AI Backend Server")
    print("=" * 60)
    print("Make sure to set your ANTHROPIC_API_KEY environment variable:")
    print("  export ANTHROPIC_API_KEY='your-api-key-here'")
    print("")
    print("Server running on http://localhost:5000")
    print("=" * 60)
    app.run(debug=True, port=5000)