import { requestedTypes } from './requestedTypes.js';
import { catalogSearchScore } from './catalogSearch.js';
import React, { useEffect, useRef, useState } from 'react';
import { Icon } from './StoreControls.jsx';
import ProductComparison from './ProductComparison.jsx';
import { getProducts, money, shop } from './storefrontData.js';
import { storeRequest } from './storeRequest.js';
import './Assistant.css';

const prompts = ['Current deals', 'Games under 50 JOD', 'Compare products', 'Setup help', 'Track my order'];

async function respond(question, messages, productId, signal) {
    const ar = /[\u0600-\u06ff]/.test(question);
    const text = (en, arabic) => ar ? arabic : en;
    const post = (path, data) => storeRequest(path, { method: 'POST', data, signal });
    if (/\b(orders?|tracking|delivery status)\b|طلبي|طلباتي|تتبع/i.test(question)) {
        return { answer: text('Open My Orders to check your latest status.', 'افتح طلباتك لمتابعة حالة الطلب.'),
            path: 'profile?section=orders', label: text('My orders', 'طلباتي') };
    }
    if (/compar|\bvs\b|قارن|مقارن|فرق بين/i.test(question)) {
        const names = question.replace(/^(?:compare|قارن(?: لي)?|(?:شو )?الفرق بين)\s+/i, '')
            .split(/\s+(?:vs\.?|versus|with|مع|مقابل|وبين)\s+/i);
        if (names.length === 2) {
            const catalog = await getProducts(signal);
            const find = (name, options) => {
                const ranked = options.map(product => ({ product, score: catalogSearchScore(product, name.trim()) }))
                    .filter(match => match.score > 0).sort((a, b) => b.score - a.score);
                return ranked[0]?.score > (ranked[1]?.score ?? 0) ? ranked[0].product : null;
            };
            const first = find(names[0], catalog);
            const options = first ? catalog.filter(product => product.id !== first.id && first.comparisonGroup === product.comparisonGroup) : [];
            const digital = /^(?:the digital (?:version|edition)|النسخة الرقمية)[؟?]?$/i.test(names[1].trim());
            const second = find(digital && first ? first.name + ' digital' : names[1], options);
            if (first && second) {
                const { data } = await post('product-comparison', { ids: [first.id, second.id], priority: question });
                return { answer: data.summary, compare: true };
            }
        }
        return { answer: text('Select two products of the same type to compare their specs and prices.', 'اختار منتجين من نفس النوع لمقارنة المواصفات والأسعار.'), compare: true };
    }
    if (question === 'Setup help') {
        return { answer: 'Which device are you using and what is going wrong?', setup: true };
    }
    const followUp = /^(?:طيب|طب|و[اإ]ذا|وماذا|what (?:if|about)|how about|and (?:if|under)|my budget|ميزانيتي)/i.test(question);
    const last = messages.at(-1);
    const previous = followUp ? last?.shoppingContext : null;
    const deals = previous?.deals || /\b(deals?|discounts?|offers?|sales?)\b|عروض|خصم|تخفيض/i.test(question);
    const setup = /setup|connect|compatible|work(s|ing)? with|not working|problem|trouble|issue|pairing|تشغيل|توصيل|[أا]وصل|مشكلة|بتشتغل|متوافق|مش شغال|(?:شايف|اختبر).*(?:مايك|ميكروفون)/i.test(question);
    const shopping = /\b(recommend|suggest|buy|shopping|budget|under|below|jod)\b|looking for|اقترح|بتنصح|اشتري|ميزانيتي|دينار|بحدود|بدي|معي/i.test(question);
    if (!deals && !shopping && !previous && (setup || last?.setup)) {
        const history = messages.filter(m => m.setup).slice(-6).map(({ question, answer }) => ({ question, answer }));
        const { data: { answer } } = await post('setup-help', { question, history, product_id: productId });
        return { answer, setup: true };
    }

    const { data: matches, notice } = await post('product-matches', {
        request: question, previous_request: previous?.query, types: requestedTypes(question), deals_only: Boolean(deals),
    });
    const available = matches.length ? await getProducts(signal) : [];
    const items = matches.flatMap(match => {
        const product = available.find(p => String(p.id) === String(match.id) && Number(p.stock) > 0);
        return product ? [{ ...product, reason: match.reason }] : [];
    });
    const answer = items.length ? (deals ? text('Matching deals', 'عروض مطابقة') : text('In-stock picks for you', 'اقتراحات متوفرة إلك'))
        : notice || text('No matching products in stock.', 'ما في منتجات متوفرة بتطابق طلبك.');
    return { answer, items, path: deals ? 'deals' : 'catalog', label: deals ? text('All deals', 'كل العروض') : text('Browse shop', 'تصفّح المتجر'),
        shoppingContext: { query: [question, previous?.query].filter(Boolean).join(' ').slice(0, 400), deals } };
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
        } catch (failure) {
            const ar = /[\u0600-\u06ff]/.test(question);
            const answer = failure.status === 429
                ? (ar ? 'وصلت حد الأسئلة مؤقتًا. جرّب بعد دقيقة.' : 'Too many requests. Try again in a minute.')
                : (ar ? 'ما قدرت أجيب جواب هسا. جرّب مرة ثانية أو افتح الدعم.' : 'I couldn’t get an answer. Try again or visit Support.');
            setMessages(old => [...old, { question, answer, path: 'support', label: ar ? 'الدعم' : 'Support' }]);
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
