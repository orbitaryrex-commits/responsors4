// ==========================================================
// RESPONSORS ADD-ONS (loads after js/app.js, no changes needed there)
//  1. Owner-set listing prices
//  2. One-time usernames (locked after they are set)
//  3. Stuck-payment protection (track, finish publishing, refund)
//  4. Find people by username
// NOTE: everything is browser-only (localStorage) like the rest of the site.
// Real money safety needs a backend + payment gateway webhooks.
// ==========================================================
(function () {
    'use strict';

    const DEFAULT_PRICES = {
        company: { daily: 6, weekly: 35, monthly: 120 },
        creator: { daily: 5, weekly: 25, monthly: 90 }
    };
    const RESERVED_HANDLES = ['admin', 'owner', 'responsors', 'support', 'moderator', 'staff', 'official'];

    // ---------- shared setup ----------
    state.prices = JSON.parse(JSON.stringify(DEFAULT_PRICES));
    state.payments = [];        // payment attempts (see section 3)
    state.handleLocks = {};     // 'email|youtuber' / 'email|company' -> true once set
    state.usernames = {};       // lowercase handle -> { handle, email, roles: ['creator'|'sponsor'] }
    state.peopleQuery = '';
    state.peopleSelected = '';
    ['prices', 'payments', 'handleLocks', 'usernames'].forEach(k => {
        if (PERSISTED_KEYS.indexOf(k) === -1) PERSISTED_KEYS.push(k);
    });

    const MS = typeof MS_PER_DAY !== 'undefined' ? MS_PER_DAY : 86400000;
    const meEmail = () => (state.user ? state.user.email.toLowerCase() : '');
    const safeId = (s) => String(s || '').replace(/[^A-Za-z0-9-]/g, '');
    const encAttr = (s) => encodeURIComponent(String(s)).replace(/[()!*~']/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
    const money = (n) => '$' + (Math.round((Number(n) || 0) * 100) / 100);

    // ==========================================================
    // 1. OWNER-SET LISTING PRICES
    // ==========================================================
    window.calculatePricing = function (days, type) {
        type = type || 'company';
        const validDays = Math.max(1, Math.min(365, parseInt(days) || 1));
        const rates = (state.prices && state.prices[type === 'company' ? 'company' : 'creator']) || DEFAULT_PRICES.creator;
        const dailyRate = rates.daily, weeklyRate = rates.weekly, monthlyRate = rates.monthly;

        const subMonthCost = (d) => {
            const weeks = Math.floor(d / 7);
            const rem = d % 7;
            const remCost = Math.min(rem * dailyRate, rem > 0 ? weeklyRate : 0);
            return Math.min((weeks * weeklyRate) + remCost, d > 0 ? monthlyRate : 0);
        };
        const months = Math.floor(validDays / 30);
        const total = (months * monthlyRate) + subMonthCost(validDays % 30);
        const fullDailyCost = validDays * dailyRate;
        const savingsPct = Math.max(0, Math.round((1 - total / fullDailyCost) * 100));

        let appliedTier;
        if (validDays >= 30) appliedTier = `Monthly Bundle Applied (Save ${savingsPct}%)`;
        else if (validDays >= 7 || total < fullDailyCost) appliedTier = `Weekly Bundle Applied (Save ${savingsPct}%)`;
        else appliedTier = 'Standard Daily Rate';

        if (isOwner()) {
            return { days: validDays, dailyRate, weeklyRate, monthlyRate, total: 0, appliedTier: 'Owner Account: Free' };
        }
        return { days: validDays, dailyRate, weeklyRate, monthlyRate, total, appliedTier };
    };

    function pricesCardHtml() {
        const p = state.prices;
        const group = (g, title) => `<h3 class="section-title" style="margin:8px 0 0">${title}</h3><div class="cols three">${[['daily', 'Per day'], ['weekly', 'Per week'], ['monthly', 'Per month']].map(([k, l]) =>
            fieldHtml(`price-${g}-${k}`, l, inputHtml(`price-${g}-${k}`, `type="number" min="1" max="100000" step="1" required value="${p[g][k]}"`, '$'))).join('')}</div>`;
        return `<div class="card"><h2>Listing prices</h2>
            <p class="small muted">What people pay to publish. New prices apply to new listings only. A week cannot cost more than 7 days, or a month more than 30.</p>
            <form class="form" onsubmit="saveListingPrices(event)">${group('creator', 'Creator listing')}${group('company', 'Sponsor offer')}
                <div class="actions"><button type="submit" class="btn btn-primary">Save prices</button><button type="button" class="btn btn-ghost" onclick="resetListingPrices()">Reset to default</button></div></form></div>`;
    }

    window.saveListingPrices = function (e) {
        e.preventDefault();
        if (!isOwner()) return;
        const read = (g, k) => parseInt(document.getElementById(`price-${g}-${k}`).value, 10);
        const next = {};
        for (const g of ['creator', 'company']) {
            const d = read(g, 'daily'), w = read(g, 'weekly'), m = read(g, 'monthly');
            const name = g === 'creator' ? 'Creator' : 'Sponsor';
            if (![d, w, m].every(n => Number.isInteger(n) && n >= 1 && n <= 100000)) {
                showToast(`${name} prices must be whole numbers from 1 to 100000.`, 'error'); return;
            }
            if (w < d || m < w) { showToast(`${name}: weekly must be at least the daily price, and monthly at least weekly.`, 'error'); return; }
            if (w > d * 7 || m > d * 30) { showToast(`${name}: weekly can't exceed 7 days of daily price and monthly can't exceed 30 days.`, 'error'); return; }
            next[g] = { daily: d, weekly: w, monthly: m };
        }
        state.prices = next;
        saveState();
        showToast('Listing prices updated. New listings will use them.', 'success');
        render();
    };

    window.resetListingPrices = function () {
        if (!isOwner()) return;
        state.prices = JSON.parse(JSON.stringify(DEFAULT_PRICES));
        saveState();
        showToast('Prices reset to default.', 'info');
        render();
    };

    // ==========================================================
    // 2. ONE-TIME USERNAMES
    // ==========================================================
    const lockKey = (role) => meEmail() + '|' + role;
    const isHandleLocked = (role) => !!state.handleLocks[lockKey(role)];

    function registerHandle(handle, email, roleName) {
        if (!handle) return;
        const k = handle.toLowerCase();
        const cur = state.usernames[k];
        if (cur && cur.email !== email) return; // first come, first served
        if (!cur) state.usernames[k] = { handle: handle, email: email, roles: [] };
        if (state.usernames[k].roles.indexOf(roleName) === -1) state.usernames[k].roles.push(roleName);
    }

    const _isUsernameTaken = window.isUsernameTaken;
    window.isUsernameTaken = function (username, kind) {
        const reg = state.usernames[String(username).toLowerCase()];
        if (reg && reg.email !== meEmail()) return true;
        return _isUsernameTaken(username, kind);
    };

    function validateHandle(val) {
        if (!/^[A-Za-z0-9_.]{2,30}$/.test(val)) {
            showToast('Username can use letters, numbers, underscore and dot only (2-30 characters).', 'error');
            return false;
        }
        if (RESERVED_HANDLES.indexOf(val.toLowerCase()) !== -1 && !isOwner()) {
            showToast('That username is reserved. Try another one.', 'error');
            return false;
        }
        return true;
    }

    function setHandleOnce(role, inputId, takenKind, stateKey, nextView, regRole) {
        return function (e) {
            e.preventDefault();
            if (!state.user) { openGoogleModal(); return; }
            if (isHandleLocked(role) && state[stateKey]) {
                showToast('Your username is already set and cannot be changed.', 'info');
                navigateTo(nextView);
                return;
            }
            const val = document.getElementById(inputId).value.trim().replace(/^@+/, '');
            if (!val || !validateHandle(val)) return;
            if (window.isUsernameTaken(val, takenKind)) {
                showToast(`@${val} is already taken. Try a different username.`, 'error');
                return;
            }
            if (!window.confirm(`Your username will be @${val}.\n\nYou can set it only ONE time. It can never be changed later.\n\nContinue?`)) return;
            state[stateKey] = val;
            state.handleLocks[lockKey(role)] = true;
            registerHandle(val, meEmail(), regRole);
            saveState();
            updateNavbar();
            showToast(`Username @${val} is now locked to your account.`, 'success');
            navigateTo(nextView);
        };
    }
    window.submitYoutuberUsername = setHandleOnce('youtuber', 'yt-username-input', 'want', 'youtuberUsername', 'yt-wants', 'creator');
    window.submitCompanyUsername = setHandleOnce('company', 'co-username-input', 'offer', 'companyUsername', 'co-window', 'sponsor');

    function migrateHandles() {
        // Anyone who already has a username keeps it, and it becomes locked.
        Object.entries(state.userCredentials || {}).forEach(([email, cred]) => {
            const p = (cred && cred.profile) || {};
            if (p.youtuberUsername) { state.handleLocks[email + '|youtuber'] = true; registerHandle(p.youtuberUsername, email, 'creator'); }
            if (p.companyUsername) { state.handleLocks[email + '|company'] = true; registerHandle(p.companyUsername, email, 'sponsor'); }
        });
        if (state.user) {
            const em = meEmail();
            if (state.youtuberUsername) { state.handleLocks[em + '|youtuber'] = true; registerHandle(state.youtuberUsername, em, 'creator'); }
            if (state.companyUsername) { state.handleLocks[em + '|company'] = true; registerHandle(state.companyUsername, em, 'sponsor'); }
        }
        (state.wants || []).forEach(w => registerHandle(w.youtuberUsername, (w.ownerEmail || '').toLowerCase(), 'creator'));
        (state.offers || []).forEach(o => registerHandle(o.companyUsername, (o.ownerEmail || '').toLowerCase(), 'sponsor'));
    }

    // ==========================================================
    // 3. STUCK-PAYMENT PROTECTION
    // ==========================================================
    // Every checkout is written down BEFORE publishing (status "processing").
    // If the tab closes / crashes / goes offline in between, it comes back as "stuck"
    // and the buyer can finish publishing or ask for a refund; the owner can approve it.
    const STATUS_UI = {
        processing: ['Processing', ''], completed: ['Completed', 'badge-solid'], stuck: ['Stuck', 'badge-warn'],
        refund_requested: ['Refund requested', 'badge-warn'], refunded: ['Refunded', 'badge-off']
    };
    const statusBadge = (s) => {
        const u = STATUS_UI[s] || [s, ''];
        return `<span class="badge ${u[1]}">${escapeHtml(u[0])}</span>`;
    };
    const newPayId = () => 'PAY-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
    const findPay = (id) => state.payments.find(p => p.id === safeId(id));
    const payLabel = (p) => p.kind === 'report' ? 'Reported payment'
        : (p.kind === 'want' ? '@' + (p.item && p.item.youtuberUsername || '') : (p.item && p.item.companyName || 'Sponsor offer'));

    function migratePayments() {
        if (!Array.isArray(state.payments)) state.payments = [];
        state.payments.forEach(p => {
            // the checkout timer died with the old page, so anything still "processing" is stuck
            if (p.status === 'processing') { p.status = 'stuck'; p.updatedAt = Date.now(); p.note = 'Page closed while paying'; }
        });
    }

    window.confirmAndPayListing = function (e) {
        e.preventDefault();
        const sub = state.pendingSubmission;
        if (!sub || window.__paying) return;
        if (sub.pricing.total === 0) { publishPendingSubmission(); return; }

        const methodEl = document.querySelector('input[name="pay-method"]:checked');
        const pay = {
            id: newPayId(), email: meEmail(), kind: sub.kind,
            item: JSON.parse(JSON.stringify(sub.item)),
            pricing: { days: sub.pricing.days, total: sub.pricing.total, appliedTier: sub.pricing.appliedTier },
            method: methodEl ? methodEl.value : 'Card', status: 'processing', at: Date.now(), updatedAt: Date.now()
        };
        state.payments.unshift(pay);
        if (state.payments.length > 200) state.payments.length = 200;
        saveState();

        window.__paying = true;
        const btn = document.getElementById('pay-submit-btn');
        if (btn) { btn.disabled = true; btn.textContent = 'Processing payment. Keep this page open.'; }

        setTimeout(function () {
            try {
                if (!state.pendingSubmission) throw new Error('checkout closed');
                pay.status = 'completed'; pay.updatedAt = Date.now();
                window.__paying = false; // let publishing close the checkout
                publishPendingSubmission();
            } catch (err) {
                pay.status = 'stuck'; pay.updatedAt = Date.now(); pay.note = 'Publishing failed after payment';
                showToast(`Payment ${pay.id} is stuck. Open "My listings" to finish publishing or request a refund.`, 'error');
            }
            window.__paying = false;
            if (btn) { btn.disabled = false; }
            saveState();
        }, 1500);
    };

    const _closePaymentModal = window.closePaymentModal;
    window.closePaymentModal = function () {
        if (window.__paying) { showToast('Payment is processing. Please wait a moment.', 'info'); return; }
        _closePaymentModal();
    };

    window.resumeStuckPayment = function (id) {
        const p = findPay(id);
        if (!p || !state.user || p.email !== meEmail() || p.status !== 'stuck' || !p.item) return;
        const list = p.kind === 'want' ? state.wants : state.offers;
        if (list.some(i => i.id === p.item.id)) {
            p.status = 'completed'; p.note = 'Listing was already live'; p.updatedAt = Date.now();
            saveState(); showToast('Your listing is already live. Nothing more to pay.', 'success'); render(); return;
        }
        const now = Date.now();
        const item = Object.assign({}, p.item, { createdAt: now, expiresAt: now + p.pricing.days * MS });
        state.pendingSubmission = { kind: p.kind, item: item, pricing: Object.assign({}, p.pricing) };
        try {
            p.status = 'completed'; p.note = 'Published after recovery'; p.updatedAt = now;
            publishPendingSubmission();
            if (state.sales && state.sales[0] && state.sales[0].method) state.sales[0].method = p.method;
            saveState();
        } catch (err) {
            p.status = 'stuck'; saveState();
            showToast('Could not finish publishing. Please request a refund instead.', 'error');
        }
    };

    window.requestPaymentRefund = function (id) {
        const p = findPay(id);
        if (!p || !state.user || p.email !== meEmail() || p.status !== 'stuck') return;
        if (!window.confirm('Request a refund for this payment? You will not be able to publish this listing from it afterwards.')) return;
        p.status = 'refund_requested'; p.updatedAt = Date.now();
        saveState();
        showToast(`Refund requested for ${p.id}. The owner will review it.`, 'success');
        render();
    };

    window.reportPaymentProblem = function (e) {
        e.preventDefault();
        if (!state.user) return;
        const amount = parseFloat(document.getElementById('pp-amount').value);
        const ref = document.getElementById('pp-ref').value.trim().slice(0, 60);
        const note = document.getElementById('pp-note').value.trim().slice(0, 300);
        if (!(amount > 0 && amount <= 100000)) { showToast('Enter the amount that was taken.', 'error'); return; }
        const methodEl = document.getElementById('pp-method');
        state.payments.unshift({
            id: newPayId(), email: meEmail(), kind: 'report', item: null,
            pricing: { days: 0, total: amount, appliedTier: '' },
            method: methodEl ? methodEl.value : 'Card', status: 'refund_requested',
            note: [ref ? 'Txn ref: ' + ref : '', note].filter(Boolean).join(' | '),
            at: Date.now(), updatedAt: Date.now()
        });
        saveState();
        showToast('Report sent. The owner will check it and refund if the money was taken.', 'success');
        render();
    };

    window.ownerApproveRefund = function (id) {
        if (!isOwner()) return;
        const p = findPay(id);
        if (!p || (p.status !== 'stuck' && p.status !== 'refund_requested')) return;
        if (!window.confirm(`Mark ${money(p.pricing.total)} (${p.id}) as refunded? Send the money back to the buyer from your payment account too.`)) return;
        p.status = 'refunded'; p.updatedAt = Date.now(); p.note = (p.note ? p.note + ' | ' : '') + 'Refunded by owner';
        saveState();
        showToast(`${p.id} marked as refunded.`, 'success');
        render();
    };

    function myPaymentHelpHtml() {
        if (!state.user) return '';
        const mine = state.payments.filter(p => p.email === meEmail() && p.status !== 'completed' && p.status !== 'processing');
        const rows = mine.slice(0, 10).map(p => {
            const id = safeId(p.id);
            return `<div class="row"><div><strong>${escapeHtml(payLabel(p))}, ${money(p.pricing.total)}</strong>
                <p class="small muted">Ref ${escapeHtml(p.id)}, ${escapeHtml(p.method || '')}, ${new Date(p.at).toLocaleString()}</p>
                ${p.note ? `<p class="small">${escapeHtml(p.note)}</p>` : ''}</div>
                <div class="actions">${statusBadge(p.status)}${p.status === 'stuck' ? `${p.item ? `<button type="button" class="btn btn-primary btn-sm" onclick="resumeStuckPayment('${id}')">Finish publishing at no extra charge</button>` : ''}<button type="button" class="btn btn-ghost btn-sm" onclick="requestPaymentRefund('${id}')">Request refund</button>` : ''}</div></div>`;
        }).join('');
        return `<div class="card" style="margin-top:40px"><h2>Payment help</h2>
            <p class="small muted">If money was taken but your listing did not go live, it shows here as stuck. Finish publishing without paying again, or ask for a refund.</p>
            ${rows ? `<div class="rows">${rows}</div>` : '<p class="small" style="margin-top:14px">No payment problems.</p>'}
            <details><summary>Money was taken but nothing is listed? Report it</summary>
                <form class="form" onsubmit="reportPaymentProblem(event)">
                    <div class="cols three">
                        ${fieldHtml('pp-amount', 'Amount taken', inputHtml('pp-amount', 'type="number" min="1" max="100000" step="0.01" required', '$'))}
                        ${fieldHtml('pp-method', 'Method', '<select class="input" id="pp-method"><option>Card</option><option>UPI</option><option>Google Pay</option></select>')}
                        ${fieldHtml('pp-ref', 'Transaction ID', inputHtml('pp-ref', 'type="text" maxlength="60"'))}
                        ${fieldHtml('pp-note', 'What happened? (optional)', inputHtml('pp-note', 'type="text" maxlength="300"'), 'wide')}
                    </div>
                    <button type="submit" class="btn btn-secondary">Send report</button>
                </form></details></div>`;
    }

    function ownerPaymentIssuesHtml() {
        const open = state.payments.filter(p => p.status === 'stuck' || p.status === 'refund_requested');
        const done = state.payments.filter(p => p.status === 'refunded').slice(0, 5);
        const row = (p) => `<tr><td>${new Date(p.at).toLocaleString()}</td><td>${escapeHtml(p.email)}</td>
            <td>${escapeHtml(payLabel(p))}<small>${escapeHtml(p.id)}, ${escapeHtml(p.method || '')}${p.note ? ', ' + escapeHtml(p.note) : ''}</small></td>
            <td>${statusBadge(p.status)}</td><td>${money(p.pricing.total)}</td>
            <td class="end">${p.status !== 'refunded' ? `<button type="button" class="btn btn-secondary btn-sm" onclick="ownerApproveRefund('${safeId(p.id)}')">Mark refunded</button>` : ''}</td></tr>`;
        return `<div class="card"><h2>Payment issues (${open.length})</h2>
            <p class="small muted">Refund the money from your payment account, then mark it here.</p>
            ${open.length + done.length ? tableHtml(['Date', 'Buyer', 'Payment', 'Status', 'Amount', 'Action'], open.concat(done).map(row).join('')) : '<p class="small" style="margin-top:14px">No payment issues.</p>'}</div>`;
    }

    // inject the owner cards + user help card into the existing views
    const _renderOwnerView = window.renderOwnerView;
    window.renderOwnerView = function () {
        return _renderOwnerView().replace('<!--owner-extra-->', () => pricesCardHtml() + ownerPaymentIssuesHtml());
    };

    const _renderMyListingsView = window.renderMyListingsView;
    window.renderMyListingsView = function () {
        return _renderMyListingsView() + myPaymentHelpHtml();
    };

    // ==========================================================
    // 4. FIND PEOPLE BY USERNAME
    // ==========================================================
    function collectPeople() {
        const map = {};
        const add = (handle, role, email) => {
            if (!handle) return;
            const k = String(handle).toLowerCase();
            if (!map[k]) map[k] = { handle: String(handle), roles: [], email: email || '' };
            if (map[k].roles.indexOf(role) === -1) map[k].roles.push(role);
        };
        Object.values(state.usernames || {}).forEach(u => u.roles.forEach(r => add(u.handle, r, u.email)));
        getActiveItems(state.wants).forEach(w => add(w.youtuberUsername, 'creator', w.ownerEmail));
        getActiveItems(state.offers).forEach(o => add(o.companyUsername, 'sponsor', o.ownerEmail));
        return Object.keys(map).map(k => map[k]);
    }

    const roleBadge = (r) => `<span class="badge">${r === 'creator' ? 'Creator' : 'Sponsor'}</span>`;

    function listingsOf(handle) {
        const h = handle.toLowerCase();
        return {
            wants: getActiveItems(state.wants).filter(w => String(w.youtuberUsername || '').toLowerCase() === h),
            offers: getActiveItems(state.offers).filter(o => String(o.companyUsername || '').toLowerCase() === h)
        };
    }

    function renderPeopleResults() {
        if (state.peopleSelected) {
            const person = collectPeople().find(p => p.handle.toLowerCase() === state.peopleSelected.toLowerCase());
            const handle = person ? person.handle : state.peopleSelected;
            const l = listingsOf(handle);
            const cards = l.offers.map(renderOfferCard).concat(l.wants.map(renderWantCard));
            return `<button type="button" class="back" onclick="selectPerson('')">Back to results</button>
                <div class="person-head"><span class="avatar lg">${initialOf(handle)}</span><div><h2>@${escapeHtml(handle)}</h2><div class="tags">${(person ? person.roles : []).map(roleBadge).join('')}</div></div></div>
                ${cards.length ? `<div class="grid">${cards.join('')}</div>` : '<div class="card empty"><p>No live listings from this person right now.</p></div>'}`;
        }
        const q = state.peopleQuery.trim().replace(/^@+/, '').toLowerCase();
        let people = collectPeople();
        const rank = (p) => { const h = p.handle.toLowerCase(); return h === q ? 0 : h.startsWith(q) ? 1 : 2; };
        if (q) people = people.filter(p => p.handle.toLowerCase().includes(q));
        people.sort((a, b) => (q ? rank(a) - rank(b) : 0) || a.handle.localeCompare(b.handle));
        const total = people.length;
        if (!total) return `<div class="card empty"><h3>No one found for @${escapeHtml(q)}</h3><p>Check the spelling. Usernames use letters, numbers, underscore and dot.</p></div>`;
        return `<p class="small muted" style="margin-bottom:12px">${q ? `${total} match${total === 1 ? '' : 'es'}` : plural(total, 'username') + ' on Responsors'}</p>
            <div class="people">${people.slice(0, 30).map(p => {
                const l = listingsOf(p.handle);
                return `<button type="button" class="person" onclick="selectPerson(decodeURIComponent('${encAttr(p.handle)}'))"><span class="avatar lg">${initialOf(p.handle)}</span>
                    <div><strong>@${escapeHtml(p.handle)}</strong><div class="tags">${p.roles.map(roleBadge).join('')}</div><p class="small muted">${plural(l.wants.length + l.offers.length, 'live listing')}</p></div></button>`;
            }).join('')}</div>`;
    }

    window.renderPeopleView = function () {
        return `<div class="page-head"><div><h1>Find people</h1><p>Look up a creator or sponsor by username and see their live listings.</p></div></div>
            <div class="toolbar"><div class="search affix"><i style="left:24px">@</i><input class="input" style="padding-left:46px" id="people-search" type="search" maxlength="40" autocomplete="off" value="${escapeHtml(state.peopleQuery)}" oninput="onPeopleSearch(this.value)" aria-label="Search by username" placeholder="TechWithKai"></div></div>
            <div id="people-results">${renderPeopleResults()}</div>`;
    };

    window.onPeopleSearch = function (value) {
        state.peopleQuery = String(value || '').slice(0, 40);
        state.peopleSelected = '';
        const box = document.getElementById('people-results');
        if (box) box.innerHTML = renderPeopleResults();
    };

    window.selectPerson = function (handle) {
        state.peopleSelected = handle || '';
        const box = document.getElementById('people-results');
        if (box) box.innerHTML = renderPeopleResults();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // ==========================================================
    // WIRING: render hook, load hook, banners and notes
    // ==========================================================
    const _loadState = window.loadState;
    window.loadState = function () {
        _loadState();
        if (!state.prices || !state.prices.company || !state.prices.creator) state.prices = JSON.parse(JSON.stringify(DEFAULT_PRICES));
        if (!state.handleLocks || typeof state.handleLocks !== 'object') state.handleLocks = {};
        if (!state.usernames || typeof state.usernames !== 'object') state.usernames = {};
        migrateHandles();
        migratePayments();
    };

    const NO_BANNER = ['my-listings', 'owner', 'revenue', 'legal'];
    const _render = window.render;
    window.render = function () {
        // a username that is already set can never be edited again
        if (state.user && state.currentView === 'yt-username' && state.youtuberUsername && isHandleLocked('youtuber')) state.currentView = 'yt-wants';
        if (state.user && state.currentView === 'co-username' && state.companyUsername && isHandleLocked('company')) state.currentView = 'co-window';

        const root = document.getElementById('app-root');
        if (state.currentView === 'people') {
            if (!state.user) { state.currentView = 'home'; _render(); openGoogleModal(); return; }
            try { root.innerHTML = window.renderPeopleView(); } catch (err) { root.innerHTML = '<p class="muted">Search could not load. Reload the page.</p>'; }
            highlightNav();
            saveState();
            return;
        }
        _render();
        if (!root) return;

        // payment-stuck banner for the signed-in buyer
        if (state.user && NO_BANNER.indexOf(state.currentView) === -1) {
            const stuck = state.payments.filter(p => p.email === meEmail() && p.status === 'stuck');
            if (stuck.length) {
                const total = stuck.reduce((t, p) => t + (p.pricing.total || 0), 0);
                root.insertAdjacentHTML('afterbegin', `<div class="notice notice-warn banner"><span><strong>${plural(stuck.length, 'payment')} stuck (${money(total)}).</strong> Finish publishing or request a refund.</span>
                    <button type="button" class="btn btn-primary btn-sm" onclick="navigateTo('my-listings')">Open payment help</button></div>`);
            }
        }
    };
})();

    