import { useState } from 'react';
import { Shuffle } from 'lucide-react';

const TOPICS = [
    "Self Introduction",
    "HR Interview",
    "Technical Interview",
    "ECE Technical Interview",
    "Data Science",
    "Machine Learning",
    "Artificial Intelligence",
    "Strengths",
    "Weaknesses",
    "Career Goals",
    "Leadership",
    "Team Management",
    "Business Communication",
    "Technology",
    "College Life",
    "Group Discussion",
    "Presentation",
    "Problem Solving",
    "Entrepreneurship",
    "Professional Communication"
];

const RANDOM_PROMPTS = [
    "Explain why teamwork is important in a professional environment.",
    "Tell me about yourself.",
    "What are your strengths?",
    "What are your weaknesses?",
    "Where do you see yourself in five years?",
    "Why should we hire you?",
    "Explain Machine Learning.",
    "Explain Artificial Intelligence.",
    "Describe your project.",
    "How would you handle a conflict with a teammate?",
    "Is AI going to replace human jobs?",
    "Why is communication important?",
    "Describe a challenging problem you solved."
];

export default function Topics({ onSelect }) {
    const playPopSound = () => {
        try {
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.1);

            gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);

            oscillator.connect(gainNode);
            gainNode.connect(audioCtx.destination);

            oscillator.start();
            oscillator.stop(audioCtx.currentTime + 0.1);
        } catch (e) { console.error("Audio API error", e); }
    };

    const handleRandom = () => {
        playPopSound();
        const randomTopic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
        // Add a slight delay so they hear the sound before transition
        setTimeout(() => {
            onSelect(`Discuss: ${randomTopic}`);
        }, 150);
    };

    return (
        <div className="glass-panel" style={{ padding: '3rem', maxWidth: '1000px', margin: '0 auto' }}>
            <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem', textAlign: 'center' }}>Choose Your Practice</h2>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', maxWidth: '800px', margin: '0 auto 3rem auto' }}>
                <button className="category-btn random" onClick={() => onSelect("RESUME_INTERVIEW_MODULE")} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1.5rem', fontSize: '1.25rem' }}>
                    📄 AI Resume Interview
                </button>
                <button className="category-btn random" onClick={handleRandom} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', padding: '1.5rem', fontSize: '1.25rem' }}>
                    <Shuffle size={24} />
                    Random Topic
                </button>
            </div>

            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                {TOPICS.map(topic => {
                    return (
                        <button
                            key={topic}
                            className="category-btn"
                            style={{
                                border: '1px solid var(--accent-primary)',
                                background: 'rgba(59, 130, 246, 0.15)',
                                color: '#ffffff',
                                fontWeight: 'bold',
                                boxShadow: '0 0 15px rgba(59, 130, 246, 0.2)'
                            }}
                            onClick={() => {
                                if (topic === "HR Interview") {
                                    onSelect("HR_INTERVIEW_MODULE");
                                } else if (topic === "Technical Interview") {
                                    onSelect("TECHNICAL_INTERVIEW_MODULE");
                                } else if (topic === "ECE Technical Interview") {
                                    onSelect("ECE_INTERVIEW_MODULE");
                                } else if (topic === "Data Science") {
                                    onSelect("DATA_SCIENCE_INTERVIEW_MODULE");
                                } else {
                                    onSelect(`Discuss: ${topic}`);
                                }
                            }}
                        >
                            {topic}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
