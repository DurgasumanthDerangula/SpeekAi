import { BrainCircuit } from 'lucide-react';

export default function Processing() {
    return (
        <div className="processing-view">
            <div className="loader"></div>
            <h2 style={{ marginBottom: '1rem' }} className="text-gradient">Analyzing Your Speech...</h2>
            <p className="subtext" style={{ maxWidth: '400px', textAlign: 'center' }}>
                Our AI is processing your audio, transcribing the text, and analyzing your grammar, vocabulary, and fluency.
                Audio data will be permanently discarded after this step.
            </p>
        </div>
    );
}
