import React, { useState, useEffect, useRef } from 'react';
import { Mic, Square, Shield, RotateCw, ArrowRight, LogOut, CheckCircle, AlertTriangle, MessageSquare, Clock, Gauge, Play, Activity } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import { API_URL } from '../config';

const QUESTION_BANK = {
    Beginner: [
        "Tell me about yourself.",
        "Can you introduce yourself?",
        "What are your strengths?",
        "What are your weaknesses?",
        "Why do you want to join our company?",
        "Why should we hire you?",
        "What are your career goals?",
        "Where do you see yourself in five years?",
        "Why did you choose your course or branch?",
        "Tell me about your college experience.",
        "What are your hobbies and interests?",
        "What motivates you to do your best?",
        "Are you comfortable working in a team?",
        "How do you manage your time?",
        "Are you willing to learn new technologies or skills?"
    ],
    Intermediate: [
        "Tell me about a project you are proud of.",
        "What was the biggest challenge you faced in your project?",
        "How did you solve a difficult problem?",
        "Tell me about a time you worked successfully in a team.",
        "Tell me about a disagreement you had with a teammate and how you handled it.",
        "How do you handle pressure and deadlines?",
        "Tell me about a mistake you made and what you learned from it.",
        "How do you prioritize multiple tasks?",
        "What would you do if you were assigned a task you didn't know how to complete?",
        "How do you respond to constructive criticism?",
        "Tell me about a time when you demonstrated leadership.",
        "What makes you different from other candidates?",
        "How do you keep yourself motivated when a task becomes difficult?",
        "What do you know about our company?",
        "What are your expectations from your first job?"
    ],
    Advanced: [
        "Tell me about a failure that significantly changed the way you approach problems.",
        "Describe a situation where you had to make an important decision with limited information.",
        "Tell me about a time when you disagreed with your manager or team leader. How did you handle it?",
        "If you were given a project with an unrealistic deadline, what would you do?",
        "Describe a situation where you had to convince others to accept your idea.",
        "How would you handle a team member who consistently fails to complete their responsibilities?",
        "If you received two competing job offers, how would you decide which one to accept?",
        "Tell me about a situation where you had to adapt quickly to an unexpected change?",
        "If you were asked to lead a team of people more experienced than you, how would you approach the situation?",
        "Imagine you made a serious mistake that could affect your team or company. What would you do?"
    ]
};

function shuffle(array) {
    const newArr = [...array];
    for (let i = newArr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
    }
    return newArr;
}

