import { requestedTypes } from './requestedTypes.js';
import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './StoreControls.jsx';
import ProductComparison from './ProductComparison.jsx';
import { getProducts, isAvailableDeal, money, shop } from './storefrontData.js';
import { storeRequest } from './storeRequest.js';
import './Assistant.css';

const prompts = ['Current deals', 'Games under 50 JOD', 'Compare products', 'Setup help', 'Track my order'];

async function respond(question, messages, productId, signal) {
    const ar = /[\u0600-\u06ff]/.test(question);
    const text = (en, arabic) => ar ? arabic : en;
    const post = async (path, data) => (await storeRequest(path, { method: 'POST', data, signal })).data;
    if (/\b(orders?|tracking|delivery status)\b|طلبي|طلباتي|تتبع/i.test(question)) {
        return { answer: text('Sign in and open Orders to check your latest status.', 'سجّل دخولك وافتح طلباتك لمتابعة حالة الطلب.'),
            path: 'profile?section=orders', label: text('My orders', 'طلباتي') };
    }
    if (/compar|\bvs\b|قارن|مقارن|فرق بين/i.test(question)) {
        return { answer: text('Select two products of the same type to compare their specs and prices.', 'اختار منتجين من نفس النوع لمقارنة المواصفات والأسعار.'), compare: true };
    }
    if (question === 'Setup help') {
        return { answer: 'Which device are you using and what is going wrong?', setup: true };
    }
    const deals = /\b(deals?|discounts?|offers?|sales?)\b|عروض|خصم|تخفيض/i.test(question);
    const query = question.replace(/[٠-٩]/g, n => '٠١٢٣٤٥٦٧٨٩'.indexOf(n));
    const amount = query.match(/(?:under|below|budget|up to|معي|أقل من|بحدود|ميزانيتي|jod)\s*(\d+(?:\.\d+)?)/i)
        ?? query.match(/(\d+(?:\.\d+)?)\s*(?:jod|دينار|دنانير)/i);
    const budget = amount ? Number(amount[1]) : undefined;
    const setup = /setup|connect|compatible|work(s|ing)? with|not working|problem|trouble|issue|pairing|تشغيل|توصيل|مشكلة|بتشتغل|متوافق|مش شغال/i.test(question);
    const shopping = budget != null || /\b(recommend|suggest|buy|shopping)\b|looking for|اقترح|بتنصح|اشتري/i.test(question);
    if (!deals && !shopping && (setup || messages.at(-1)?.setup)) {
        const history = messages.filter(m => m.setup).slice(-6).map(({ question, answer }) => ({ question, answer }));
        const { answer } = await post('setup-help', { question, history, product_id: productId });
        return { answer, setup: true };
    }

    const types = requestedTypes(question);
    const available = (await getProducts(signal)).filter(p =>
        Number(p.stock) > 0 && (budget == null || Number(p.price) <= budget)
        && (!types.length || types.includes(p.type)));
    if (deals) {
        const items = available.filter(isAvailableDeal).slice(0, 3);
        return { answer: items.length ? text('Available deals', 'عروض متوفرة') : text('No matching deals right now.', 'ما في عروض مطابقة حالياً.'),
            items, path: 'deals', label: text('All deals', 'كل العروض') };
    }
    const matches = available.length ? await post('product-matches', { request: question, budget, types }) : [];
    const items = matches.flatMap(match => {
        const product = available.find(p => String(p.id) === String(match.id));
        return product ? [{ ...product, reason: match.reason }] : [];
    });
    return { answer: items.length ? text('In-stock picks for you', 'اقتراحات متوفرة إلك') : text('No match. Try another budget or platform.', 'جرّب ميزانية أو منصة ثانية.'),
        items, path: 'catalog', label: text('Browse shop', 'تصفّح المتجر') };
}

// Fallback for browsers without native dialog light dismissal.
function closeOnBackdrop({ target, currentTarget, clientX, clientY }) {
    if (target !== currentTarget || 'closedBy' in currentTarget) return;
    const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
    if (clientX < left || clientX > right || clientY < top || clientY > bottom) {
        currentTarget.close();
    }
}

export default function Assistant({ dialog, productId }) {
    const [messages, setMessages] = useState([]);
    const [pending, setPending] = useState('');
    const [draft, setDraft] = useState('');
    const log = useRef(null);
    const input = useRef(null);
    const request = useRef(null);
    useEffect(() => () => request.current?.abort(), []);
    useEffect(() => { log.current.scrollTop = log.current.scrollHeight; }, [messages, pending]);

    async function send(value) {
        const question = value.trim();
        if (!question || request.current) return;
        const controller = new AbortController();
        request.current = controller;
        const timeout = setTimeout(() => controller.abort(), 45000);
        setPending(question);
        setDraft('');
        input.current.focus();
        try {
            const reply = await respond(question, messages, productId, controller.signal);
            setMessages(old => [...old, { question, ...reply }]);
        } catch {
            setMessages(old => [...old, { question, answer: 'I couldn’t get an answer. Try again or visit Support.', path: 'support', label: 'Support' }]);
        } finally {
            clearTimeout(timeout);
            request.current = null;
            setPending('');
        }
    }

    return <>
        <button className="gc-launch" type="button" aria-label="Open GameCore Assistant" aria-haspopup="dialog"
            onClick={() => dialog.current.showModal()}><Icon name="chat-dots-fill" /><Icon name="stars" /></button>
        <dialog className="gc-chat" ref={dialog} closedby="any" onClick={closeOnBackdrop} aria-label="GameCore Assistant">
            <header><Icon name="stars" /><strong>GameCore Assistant</strong>
                <button type="button" aria-label="Close chat" onClick={() => dialog.current.close()}><Icon name="x-lg" /></button>
            </header>
            <div className="gc-log" role="log" ref={log}>
                <p>Hi! I can help you find a game, check deals or set up your gear. English or عربي?</p>
                {messages.map((m, i) => <React.Fragment key={i}>
                    <p className="gc-question" dir="auto">{m.question}</p>
                    <div className="gc-reply">
                        <span dir="auto">{m.answer}</span>
                        {m.items?.map(p => <a key={p.id} href={shop('product/' + p.id)}>
                            <strong>{p.name} · {money(p.price)}</strong>
                            {p.reason && <small dir="auto">{p.reason}</small>}
                        </a>)}
                        {m.compare && <ProductComparison />}
                        {m.path && <a href={shop(m.path)}>{m.label} →</a>}
                    </div>
                </React.Fragment>)}
                {pending && <><p className="gc-question" dir="auto">{pending}</p><p>Thinking…</p></>}
            </div>
            <div className="gc-prompts">{prompts.map(value => <button type="button" key={value} disabled={!!pending}
                onClick={() => send(value)}>{value}</button>)}</div>
            <form onSubmit={e => { e.preventDefault(); send(draft); }}>
                <input dir="auto" ref={input} value={draft} maxLength={400} onChange={e => setDraft(e.target.value)}
                    aria-label="Message" placeholder="Ask GameCore…" />
                <button aria-label="Send message" disabled={!!pending || !draft.trim()}><Icon name="send-fill" /></button>
            </form>
        </dialog>
    </>;
}
