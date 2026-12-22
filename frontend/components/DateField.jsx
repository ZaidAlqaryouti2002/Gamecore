import React, { useId, useRef, useState } from 'react';

const months = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
const days = new Intl.DateTimeFormat('en', { dateStyle: 'full' });
const pad = value => String(value).padStart(2, '0');
const iso = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const asDate = value => new Date(value + 'T12:00:00');

export default function DateField({ label, name, defaultValue = '', required }) {
    const fieldId = useId();
    const [value, setValue] = useState(defaultValue);
    const [selected, setSelected] = useState('');
    const [time, setTime] = useState('');
    const [month, setMonth] = useState(new Date());
    const [open, setOpen] = useState(false);
    const [error, setError] = useState('');
    const trigger = useRef(null);
    const panel = useRef(null);
    const canPopover = typeof HTMLElement.prototype.showPopover === 'function';

    function close() {
        if (canPopover && panel.current.matches(':popover-open')) panel.current.hidePopover();
        setOpen(false);
        trigger.current.focus();
    }

    function toggle() {
        if (open) { close(); return; }
        const date = value.slice(0, 10);
        const initial = date ? asDate(date) : new Date();
        setMonth(new Date(initial.getFullYear(), initial.getMonth(), 1));
        setSelected(date);
        setTime(value.slice(11, 16));
        setOpen(true);
        if (canPopover) {
            const rect = trigger.current.getBoundingClientRect();
            const width = Math.min(296, window.innerWidth - 16);
            const below = window.innerHeight - rect.bottom;
            Object.assign(panel.current.style, {
                left: `${Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))}px`,
                top: below >= 340 || below >= rect.top ? `${rect.bottom + 6}px` : 'auto',
                bottom: below < 340 && below < rect.top ? `${window.innerHeight - rect.top + 6}px` : 'auto',
                maxHeight: `${Math.max(below, rect.top) - 14}px`,
            });
            panel.current.showPopover();
        }
    }

    function save() {
        setValue(`${selected}T${time}`);
        setError('');
        close();
    }

    const year = month.getFullYear();
    const index = month.getMonth();
    const firstDay = new Date(year, index, 1).getDay();
    const monthLength = new Date(year, index + 1, 0).getDate();
    const caption = value ? value.replace('T', ' ') : 'Choose date and time';

    function dismissOnEscape(event) {
        if (!open || event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        close();
    }

    return <>
        <label id={`${fieldId}-label`} htmlFor={`${fieldId}-trigger`}>{label}</label>
        <input className="gc-date-value" id={fieldId} name={name} type="datetime-local"
            value={value} required={required} tabIndex={-1}
            aria-hidden="true" onChange={event => setValue(event.target.value)}
            onInvalid={event => { event.preventDefault(); setError(event.target.validationMessage); trigger.current.focus(); }} />
        <button type="button" id={`${fieldId}-trigger`} className="dashboard-calendar-trigger gc-date-trigger"
            ref={trigger} aria-expanded={open} aria-controls={`${fieldId}-calendar`}
            aria-labelledby={`${fieldId}-label ${fieldId}-trigger`} onClick={toggle} onKeyDown={dismissOnEscape}>
            {caption}<i className="bi bi-calendar3" aria-hidden="true" />
        </button>
        <div id={`${fieldId}-calendar`} ref={panel} className="dashboard-calendar gc-date-calendar"
            popover={canPopover ? 'auto' : undefined} hidden={canPopover ? undefined : !open}
            onToggle={event => { if (event.nativeEvent.newState === 'closed') setOpen(false); }}
            onKeyDown={dismissOnEscape}>
            {open && <>
                <div className="dashboard-calendar-heading">
                    <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(year, index - 1, 1))}>
                        <i className="bi bi-chevron-left" aria-hidden="true" />
                    </button>
                    <strong aria-live="polite">{months.format(month)}</strong>
                    <button type="button" aria-label="Next month"
                        onClick={() => setMonth(new Date(year, index + 1, 1))}>
                        <i className="bi bi-chevron-right" aria-hidden="true" />
                    </button>
                </div>
                <div className="dashboard-calendar-days">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <span key={day}>{day}</span>)}
                    {Array.from({ length: firstDay }, (_, blank) => <span key={`blank-${blank}`} />)}
                    {Array.from({ length: monthLength }, (_, offset) => {
                        const date = new Date(year, index, offset + 1, 12);
                        const key = iso(date);
                        return <button key={key} type="button"
                            aria-label={days.format(date)} aria-pressed={selected === key}
                            onClick={() => setSelected(key)}>{date.getDate()}</button>;
                    })}
                </div>
                <div className="gc-date-time">
                    <label>Time (24-hour)<input type="text" placeholder="HH:MM" size={5} maxLength={5} value={time}
                        onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }}
                        onChange={event => setTime(event.target.value)} /></label>
                    <button type="button" className="management-primary" disabled={!selected || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)}
                        onClick={save}>Apply</button>
                </div>
            </>}
        </div>
        {error && <small className="management-error" role="alert">{error}</small>}
    </>;
}
