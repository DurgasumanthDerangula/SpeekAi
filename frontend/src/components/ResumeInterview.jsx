import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, File, Mic, Square, Shield, CheckCircle, Activity, ChevronRight, Award, Briefcase, Code, Terminal, BrainCircuit, Play, RotateCw } from 'lucide-react';
import { API_URL } from '../config';

export default function ResumeInterview({ onExit }) {
    const [view, setView] = useState('upload'); // upload, parsing, profile, interview, processing, postAnswer, completed
    const [file, setFile] = useState(null);
    const [profile, setProfile] = useState(null);
    const [interviewHistory, setInterviewHistory] = useState([]);

    // Interview State
    const [currentQuestion, setCurrentQuestion] = useState("");
    const [questionContext, setQuestionContext] = useState("");
    const [coveredTopics, setCoveredTopics] = useState({
        Skills: false, Projects: false, Internship: false, Education: false, Certifications: false, Behavioral: false
    });

    // Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [timeLeft, setTimeLeft] = useState(180);
    const [recordedChunks, setRecordedChunks] = useState([]);
    const [transcript, setTranscript] = useState('');
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [hasRecorded, setHasRecorded] = useState(false);

    // Analysis State
    const [analysisError, setAnalysisError] = useState(null);
    const [currentAnalysis, setCurrentAnalysis] = useState(null);

    const mediaRecorderRef = useRef(null);
    const timerRef = useRef(null);
    const startTimeRef = useRef(null);

    // Load PDF.js dynamically
    useEffect(() => {
        if (!window.pdfjsLib) {
            const script = document.createElement('script');
            script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js";
            script.onload = () => {
                window.pdfjsLib = window['pdfjs-dist/build/pdf'];
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
            };
            document.head.appendChild(script);
        }
    }, []);

    // 1. UPLOAD & PARSING
    const handleFileUpload = async (e) => {
        const uploadedFile = e.target.files[0];
        if (!uploadedFile) return;
        setFile(uploadedFile);
        setView('parsing');

        const fileName = uploadedFile.name.split('.')[0].replace(/[-_]/g, ' ');

        const processText = (textWithLines) => {
            // Massive master pool to ensure we pull exactly what's on the resume, avoiding the "default" feeling
            const masterSkills = ["Python", "Java", "C++", "C", "C#", "JavaScript", "TypeScript", "HTML", "CSS", "SQL", "React", "Node.js", "Express", "MongoDB", "AWS", "Azure", "Docker", "Kubernetes", "Git", "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "OpenCV", "NLP", "Pandas", "NumPy", "MATLAB", "Figma", "UI/UX", "Linux", "REST API", "Spring Boot", "Django", "Flask", "Angular", "Vue", "Next.js", "Redux", "GraphQL", "PostgreSQL", "MySQL", "Firebase", "Supabase", "Redis", "Kafka", "Jenkins", "Terraform", "GCP", "Ruby", "PHP", "Laravel", "Go", "Rust", "Swift", "Kotlin", "Dart", "Flutter", "React Native", "Tailwind", "Bootstrap", "Webpack", "Vite", "Jest", "Selenium", "Hadoop", "Spark", "Tableau", "PowerBI"];

            const extractedSkills = masterSkills.filter(s => {
                if (s === "C++" || s === "C#") return textWithLines.includes(s);
                if (s === "Node.js" || s === "Next.js" || s === "Vue.js") return new RegExp(`\\b${s.replace('.', '\\.')}\\b`, 'i').test(textWithLines);
                // Standard strict word boundary 
                return new RegExp(`\\b${s}\\b`, 'i').test(textWithLines);
            });

            // Intelligent Section-Based Parsing
            const lines = textWithLines.split('\n').map(l => l.trim().replace(/\s+/g, ' ')).filter(l => l.length > 0);

            let currentSection = null;
            const projects = [];
            const intern = [];

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const lowerLine = line.toLowerCase();

                if (line.length < 40) {
                    if (/(projects|academic projects|personal projects)/i.test(line)) {
                        currentSection = 'projects';
                        continue;
                    } else if (/(experience|work experience|internship|internships|employment)/i.test(line)) {
                        currentSection = 'internship';
                        continue;
                    } else if (/(education|skills|certifications|summary|achievements)/i.test(line)) {
                        currentSection = 'other';
                        continue;
                    }
                }

                if (currentSection === 'projects' || currentSection === 'reading_project_desc') {
                    // Start of a new project usually doesn't start with a bullet point (\W) and is relatively short
                    if (line.length > 3 && line.length < 75 && !/^[\W0-9]/.test(line) && projects.length < 15) {
                        // Check if it's not a verb-started bullet point (Developed, Built, Created)
                        if (!/^(Developed|Built|Created|Designed|Implemented|Collaborated|Worked|Led|Managed|Optimized)\b/i.test(line)) {
                            let fullProj = line;
                            if (lines[i + 1] && lines[i + 1].length < 60 && !/^[\W0-9]/.test(lines[i + 1]) && !/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|20)/i.test(lines[i + 1])) {
                                fullProj += " - " + lines[i + 1];
                                i++;
                            }
                            projects.push(fullProj);
                            currentSection = 'reading_project_desc';
                        }
                    }
                }

                if (currentSection === 'internship' || currentSection === 'reading_intern_desc') {
                    if (line.length > 4 && line.length < 80 && !/^[\W]/.test(line) && intern.length < 10) {
                        if (/\b(Intern|Internship|Trainee|Developer|Engineer|Data Analyst|Consultant|Architect|Lead|Manager|Assistant|Analyst|Associate)\b/i.test(line)) {
                            let roleDomain = line;
                            let companyInfo = "";

                            // Check next line for Company Name
                            if (lines[i + 1] && lines[i + 1].length < 60 && !/^[\W]/.test(lines[i + 1]) && !/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|20)/i.test(lines[i + 1])) {
                                companyInfo = " at " + lines[i + 1];
                                i++;

                                // Check line after company for specific Domain/Team
                                if (lines[i + 1] && lines[i + 1].length < 50 && !/^[\W]/.test(lines[i + 1]) && !/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|20)/i.test(lines[i + 1])) {
                                    companyInfo += ` (Domain: ${lines[i + 1]})`;
                                    i++;
                                }
                            }

                            intern.push(roleDomain + companyInfo);
                            currentSection = 'reading_intern_desc';
                        }
                    }
                }
            }

            let candidateName = fileName;
            if (lines.length > 0) {
                const firstLine = lines[0].replace(/[^a-zA-Z\s]/g, '').trim();
                if (firstLine.length > 2 && firstLine.length < 40 && !/(resume|curriculum|vitae|profile)/i.test(firstLine)) {
                    candidateName = firstLine;
                }
            }

            const dynamicProfile = {
                candidate: candidateName || "Candidate Name",
                skills: extractedSkills.length > 0 ? extractedSkills.slice(0, 15).join("\n") : "",
                projects: projects.length > 0 ? projects.join("\n") : "",
                internship: intern.length > 0 ? intern.join("\n") : "",
            };

            setProfile(dynamicProfile);
            setView('profile');
        };

        try {
            if (uploadedFile.type === "application/pdf" && window.pdfjsLib) {
                const arrayBuffer = await uploadedFile.arrayBuffer();
                const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
                let fullText = "";

                // Advanced Y-coordinate tracking to reconstruct proper newlines and sections layout!
                for (let i = 1; i <= pdf.numPages; i++) {
                    const page = await pdf.getPage(i);
                    const textContent = await page.getTextContent();

                    let lastY = -1;
                    for (const item of textContent.items) {
                        if (lastY !== item.transform[5] && lastY !== -1) {
                            fullText += "\n";
                        } else if (lastY !== -1) {
                            fullText += " "; // Prevent word mushing on the same line!
                        }
                        fullText += item.str;
                        lastY = item.transform[5];
                    }
                    fullText += "\n\n";
                }
                processText(fullText);
            } else {
                const reader = new FileReader();
                reader.onload = (ev) => processText(ev.target.result);
                reader.readAsText(uploadedFile);
            }
        } catch (error) {
            processText(fileName); // Fallback safely generates empty boxes
        }
    };

    const updateProfile = (field, value) => {
        setProfile(prev => ({ ...prev, [field]: value }));
    };

    const handleSkipQuestion = () => {
        setInterviewHistory(prev => [...prev, {
            question: currentQuestion,
            context: questionContext,
            transcript: "(Skipped / Not Answered)",
            metrics: { overall: 0, technicalAccuracy: 0, grammaticalAccuracy: 0, relevance: 0, communication: 0, explanationQuality: 0 },
            feedback: { whatYouDidWell: "None", needsImprovement: "Skipped question", interviewTip: "Attempt every question to score points." }
        }]);
        generateNextQuestion(null, true);
    };

    const generateNextQuestion = (prevAnsMetrics = null, skip = false) => {
        let topics = { ...coveredTopics };
        let nextQ = "";
        let context = "";

        const skillList = profile.skills.split('\n').map(s => s.trim()).filter(Boolean);
        const projList = profile.projects.split('\n').map(p => p.trim()).filter(Boolean);
        const internList = profile.internship.split('\n').map(i => i.trim()).filter(Boolean);

        const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];

        if (interviewHistory.length === 0 && !skip) {
            nextQ = `Hi ${profile.candidate.split(' ')[0]}, please tell me about yourself and briefly walk me through your background.`;
            context = "Opening";
        }
        else {
            let availableOptions = [];
            if ((topics.Skills || 0) < 15 && skillList.length > 0) availableOptions.push('Skills');
            if ((topics.Projects || 0) < Math.min(projList.length * 5, 20)) availableOptions.push('Projects');
            if ((topics.Internship || 0) < Math.min(internList.length * 5, 15)) availableOptions.push('Internships');
            if ((topics.Behavioral || 0) < 20) availableOptions.push('Behavioral');

            // Backup guarantee to hit 50 questions
            availableOptions.push('Behavioral');

            // Allow follow-ups randomly if appropriate
            if (interviewHistory.length >= 2 && prevAnsMetrics && prevAnsMetrics.technicalAccuracy > 0) {
                if (Math.random() > 0.4) availableOptions = ['Follow-up'];
            }

            // User specifically requested EXACTLY 50 questions and points out of 100.
            if (interviewHistory.length >= 50) {
                if (!topics.Closing) {
                    topics.Closing = true;
                    nextQ = "Finally, based on everything we've discussed today, why do you believe you are a strong technical fit for a role with our team?";
                    context = "Closing";
                } else {
                    setView('completed');
                    return;
                }
            } else {
                const selectedTopic = rand(availableOptions);

                if (selectedTopic === 'Skills') {
                    topics.Skills = true;
                    const rs = rand(skillList);
                    nextQ = rand([
                        `You mentioned ${rs} in your skills. Can you describe a specific instance where this skill was crucial to a project's success?`,
                        `I see ${rs} on your resume. How comfortable are you with it compared to other technologies?`,
                        `In what context have you primarily used ${rs}? What were the main technical challenges you faced using it?`,
                        `Can you explain a complex problem you solved using ${rs}?`,
                        `If you had to teach an intern about ${rs}, what are the first three core concepts you would cover?`,
                        `What are the major limitations or drawbacks of using ${rs} in a production environment?`,
                        `How did you gain your proficiency in ${rs} - was it through formal education, a specific project, or on-the-job training?`,
                        `Have you ever had to debug a critical issue involving ${rs}? How did you approach it?`,
                        `When would you decide NOT to use ${rs} for a technical requirement?`,
                        `Describe a time when you optimized the performance of a system that heavily relied on ${rs}.`,
                        `How do you keep your knowledge of ${rs} updated with modern best practices?`,
                        `Walk me through the most advanced feature or pattern you've implemented using ${rs}.`,
                        `Can you compare your experience with ${rs} to a similar alternative technology?`,
                        `What are the most common security vulnerabilities or pitfalls developers face when working with ${rs}?`,
                        `Explain how you would write unit tests for a module primarily built with ${rs}.`
                    ]);
                    context = "Skills Assessment";
                }
                else if (selectedTopic === 'Projects') {
                    topics.Projects = (topics.Projects || 0) + 1;
                    const rp = rand(projList);
                    nextQ = rand([
                        `Let's talk about: ${rp}. What was your exact contribution to this and what was the outcome?`,
                        `I'm interested in your work on ${rp}. Walk me through the architecture and the main hurdles you overcame.`,
                        `Regarding ${rp}, if you had to rebuild it from scratch today, what technical decisions would you make differently?`,
                        `What was the most technically complex part of building ${rp}?`,
                        `Can you explain the data flow or system design you implemented for ${rp}?`,
                        `Did you work on ${rp} alone or in a team? How did you manage version control and deployment?`,
                        `How did you handle error management and edge cases within ${rp}?`,
                        `If you had an extra month to work on ${rp}, what features would you add or optimize?`,
                        `What was the most frustrating bug you encountered while developing ${rp}, and how did you resolve it?`,
                        `Can you walk me through the database schema or data structures you used for ${rp}?`,
                        `How did you measure the success or performance metrics of ${rp}?`,
                        `Explain the primary tradeoffs you had to make during the development of ${rp}.`
                    ]);
                    context = "Project Deep-Dive";
                }
                else if (selectedTopic === 'Follow-up') {
                    if (prevAnsMetrics.technicalAccuracy < 7) {
                        nextQ = rand([
                            `Let's clarify something basic about your previous answer. What were the core tools or explicit algorithms you utilized there?`,
                            `Can you break that down a bit more? What specific libraries or native tools did you rely on?`,
                            `I'd like to ensure I understand: what was the fundamental technical concept driving that approach?`
                        ]);
                        context = "Follow-up (Clarification)";
                    } else {
                        nextQ = rand([
                            `To expand on that, why did you decide that specific approach was better than traditional alternatives?`,
                            `Could that implementation scale to millions of users? What bottlenecks would you hit first?`,
                            `How would you test that specific logic to ensure it doesn't break in edge cases?`,
                            `What other alternative architectures did you consider before settling on that one?`
                        ]);
                        context = "Follow-up (Advanced Analysis)";
                    }
                }
                else if (selectedTopic === 'Internships') {
                    topics.Internship = (topics.Internship || 0) + 1;
                    const ri = rand(internList);
                    nextQ = rand([
                        `What were your key responsibilities and deliverables during your time involved with: ${ri}?`,
                        `During your role working on ${ri}, what was the most impactful contribution you made to your team?`,
                        `Can you explain the team dynamics and your daily workflow when you were involved with ${ri}?`,
                        `Did you have to learn any new technologies on the job while working on ${ri}? How did you manage that?`,
                        `Describe a time during ${ri} when you had to take ownership of a feature or task.`,
                        `What was the most challenging technical roadblock you hit during ${ri}, and how did your team solve it?`,
                        `How was code review and QA handled during your time at ${ri}?`,
                        `If you could change one process about how engineering was done at ${ri}, what would it be?`,
                        `Can you describe a specific time at ${ri} where you disagreed with a senior engineer or manager on a technical matter?`,
                        `What metrics or KPIs were used to evaluate your success during your time at ${ri}?`
                    ]);
                    context = "Experience Analysis";
                }
                else if (selectedTopic === 'Behavioral') {
                    topics.Behavioral = true;
                    nextQ = rand([
                        "Can you describe a challenging technical disagreement you had with a teammate and how you resolved it?",
                        "Tell me about a time you had to learn a completely new technology on the fly to meet a deadline.",
                        "Describe a situation where a piece of code or a project failed unexpectedly in a live environment. How did you handle it?",
                        "Give an example of a time you had to explain a complex technical concept to a non-technical stakeholder.",
                        "Tell me about a time you missed a project deadline. What happened and how did you communicate it?",
                        "Describe a situation where you had to refactor a massive amount of legacy code. How did you ensure you didn't break anything?",
                        "How do you prioritize your tasks when you are assigned multiple high-priority tickets at once?",
                        "Tell me about the most difficult constructive feedback you've received in your career and how you applied it.",
                        "Can you give an example of a time you automated a manual process to save your team time?",
                        "Describe a time when you were blocked on a task for an extended period. How did you eventually unblock yourself?"
                    ]);
                    context = "Behavioral & Problem Solving";
                }
            }
        }

        setCoveredTopics(topics);
        setCurrentQuestion(nextQ);
        setQuestionContext(context);
        resetRecordingState();
        setView('interview');
    };

    const startInterview = () => {
        generateNextQuestion(null);
    };

    // 2. RECORDING LOGIC
    const resetRecordingState = () => {
        setIsRecording(false);
        setTimeLeft(180);
        setRecordedChunks([]);
        setTranscript('');
        setRecordingDuration(0);
        setHasRecorded(false);
        setAnalysisError(null);
        setCurrentAnalysis(null);
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    const startRecording = async () => {
        setAnalysisError(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            let localChunks = [];

            mediaRecorderRef.current.ondataavailable = (e) => {
                if (e.data.size > 0) localChunks.push(e.data);
            };

            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            let recognition = null;
            let currentTranscript = '';

            if (SpeechRecognition) {
                recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.onresult = (event) => {
                    let temp = '';
                    for (let i = 0; i < event.results.length; i++) {
                        temp += event.results[i][0].transcript;
                    }
                    currentTranscript = temp;
                };
                recognition.start();
                mediaRecorderRef.current.__recognition = recognition;
            }

            mediaRecorderRef.current.onstop = () => {
                stream.getTracks().forEach(track => track.stop());
                if (mediaRecorderRef.current.__recognition) mediaRecorderRef.current.__recognition.stop();

                const actualDuration = Math.round((Date.now() - startTimeRef.current) / 1000);
                if (currentTranscript.trim().length === 0) {
                    setAnalysisError("🎙️ No words detected. Please start recording again and speak clearly.");
                    setHasRecorded(false);
                } else {
                    setRecordedChunks(localChunks);
                    setTranscript(currentTranscript);
                    setRecordingDuration(actualDuration || 1);
                    setHasRecorded(true);
                }
            };

            startTimeRef.current = Date.now();
            mediaRecorderRef.current.start();
            setIsRecording(true);
            setTimeLeft(180);

            timerRef.current = setInterval(() => {
                setTimeLeft(prev => {
                    if (prev <= 1) {
                        stopRecording();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);

        } catch (err) {
            setAnalysisError("Microphone access is required.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            mediaRecorderRef.current.stop();
            clearInterval(timerRef.current);
            setIsRecording(false);
        }
    };

    const submitAnswer = async () => {
        if (!hasRecorded || transcript.trim().length === 0) return;
        setView('processing');

        try {
            const audioBlob = new Blob(recordedChunks, { type: 'audio/webm' });
            const formData = new FormData();
            formData.append('audio', audioBlob, 'temp_audio.webm');
            formData.append('topic', "Resume Interview");
            formData.append('question', currentQuestion);
            formData.append('transcriptText', transcript);
            formData.append('duration', recordingDuration);

            const response = await fetch(`${API_URL}/api/analyze-technical`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) throw new Error("Backend analysis failed");

            const data = await response.json();
            if (data.error) throw new Error(data.error);

            setCurrentAnalysis(data);

            // Push to history
            setInterviewHistory(prev => [...prev, {
                question: currentQuestion,
                context: questionContext,
                transcript: data.transcript,
                metrics: data.metrics,
                feedback: data.feedback
            }]);

            setView('postAnswer');

        } catch (e) {
            setAnalysisError("Analysis failed. Please try again.");
            setView('interview');
        }
    };

    // RENDERS
    if (view === 'upload') {
        return (
            <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', padding: '4rem 2rem' }}>
                <h1 style={{ fontSize: '3rem', marginBottom: '1rem', color: 'var(--accent-primary)' }}>🎯 AI Resume Interviewer</h1>
                <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', marginBottom: '3rem' }}>
                    Upload your resume to instantly generate a hyper-realistic, personalized technical interview.
                </p>

                <div className="glass-panel" style={{ padding: '4rem 2rem', borderStyle: 'dashed', borderWidth: '2px', borderColor: 'var(--accent-primary)', cursor: 'pointer', position: 'relative' }}>
                    <input
                        type="file"
                        accept=".pdf,.docx,.txt"
                        onChange={handleFileUpload}
                        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                    />
                    <Upload size={64} style={{ margin: '0 auto 1.5rem', color: 'var(--accent-primary)' }} />
                    <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>📄 Upload Your Resume</h3>
                    <p style={{ color: 'var(--text-secondary)' }}>Supported formats: PDF, DOCX, TXT</p>
                </div>

                <button className="btn btn-secondary" onClick={onExit} style={{ marginTop: '3rem' }}>Exit to Topics</button>
            </div>
        );
    }

    if (view === 'parsing') {
        return (
            <div className="animate-fade-in practice-view">
                <div className="loader"></div>
                <h2>🔍 Analyzing your resume...</h2>
                <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>Extracting skills, projects, and experience to tailor your interview.</p>
            </div>
        );
    }

    if (view === 'profile') {
        return (
            <div className="animate-fade-in" style={{ width: '100%', maxWidth: '1200px', margin: '0 auto', padding: '2rem' }}>
                <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
                    <h2 style={{ fontSize: '3rem', color: 'var(--accent-primary)', textTransform: 'uppercase', letterSpacing: '2px' }}>{profile.candidate}</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '1.2rem', marginTop: '0.5rem' }}>Please verify and edit any incorrectly extracted information below.</p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem', width: '100%' }}>
                    <div className="glass-panel" style={{ padding: '1.5rem' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)', marginBottom: '1rem' }}><Code size={20} /> Skills (one per line)</h4>
                        <textarea
                            value={profile.skills || ""}
                            onChange={(e) => updateProfile('skills', e.target.value)}
                            style={{ width: '100%', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid var(--panel-border)', padding: '1rem', borderRadius: '4px', minHeight: '200px' }}
                        />
                    </div>
                    <div className="glass-panel" style={{ padding: '1.5rem' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-tertiary)', marginBottom: '1rem' }}><Terminal size={20} /> Projects (one per line)</h4>
                        <textarea
                            value={profile.projects || ""}
                            onChange={(e) => updateProfile('projects', e.target.value)}
                            style={{ width: '100%', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid var(--panel-border)', padding: '1rem', borderRadius: '4px', minHeight: '200px' }}
                        />
                    </div>
                    <div className="glass-panel" style={{ padding: '1.5rem' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--warning)', marginBottom: '1rem' }}><Briefcase size={20} /> Experience (one per line)</h4>
                        <textarea
                            value={profile.internship || ""}
                            onChange={(e) => updateProfile('internship', e.target.value)}
                            style={{ width: '100%', background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid var(--panel-border)', padding: '1rem', borderRadius: '4px', minHeight: '200px' }}
                        />
                    </div>
                </div>

                <div style={{ textAlign: 'center', marginTop: '4rem' }}>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontSize: '1.1rem' }}>Your interview will be based strictly on this verified data.</p>
                    <button className="btn btn-primary" onClick={startInterview} style={{ fontSize: '1.5rem', padding: '1rem 3rem' }}>
                        🚀 Start Interview
                    </button>
                    <div style={{ marginTop: '1rem' }}><button className="btn btn-secondary" onClick={onExit}>Cancel</button></div>
                </div>
            </div>
        );
    }

    if (view === 'interview') {
        return (
            <div className="animate-fade-in practice-view" style={{ maxWidth: '800px', margin: '0 auto', paddingTop: '0' }}>
                <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', marginBottom: '2rem' }}>
                    <div style={{ textAlign: 'left' }}>
                        <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>AI INTERVIEWER</span>
                        <div style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{questionContext}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        {Object.entries(coveredTopics).map(([t, covered]) => (
                            <div key={t} style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: covered ? 'var(--success)' : 'rgba(255,255,255,0.1)', title: t }}></div>
                        ))}
                    </div>
                </div>

                <div style={{ marginBottom: '4rem', textAlign: 'center', width: '100%' }}>
                    <h2 style={{ fontSize: '2.5rem', lineHeight: '1.4' }}>"{currentQuestion}"</h2>
                </div>

                {analysisError && (
                    <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1rem', borderRadius: '8px', marginBottom: '2rem' }}>
                        {analysisError}
                    </div>
                )}

                {!isRecording && !hasRecorded && (
                    <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', width: '100%' }}>
                        <h3 style={{ marginBottom: '2rem', color: 'var(--text-secondary)' }}>Maximum answer time: 180 seconds</h3>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                            <button className="btn btn-primary" onClick={startRecording} style={{ padding: '1.25rem', fontSize: '1.25rem', flex: 1, maxWidth: '300px' }}>
                                🎙️ Start Recording
                            </button>
                            <button className="btn btn-secondary" onClick={handleSkipQuestion} style={{ padding: '1.25rem', fontSize: '1.25rem', flex: 1, maxWidth: '300px' }}>
                                ⏭️ Skip / No Answer
                            </button>
                        </div>
                    </div>
                )}

                {isRecording && (
                    <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', borderColor: 'var(--danger)', width: '100%' }}>
                        <div className="timer" style={{ fontSize: '4rem', fontWeight: 'bold', fontFamily: 'monospace', marginBottom: '1rem' }}>{formatTime(timeLeft)}</div>
                        <div className="waveform" style={{ margin: '0 auto 2rem', justifyContent: 'center' }}>
                            {[...Array(6)].map((_, i) => <div key={i} className="wave-bar active"></div>)}
                        </div>
                        <button className="btn btn-danger" onClick={stopRecording} style={{ width: '100%', maxWidth: '300px', padding: '1.25rem', fontSize: '1.25rem' }}>
                            ⏹ Stop Answer
                        </button>
                    </div>
                )}

                {!isRecording && hasRecorded && (
                    <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', borderColor: 'var(--success)', width: '100%' }}>
                        <CheckCircle size={48} className="text-success" style={{ margin: '0 auto 1rem' }} />
                        <h3 style={{ color: 'var(--success)', marginBottom: '1rem' }}>Answer Recorded</h3>
                        <button className="btn btn-primary" onClick={submitAnswer} style={{ width: '100%', maxWidth: '300px', padding: '1.25rem', fontSize: '1.25rem' }}>
                            Submit Answer
                        </button>
                    </div>
                )}

                <button className="btn btn-secondary" onClick={onExit} style={{ marginTop: '4rem' }}>🚪 Exit Interview</button>
            </div>
        );
    }

    if (view === 'processing') {
        return (
            <div className="animate-fade-in practice-view">
                <div className="loader"></div>
                <h2>Analyzing your answer...</h2>
            </div>
        );
    }

    if (view === 'postAnswer' && currentAnalysis) {
        const { metrics, feedback, transcript: resTranscript } = currentAnalysis;
        return (
            <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '4rem' }}>
                <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Your Answer</h2>
                <div className="transcript-box" style={{ marginBottom: '2rem' }}>"{resTranscript}"</div>

                <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <BrainCircuit size={24} /> AI Evaluation
                    </h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '2rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.05)' }}><span>Technical Knowledge:</span> <strong>{metrics.technicalAccuracy}/10</strong></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.05)' }}><span>Relevance:</span> <strong>{metrics.relevance}/10</strong></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.05)' }}><span>Explanation:</span> <strong>{metrics.explanationQuality}/10</strong></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.05)' }}><span>Communication:</span> <strong>{metrics.communication}/10</strong></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.05)' }}><span>Grammar:</span> <strong>{metrics.grammar}/10</strong></div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.05)' }}><span>Fluency:</span> <strong>{metrics.fluency}/10</strong></div>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <h4 style={{ color: 'var(--success)', marginBottom: '0.5rem' }}>What You Did Well</h4>
                        <ul style={{ color: 'var(--text-secondary)', paddingLeft: '1.5rem' }}>
                            {feedback.whatYouDidWell?.slice(0, 2).map((item, idx) => <li key={idx}>{item}</li>)}
                        </ul>
                    </div>

                    <div>
                        <h4 style={{ color: 'var(--warning)', marginBottom: '0.5rem' }}>Improve</h4>
                        <ul style={{ color: 'var(--text-secondary)', paddingLeft: '1.5rem' }}>
                            {feedback.needsImprovement?.slice(0, 2).map((item, idx) => <li key={idx}>{item}</li>)}
                        </ul>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <button className="btn btn-primary" onClick={() => generateNextQuestion(metrics)} style={{ padding: '1rem 3rem', fontSize: '1.25rem' }}>
                        ➡️ Next Question
                    </button>
                </div>
            </div>
        );
    }

    if (view === 'completed') {
        const totalMarks = interviewHistory.reduce((acc, h) => {
            const rawScore = (
                (h.metrics.technicalAccuracy || 0) +
                (h.metrics.relevance || 0) +
                (h.metrics.communication || 0) +
                (h.metrics.explanationQuality || 0)
            ) / 4;
            // Scale average metric (0-10) to 2 marks max per question
            return acc + ((rawScore / 10) * 2);
        }, 0);

        const avgTech = (interviewHistory.reduce((acc, h) => acc + (h.metrics.technicalAccuracy || 0), 0) / interviewHistory.length).toFixed(1);
        const avgProj = (interviewHistory.reduce((acc, h) => acc + (h.metrics.relevance || 0), 0) / interviewHistory.length).toFixed(1);
        const avgKnow = (interviewHistory.reduce((acc, h) => acc + (h.metrics.explanationQuality || 0), 0) / interviewHistory.length).toFixed(1);

        const skillArr = profile.skills ? profile.skills.split('\n').filter(Boolean) : [];
        const bestSkill = skillArr.length > 0 ? skillArr[0] : "your core concepts";

        const getRating = (score) => {
            if (score >= 8) return { label: '🟢 Strong', color: 'var(--success)' };
            if (score >= 5) return { label: '🟡 Moderate', color: 'var(--warning)' };
            return { label: '🔴 Below Average', color: 'var(--danger)' };
        };

        const techRating = getRating(avgTech);
        const projRating = getRating(avgProj);
        const knowRating = getRating(avgKnow);

        return (
            <div className="animate-fade-in" style={{ maxWidth: '800px', margin: '0 auto', textAlign: 'center', paddingBottom: '4rem' }}>
                <h1 style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎉 AI Resume Interview Completed</h1>

                <div className="glass-panel" style={{ padding: '3rem', margin: '2rem 0' }}>
                    <h3>Overall Performance (50 Questions Evaluated)</h3>
                    <div style={{ fontSize: '4rem', fontWeight: 'bold', color: 'var(--accent-primary)', margin: '1rem 0' }}>{Math.round(totalMarks)} / 100 Marks</div>

                    <div className="grid grid-cols-2" style={{ textAlign: 'left', marginTop: '2rem', gap: '1rem' }}>
                        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px' }}>
                            <div style={{ color: 'var(--text-secondary)' }}>Technical Knowledge</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{avgTech}/10</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px' }}>
                            <div style={{ color: 'var(--text-secondary)' }}>Total Evaluated</div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                                {interviewHistory.length} Questions
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2" style={{ gap: '2rem', textAlign: 'left' }}>
                    <div className="glass-panel" style={{ padding: '2rem' }}>
                        <h3 style={{ color: 'var(--success)', marginBottom: '1rem' }}>💪 Strongest Resume Areas</h3>
                        <p style={{ color: 'var(--text-secondary)' }}>You demonstrated understanding of {bestSkill} and related technical architectures.</p>
                    </div>
                    <div className="glass-panel" style={{ padding: '2rem' }}>
                        <h3 style={{ color: 'var(--warning)', marginBottom: '1rem' }}>⚠️ Areas to Improve</h3>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            {Math.round(totalMarks) < 50 ? "You skipped or missed points on too many questions. Attempt every question to secure points." : "Focus on deepening the technical complexity of your answers."}
                        </p>
                    </div>
                </div>

                <div className="glass-panel" style={{ padding: '2rem', marginTop: '2rem', textAlign: 'left' }}>
                    <h3 style={{ marginBottom: '1rem' }}>🎯 Interview Readiness: {Math.round(totalMarks)}%</h3>
                    <div style={{ display: 'grid', gap: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--panel-border)' }}>
                            <span>Technical Knowledge</span> <span style={{ color: techRating.color }}>{techRating.label}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--panel-border)' }}>
                            <span>Project Explanation</span> <span style={{ color: projRating.color }}>{projRating.label}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Resume Knowledge</span> <span style={{ color: knowRating.color }}>{knowRating.label}</span>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', marginTop: '3rem' }}>
                    <button className="btn btn-primary" onClick={() => {
                        setInterviewHistory([]);
                        setCoveredTopics({ Skills: false, Projects: false, Internship: false, Education: false, Certifications: false, Behavioral: false });
                        startInterview();
                    }}>🔄 Interview Again</button>
                    <button className="btn btn-secondary" onClick={() => setView('upload')}>📄 Upload Another Resume</button>
                    <button className="btn btn-secondary" onClick={onExit}>🏠 Back to Home</button>
                </div>
            </div>
        );
    }

    return null;
}
