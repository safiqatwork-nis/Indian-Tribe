/**
 * Notifications Utility
 * Provides premium toast notifications for the application.
 */

(function() {
    // Inject styles for the toast system
    const style = document.createElement('style');
    style.textContent = `
        .toast-container {
            position: fixed;
            top: 24px;
            right: 24px;
            z-index: 10000;
            display: flex;
            flex-direction: column;
            gap: 12px;
            pointer-events: none;
        }

        .toast-item {
            min-width: 320px;
            max-width: 400px;
            background: rgba(255, 255, 255, 0.85);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border: 1px solid rgba(255, 255, 255, 0.3);
            border-radius: 16px;
            padding: 16px 20px;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.08);
            display: flex;
            align-items: center;
            gap: 16px;
            pointer-events: auto;
            animation: toast-in 0.5s cubic-bezier(0.19, 1, 0.22, 1) forwards;
            transition: all 0.3s ease;
        }

        .toast-item.toast-out {
            animation: toast-out 0.5s cubic-bezier(0.19, 1, 0.22, 1) forwards;
        }

        @keyframes toast-in {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }

        @keyframes toast-out {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }

        .toast-icon {
            width: 40px;
            height: 40px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            font-size: 20px;
        }

        .toast-success .toast-icon {
            background: rgba(34, 197, 94, 0.1);
            color: #22c55e;
        }

        .toast-error .toast-icon {
            background: rgba(239, 68, 68, 0.1);
            color: #ef4444;
        }

        .toast-info .toast-icon {
            background: rgba(59, 130, 246, 0.1);
            color: #3b82f6;
        }

        .toast-content {
            flex-grow: 1;
        }

        .toast-title {
            font-weight: 700;
            font-size: 15px;
            color: #1a1a1a;
            margin-bottom: 2px;
        }

        .toast-message {
            font-size: 13px;
            color: #666;
            line-height: 1.4;
        }

        .toast-close {
            background: transparent;
            border: none;
            color: #999;
            cursor: pointer;
            padding: 4px;
            font-size: 18px;
            transition: color 0.2s;
        }

        .toast-close:hover {
            color: #333;
        }
    `;
    document.head.appendChild(style);

    // Create container if it doesn't exist
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    /**
     * Show a toast notification
     * @param {string} title - The title of the toast
     * @param {string} message - The message content
     * @param {string} type - success, error, info
     * @param {number} duration - ms before it disappears
     */
    window.showToast = function(title, message, type = 'success', duration = 3000) {
        const toast = document.createElement('div');
        toast.className = `toast-item toast-${type}`;
        
        let iconClass = 'ph-check-circle';
        if (type === 'error') iconClass = 'ph-x-circle';
        if (type === 'info') iconClass = 'ph-info';

        toast.innerHTML = `
            <div class="toast-icon">
                <i class="ph-fill ${iconClass}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close">
                <i class="ph ph-x"></i>
            </button>
        `;

        container.appendChild(toast);

        const closeBtn = toast.querySelector('.toast-close');
        const removeToast = () => {
            toast.classList.add('toast-out');
            setTimeout(() => toast.remove(), 500);
        };

        closeBtn.onclick = removeToast;

        if (duration > 0) {
            setTimeout(removeToast, duration);
        }
    };
})();
