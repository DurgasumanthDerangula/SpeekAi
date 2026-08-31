import { useState } from 'react';
import { Mic, BarChart2, Shield, Play, Activity } from 'lucide-react';
import { API_URL } from './config';
import Home from './components/Home';
import Topics from './components/Topics';
import Recording from './components/Recording';
import Processing from './components/Processing';
import Results from './components/Results';
import HRInterview from './components/HRInterview';
import TechnicalInterview from './components/TechnicalInterview';
import DataScienceInterview from './components/DataScienceInterview';
import EceInterview from './components/EceInterview';
import ResumeInterview from './components/ResumeInterview';

function App() {
    const [currentView, setCurrentView] = useState('home'); // home, topics, recording, processing, results
    const [selectedTopic, setSelectedTopic] = useState(null);
    const [analysisResult, setAnalysisResult] = useState(null);

    const startPractice = () => setCurrentView('topics');

    const handleTopicSelect = (topic) => {
        if (topic === 'RESUME_INTERVIEW_MODULE') {
            setCurrentView('resume_interview');
        } else if (topic === 'HR_INTERVIEW_MODULE') {
            setCurrentView('hr_interview');
        } else if (topic === 'TECHNICAL_INTERVIEW_MODULE') {
            setCurrentView('technical_interview');
        } else if (topic === 'ECE_INTERVIEW_MODULE') {
            setCurrentView('ece_interview');
        } else if (topic === 'DATA_SCIENCE_INTERVIEW_MODULE') {
            setCurrentView('data_science_interview');
        } else {
            setSelectedTopic(topic);
            setCurrentView('recording');
        }
    };

    const handleRecordingComplete = async (audioBlob, transcriptObj = '', duration = 60) => {
        if (!transcriptObj || transcriptObj.trim() === '') {
            alert("No audio/words detected. Audio is not recorded properly. Please start the practice again.");
            setCurrentView('recording');
            return;
        }

        setCurrentView('processing');
        const formData = new FormData();
        formData.append('audio', audioBlob, 'temp_audio.webm');
        formData.append('topic', selectedTopic);
        formData.append('transcriptText', transcriptObj);
        formData.append('duration', duration);

        try {
            const response = await fetch(`${API_URL}/api/analyze`, {
                method: 'POST',
                body: formData
            });

            if (!response.ok) throw new Error('Analysis failed or backend unreachable');

            const data = await response.json();
            setAnalysisResult(data);
            setCurrentView('results');
        } catch (error) {
            console.error('Analysis error:', error);
            alert("Analysis failed. Audio may not have been recorded properly or the backend is offline. Please start the practice again.");
            setCurrentView('topics');
            setSelectedTopic(null);
        }
    };

    const startOver = () => {
        setAnalysisResult(null);
        setSelectedTopic(null);
        setCurrentView('topics');
    };

    return (
        <>
            <header>
                <div className="logo" onClick={() => setCurrentView('home')} style={{ cursor: 'pointer' }}>
                    <Mic className="text-accent-primary" size={28} />
                    <span>SpeakSmart AI</span>
                </div>
                <nav style={{ display: 'flex', gap: '1rem' }}>
                    {currentView !== 'home' && (
                        <button className="btn btn-secondary" onClick={() => setCurrentView('home')} style={{ padding: '0.5rem 1rem' }}>
                            Exit Practice
                        </button>
                    )}
                </nav>
            </header>

            <main className="container animate-fade-in" key={currentView}>
                {currentView === 'home' && <Home onStart={startPractice} />}
                {currentView === 'topics' && <Topics onSelect={handleTopicSelect} />}
                {currentView === 'recording' && <Recording topic={selectedTopic} onComplete={handleRecordingComplete} />}
                {currentView === 'processing' && <Processing />}
                {currentView === 'results' && <Results data={analysisResult} onFinish={startOver} />}
                {currentView === 'hr_interview' && <HRInterview onExit={() => setCurrentView('topics')} />}
                {currentView === 'technical_interview' && <TechnicalInterview onExit={() => setCurrentView('topics')} />}
                {currentView === 'resume_interview' && <ResumeInterview onExit={() => setCurrentView('topics')} />}
                {currentView === 'ece_interview' && <EceInterview onExit={() => setCurrentView('topics')} />}
                {currentView === 'data_science_interview' && <DataScienceInterview onExit={() => setCurrentView('topics')} />}
            </main>

            <footer style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 'auto', borderTop: '1px solid var(--panel-border)', backgroundColor: 'rgba(11, 15, 25, 0.5)' }}>
                © 2026 <strong style={{ color: '#ffffff', fontSize: '1.2rem', margin: '0 0.3rem', letterSpacing: '0.5px' }}>D. Durga Sumanth</strong> · SpeakSmart AI · All Rights Reserved.
            </footer>
        </>
    );
}

export default App;
