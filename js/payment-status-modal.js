/**
 * Payment Status Modal
 * Reads ?payment_status= from URL and shows a premium popup overlay.
 * Statuses: success, failed, pending
 * Does NOT clear cart. Does NOT modify order status.
 */
(function () {
    'use strict';

    var urlParams = new URLSearchParams(window.location.search);
    var paymentStatus = (urlParams.get('payment_status') || '').toLowerCase();

    // Exit if no payment_status param
    if (!paymentStatus) return;

    // Prevent showing modal again after close (session flag)
    var sessionKey = 'payment_modal_shown_' + (urlParams.get('order_id') || 'none');
    if (sessionStorage.getItem(sessionKey)) return;

    var orderId = urlParams.get('order_id') || '';
    var merchantOrderId = urlParams.get('merchant_order_id') || '';

    // Modal config per status
    var configs = {
        success: {
            icon: '<svg width="56" height="56" viewBox="0 0 56 56" fill="none"><circle cx="28" cy="28" r="28" fill="#E8F5E9"/><path d="M17 28.5L24 35.5L39 20.5" stroke="#2E7D32" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            iconBg: '#E8F5E9',
            accentColor: '#2E7D32',
            title: 'Payment Successful',
            message: 'Thank you! Your order <strong>#' + escapeHtml(orderId) + '</strong> has been confirmed.',
            buttons: [
                { text: 'View My Orders', href: 'my-account.html', primary: true },
                { text: 'Continue Shopping', href: 'shop.html', primary: false }
            ]
        },
        failed: {
            icon: '<svg width="56" height="56" viewBox="0 0 56 56" fill="none"><circle cx="28" cy="28" r="28" fill="#FFEBEE"/><path d="M20 20L36 36M36 20L20 36" stroke="#C62828" stroke-width="3.5" stroke-linecap="round"/></svg>',
            iconBg: '#FFEBEE',
            accentColor: '#C62828',
            title: 'Payment Failed',
            message: 'We could not confirm your payment. Your cart is still safe. Please try again.',
            buttons: [
                { text: 'Try Again', href: 'checkout.html', primary: true },
                { text: 'Continue Shopping', href: 'shop.html', primary: false }
            ]
        },
        pending: {
            icon: '<svg width="56" height="56" viewBox="0 0 56 56" fill="none"><circle cx="28" cy="28" r="28" fill="#FFF8E1"/><circle cx="28" cy="28" r="14" stroke="#F9A825" stroke-width="3" fill="none"/><path d="M28 20V28L33 31" stroke="#F9A825" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            iconBg: '#FFF8E1',
            accentColor: '#F9A825',
            title: 'Payment Processing',
            message: 'Your payment is still being verified. Please check again after a few minutes.',
            buttons: [
                { text: 'Check My Orders', href: 'my-account.html', primary: true },
                { text: 'Continue Shopping', href: 'shop.html', primary: false }
            ]
        }
    };

    var config = configs[paymentStatus];
    if (!config) return;

    // Inject CSS
    var style = document.createElement('style');
    style.textContent = '\
        #payment-status-overlay {\
            position: fixed;\
            top: 0;\
            left: 0;\
            width: 100%;\
            height: 100%;\
            background: rgba(0, 0, 0, 0.55);\
            backdrop-filter: blur(6px);\
            -webkit-backdrop-filter: blur(6px);\
            z-index: 99999;\
            display: flex;\
            align-items: center;\
            justify-content: center;\
            padding: 20px;\
            opacity: 0;\
            animation: psm-fadeIn 0.35s ease forwards;\
        }\
        @keyframes psm-fadeIn {\
            to { opacity: 1; }\
        }\
        @keyframes psm-slideUp {\
            from { transform: translateY(30px) scale(0.95); opacity: 0; }\
            to { transform: translateY(0) scale(1); opacity: 1; }\
        }\
        @keyframes psm-iconPop {\
            0% { transform: scale(0); }\
            60% { transform: scale(1.15); }\
            100% { transform: scale(1); }\
        }\
        #payment-status-modal {\
            background: #fff;\
            border-radius: 24px;\
            box-shadow: 0 25px 60px rgba(0, 0, 0, 0.18), 0 0 0 1px rgba(255,255,255,0.1);\
            max-width: 420px;\
            width: 100%;\
            padding: 40px 32px 32px;\
            text-align: center;\
            position: relative;\
            animation: psm-slideUp 0.4s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both;\
        }\
        #payment-status-modal .psm-close {\
            position: absolute;\
            top: 16px;\
            right: 16px;\
            width: 32px;\
            height: 32px;\
            border-radius: 50%;\
            border: none;\
            background: #f5f5f5;\
            color: #666;\
            font-size: 18px;\
            cursor: pointer;\
            display: flex;\
            align-items: center;\
            justify-content: center;\
            transition: all 0.25s ease;\
            line-height: 1;\
        }\
        #payment-status-modal .psm-close:hover {\
            background: #e0e0e0;\
            color: #333;\
            transform: rotate(90deg);\
        }\
        #payment-status-modal .psm-icon {\
            margin: 0 auto 20px;\
            animation: psm-iconPop 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.3s both;\
        }\
        #payment-status-modal .psm-title {\
            font-family: "Segoe UI", "Manjari", sans-serif;\
            font-size: 1.5rem;\
            font-weight: 800;\
            color: #2D3A32;\
            margin-bottom: 8px;\
        }\
        #payment-status-modal .psm-message {\
            font-size: 0.95rem;\
            color: #6b7c72;\
            line-height: 1.6;\
            margin-bottom: 28px;\
        }\
        #payment-status-modal .psm-order-id {\
            display: inline-block;\
            background: #f8faf9;\
            border: 1px solid #e8f0ec;\
            border-radius: 10px;\
            padding: 8px 16px;\
            font-size: 0.82rem;\
            color: #5c6b62;\
            margin-bottom: 24px;\
        }\
        #payment-status-modal .psm-order-id strong {\
            color: #2D3A32;\
        }\
        #payment-status-modal .psm-buttons {\
            display: flex;\
            flex-direction: column;\
            gap: 10px;\
        }\
        #payment-status-modal .psm-btn {\
            display: block;\
            width: 100%;\
            padding: 14px 24px;\
            border-radius: 14px;\
            font-size: 0.95rem;\
            font-weight: 700;\
            text-decoration: none;\
            text-align: center;\
            cursor: pointer;\
            transition: all 0.3s ease;\
            border: none;\
        }\
        #payment-status-modal .psm-btn-primary {\
            color: #fff;\
            box-shadow: 0 4px 14px rgba(0,0,0,0.12);\
        }\
        #payment-status-modal .psm-btn-primary:hover {\
            transform: translateY(-2px);\
            box-shadow: 0 8px 20px rgba(0,0,0,0.18);\
        }\
        #payment-status-modal .psm-btn-secondary {\
            background: #f5f7f6;\
            color: #2D3A32;\
            border: 1px solid #e8f0ec;\
        }\
        #payment-status-modal .psm-btn-secondary:hover {\
            background: #e8f0ec;\
            transform: translateY(-1px);\
        }\
        @media (max-width: 480px) {\
            #payment-status-modal {\
                padding: 32px 20px 24px;\
                border-radius: 20px;\
            }\
            #payment-status-modal .psm-title {\
                font-size: 1.3rem;\
            }\
        }\
    ';
    document.head.appendChild(style);

    // Build modal HTML
    var orderInfoHtml = '';
    if (orderId) {
        orderInfoHtml = '<div class="psm-order-id">Order ID: <strong>' + escapeHtml(orderId) + '</strong></div>';
    }

    var buttonsHtml = '';
    for (var i = 0; i < config.buttons.length; i++) {
        var btn = config.buttons[i];
        var cls = btn.primary ? 'psm-btn psm-btn-primary' : 'psm-btn psm-btn-secondary';
        var bgStyle = btn.primary ? 'background:' + config.accentColor + ';' : '';
        buttonsHtml += '<a href="' + btn.href + '" class="' + cls + '" style="' + bgStyle + '">' + btn.text + '</a>';
    }

    var overlay = document.createElement('div');
    overlay.id = 'payment-status-overlay';
    overlay.innerHTML = '\
        <div id="payment-status-modal">\
            <button class="psm-close" id="psm-close-btn" aria-label="Close" title="Close">&times;</button>\
            <div class="psm-icon">' + config.icon + '</div>\
            <h2 class="psm-title">' + config.title + '</h2>\
            <p class="psm-message">' + config.message + '</p>\
            ' + orderInfoHtml + '\
            <div class="psm-buttons">' + buttonsHtml + '</div>\
        </div>\
    ';

    // Wait for DOM ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountModal);
    } else {
        mountModal();
    }

    function mountModal() {
        document.body.appendChild(overlay);

        // Close button handler
        var closeBtn = document.getElementById('psm-close-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeModal);
        }

        // Close on overlay click (outside modal)
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) {
                closeModal();
            }
        });

        // Close on Escape key
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                closeModal();
            }
        });
    }

    function closeModal() {
        // Mark as shown so it doesn't reappear
        sessionStorage.setItem(sessionKey, '1');

        // Animate out
        overlay.style.opacity = '0';
        overlay.style.transition = 'opacity 0.25s ease';

        setTimeout(function () {
            if (overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
            }
        }, 250);

        // Clean URL without reloading page
        var cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
    }

    function escapeHtml(str) {
        var div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
})();
