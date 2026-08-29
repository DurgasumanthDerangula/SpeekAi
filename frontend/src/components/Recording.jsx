import { useState, useEffect, useRef } from 'react';
import { Mic, Square, Shield } from 'lucide-react';

export default function Recording({ topic, onComplete }) {
    const [recordingTime, setRecordingTime] = useState(0);
    const [countdown, setCountdown] = useState(3);
    const [isRecording, setIsRecording] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);

    const mediaRecorder = useRef(null);
    const audioChunks = useRef([]);
    const timerRef = useRef(null);
    const startTimeRef = useRef(null);

    useEffect(() => {
        // Preload user-provided MP3s 
        const customTick = new Audio('/countdown-tick.mp3');
        const customStart = new Audio('/countdown-start.mp3');

        const playSound = (type) => {
            try {
                if (type === 'tick') {
                    customTick.currentTime = 0;
                    customTick.play().catch(() => playSynthBeep(600, 0.15)); // Fallback classic beep
                } else {
                    customStart.currentTime = 0;
                    customStart.play().catch(() => playSynthBeep(1200, 0.5)); // Fallback high start beep
                }
            } catch (e) { }
        };

        const playSynthBeep = (freq, duration) => {
            try {
                const audioCtx = window.audioCtx || new (window.AudioContext || window.webkitAudioContext)();
                window.audioCtx = audioCtx;

                const oscillator = audioCtx.createOscillator();
                const gainNode = audioCtx.createGain();

                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);

                gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
                gainNode.gain.linearRampToValueAtTime(0.05, audioCtx.currentTime + 0.01);
                gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime + (duration - 0.05));
                gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + duration);

                oscillator.connect(gainNode);
                gainNode.connect(audioCtx.destination);
                oscillator.start(audioCtx.currentTime);
                oscillator.stop(audioCtx.currentTime + duration);
            } catch (e) { }
        };

        if (countdown > 0) {
            playSound('tick');
            const t = setTimeout(() => setCountdown(c => c - 1), 1000);
            return () => clearTimeout(t);
        } else if (countdown === 0) {
            playSound('start');
            const t = setTimeout(() => setCountdown(c => c - 1), 1000);
            return () => clearTimeout(t);
        } else if (countdown === -1 && !isRecording && !permissionDenied) {
            startRecording();
        }
    }, [countdown]);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorder.current = new MediaRecorder(stream);

            mediaRecorder.current.ondataavailable = (e) => {
                if (e.data.size > 0) audioChunks.current.push(e.data);
            };

            let transcript = '';
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            let recognition = null;

            if (SpeechRecognition) {
                recognition = new SpeechRecognition();
                recognition.continuous = true;
                recognition.interimResults = true;
                recognition.onresult = (event) => {
                    let currentTranscript = '';
                    for (let i = 0; i < event.results.length; i++) {
                        currentTranscript += event.results[i][0].transcript;
                    }
                    transcript = currentTranscript;
                };
                recognition.start();
                mediaRecorder.current.__recognition = recognition;
            }

            mediaRecorder.current.onstop = () => {
                const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
                stream.getTracks().forEach(track => track.stop());
                if (mediaRecorder.current.__recognition) mediaRecorder.current.__recognition.stop();

                const finalDuration = Math.round((Date.now() - startTimeRef.current) / 1000);
                onComplete(audioBlob, transcript, finalDuration || 1);
            };

            startTimeRef.current = Date.now();
            mediaRecorder.current.start();
            setIsRecording(true);

            timerRef.current = setInterval(() => {
                setRecordingTime(t => t + 1);
            }, 1000);
        } catch (err) {
            setPermissionDenied(true);
            console.error("Microphone permission denied or not available", err);
        }
    };

    const stopRecording = () => {
        if (mediaRecorder.current && mediaRecorder.current.state === "recording") {
            mediaRecorder.current.stop();
            clearInterval(timerRef.current);
            setIsRecording(false);
        }
    };

    useEffect(() => {
        return () => {
            if (timerRef.current) clearInterval(timerRef.current);
            if (mediaRecorder.current && mediaRecorder.current.state === "recording") {
                mediaRecorder.current.stop();
            }
        };
    }, []);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    return (
        <div className="practice-view">
            <div className="topic-display text-gradient">{topic.includes("Discuss") ? topic.split(":")[1] : "RANDOM TOPIC"}</div>
            <div className="topic-instruction">"{topic}"</div>

            {permissionDenied ? (
                <div className="glass-panel" style={{ padding: '2rem', color: 'var(--danger)' }}>
                    <h3>Microphone Access Denied</h3>
                    <p>We need microphone access to evaluate your speaking. Please allow permissions in your browser and try again.</p>
                </div>
            ) : (
                <div className="recording-ui">
                    {countdown >= 0 ? (
                        <div style={{ fontSize: '4rem', fontWeight: 'bold' }} className="text-gradient">
                            {countdown > 0 ? countdown : "Let's Go!"}
                        </div>
                    ) : (
                        <>
                            <div className="timer">{formatTime(recordingTime)}</div>

                            <div className={`mic-circle ${isRecording ? 'recording' : ''}`}>
                                <Mic size={48} />
                            </div>

                            {isRecording && (
                                <div className="waveform">
                                    <div className="wave-bar active"></div>
                                    <div className="wave-bar active"></div>
                                    <div className="wave-bar active"></div>
                                    <div className="wave-bar active"></div>
                                    <div className="wave-bar active"></div>
                                    <div className="wave-bar active"></div>
                                    <div className="wave-bar active"></div>
                                    <div className="wave-bar active"></div>
                                </div>
                            )}

                            <button className="btn btn-danger" onClick={stopRecording} style={{ marginTop: '1.5rem', width: '200px' }}>
                                <Square size={20} />
                                STOP RECORDING
                            </button>
                        </>
                    )}

                    <div className="privacy-msg">
                        <Shield size={16} />
                        Your voice is used only for the current analysis and is not stored as a recording.
                    </div>
                </div>
            )}
        </div>
    );
}
