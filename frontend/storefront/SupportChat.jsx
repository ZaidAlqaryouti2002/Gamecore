import React, { useEffect, useRef, useState } from 'react';
import { storeRequest } from './storeRequest.js';
import { Button, Icon } from './StoreControls.jsx';
import { shop } from './storefrontData.js';
import './support-chat.css';

const examples = [
    'My headset plays audio but the mic is not working.',
    'My console is connected, but the TV says no signal.',
];

export default function SupportChat() {
    const productParam = new URLSearchParams(window.location.search).get('product');
    const productId = /^\d+$/.test(productParam ?? '') ? productParam : null;
    const input = useRef(null);
    const section = useRef(null);
    const [question, setQuestion] = useState('');
    const [pending, setPending] = useState('');
    const [history, setHistory] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        if (window.location.hash === '#setup-help') section.current?.scrollIntoView();
    }, []);

    async function send(event) {
        event.preventDefault();
        const text = question.trim();
        if (!text || pending) return;
        setPending(text);
        setQuestion('');
        setError('');
        try {
            const { data } = await storeRequest('setup-help', {
                method: 'POST',
                data: { question: text, history: history.slice(-6), product_id: productId },
            });
            setHistory(previous => [...previous, { question: text, answer: data.answer }]);
        } catch (failure) {
            setQuestion(text);
            setError(failure.status === 429 ? (/[\u0600-\u06ff]/.test(text)
                ? 'وصلت حد الأسئلة مؤقتًا. جرّب بعد دقيقة.' : 'Too many requests. Try again in a minute.') : failure.message);
        } finally {
            setPending('');
        }
    }

    return <section ref={section} className="store-panel store-support-chat" id="setup-help" aria-labelledby="setup-help-title">
        <div className="store-chat-heading">
            <span className="store-icon-tile"><Icon name="headset" /></span>
            <div><h1 id="setup-help-title">GameCore Help</h1><p>Ask in Arabic or English about setup, connections, or common gaming issues.</p></div>
        </div>
        {productId && <p className="store-chat-context">Using the product you opened. <a href={shop('support#setup-help')}>Ask a general question</a></p>}
        <div role="log" aria-label="Conversation" className="store-chat-log">
            {history.map((turn, index) => <React.Fragment key={index}>
                <div className="store-chat-message store-chat-message--question"><strong>You</strong><p dir="auto">{turn.question}</p></div>
                <div className="store-chat-message"><strong>GameCore Help</strong><p dir="auto">{turn.answer}</p></div>
            </React.Fragment>)}
            {pending && <div className="store-chat-message store-chat-message--question"><strong>You</strong><p dir="auto">{pending}</p></div>}
        </div>
        {!pending && history.length === 0 && <div className="store-chat-examples">
            {examples.map(example => <Button key={example} variant="outline" onClick={() => {
                setQuestion(example);
                input.current.focus();
            }}>{example}</Button>)}
        </div>}
        {pending && <p role="status">GameCore Help is working on your answer…</p>}
        {error && <p className="store-error" role="alert">{error}</p>}
        <form onSubmit={send} className="store-chat-form">
            <div className="store-field">
                <label htmlFor="setup-question">Your question</label>
                <textarea id="setup-question" ref={input} value={question} onChange={event => setQuestion(event.target.value)}
                    dir="auto" rows={2} maxLength={600} placeholder="Tell us your device, how it connects, and what went wrong."
                    disabled={Boolean(pending)} required />
            </div>
            <div className="store-chat-form-footer">
                <p className="store-chat-note">AI can make mistakes. Check your device manual and keep passwords and payment details out of the chat.</p>
                <div className="store-chat-actions">
                    {history.length > 0 && <Button variant="outline" disabled={Boolean(pending)}
                        onClick={() => { setHistory([]); setError(''); setQuestion(''); input.current.focus(); }}>New chat</Button>}
                    <Button type="submit" disabled={Boolean(pending) || !question.trim()}><Icon name="send" /> Send</Button>
                </div>
            </div>
        </form>
    </section>;
}
