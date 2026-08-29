import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { RotateCw, CheckCircle, AlertTriangle, MessageSquare, Clock, Gauge, Award } from 'lucide-react';

export default function Results({ data, onFinish }) {
    if (!data) return null;

    return (
        <div className="animate-fade-in" style={{ paddingBottom: '4rem' }}>
            <h2 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '2rem' }}>Your Performance</h2>

            <div className="glass-panel score-card">
                <div className="score-circle" style={{ '--score-pct': `${(data.score / 10) * 100}%` }}>
                    <div className="score-value">{data.score}</div>
                    <div className="score-label">out of 10</div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '2rem' }}>
                    <div style={{ textAlign: 'left' }}>
                        <h4 style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <CheckCircle size={18} /> What You Did Well
                        </h4>
                        <ul style={{ listStyle: 'none', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
                            {data.feedback.well.map((item, i) => <li key={i}>• {item}</li>)}
                        </ul>
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <h4 style={{ color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <AlertTriangle size={18} /> Needs Improvement
                        </h4>
                        <ul style={{ listStyle: 'none', marginTop: '0.5rem', color: 'var(--text-secondary)' }}>
                            {data.feedback.improve.map((item, i) => <li key={i}>• {item}</li>)}
                        </ul>
                    </div>
                </div>
                <div style={{ marginTop: '2rem', background: 'rgba(59, 130, 246, 0.1)', padding: '1rem', borderRadius: '8px' }}>
                    <strong>Recommended:</strong> {data.feedback.recommended}
                </div>
            </div>

            <div className="grid grid-cols-2" style={{ marginTop: '2rem' }}>
                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                        <MessageSquare size={20} className="text-accent-primary" /> Your Speech
                    </h3>
                    <p className="transcript-box">«"{data.transcript}"»</p>
                </div>

                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>Topic Relevance</h3>
                    <div style={{ display: 'flex', alignItems: 'end', gap: '1rem', marginBottom: '1rem' }}>
                        <span style={{ fontSize: '2.5rem', fontWeight: 'bold' }}>{data.relevance.score}</span>
                        <span style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>/ 10</span>
                    </div>
                    <p className="subtext">{data.relevance.feedback}</p>
                </div>
            </div>

            {/* Charts */}
            <div className="glass-panel" style={{ padding: '2rem', marginTop: '2rem' }}>
                <h3 style={{ marginBottom: '2rem' }}>Performance Analytics</h3>
                <div className="charts-grid">
                    <div className="chart-container">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data.radar}>
                                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-secondary)' }} />
                                <Radar name="Score" dataKey="A" stroke="var(--accent-primary)" fill="var(--accent-primary)" fillOpacity={0.5} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="chart-container" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignContent: 'center' }}>
                        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)' }}>
                            <Clock size={24} className="text-accent-primary" style={{ margin: '0 auto 0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{data.fluency.duration}s</div>
                            <div className="subtext" style={{ fontSize: '0.875rem' }}>Speaking Time</div>
                        </div>
                        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)' }}>
                            <MessageSquare size={24} className="text-accent-secondary" style={{ margin: '0 auto 0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{data.fluency.wordsSpoken}</div>
                            <div className="subtext" style={{ fontSize: '0.875rem' }}>Words Spoken</div>
                        </div>
                        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)' }}>
                            <Gauge size={24} className="text-accent-tertiary" style={{ margin: '0 auto 0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{data.fluency.wpm}</div>
                            <div className="subtext" style={{ fontSize: '0.875rem' }}>Words Per Minute</div>
                        </div>
                        <div className="glass-panel" style={{ padding: '1.5rem', textAlign: 'center', background: 'rgba(255,255,255,0.02)' }}>
                            <AlertTriangle size={24} className="text-warning" style={{ margin: '0 auto 0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{data.fluency.fillerCount}</div>
                            <div className="subtext" style={{ fontSize: '0.875rem' }}>Filler Words</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2" style={{ marginTop: '2rem' }}>
                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>Grammar Mistakes</h3>
                    {data.grammar.length === 0 ? (
                        <p className="subtext">No major grammar mistakes detected!</p>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>You Said</th>
                                        <th>Better Version</th>
                                        <th>Explanation</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.grammar.map((item, idx) => (
                                        <tr key={idx}>
                                            <td className="wrong">{item.original}</td>
                                            <td className="correct">{item.better}</td>
                                            <td className="subtext" style={{ fontSize: '0.875rem' }}>{item.explanation}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="glass-panel" style={{ padding: '2rem' }}>
                    <h3 style={{ marginBottom: '1rem' }}>Vocabulary Suggestions</h3>
                    {data.vocabulary.length === 0 ? (
                        <p className="subtext">Good vocabulary usage!</p>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Basic Word</th>
                                        <th>Professional Alternative</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.vocabulary.map((item, idx) => (
                                        <tr key={idx}>
                                            <td style={{ color: 'var(--text-secondary)' }}>{item.basic}</td>
                                            <td className="correct">{item.professional}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <h3 style={{ marginTop: '2rem', marginBottom: '1rem' }}>Filler Words Detection</h3>
                    <div style={{ gap: '0.5rem', display: 'flex', flexWrap: 'wrap' }}>
                        {data.fillerWords.map((item, idx) => (
                            <span key={idx} className="pill pill-danger">
                                {item.word} → {item.count}
                            </span>
                        ))}
                    </div>
                    {data.fillerWords.length > 0 && (
                        <p className="subtext" style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
                            Try using short pauses instead of filler words.
                        </p>
                    )}
                </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '3rem' }}>
                <button className="btn btn-primary" onClick={onFinish} style={{ padding: '1rem 3rem', fontSize: '1.25rem' }}>
                    <RotateCw size={24} />
                    Start New Practice
                </button>
            </div>
        </div>
    );
}
