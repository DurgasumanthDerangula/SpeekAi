import { Mic, Activity, Shield, Award } from 'lucide-react';

export default function Home({ onStart }) {
    return (
        <div className="hero-section">
            <div className="glass-panel" style={{ padding: '3rem', marginBottom: '3rem' }}>
                <h1 className="hero-title text-gradient delay-100">
                    Speak Better. Communicate Better. Perform Better.
                </h1>
                <p className="subtext delay-200" style={{ marginBottom: '2rem', fontSize: '1.25rem' }}>
                    Practice impromptu speaking, identify grammar mistakes, improve your vocabulary, and prepare for interviews with AI-powered feedback.
                </p>
                <div className="delay-300" style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                    <button className="btn btn-primary" onClick={onStart}>
                        <Mic size={20} />
                        Start Practice
                    </button>
                    <a href="#how-it-works" className="btn btn-secondary">
                        How It Works
                    </a>
                </div>
            </div>

            <div id="how-it-works" className="grid grid-cols-3 feature-cards delay-300">
                <div className="glass-panel feature-card">
                    <div className="feature-icon"><Mic size={24} /></div>
                    <h3>1. Record</h3>
                    <p className="subtext">Speak on a random or selected topic for 60 seconds.</p>
                </div>
                <div className="glass-panel feature-card">
                    <div className="feature-icon"><Activity size={24} /></div>
                    <h3>2. AI Analysis</h3>
                    <p className="subtext">Our engine detects grammar, vocabulary, and fluency mistakes instantly.</p>
                </div>
                <div className="glass-panel feature-card">
                    <div className="feature-icon"><Shield size={24} /></div>
                    <h3>3. Private & Secure</h3>
                    <p className="subtext">No recordings are saved. Your audio is deleted immediately after analysis.</p>
                </div>
            </div>
        </div>
    );
}
