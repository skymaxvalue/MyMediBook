import { Injectable, signal } from '@angular/core';

export interface Toast {
    id: number;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message: string;
}

@Injectable({
    providedIn: 'root'
})
export class ToastService {

    toasts = signal<Toast[]>([]);

    /** How long a toast stays, and how many can be on screen at once. */
    private readonly duration = 4000;
    private readonly maxVisible = 3;

    private id = 0;
    private timers = new Map<number, ReturnType<typeof setTimeout>>();

    show(
        type: 'success' | 'error' | 'warning' | 'info',
        title: string,
        message: string
    ) {

        // Same toast already showing (e.g. several requests failing at once):
        // keep the one and restart its timer instead of stacking copies.
        const existing = this.toasts().find(
            t => t.type === type && t.title === title && t.message === message
        );
        if (existing) {
            this.startTimer(existing.id);
            return;
        }

        const toast: Toast = {
            id: ++this.id,
            type,
            title,
            message
        };

        this.toasts.update(x => {
            const next = [...x, toast];
            // Drop the oldest when there are too many.
            next.slice(0, Math.max(0, next.length - this.maxVisible))
                .forEach(old => this.clearTimer(old.id));
            return next.slice(-this.maxVisible);
        });

        this.startTimer(toast.id);
    }

    remove(id: number) {
        this.clearTimer(id);
        this.toasts.update(x => x.filter(y => y.id !== id));
    }

    private startTimer(id: number) {
        this.clearTimer(id);
        this.timers.set(id, setTimeout(() => this.remove(id), this.duration));
    }

    private clearTimer(id: number) {
        const timer = this.timers.get(id);
        if (timer) {
            clearTimeout(timer);
            this.timers.delete(id);
        }
    }

    success(title: string, message: string) {
        this.show('success', title, message);
    }

    error(title: string, message: string) {
        this.show('error', title, message);
    }

    warning(title: string, message: string) {
        this.show('warning', title, message);
    }

    info(title: string, message: string) {
        this.show('info', title, message);
    }

}