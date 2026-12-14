import React, { useRef } from 'react';
import './number-input.css';

export default function NumberInput(props) {
    const ref = useRef(null);
    if (props.type !== 'number') return <input {...props} />;

    // Keep the input as the single keyboard and screen-reader spinbutton.
    function step(event, direction) {
        event.preventDefault();
        const input = ref.current;
        if (input.matches(':disabled') || input.readOnly) return;
        input.focus({ preventScroll: true });
        const before = input.value;
        // Keep fractional validation for typed prices, but move by one JOD per arrow.
        const precision = Number(input.step);
        const ticks = precision > 0 && precision < 1 ? Math.round(1 / precision) : 1;
        if (direction > 0) input.stepUp(ticks);
        else input.stepDown(ticks);
        if (before !== input.value) input.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function handleKeyDown(event) {
        props.onKeyDown?.(event);
        if (event.defaultPrevented || event.nativeEvent.isComposing) return;
        if (event.key === 'ArrowUp') step(event, 1);
        if (event.key === 'ArrowDown') step(event, -1);
    }

    return <span className="gc-number">
        <input {...props} ref={ref} onKeyDown={handleKeyDown} />
        <span className="gc-steppers" aria-hidden="true" onMouseDown={event => event.preventDefault()}>
            <span onClick={event => step(event, 1)} />
            <span onClick={event => step(event, -1)} />
        </span>
    </span>;
}