export default function HRInterview({ onExit }) {
    const [difficulty, setDifficulty] = useState(null);
    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [metrics, setMetrics] = useState([]); // Array of results for completed screen

    // View states: 'difficulty', 'question', 'processing', 'result', 'completed'
    const [view, setView] = useState('difficulty');

    // Recording states
    const [isRecording, setIsRecording] = useState(false);
    const [timeLeft, setTimeLeft] = useState(180);
    const [recordedChunks, setRecordedChunks] = useState([]);
    const [transcript, setTranscript] = useState('');
    const [recordingDuration, setRecordingDuration] = useState(0); // actual speaking time
    const [hasRecorded, setHasRecorded] = useState(false);

    // UI states
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [analysisError, setAnalysisError] = useState(null);
    const [currentAnalysis, setCurrentAnalysis] = useState(null);

    const mediaRecorderRef = useRef(null);
    const timerRef = useRef(null);
    const startTimeRef = useRef(null);

    const selectDifficulty = (level) => {
        setDifficulty(level);
        setQuestions(shuffle(QUESTION_BANK[level]));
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
            setAnalysisError("No answer detected. Please record your answer before continuing.");
            return;
        }

        if (!transcript || transcript.trim().length === 0) {
            setAnalysisError("We couldn't understand the recording. Please try again.");
            return;
        }

        if (transcript.trim().split(/\s+/).length < 5) {
            // Optional warning, but we still allow continuing, so we'll just process it
            // Actually prompt says: "warn the user: Your answer seems too short.. Still allow them to continue if they choose."
            // We can add a simple confirm dialog for shortness
            if (!window.confirm("Your answer seems too short. Try providing more details. Do you still want to analyze it?")) {
                return;
            }
        }

        setView('processing');

        try {
            const audioBlob = new Blob(recordedChunks, { type: 'audio/webm' });
            const formData = new FormData();
            formData.append('audio', audioBlob, 'temp_audio.webm');
            formData.append('topic', questions[currentIndex]);
            formData.append('transcriptText', transcript);
            formData.append('duration', recordingDuration);

            const response = await fetch(`${API_URL}/api/analyze`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                // If real backend fails, do NOT show fake transcript. We just show an error.
                throw new Error("Backend analysis failed");
            }

            let data = await response.json();

            // Validate WPM explicitly
            const actualWords = transcript.trim().split(/\s+/).length;
            const actualWpm = Math.round((actualWords / recordingDuration) * 60);

            // Adjust data to ensure no fake transcription/data is used
            data.transcript = transcript; // Ensure actual transcript
            if (!data.fluency) data.fluency = {};
            data.fluency.duration = recordingDuration;
            data.fluency.wordsSpoken = actualWords;
            data.fluency.wpm = actualWpm;

            // Extract filler words manually if missing
            const fillers = ['um', 'uh', 'umm', 'basically', 'actually', 'like', 'you know', 'i mean'];
            let detectedFillers = [];
            let totalFillers = 0;
            const lowerTranscript = transcript.toLowerCase();

            fillers.forEach(filler => {
                const regex = new RegExp(`\\b${filler}\\b`, 'g');
                const count = (lowerTranscript.match(regex) || []).length;
                if (count > 0) {
                    detectedFillers.push({ word: filler, count });
                    totalFillers += count;
                }
            });

            data.fillerWords = detectedFillers;
            data.fluency.fillerCount = totalFillers;

            setCurrentAnalysis(data);
            setMetrics(prev => [...prev, data]);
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
                    <h3 style={{ fontSize: '2rem', marginBottom: '1rem' }}>Exit Practice?</h3>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Are you sure you want to exit this interview?</p>
                    <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                        <button className="btn btn-secondary" onClick={() => setShowExitConfirm(false)}>Continue Interview</button>
                        <button className="btn btn-danger" onClick={onExit}>Exit</button>
                    </div>
                </div>
            </div>
        );
    };

    if (view === 'difficulty') {
        return (
            <div className="animate-fade-in" style={{ maxWidth: '900px', margin: '0 auto', textAlign: 'center', padding: '2rem' }}>
                <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>What do you want to practice?</h2>
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem' }}>

                    <div className="glass-panel category-btn" style={{ padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => selectDifficulty('Beginner')}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🟢</div>
                        <h3>Beginner</h3>
                        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1rem', textTransform: 'none', lineHeight: '1.5' }}>Basic HR interview questions suitable for students and freshers.</p>
                    </div>

                    <div className="glass-panel category-btn" style={{ padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => selectDifficulty('Intermediate')}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🟡</div>
                        <h3>Intermediate</h3>
                        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1rem', textTransform: 'none', lineHeight: '1.5' }}>Situational and behavioral HR interview questions.</p>
                    </div>

                    <div className="glass-panel category-btn" style={{ padding: '2rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }} onClick={() => selectDifficulty('Advanced')}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔴</div>
                        <h3>Advanced</h3>
                        <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', fontSize: '1rem', textTransform: 'none', lineHeight: '1.5' }}>Challenging real-world HR interview scenarios.</p>
                    </div>

                </div>
                <div style={{ marginTop: '3rem' }}>
                    <button className="btn btn-secondary" onClick={onExit}>Back to Topics</button>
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
                    <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>Evaluating grammar, vocabulary, and communication skills.</p>
                </div>
            </div>
        );
    }

    if (view === 'result' && currentAnalysis) {
        const d = currentAnalysis;
        let fillerRate = 0;
        if (d.fluency.wordsSpoken > 0) {
            fillerRate = Math.round((d.fluency.fillerCount / d.fluency.wordsSpoken) * 100);
        }

        return (
            <div className="animate-fade-in" style={{ paddingBottom: '4rem', maxWidth: '1000px', margin: '0 auto' }}>
                {renderExitConfirm()}

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <div>
                        <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>HR INTERVIEW — {difficulty.toUpperCase()}</span>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Question {currentIndex + 1} of {questions.length}</div>
                    </div>
                    <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={() => setShowExitConfirm(true)}>
                        <LogOut size={16} style={{ marginRight: '0.5rem' }} /> Exit Practice
                    </button>
                </div>

                <div className="glass-panel score-card">
                    <div className="score-circle" style={{ '--score-pct': `${(d.score / 10) * 100}%` }}>
                        <div className="score-value">{d.score}</div>
                        <div className="score-label">out of 10</div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '2rem' }}>
                        <div style={{ textAlign: 'left', flex: 1 }}>
                            <h4 style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <CheckCircle size={18} /> What You Did Well
                            </h4>
                            <ul style={{ listStyle: 'none', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
                                {d.feedback?.well?.map((item, i) => <li key={i}>• {item}</li>)}
                            </ul>
                        </div>
                        <div style={{ textAlign: 'left', flex: 1 }}>
                            <h4 style={{ color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <AlertTriangle size={18} /> Needs Improvement
                            </h4>
                            <ul style={{ listStyle: 'none', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
                                {d.feedback?.improve?.map((item, i) => <li key={i}>• {item}</li>)}
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2" style={{ marginTop: '2rem' }}>
                    <div className="glass-panel" style={{ padding: '2rem' }}>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                            <MessageSquare size={20} className="text-accent-primary" /> Your Answer
                        </h3>
                        <p className="transcript-box">«"{d.transcript}"»</p>
                    </div>

                    <div className="glass-panel" style={{ padding: '2rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>Speaking Pace & Details</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Speaking Time:</span>
                                <strong>{d.fluency.duration} sec</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Words Spoken:</span>
                                <strong>{d.fluency.wordsSpoken}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Speaking Pace:</span>
                                <strong>{d.fluency.wpm} WPM</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Relevance Score:</span>
                                <strong>{d.relevance?.score || 'N/A'} / 10</strong>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-2" style={{ marginTop: '2rem' }}>
                    <div className="glass-panel" style={{ padding: '2rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>Grammar Corrections</h3>
                        {d.grammar && d.grammar.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                {d.grammar.map((item, idx) => (
                                    <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px' }}>
                                        <div style={{ marginBottom: '0.5rem' }}><strong>You Said:</strong> <span className="wrong" style={{ color: 'var(--danger)' }}>{item.original}</span></div>
                                        <div style={{ marginBottom: '0.5rem' }}><strong>Better Version:</strong> <span className="correct" style={{ color: 'var(--success)' }}>{item.better}</span></div>
                                        <div><strong>Why:</strong> <span style={{ color: 'var(--text-secondary)' }}>{item.explanation}</span></div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="subtext">No significant grammar mistakes detected!</p>
                        )}
                    </div>

                    <div className="glass-panel" style={{ padding: '2rem' }}>
                        <h3 style={{ marginBottom: '1rem' }}>Filler Words</h3>
                        {d.fillerWords && d.fillerWords.length > 0 ? (
                            <>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
                                    <span><strong>Filler Words:</strong> {d.fluency.fillerCount}</span>
                                    <span><strong>Filler Rate:</strong> {fillerRate}%</span>
                                </div>
                                <div style={{ gap: '0.5rem', display: 'flex', flexWrap: 'wrap' }}>
                                    {d.fillerWords.map((item, idx) => (
                                        <span key={idx} className="pill pill-danger">
                                            {item.word} → {item.count}
                                        </span>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <p className="subtext" style={{ color: 'var(--success)' }}>Excellent! No significant filler words detected.</p>
                        )}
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
                        <LogOut size={20} /> Exit Practice
                    </button>
                </div>
            </div>
        );
    }

    if (view === 'completed') {
        const avgScore = metrics.length > 0 ? (metrics.reduce((acc, m) => acc + parseFloat(m.score), 0) / metrics.length).toFixed(1) : 0;

        return (
            <div className="animate-fade-in" style={{ paddingBottom: '4rem', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
                <h2 style={{ fontSize: '3rem', marginBottom: '1rem', color: 'var(--accent-primary)' }}>🎉 {difficulty} HR Interview Completed!</h2>
                <h3 style={{ fontSize: '1.5rem', marginBottom: '3rem', color: 'var(--text-secondary)' }}>Questions Completed: {questions.length}/{questions.length}</h3>

                <div className="glass-panel score-card" style={{ padding: '3rem' }}>
                    <h3 style={{ marginBottom: '2rem' }}>Final Interview Performance</h3>
                    <div className="score-circle" style={{ '--score-pct': `${(avgScore / 10) * 100}%`, margin: '0 auto 2rem' }}>
                        <div className="score-value">{avgScore}</div>
                        <div className="score-label">Avg Score</div>
                    </div>

                    <div style={{ margin: '2rem 0', padding: '1.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '8px', textAlign: 'left' }}>
                        <h4 style={{ color: 'var(--success)', marginBottom: '0.5rem' }}>Your Strength</h4>
                        <p style={{ color: 'var(--text-secondary)' }}>Your overall engagement with the questions was solid, showing great potential.</p>

                        <h4 style={{ color: 'var(--warning)', marginBottom: '0.5rem', marginTop: '1.5rem' }}>Main Area to Improve</h4>
                        <p style={{ color: 'var(--text-secondary)' }}>Focus on pacing your answers and minimizing filler words for a more professional delivery.</p>

                        <h4 style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem', marginTop: '1.5rem' }}>Recommended Next Step</h4>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            {difficulty === 'Beginner' ? "Try the Intermediate HR Interview." : difficulty === 'Intermediate' ? "Challenge yourself with the Advanced HR Interview!" : "Keep practicing Advanced questions to perfect your delivery."}
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginTop: '3rem' }}>
                    <button className="btn btn-secondary" onClick={() => selectDifficulty(difficulty)}>Practice Again</button>
                    {difficulty === 'Beginner' && <button className="btn btn-primary" onClick={() => selectDifficulty('Intermediate')}>Try Intermediate</button>}
                    {difficulty === 'Intermediate' && <button className="btn btn-primary" onClick={() => selectDifficulty('Advanced')}>Try Advanced</button>}
                    <button className="btn btn-secondary" onClick={onExit}>Back to Practice</button>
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
                    <span style={{ color: 'var(--accent-primary)', fontWeight: 'bold' }}>HR INTERVIEW — {difficulty.toUpperCase()}</span>
                    <div style={{ fontSize: '1rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Question {currentIndex + 1} of {questions.length}</div>
                </div>
                <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem' }} onClick={() => setShowExitConfirm(true)}>
                    <LogOut size={16} style={{ marginRight: '0.5rem' }} /> Exit Practice
                </button>
            </div>

            <div style={{ marginBottom: '3rem', textAlign: 'center' }}>
                <h1 style={{ fontSize: '2.5rem', fontWeight: 'bold', lineHeight: '1.4' }}>
                    &gt; {questions[currentIndex]}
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
                    <div style={{ fontSize: '1.5rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'center', gap: '1rem', alignItems: 'center' }}>
                        🎙️ No recording yet
                    </div>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>Start recording and answer the question to receive your AI analysis.</p>
                    <div style={{ fontSize: '4rem', fontWeight: 'bold', fontFamily: 'monospace', color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                        03:00
                    </div>
                    <button className="btn btn-primary" onClick={startRecording} style={{ width: '100%', maxWidth: '300px', padding: '1.25rem', fontSize: '1.25rem' }}>
                        <Mic size={24} /> 🎙️ Start Recording
                    </button>
                </div>
            )}

            {isRecording && (
                <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', borderColor: 'var(--danger)' }}>
                    <div className="timer" style={{ fontSize: '4rem', fontWeight: 'bold', fontFamily: 'monospace', color: 'var(--text-primary)', marginBottom: '1rem' }}>
                        {formatTime(timeLeft)}
                    </div>
                    <div style={{ color: 'var(--danger)', fontSize: '1.25rem', fontWeight: 'bold', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                        <div className="mic-circle recording" style={{ width: '24px', height: '24px' }}></div>
                        🔴 Recording... {formatTime(timeLeft)}
                    </div>
                    <div className="waveform" style={{ margin: '0 auto 2rem', justifyContent: 'center' }}>
                        <div className="wave-bar active"></div>
                        <div className="wave-bar active"></div>
                        <div className="wave-bar active"></div>
                        <div className="wave-bar active"></div>
                        <div className="wave-bar active"></div>
                        <div className="wave-bar active"></div>
                    </div>
                    <button className="btn btn-danger" onClick={stopRecording} style={{ width: '100%', maxWidth: '300px', padding: '1.25rem', fontSize: '1.25rem' }}>
                        <Square size={24} /> ⏹ Stop Answer
                    </button>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '1rem', fontSize: '0.875rem' }}>You have a maximum of 180 seconds. Stop whenever you are finished.</p>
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
