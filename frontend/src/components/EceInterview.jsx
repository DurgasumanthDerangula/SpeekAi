import React, { useState, useRef } from 'react';
import { Mic, Square, Shield, RotateCw, ArrowRight, LogOut, CheckCircle, AlertTriangle, MessageSquare, Clock, Gauge, Activity, Code, Database, Network, Cpu, Layout, Layers, Terminal, BarChart } from 'lucide-react';
import { ECE_QUESTIONS } from '../data/eceQuestions';
import { API_URL } from '../config';

export default function EceInterview({ onExit }) {
    const [view, setView] = useState('category'); // category, difficulty, question, processing, result, completed
    const [category, setCategory] = useState(null);
    const [difficulty, setDifficulty] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [metrics, setMetrics] = useState([]);

    // Recording states
    const [isRecording, setIsRecording] = useState(false);
    const [timeLeft, setTimeLeft] = useState(180);
    const [recordedChunks, setRecordedChunks] = useState([]);
    const [transcript, setTranscript] = useState('');
    const [recordingDuration, setRecordingDuration] = useState(0);
    const [hasRecorded, setHasRecorded] = useState(false);

    // UI states
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [analysisError, setAnalysisError] = useState(null);
    const [currentAnalysis, setCurrentAnalysis] = useState(null);

    const mediaRecorderRef = useRef(null);
    const timerRef = useRef(null);
    const startTimeRef = useRef(null);

    const CATEGORIES = [
        { id: 'DigitalElectronics', label: '🔌 Digital Electronics', icon: <Cpu size={32} /> },
        { id: 'AnalogElectronics', label: '⚡ Analog Electronics', icon: <Activity size={32} /> },
        { id: 'CommunicationSystems', label: '📡 Communication Systems', icon: <Network size={32} /> },
        { id: 'Microprocessors', label: '🧠 Microprocessors & Microcontrollers', icon: <Cpu size={32} /> },
        { id: 'EmbeddedSystems', label: '🔧 Embedded Systems', icon: <Terminal size={32} /> },
        { id: 'ElectronicDevices', label: '🔋 Electronic Devices', icon: <Database size={32} /> },
        { id: 'SignalsSystems', label: '📐 Signals & Systems', icon: <Layers size={32} /> },
        { id: 'ControlSystems', label: '🎛️ Control Systems', icon: <Gauge size={32} /> },
        { id: 'VLSI', label: '🖥️ VLSI', icon: <Layout size={32} /> },
        { id: 'IoT', label: '🔗 IoT', icon: <Network size={32} /> },
        { id: 'ElectromagneticTheory', label: '🛰️ Electromagnetic Theory', icon: <Activity size={32} /> },
        { id: 'Mixed', label: '🎯 Mixed ECE Interview', icon: <Code size={32} /> }
    ];

    const categoryNames = {
        DigitalElectronics: "Digital Electronics",
        AnalogElectronics: "Analog Electronics",
        CommunicationSystems: "Communication Systems",
        Microprocessors: "Microprocessors & Microcontrollers",
        EmbeddedSystems: "Embedded Systems",
        ElectronicDevices: "Electronic Devices",
        SignalsSystems: "Signals & Systems",
        ControlSystems: "Control Systems",
        VLSI: "VLSI",
        IoT: "IoT",
        ElectromagneticTheory: "Electromagnetic Theory"
    };

    const shuffle = (array) => {
        const newArr = [...array];
        for (let i = newArr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
        }
        return newArr;
    };

    const handleCategorySelect = (selectedId) => {
        setCategory(selectedId);
        setView('difficulty');
    };

    const handleDifficultySelect = (selectedDiff) => {
        setDifficulty(selectedDiff);

        let selectedQuestions = [];
        if (category === 'Mixed') {
            const allCats = Object.keys(ECE_QUESTIONS);
            let pool = [];
            allCats.forEach(cat => {
                const catQ = ECE_QUESTIONS[cat][selectedDiff].map(q => ({ text: q, category: cat, label: categoryNames[cat] }));
                pool = pool.concat(catQ);
            });
            // Shuffle and pick 25 for mixed
            selectedQuestions = shuffle(pool).slice(0, 25);
        } else {
            selectedQuestions = shuffle(ECE_QUESTIONS[category][selectedDiff]).map(q => ({ text: q, category, label: categoryNames[category] }));
        }

        setQuestions(selectedQuestions);
        setCurrentIndex(0);
        setMetrics([]);
        setView('question');
        resetRecordingState();
    };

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
                if (mediaRecorderRef.current.__recognition) {
                    mediaRecorderRef.current.__recognition.stop();
                }
                const actualDuration = Math.round((Date.now() - startTimeRef.current) / 1000);

                setRecordedChunks(localChunks);
                setTranscript(currentTranscript);
                setRecordingDuration(actualDuration || 1);
                setHasRecorded(true);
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
            setAnalysisError("Microphone access is required to record your answer. Please allow microphone permission and try again.");
            console.error("Microphone permission denied", err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            mediaRecorderRef.current.stop();
            clearInterval(timerRef.current);
            setIsRecording(false);
        }
    };

    const analyzeAnswer = async () => {
        if (!hasRecorded) {
            setAnalysisError("No answer recorded yet. Start recording to answer this question.");
            return;
        }

        if (!transcript || transcript.trim().length === 0) {
            setAnalysisError("We couldn't understand the recording. Please try again.");
            return;
        }

        setView('processing');

        try {
            const audioBlob = new Blob(recordedChunks, { type: 'audio/webm' });
            const formData = new FormData();
            formData.append('audio', audioBlob, 'temp_audio.webm');
            formData.append('topic', questions[currentIndex].label);
            formData.append('question', questions[currentIndex].text);
            formData.append('transcriptText', transcript);
            formData.append('duration', recordingDuration);

            const response = await fetch(`${API_URL}/api/analyze-technical`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error("Backend analysis failed");
            }

            let data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            setCurrentAnalysis(data);
            setMetrics(prev => [...prev, data.metrics]);
            setView('result');

        } catch (e) {
            console.error("Analysis Error:", e);
            setAnalysisError("Failed to analyze the recording. Make sure the backend is running. We will not use a fake transcript.");
            setView('question');
        }
    };

    const handleNextQuestion = () => {
        if (currentIndex + 1 < questions.length) {
            setCurrentIndex(prev => prev + 1);
            resetRecordingState();
            setView('question');
        } else {
            setView('completed');
        }
    };

    const handlePracticeAgain = () => {
        resetRecordingState();
        setView('question');
    };

    const renderExitConfirm = () => {
        if (!showExitConfirm) return null;
        return (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="glass-panel" style={{ padding: '3rem', maxWidth: '500px', textAlign: 'center' }}>
                    <h3 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Exit Interview?</h3>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Your current interview progress will be lost.</p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                        <button className="btn btn-secondary" onClick={() => setShowExitConfirm(false)}>Continue Interview</button>
                        <button className="btn btn-danger" onClick={() => {
                            setShowExitConfirm(false);
                            setView('category');
                        }}>Exit</button>
                    </div>
                </div>
            </div>
        );
    };

    if (view === 'category') {
        return (
            <div className="animate-fade-in" style={{ maxWidth: '1000px', margin: '0 auto', textAlign: 'center', padding: '2rem' }}>
                <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>Choose Your ECE Technical Topic</h2>
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem' }}>
                    {CATEGORIES.map(cat => (
                        <div key={cat.id} className="glass-panel category-btn" style={{ padding: '1.5rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => handleCategorySelect(cat.id)}>
                            <div style={{ color: 'var(--accent-primary)', marginBottom: '1rem' }}>{cat.icon}</div>
                            <h3 style={{ fontSize: '1.2rem', textAlign: 'center' }}>{cat.label}</h3>
                        </div>
                    ))}
                </div>
                <div style={{ marginTop: '3rem' }}>
                    <button className="btn btn-secondary" onClick={onExit}>Back to Topics</button>
                </div>
            </div>
        );
    }

    if (view === 'difficulty') {
        const catLabel = CATEGORIES.find(c => c.id === category)?.label || category;
        return (
            <div className="animate-fade-in" style={{ maxWidth: '900px', margin: '0 auto', textAlign: 'center', padding: '2rem' }}>
                <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>{catLabel}</h2>
                <h3 style={{ fontSize: '1.5rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>Choose Difficulty</h3>

                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>
                    <div className="glass-panel category-btn" style={{ padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => handleDifficultySelect('Beginner')}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🟢</div>
                        <h3>Beginner</h3>
                    </div>
                    <div className="glass-panel category-btn" style={{ padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => handleDifficultySelect('Intermediate')}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🟡</div>
                        <h3>Intermediate</h3>
                    </div>
                    <div className="glass-panel category-btn" style={{ padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => handleDifficultySelect('Advanced')}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔴</div>
                        <h3>Advanced</h3>
                    </div>
                </div>
                <div style={{ marginTop: '3rem' }}>
                    <button className="btn btn-secondary" onClick={() => setView('category')}>Back to Categories</button>
                </div>
            </div>
        );
    }

    if (view === 'processing') {
        return (
            <div className="practice-view animate-fade-in">
                <div className="processing-loader">
                    <div className="spinner"></div>
                    <h2 className="text-gradient">Analyzing your answer...</h2>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>Evaluating technical accuracy, explanation quality, and communication skills.</p>
                </div>
            </div>
        );
    }

    const currentQ = questions[currentIndex];

    if (view === 'result' && currentAnalysis) {
        const { metrics: resMetrics, feedback, speech, transcript: resTranscript } = currentAnalysis;

        return (
            <div className="animate-fade-in" style={{ paddingBottom: '4rem', maxWidth: '1000px', margin: '0 auto' }}>
                {renderExitConfirm()}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <div>
                        <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>ECE TECHNICAL INTERVIEW</span>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Question {currentIndex + 1} of {questions.length} • {currentQ.label}</div>
                    </div>
                    <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={() => setShowExitConfirm(true)}>
                        <LogOut size={16} style={{ marginRight: '0.5rem' }} /> Exit Interview
                    </button>
                </div>

                <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem', borderColor: feedback.status === 'correct' ? 'var(--success)' : feedback.status === 'partial' ? 'var(--warning)' : 'var(--danger)' }}>
                    <h3 style={{ marginBottom: '1rem' }}>Better / Expected Answer</h3>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                        {feedback.status === 'correct' ? <CheckCircle className="text-success" size={24} /> : feedback.status === 'partial' ? <AlertTriangle className="text-warning" size={24} /> : <AlertTriangle className="text-danger" size={24} />}
                        <div>
                            <p style={{ fontWeight: 'bold', marginBottom: '0.5rem', color: feedback.status === 'correct' ? 'var(--success)' : feedback.status === 'partial' ? 'var(--warning)' : 'var(--danger)' }}>
                                {feedback.message}
                            </p>
                            <p style={{ color: 'var(--text-secondary)', lineHeight: '1.6' }}>{feedback.correctExplanation}</p>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2" style={{ gap: '2rem' }}>
                    <div className="glass-panel" style={{ padding: '2rem' }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                            <MessageSquare size={20} className="text-accent-primary" /> Your Answer
                        </h3>
                        <p className="transcript-box">«"{resTranscript}"»</p>

                        <h3 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Speech Analysis</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px' }}>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Speaking Time</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{speech.duration} sec</div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px' }}>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Words</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{speech.wordsSpoken}</div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px' }}>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Speaking Pace</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{speech.wpm} WPM</div>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px' }}>
                                <div style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Filler Words</div>
                                <div style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>{speech.fillerCount}</div>
                            </div>
                        </div>
                    </div>

                    <div className="glass-panel score-card" style={{ padding: '2rem' }}>
                        <h3 style={{ marginBottom: '1.5rem', textAlign: 'center' }}>Analysis Scores</h3>

                        <div className="score-circle" style={{ '--score-pct': `${(resMetrics.overall / 10) * 100}%`, margin: '0 auto 2rem', width: '100px', height: '100px', fontSize: '1.5rem' }}>
                            <div className="score-value" style={{ fontSize: '1.5rem' }}>{resMetrics.overall}</div>
                            <div className="score-label" style={{ fontSize: '0.75rem' }}>Overall</div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {[
                                { label: 'Technical Knowledge', val: resMetrics.technicalAccuracy },
                                { label: 'Concept Understanding', val: resMetrics.conceptUnderstanding },
                                { label: 'Relevance', val: resMetrics.relevance },
                                { label: 'Explanation', val: resMetrics.explanationQuality },
                                { label: 'Communication', val: resMetrics.communication },
                                { label: 'Grammar', val: resMetrics.grammar },
                                { label: 'Fluency', val: resMetrics.fluency },
                                { label: 'Filler Control', val: resMetrics.fillerControl }
                            ].map((stat, i) => (
                                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.03)', borderRadius: '4px' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>{stat.label}</span>
                                    <strong style={{ color: stat.val >= 8 ? 'var(--success)' : stat.val >= 5 ? 'var(--warning)' : 'var(--danger)' }}>{stat.val} / 10</strong>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="glass-panel" style={{ padding: '2rem', marginBottom: '2rem' }}>
                    <h3 style={{ marginBottom: '1.5rem' }}>Personalized Feedback</h3>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <h4 style={{ color: 'var(--success)', marginBottom: '0.5rem' }}>What You Did Well</h4>
                        <ul style={{ color: 'var(--text-secondary)', paddingLeft: '1.5rem', listStyleType: 'disc' }}>
                            {feedback.whatYouDidWell?.map((item, idx) => (
                                <li key={idx} style={{ marginBottom: '0.25rem' }}>{item}</li>
                            ))}
                        </ul>
                    </div>

                    <div style={{ marginBottom: '1.5rem' }}>
                        <h4 style={{ color: 'var(--warning)', marginBottom: '0.5rem' }}>Needs Improvement</h4>
                        <ul style={{ color: 'var(--text-secondary)', paddingLeft: '1.5rem', listStyleType: 'disc' }}>
                            {feedback.needsImprovement?.map((item, idx) => (
                                <li key={idx} style={{ marginBottom: '0.25rem' }}>{item}</li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h4 style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>Interview Tip</h4>
                        <p style={{ color: 'var(--text-secondary)' }}>{feedback.interviewTip}</p>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginTop: '3rem' }}>
                    <button className="btn btn-secondary" onClick={handlePracticeAgain} style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
                        <RotateCw size={20} /> Practice Again
                    </button>
                    <button className="btn btn-primary" onClick={handleNextQuestion} style={{ padding: '1rem 2rem', fontSize: '1.1rem' }}>
                        Next Question <ArrowRight size={20} />
                    </button>
                    <button className="btn btn-danger" onClick={() => setShowExitConfirm(true)} style={{ padding: '1rem 2rem', fontSize: '1.1rem', backgroundColor: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)' }}>
                        <LogOut size={20} /> Exit Interview
                    </button>
                </div>
            </div>
        );
    }

    if (view === 'completed') {
        const overallScore = metrics.length > 0 ? (metrics.reduce((acc, m) => acc + m.overall, 0) / metrics.length).toFixed(1) : 0;
        const avgTechAcc = metrics.length > 0 ? (metrics.reduce((acc, m) => acc + m.technicalAccuracy, 0) / metrics.length).toFixed(1) : 0;

        return (
            <div className="animate-fade-in" style={{ paddingBottom: '4rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
                <h2 style={{ fontSize: '3rem', marginBottom: '1rem', color: 'var(--accent-primary)' }}>🎉 ECE Technical Interview Completed!</h2>

                <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>
                    {category === 'Mixed' ? 'Mixed ECE Interview' : categoryNames[category]} — {difficulty}
                </h3>
                <h3 style={{ fontSize: '1.25rem', marginBottom: '3rem', color: 'var(--text-secondary)' }}>
                    25/25 Questions Completed
                </h3>

                <div className="glass-panel score-card" style={{ padding: '3rem', marginBottom: '2rem' }}>
                    <h3 style={{ marginBottom: '2rem' }}>Overall Score: {overallScore}/10</h3>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'left', marginBottom: '3rem' }}>
                        {[
                            { label: 'Technical Knowledge', key: 'technicalAccuracy' },
                            { label: 'Concept Understanding', key: 'conceptUnderstanding' },
                            { label: 'Relevance', key: 'relevance' },
                            { label: 'Explanation', key: 'explanationQuality' },
                            { label: 'Communication', key: 'communication' },
                            { label: 'Grammar', key: 'grammar' },
                            { label: 'Fluency', key: 'fluency' },
                            { label: 'Filler Control', key: 'fillerControl' }
                        ].map(k => {
                            const avgVal = metrics.length > 0 ? (metrics.reduce((acc, m) => acc + m[k.key], 0) / metrics.length).toFixed(1) : 0;
                            return (
                                <div key={k.key} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem', background: 'rgba(255,255,255,0.02)', borderRadius: '4px' }}>
                                    <span style={{ color: 'var(--text-secondary)' }}>{k.label}</span>
                                    <strong>{avgVal}/10</strong>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ textAlign: 'left', padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px' }}>
                        <h4 style={{ color: 'var(--success)', marginBottom: '0.5rem' }}>🏆 Strongest Area</h4>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                            {avgTechAcc >= 8 ? `Strong understanding of ${categoryNames[category]} fundamentals.` : 'Good communication skills.'}
                        </p>

                        <h4 style={{ color: 'var(--warning)', marginBottom: '0.5rem' }}>📚 Needs Improvement</h4>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                            {avgTechAcc < 8 ? `Improve your understanding of core concepts and technical definitions.` : 'Focus on reducing filler words and pacing your answer.'}
                        </p>

                        <h4 style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>🎯 Recommended Next Step</h4>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            {difficulty === 'Beginner' ? `Try ${categoryNames[category]} Intermediate.` : difficulty === 'Intermediate' ? `Try ${categoryNames[category]} Advanced.` : 'Continue practicing Mixed ECE Interviews.'}
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '1rem', marginTop: '2rem' }}>
                    <button className="btn btn-secondary" onClick={() => handleDifficultySelect(difficulty)}>Practice Again</button>
                    {difficulty === 'Beginner' && <button className="btn btn-primary" onClick={() => handleDifficultySelect('Intermediate')}>Next Difficulty</button>}
                    {difficulty === 'Intermediate' && <button className="btn btn-primary" onClick={() => handleDifficultySelect('Advanced')}>Next Difficulty</button>}
                    <button className="btn btn-secondary" onClick={() => setView('category')}>Choose Another Topic</button>
                </div>
            </div>
        );
    }

    // Default: view === 'question'
    return (
        <div className="practice-view animate-fade-in" style={{ paddingBottom: '3rem', maxWidth: '800px', margin: '0 auto' }}>
            {renderExitConfirm()}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div>
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold', fontSize: '1.25rem' }}>
                        ECE Technical Interview
                    </span>
                    <div style={{ color: 'var(--text-primary)', fontSize: '1rem', marginTop: '0.25rem' }}>
                        {currentQ.label} — {difficulty}
                    </div>
                </div>
                <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={() => setShowExitConfirm(true)}>
                    <LogOut size={16} style={{ marginRight: '0.5rem' }} /> Exit Interview
                </button>
            </div>

            <div style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>
                <strong>Question {currentIndex + 1} of {questions.length}</strong>
                <div style={{ marginTop: '0.5rem', width: '100%', height: '8px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${((currentIndex + 1) / questions.length) * 100}%`, height: '100%', backgroundColor: 'var(--accent-primary)', transition: 'width 0.3s ease' }}></div>
                </div>
            </div>

            <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
                <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', lineHeight: '1.4' }}>
                    &gt; {currentQ.text}
                </h1>
            </div>

            {analysisError && (
                <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '1rem', borderRadius: '8px', marginBottom: '2rem' }}>
                    <AlertTriangle size={18} style={{ display: 'inline', marginRight: '0.5rem' }} />
                    {analysisError}
                </div>
            )}

            {!isRecording && !hasRecorded && (
                <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
                    <h3 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Maximum Answer Time</h3>
                    <div style={{ fontSize: '4rem', fontWeight: 'bold', fontFamily: 'monospace', color: 'var(--text-primary)', marginBottom: '2rem' }}>
                        03:00
                    </div>
                    <button className="btn btn-primary" onClick={startRecording} style={{ width: '100%', maxWidth: '300px', padding: '1.25rem', fontSize: '1.25rem' }}>
                        <Mic size={24} /> 🎙️ Start Recording
                    </button>
                </div>
            )}

            {isRecording && (
                <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', borderColor: 'var(--danger)' }}>
                    <h3 style={{ marginBottom: '1rem', color: 'var(--text-secondary)' }}>Maximum Answer Time</h3>
                    <div className="timer" style={{ fontSize: '4rem', fontWeight: 'bold', fontFamily: 'monospace', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                        {formatTime(timeLeft)}
                    </div>
                    <div style={{ color: 'var(--danger)', fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <div className="mic-circle recording" style={{ width: '24px', height: '24px' }}></div>
                        🔴 Recording — {formatTime(timeLeft)}
                    </div>
                    <div className="waveform" style={{ margin: '0 auto 2rem', justifyContent: 'center' }}>
                        {[...Array(6)].map((_, i) => <div key={i} className="wave-bar active"></div>)}
                    </div>
                    <button className="btn btn-danger" onClick={stopRecording} style={{ width: '100%', maxWidth: '300px', padding: '1.25rem', fontSize: '1.25rem' }}>
                        <Square size={24} /> ⏹ Stop Answer
                    </button>
                </div>
            )}

            {!isRecording && hasRecorded && (
                <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', borderColor: 'var(--success)' }}>
                    <CheckCircle size={48} className="text-success" style={{ margin: '0 auto 1rem' }} />
                    <h3 style={{ color: 'var(--success)', fontSize: '1.5rem', marginBottom: '0.5rem' }}>Answer Recorded ✓</h3>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.1rem' }}>
                        <strong>Speaking Time:</strong> {recordingDuration} seconds
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
                        <button className="btn btn-secondary" onClick={startRecording}>
                            <RotateCw size={20} /> Re-record
                        </button>
                        <button className="btn btn-primary" onClick={analyzeAnswer}>
                            <Activity size={20} /> Analyze My Answer
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
